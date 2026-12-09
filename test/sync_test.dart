import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/data/sync_api.dart';
import 'package:money_app/state/app_store.dart';

/// An in-memory stand-in for the Supabase project: GoTrue sign-in and the
/// `items` table with the same rules as supabase/001_items.sql (own rows
/// only; an older change never overwrites a newer one).
class FakeSupabase {
  final users = <String, ({String id, String password})>{};
  final rows = <String, Map<String, Object?>>{}; // "user/kind/id"
  var _clock = DateTime.utc(2026, 12, 9);
  var _n = 0;

  String _token(String id, String email) {
    String b(Object o) => base64Url.encode(utf8.encode(jsonEncode(o))).replaceAll('=', '');
    return '${b({'alg': 'none'})}.${b({'sub': id, 'email': email})}.sig';
  }

  Map<String, Object?> _session(String email) {
    final u = users[email]!;
    return {'access_token': _token(u.id, email), 'refresh_token': 'r-${u.id}', 'expires_in': 3600, 'user': {'id': u.id, 'email': email}};
  }

  String? _user(http.Request r) {
    final a = r.headers['Authorization'];
    if (a == null) return null;
    final claims = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(a.substring(7).split('.')[1])))) as Map;
    final id = claims['sub'] as String;
    return users.values.any((u) => u.id == id) ? id : null;
  }

  http.Response _json(Object? o, [int status = 200]) => http.Response.bytes(utf8.encode(jsonEncode(o)), status, headers: {'content-type': 'application/json'});

  late final client = MockClient((r) async {
    final path = r.url.path;
    final q = r.url.queryParameters;
    final body = r.body.isEmpty ? null : jsonDecode(r.body);
    if (path == '/auth/v1/signup') {
      final email = body['email'] as String;
      if (users.containsKey(email)) return _json({'error_code': 'user_already_exists', 'msg': 'exists'}, 422);
      users[email] = (id: 'u${users.length + 1}', password: body['password'] as String);
      return _json(_session(email));
    }
    if (path == '/auth/v1/token' && q['grant_type'] == 'password') {
      final u = users[body['email']];
      if (u == null || u.password != body['password']) return _json({'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'}, 400);
      return _json(_session(body['email'] as String));
    }
    if (path == '/auth/v1/token' && q['grant_type'] == 'refresh_token') {
      final id = (body['refresh_token'] as String).substring(2);
      final email = users.entries.where((e) => e.value.id == id).firstOrNull?.key;
      if (email == null) return _json({'error_code': 'refresh_token_not_found'}, 400);
      return _json(_session(email));
    }
    if (path == '/auth/v1/logout') return http.Response('', 204);
    final user = _user(r);
    if (user == null) return _json({'message': 'no auth'}, 401);
    if (path == '/rest/v1/rpc/delete_my_account') {
      users.removeWhere((_, u) => u.id == user);
      rows.removeWhere((k, _) => k.startsWith('$user/'));
      return http.Response('', 204);
    }
    if (path == '/rest/v1/items' && r.method == 'POST') {
      // One request is one transaction: all rows get the same server time.
      _clock = _clock.add(const Duration(seconds: 1));
      for (final row in body as List) {
        final k = '$user/${row['kind']}/${row['id']}';
        final old = rows[k];
        if (old != null && (row['updated_at'] as int) < (old['updated_at'] as int)) continue;
        rows[k] = {...row as Map<String, Object?>, 'user_id': user, 'server_at': _clock.toIso8601String(), 'n': _n++};
      }
      return http.Response('', 201);
    }
    if (path == '/rest/v1/items' && r.method == 'GET') {
      var list = rows.entries.where((e) => e.key.startsWith('$user/')).map((e) => e.value).toList();
      final since = q['server_at'];
      if (since != null) {
        final t = DateTime.parse(since.substring(4));
        list = list.where((x) => !DateTime.parse(x['server_at'] as String).isBefore(t)).toList();
      }
      list.sort((a, b) => (a['server_at'] as String).compareTo(b['server_at'] as String) != 0 ? (a['server_at'] as String).compareTo(b['server_at'] as String) : (a['n'] as int).compareTo(b['n'] as int));
      final offset = int.parse(q['offset'] ?? '0');
      final limit = int.parse(q['limit'] ?? '1000');
      final cols = q['select']!.split(',');
      return _json([
        for (final x in list.skip(offset).take(limit)) {for (final c in cols) c: x[c]},
      ]);
    }
    return _json({'message': 'not found ${r.method} $path'}, 404);
  });

  int count(String kind) => rows.values.where((r) => r['kind'] == kind).length;
}

