import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/data/sync_api.dart';
import 'package:money_app/state/app_store.dart';
import 'package:money_app/state/sync.dart';

/// An in-memory stand-in for the Supabase project: GoTrue sign-in and the
/// `items` table with the same rules as supabase/001_items.sql (own rows
/// only; an older change never overwrites a newer one).
class FakeSupabase {
  final users = <String, ({String id, String password})>{};
  final rows = <String, Map<String, Object?>>{}; // "user/kind/id"
  // supabase/002_shared.sql: member → owner, invite code → owner.
  final members = <String, String>{};
  final invites = <String, String>{};
  bool shared = true; // false: a server without 002_shared.sql
  // supabase/003_permissions.sql: member → {role, accounts}, also per invite.
  bool rights = true; // false: a server without 003_permissions.sql
  final access = <String, Map<String, Object?>>{};
  // supabase/004_devices.sql: computers connected with a code.
  bool anonymous = true; // «Allow anonymous sign-ins»
  final devices = <String, String>{}; // member → who connected it
  final deviceCodes = <String, ({String ledger, String by, Map<String, Object?> access})>{};
  bool isAnon(String id) => users.entries.any((e) => e.value.id == id && e.key.startsWith('#'));
  final inviteAccess = <String, Map<String, Object?>>{};
  Map<String, Object?> accessOf(String user) => members.containsKey(user) ? access[user] ?? {'role': 'edit', 'accounts': null} : {'role': 'owner', 'accounts': null};
  // item_readable / item_writable of 003.
  bool readable(String user, Map<String, Object?> row) {
    final a = accessOf(user);
    final accs = (a['accounts'] as List?)?.cast<String>();
    if (!rights || a['role'] == 'owner' || accs == null) return true;
    final d = row['data'] as Map? ?? const {};
    return switch (row['kind']) {
      'account' => accs.contains(row['id']),
      'txn' => accs.contains(d['accountId']) || accs.contains(d['toAccountId']),
      'category' => true,
      'setting' => row['id'] == 'prefs',
      _ => false,
    };
  }

  // An existing row the user may not change (the update policy's using clause).
  bool _hidden(String user, Map<String, Object?>? old) => old != null && (!writable(user, old) || !readable(user, old));

  bool writable(String user, Map<String, Object?> row) {
    final a = accessOf(user);
    final accs = (a['accounts'] as List?)?.cast<String>();
    if (!rights || a['role'] == 'owner') return true;
    if (a['role'] != 'edit') return false;
    if (accs == null) return true;
    final d = row['data'] as Map? ?? const {};
    final to = '${d['toAccountId'] ?? ''}';
    return row['kind'] == 'txn' && accs.contains(d['accountId']) && (to.isEmpty || accs.contains(to));
  }

  String ledgerOf(String user) => members[user] ?? user;
  String emailOf(String id) {
    final k = users.entries.firstWhere((e) => e.value.id == id).key;
    return k.startsWith('#') ? '' : k;
  }

  void dropUser(String id) {
    users.removeWhere((_, u) => u.id == id);
    members.remove(id);
    devices.remove(id);
  }
  http.Response _raise(String m) => _json({'code': 'P0001', 'message': m}, 400);
  var _clock = DateTime.utc(2026, 12, 9);
  var _n = 0;

  /// Where the last sign-up or password e-mail would lead.
  String? lastRedirect;

  String _token(String id, String email) {
    String b(Object o) => base64Url.encode(utf8.encode(jsonEncode(o))).replaceAll('=', '');
    return '${b({'alg': 'none'})}.${b({'sub': id, 'email': email})}.sig';
  }

  Map<String, Object?> _session(String email) {
    final u = users[email]!;
    return {
      'access_token': _token(u.id, email),
      'refresh_token': 'r-${u.id}',
      'expires_in': 3600,
      'user': {'id': u.id, 'email': email},
    };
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
    if (q['redirect_to'] != null) lastRedirect = q['redirect_to'];
    final body = r.body.isEmpty ? null : jsonDecode(r.body);
    if (path == '/auth/v1/signup' && body['email'] == null) {
      if (!anonymous) return _json({'error_code': 'anonymous_provider_disabled', 'msg': 'Anonymous sign-ins are disabled'}, 422);
      final key = '#anon${users.length + 1}';
      users[key] = (id: 'u${users.length + 1}', password: '');
      final u = users[key]!;
      return _json({'access_token': _token(u.id, ''), 'refresh_token': 'r-${u.id}', 'expires_in': 3600, 'user': {'id': u.id, 'email': ''}});
    }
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
      if (email.startsWith('#')) return _json({'access_token': _token(id, ''), 'refresh_token': 'r-$id', 'expires_in': 3600, 'user': {'id': id, 'email': ''}});
      return _json(_session(email));
    }
    if (path == '/auth/v1/logout') return http.Response('', 204);
    final user = _user(r);
    if (user == null) return _json({'message': 'no auth'}, 401);
    if (path == '/rest/v1/rpc/delete_my_account') {
      devices.removeWhere((m, by) => m == user);
      users.removeWhere((_, u) => u.id == user);
      rows.removeWhere((k, _) => k.startsWith('$user/'));
      members.removeWhere((m, o) => m == user || o == user);
      return http.Response('', 204);
    }
    if (path.startsWith('/rest/v1/rpc/') && !shared && path != '/rest/v1/rpc/delete_my_account') {
      return _json({'code': 'PGRST202', 'message': 'Could not find the function'}, 404);
    }
    if (path == '/rest/v1/rpc/ledger_info') {
      final l = ledgerOf(user);
      return _json({
        'ledger': l,
        if (rights) ...accessOf(user),
        'owner': {'id': l, 'email': emailOf(l)},
        'members': [
          for (final e in members.entries)
            if (e.value == l) {
              'id': e.key,
              'email': emailOf(e.key),
              if (rights) ...accessOf(e.key),
              'device': devices.containsKey(e.key),
              'added_by': devices[e.key],
              'joined': '2026-12-15T17:00:00Z',
            },
        ],
        'device': devices.containsKey(user),
      });
    }
    if (path == '/rest/v1/rpc/create_device_code') {
      if (isAnon(user)) return _raise('not_allowed');
      deviceCodes.removeWhere((_, d) => d.by == user);
      final code = 'D${deviceCodes.length + 7}K${user.toUpperCase()}';
      final a = accessOf(user);
      deviceCodes[code] = (ledger: ledgerOf(user), by: user, access: {'role': a['role'] == 'owner' ? 'edit' : a['role'], 'accounts': a['accounts']});
      return _json(code);
    }
    if (path == '/rest/v1/rpc/cancel_device_code') {
      deviceCodes.removeWhere((_, d) => d.by == user);
      return http.Response('', 204);
    }
    if (path == '/rest/v1/rpc/remove_device') {
      final who = body['who'] as String;
      if (devices.containsKey(who) && (members[who] == user || devices[who] == user)) dropUser(who);
      return http.Response('', 204);
    }
    if (path == '/rest/v1/rpc/create_invite') {
      if (members.containsKey(user)) return _raise('not_owner');
      invites.removeWhere((_, o) => o == user);
      final code = 'C${invites.length + 1}${user.toUpperCase()}X';
      invites[code] = user;
      if (rights) inviteAccess[code] = {'role': body?['role'] ?? 'edit', 'accounts': body?['accounts']};
      return _json(code);
    }
    if (path == '/rest/v1/rpc/join_ledger') {
      final code = (body['invite'] as String).trim().toUpperCase();
      final dc = deviceCodes[code];
      if (dc != null) {
        if (!isAnon(user)) return _raise('invite_invalid');
        members[user] = dc.ledger;
        access[user] = dc.access;
        devices[user] = dc.by;
        deviceCodes.remove(code);
        return _json(dc.ledger);
      }
      if (isAnon(user)) return _raise('invite_invalid');
      final o = invites[code];
      if (o == null) return _raise('invite_invalid');
      if (o == user) return _raise('invite_own');
      if (members.containsValue(user)) return _raise('has_members');
      members[user] = o;
      access[user] = inviteAccess.remove(code) ?? {'role': 'edit', 'accounts': null};
      invites.remove(code);
      return _json(o);
    }
    if (path == '/rest/v1/rpc/leave_ledger') {
      members.remove(user);
      return http.Response('', 204);
    }
    if (path == '/rest/v1/rpc/set_member_access') {
      if (!rights) return _json({'code': 'PGRST202', 'message': 'Could not find the function'}, 404);
      if (!['view', 'edit'].contains(body['role'])) return _raise('bad_role');
      if (members[body['who']] == user) access[body['who'] as String] = {'role': body['role'], 'accounts': body['accounts']};
      return http.Response('', 204);
    }
    if (path == '/rest/v1/rpc/remove_member') {
      if (members[body['who']] == user) members.remove(body['who']);
      return http.Response('', 204);
    }
    if (path == '/rest/v1/items' && r.method == 'POST') {
      // One request is one transaction: all rows get the same server time.
      _clock = _clock.add(const Duration(seconds: 1));
      final l = ledgerOf(user);
      if ((body as List).any((row) => row['user_id'] != l || !writable(user, row as Map<String, Object?>) || _hidden(user, rows['$l/${row['kind']}/${row['id']}']))) return _json({'code': '42501', 'message': 'new row violates row-level security policy'}, 403);
      for (final row in body) {
        final k = '$l/${row['kind']}/${row['id']}';
        final old = rows[k];
        if (old != null && (row['updated_at'] as int) < (old['updated_at'] as int)) continue;
        rows[k] = {...row as Map<String, Object?>, 'user_id': l, 'server_at': _clock.toIso8601String(), 'n': _n++};
      }
      return http.Response('', 201);
    }
    if (path == '/rest/v1/items' && r.method == 'GET') {
      var list = rows.entries.where((e) => e.key.startsWith('${ledgerOf(user)}/') && readable(user, e.value)).map((e) => e.value).toList();
      final since = q['server_at'];
      if (since != null) {
        final t = DateTime.parse(since.substring(4));
        list = list.where((x) => !DateTime.parse(x['server_at'] as String).isBefore(t)).toList();
      }
      list.sort(
        (a, b) => (a['server_at'] as String).compareTo(b['server_at'] as String) != 0
            ? (a['server_at'] as String).compareTo(b['server_at'] as String)
            : (a['n'] as int).compareTo(b['n'] as int),
      );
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
    await a.saveRepeat(
      RepeatRule(
        id: 'rule',
        template: Txn(type: TxType.expense, amount: 50, accountId: acc.id, date: start, note: 'кава'),
        every: RepeatEvery.day,
        start: start,
      ),
    );
    // B gets the rule before A's records, then both run it.
    final rule = (await a.repo.getSetting('repeats'))!;
    await b.repo.setSetting(
      'repeats',
      rule is List
          ? [
              for (final r in rule) {...(r as Map).cast<String, Object?>(), 'lastDone': null},
            ]
          : rule,
    );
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

  test('shared accounting: invite, join, both edit, remove, leave', () async {
    final server = FakeSupabase();
    final alex = await device(server);
    final acc = alex.accounts.first;
    await alex.saveTxn(Txn(type: TxType.expense, amount: 1000, accountId: acc.id, date: DateTime(2026, 12, 1), note: 'Alex'));
    await alex.sync.signUp('alex@example.com', 'secret1');
    expect(alex.sync.ledger!.members, isEmpty);
    expect(alex.sync.isMember, isFalse);

    // The partner has their own data first.
    final anna = await device(server);
    await anna.saveTxn(Txn(type: TxType.expense, amount: 700, accountId: anna.accounts.first.id, date: DateTime(2026, 12, 2), note: 'Anna own'));
    await anna.sync.signUp('anna@example.com', 'secret2');
    await anna.saveTxn(Txn(type: TxType.expense, amount: 800, accountId: anna.accounts.first.id, date: DateTime(2026, 12, 3), note: 'Anna unsent'));

    // Wrong and own codes.
    final code = await alex.sync.createInvite();
    await expectLater(anna.sync.joinLedger('NOPE'), throwsA(isA<SyncException>().having((e) => e.message, 'message', 'invite_invalid')));
    await expectLater(alex.sync.joinLedger(code), throwsA(isA<SyncException>().having((e) => e.message, 'message', 'invite_own')));

    await anna.sync.joinLedger(code.toLowerCase());
    expect(anna.sync.isMember, isTrue);
    expect(anna.sync.ledger!.ownerEmail, 'alex@example.com');
    expect(anna.txns.map((t) => t.note).toSet(), {'Alex'}, reason: 'the shared data replaces hers on the device');
    expect(server.rows.values.where((r) => r['user_id'] == 'u2').map((r) => (r['data'] as Map)['note']).whereType<String>().toSet(), {
      'Anna own',
      'Anna unsent',
    }, reason: 'her own data, with the change made before joining, stays on the server');
    expect(alex.sync.createInvite, returnsNormally);
    await expectLater(anna.sync.createInvite(), throwsA(isA<SyncException>().having((e) => e.message, 'message', 'not_owner')));

    // Both write into the same data.
    await tick();
    await anna.saveTxn(Txn(type: TxType.expense, amount: 500, accountId: acc.id, date: DateTime(2026, 12, 4), note: 'Anna shared'));
    await anna.sync.syncNow();
    await alex.sync.syncNow();
    expect(alex.txns.map((t) => t.note).toSet(), {'Alex', 'Anna shared'});
    expect(alex.sync.ledger!.members.map((m) => m.email), ['anna@example.com']);
    await alex.saveTxn(Txn(type: TxType.income, amount: 9000, accountId: acc.id, date: DateTime(2026, 12, 5), note: 'Salary'));
    await alex.sync.syncNow();
    await anna.sync.syncNow();
    expect(anna.txns.map((t) => t.note).toSet(), {'Alex', 'Anna shared', 'Salary'});

    // A second device of the partner signs in: it gets the shared data.
    final annaPc = await device(server);
    await annaPc.sync.signIn('anna@example.com', 'secret2');
    expect(annaPc.txns.map((t) => t.note).toSet(), {'Alex', 'Anna shared', 'Salary'});
    expect(annaPc.sync.isMember, isTrue);

    // The owner with a member cannot join someone else.
    final other = await device(server);
    await other.sync.signUp('o@example.com', 'secret3');
    await expectLater(alex.sync.joinLedger(await other.sync.createInvite()), throwsA(isA<SyncException>().having((e) => e.message, 'message', 'has_members')));

    // Removed: her devices go back to her own data.
    await alex.sync.removeMember(anna.sync.session!.userId);
    expect(alex.sync.ledger!.members, isEmpty);
    await anna.sync.syncNow();
    expect(anna.sync.isMember, isFalse);
    expect(anna.txns.map((t) => t.note).toSet(), {'Anna own', 'Anna unsent'});
    await annaPc.sync.syncNow();
    expect(annaPc.txns.map((t) => t.note).toSet(), {'Anna own', 'Anna unsent'});
    expect(alex.txns.map((t) => t.note).toSet(), {'Alex', 'Anna shared', 'Salary'}, reason: 'the shared data stays with the owner');

    // Join again, then leave by herself.
    await anna.sync.joinLedger(await alex.sync.createInvite());
    expect(anna.txns.map((t) => t.note).toSet(), {'Alex', 'Anna shared', 'Salary'});
    await anna.sync.leaveLedger();
    expect(anna.sync.isMember, isFalse);
    expect(anna.txns.map((t) => t.note).toSet(), {'Anna own', 'Anna unsent'});
    expect(anna.sync.lastError, isNull);
  });

  test('a server without shared accounting still syncs', () async {
    final server = FakeSupabase()..shared = false;
    final a = await device(server);
    await a.saveTxn(Txn(type: TxType.expense, amount: 1, accountId: a.accounts.first.id, date: DateTime(2026, 12, 1), note: 'x'));
    await a.sync.signUp('n@example.com', 'secret1');
    expect(a.sync.lastError, isNull);
    expect(a.sync.ledger, isNull);
    expect(server.count('txn'), 1);
  });
  test('shared accounting rights: chosen accounts, view only, full', () async {
    final server = FakeSupabase();
    final alex = await device(server);
    final a1 = alex.accounts[0], a2 = alex.accounts[1];
    await alex.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: a1.id, date: DateTime(2026, 12, 1), note: 'on a1'));
    await alex.saveTxn(Txn(type: TxType.expense, amount: 200, accountId: a2.id, date: DateTime(2026, 12, 1), note: 'on a2'));
    await alex.saveTxn(Txn(type: TxType.transfer, amount: 300, accountId: a2.id, toAccountId: a1.id, date: DateTime(2026, 12, 1), note: 'a2 to a1'));
    await alex.saveGoal(Goal(name: 'Trip', amount: 100000, currency: 'EUR'));
    await alex.saveCategory(Category(name: 'Food', type: TxType.expense));
    await alex.sync.signUp('alex@example.com', 'secret1');
    expect(alex.sync.ledger!.hasRights, isTrue);

    // Anna may edit the records of a1 only.
    final anna = await device(server);
    await anna.sync.signUp('anna@example.com', 'secret2');
    await anna.sync.joinLedger(await alex.sync.createInvite(access: Access('edit', [a1.id])));
    expect(anna.access, Access('edit', [a1.id]));
    expect(anna.accounts.map((a) => a.id), [a1.id]);
    expect(anna.txns.map((t) => t.note).toSet(), {'on a1', 'a2 to a1'});
    expect(anna.goals, isEmpty);
    expect(anna.canEditSetup, isFalse);
    expect(anna.canAddTxn, isTrue);
    final transfer = anna.txns.firstWhere((t) => t.note == 'a2 to a1');
    expect(anna.canWriteTxn(transfer), isFalse);
    expect(anna.account(a2.id)?.name, 'Інший рахунок');

    // What she may not change stays as it is; her own record travels.
    await tick();
    await anna.saveTxn(transfer.copyWith(deleted: true));
    await anna.saveAccount(anna.accounts.first.copyWith(name: 'Mine'));
    final cat = anna.categoriesOf(TxType.expense).first;
    await anna.saveCategory(cat.copyWith(name: 'Renamed'));
    await anna.saveTxn(Txn(type: TxType.expense, amount: 50, accountId: a1.id, date: DateTime(2026, 12, 2), note: 'Anna'));
    await anna.sync.syncNow();
    expect(anna.sync.lastError, isNull);
    await alex.sync.syncNow();
    expect(alex.txns.map((t) => t.note).toSet(), {'on a1', 'on a2', 'a2 to a1', 'Anna'});
    expect(alex.accounts.first.name, a1.name);
    expect(alex.categoriesOf(TxType.expense).first.name, cat.name);
    expect(alex.sync.ledger!.members.single.access, Access('edit', [a1.id]));

    // The owner makes her view-only for all accounts: her device takes the data anew.
    await alex.sync.setMemberAccess(anna.sync.session!.userId, const Access('view'));
    await anna.sync.syncNow();
    expect(anna.readOnly, isTrue);
    expect(anna.canAddTxn, isFalse);
    expect(anna.accounts.length, alex.accounts.length);
    expect(anna.txns.length, alex.txns.length);
    expect(anna.goals.length, 1);
    await anna.saveTxn(Txn(type: TxType.expense, amount: 1, accountId: a1.id, date: DateTime(2026, 12, 3), note: 'view'));
    expect(anna.txns.any((t) => t.note == 'view'), isFalse);

    // Narrowed again: the rows she no longer may see leave her device.
    await alex.sync.setMemberAccess(anna.sync.session!.userId, Access('view', [a2.id]));
    await anna.sync.syncNow();
    expect(anna.accounts.map((a) => a.id), [a2.id]);
    expect(anna.txns.map((t) => t.note).toSet(), {'on a2', 'a2 to a1'});
    expect(anna.goals, isEmpty);

    // Full rights: she changes everything.
    await alex.sync.setMemberAccess(anna.sync.session!.userId, const Access('edit'));
    await anna.sync.syncNow();
    expect(anna.canEditSetup, isTrue);
    await tick();
    await anna.saveAccount(anna.accounts.first.copyWith(name: 'Shared'));
    await anna.sync.syncNow();
    await alex.sync.syncNow();
    expect(alex.accounts.first.name, 'Shared');
    expect(anna.sync.lastError, isNull);
  });

  test('a server without access rights keeps full shared editing', () async {
    final server = FakeSupabase()..rights = false;
    final alex = await device(server);
    await alex.sync.signUp('alex@example.com', 'secret1');
    expect(alex.sync.ledger!.hasRights, isFalse);
    final anna = await device(server);
    await anna.sync.signUp('anna@example.com', 'secret2');
    await anna.sync.joinLedger(await alex.sync.createInvite(access: const Access('view')));
    expect(anna.canEditSetup, isTrue);
    await alex.sync.syncNow();
    expect(alex.sync.ledger!.members.single.access, const Access('edit'));
  });

  test('a computer connects with a code from the phone, and is disconnected', () async {
    final server = FakeSupabase();
    final phone = await device(server);
    final acc = phone.accounts.first;
    await phone.saveTxn(Txn(type: TxType.expense, amount: 1250, accountId: acc.id, date: DateTime(2026, 12, 1), note: 'Хліб'));
    expect(await phone.sync.signUp('alex@example.com', 'secret1'), isTrue);

    // A wrong code: nothing stays signed in, the unused anonymous user is gone.
    final pc = await device(server);
    expect(await pc.sync.linkDevice('nope'), 'invalid');
    expect(pc.sync.signedIn, isFalse);
    expect(server.users.keys.where((k) => k.startsWith('#')), isEmpty);

    // The right code (typed in lower case, with a space) brings the data.
    final code = await phone.sync.createDeviceCode();
    expect(await pc.sync.linkDevice(' ${code.toLowerCase().substring(0, 3)} ${code.toLowerCase().substring(3)}'), isNull);
    expect(pc.sync.signedIn && pc.sync.device, isTrue);
    expect(pc.txns.map((t) => t.note), ['Хліб']);
    expect(pc.access.role, 'edit');
    // Used once.
    final other = await device(server);
    expect(await other.sync.linkDevice(code), 'invalid');

    // The phone sees the computer, not as a person.
    await phone.sync.refreshLedger();
    expect(phone.sync.ledger!.devices.length, 1);
    expect(phone.sync.ledger!.people, isEmpty);

    // Changes keep coming to the computer.
    await phone.saveTxn(Txn(type: TxType.expense, amount: 500, accountId: acc.id, date: DateTime(2026, 12, 3), note: 'Кава'));
    await phone.sync.syncNow();
    await pc.sync.syncNow();
    expect(pc.txns.map((t) => t.note).toSet(), {'Хліб', 'Кава'});

    // Disconnected on the phone: the computer empties itself.
    await phone.sync.removeDevice(phone.sync.ledger!.devices.single.id);
    await pc.sync.syncNow();
    expect(pc.txns, isEmpty);
    expect(phone.txns.length, 2, reason: 'the data stays with its owner');
  });

  test('connecting a computer: refused cases, and signing out there', () async {
    final server = FakeSupabase();
    final phone = await device(server);
    expect(await phone.sync.signUp('alex@example.com', 'secret1'), isTrue);
    await phone.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: phone.accounts.first.id, date: DateTime(2026, 12, 1), note: 'Сік'));
    await phone.sync.syncNow();

    // A browser with its own records keeps them: no code replaces them.
    final busy = await device(server);
    await busy.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: busy.accounts.first.id, date: DateTime(2026, 12, 1), note: 'Своє'));
    expect(await busy.sync.linkDevice(await phone.sync.createDeviceCode()), 'has_data');
    expect(busy.txns.map((t) => t.note), ['Своє']);

    // A signed-in browser does not take codes.
    expect(await phone.sync.linkDevice('X'), 'signed_in');

    // The server does not allow anonymous sign-ins yet.
    server.anonymous = false;
    final pc = await device(server);
    expect(await pc.sync.linkDevice(await phone.sync.createDeviceCode()), 'disabled');
    server.anonymous = true;

    // «Відключити цей компʼютер» on the computer: its data and its user go.
    expect(await pc.sync.linkDevice(await phone.sync.createDeviceCode()), isNull);
    expect(pc.txns.map((t) => t.note), ['Сік']);
    await pc.sync.signOut();
    expect(pc.sync.signedIn || pc.sync.device, isFalse);
    expect(pc.txns, isEmpty);
    expect(server.users.keys.where((k) => k.startsWith('#')), isEmpty);
    expect(server.devices, isEmpty);
  });

  test('the iPhone app: e-mail links lead to the app and sign it in', () async {
    final server = FakeSupabase();
    final phone = await device(server);
    await phone.sync.signUp('link@example.com', 'secret1');
    expect(server.lastRedirect, 'pfinance://auth', reason: 'the letter opens the app, not the site');
    await phone.sync.signOut();
    expect(phone.sync.signedIn, isFalse);

    expect(authLinkFragment('pfinance://auth'), '');
    expect(authLinkFragment('/'), '');
    expect(authLinkFragment('pfinance://auth#error=access_denied&error_code=otp_expired'), contains('otp_expired'));

    // The password letter: its link opens the app with a session inside.
    final u = server.users['link@example.com']!;
    final link = 'pfinance://auth#access_token=${server._token(u.id, 'link@example.com')}&refresh_token=r-${u.id}&expires_in=3600&type=recovery';
    expect(await phone.sync.takeLink(authLinkFragment(link)), isTrue);
    expect(phone.sync.signedIn, isTrue);
    expect(phone.sync.needsNewPassword, isTrue, reason: 'the app asks for the new password');
  });
}