Future<AppStore> device(FakeSupabase server) async {
  final s = AppStore(Repository(await openMemoryDatabase(newId())));
  s.fetchRatesNow = (_) async => null;
  await s.load();
  s.sync.api = SyncApi(client: server.client, url: 'https://fake.supabase.co', key: 'k');
  await s.sync.init(background: false);
  return s;
}

Future<void> tick() => Future<void>.delayed(const Duration(milliseconds: 3));

void main() {
  test('a new device takes the account data; edits, deletions and settings travel', () async {
    final server = FakeSupabase();
    final phone = await device(server);
    final acc = phone.accounts.first;
    await phone.saveTxn(Txn(type: TxType.expense, amount: 1250, accountId: acc.id, date: DateTime(2026, 12, 1), note: 'Хліб'));
    await phone.saveTxn(Txn(type: TxType.income, amount: 300000, accountId: acc.id, date: DateTime(2026, 12, 2), note: 'Зарплата'));
    await phone.updatePrefs((p) {
      p.baseCurrency = 'USD';
      p.pin = '1234';
    });
    expect(await phone.sync.signUp('alex@example.com', 'secret1'), isTrue);
    expect(phone.sync.lastError, isNull);
    expect(server.count('txn'), 2);
    final sentPrefs = server.rows.values.firstWhere((r) => r['id'] == 'prefs')['data'] as Map;
    expect((sentPrefs['v'] as Map).containsKey('pin'), isFalse, reason: 'the PIN stays on the device');

    // A fresh PC: its starter accounts give way to the account's data.
    final pc = await device(server);
    await pc.updatePrefs((p) => p.pin = '9999');
    await pc.sync.signIn('alex@example.com', 'secret1');
    expect(pc.txns.map((t) => t.note).toSet(), {'Хліб', 'Зарплата'});
    expect(pc.accounts.map((a) => a.id).toSet(), phone.accounts.map((a) => a.id).toSet());
    expect(pc.baseCurrency, 'USD');
    expect(pc.prefs.pin, '9999', reason: 'local PIN kept');

    // Edit on the PC, delete on the phone.
    await tick();
    final bread = pc.txns.firstWhere((t) => t.note == 'Хліб');
    await pc.saveTxn(Txn.fromJson(bread.toJson()..['amount'] = 1500));
    await pc.sync.syncNow();
    await phone.sync.syncNow();
    expect(phone.txns.firstWhere((t) => t.note == 'Хліб').amount, 1500);

    await tick();
    await phone.deleteTxn(phone.txns.firstWhere((t) => t.note == 'Зарплата'));
    await phone.sync.syncNow();
    await pc.sync.syncNow();
    expect(pc.txns.map((t) => t.note), ['Хліб']);
  });

  test('the later of two edits wins', () async {
    final server = FakeSupabase();
    final a = await device(server);
    await a.saveTxn(Txn(id: 't1', type: TxType.expense, amount: 100, accountId: a.accounts.first.id, date: DateTime(2026, 12, 1)));
    await a.sync.signUp('x@example.com', 'secret1');
    final b = await device(server);
    await b.sync.signIn('x@example.com', 'secret1');

    final t = a.txns.single;
    await tick();
    await b.saveTxn(Txn.fromJson(t.toJson()..['amount'] = 200)); // earlier
    await tick();
    await a.saveTxn(Txn.fromJson(t.toJson()..['amount'] = 300)); // later
    await b.sync.syncNow(); // the earlier one reaches the server first
    await a.sync.syncNow();
    await b.sync.syncNow();
    expect(a.txns.single.amount, 300);
    expect(b.txns.single.amount, 300);

    // Nothing left to send once both agree.
    expect(await a.repo.pending(), isEmpty);
    expect(await b.repo.pending(), isEmpty);
  });

  test('two devices with their own data merge', () async {
    final server = FakeSupabase();
    final a = await device(server);
    await a.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: a.accounts.first.id, date: DateTime(2026, 12, 1), note: 'A'));
    await a.sync.signUp('m@example.com', 'secret1');
    final b = await device(server);
    await b.saveTxn(Txn(type: TxType.expense, amount: 200, accountId: b.accounts.first.id, date: DateTime(2026, 12, 1), note: 'B'));
    await b.sync.signIn('m@example.com', 'secret1');
    await a.sync.syncNow();
    expect(a.txns.map((t) => t.note).toSet(), {'A', 'B'});
    expect(b.txns.map((t) => t.note).toSet(), {'A', 'B'});
  });

  test('a restored backup replaces the synced copy', () async {
    final server = FakeSupabase();
    final a = await device(server);
    await a.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: a.accounts.first.id, date: DateTime(2026, 12, 1), note: 'old'));
    final backup = await a.exportJson();
    await a.sync.signUp('r@example.com', 'secret1');
    final b = await device(server);
    await b.sync.signIn('r@example.com', 'secret1');
    await tick();
    await b.saveTxn(Txn(type: TxType.expense, amount: 999, accountId: b.accounts.first.id, date: DateTime(2026, 12, 3), note: 'after backup'));
    await b.sync.syncNow();
    await a.sync.syncNow();
    expect(a.txns.length, 2);

    await tick();
    await a.importJson(backup);
    await a.sync.syncNow();
    await b.sync.syncNow();
    expect(a.txns.map((t) => t.note), ['old']);
    expect(b.txns.map((t) => t.note), ['old']);
  });

  test('repeating records created on two devices stay one copy', () async {
    final server = FakeSupabase();
    final a = await device(server);
    final acc = a.accounts.first;
    final start = DateTime.now().subtract(const Duration(days: 2));
    await a.sync.signUp('rep@example.com', 'secret1');
    final b = await device(server);
    await b.sync.signIn('rep@example.com', 'secret1');
    await a.saveRepeat(RepeatRule(id: 'rule', template: Txn(type: TxType.expense, amount: 50, accountId: acc.id, date: start, note: 'кава'), every: RepeatEvery.day, start: start));
    // B gets the rule before A's records, then both run it.
    final rule = (await a.repo.getSetting('repeats'))!;
    await b.repo.setSetting('repeats', rule is List ? [for (final r in rule) {...(r as Map).cast<String, Object?>(), 'lastDone': null}] : rule);
    await b.reloadData();
    await b.runRepeats();
    await a.sync.syncNow();
    await b.sync.syncNow();
    await a.sync.syncNow();
    expect(a.txns.where((t) => t.note == 'кава').length, 3);
    expect(b.txns.where((t) => t.note == 'кава').length, 3);
  });

  test('wrong password, deleting the account', () async {
    final server = FakeSupabase();
    final a = await device(server);
    await a.sync.signUp('d@example.com', 'secret1');
    final b = await device(server);
    await expectLater(b.sync.signIn('d@example.com', 'nope'), throwsA(isA<SyncException>().having((e) => e.code, 'code', 'invalid_credentials')));
    expect(b.sync.signedIn, isFalse);

    expect(server.rows, isNotEmpty);
    final before = a.accounts.length;
    await a.sync.deleteAccount();
    expect(server.rows, isEmpty);
    expect(server.users, isEmpty);
    expect(a.sync.signedIn, isFalse);
    expect(a.accounts.length, before, reason: 'the device keeps its data');
  });

  test('a link from a confirmation e-mail signs in', () async {
    final server = FakeSupabase();
    final a = await device(server);
    server.users['l@example.com'] = (id: 'u9', password: 'p');
    final s = server._session('l@example.com');
    final ok = await a.sync.takeLink('access_token=${s['access_token']}&expires_in=3600&refresh_token=${s['refresh_token']}&token_type=bearer&type=signup');
    expect(ok, isTrue);
    expect(a.sync.session!.email, 'l@example.com');
    expect(a.sync.needsNewPassword, isFalse);
    await a.sync.signOut();
    await a.sync.takeLink('error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid');
    expect(a.sync.signedIn, isFalse);
    expect(a.sync.lastError, isNotNull);
  });
}
