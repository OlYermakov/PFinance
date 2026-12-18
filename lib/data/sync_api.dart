// Talks to the Supabase project that keeps the synced copy of the data:
// sign-in (GoTrue, /auth/v1) and the `items` table (PostgREST, /rest/v1).
// The table and its access rules are in supabase/001_items.sql.
import 'dart:convert';

import 'package:http/http.dart' as http;

/// The PFinance Supabase project. The publishable key is public by design:
/// row-level security lets a signed-in user reach only their own rows.
const supabaseUrl = 'https://oxfozrvkyscuhmhtqaka.supabase.co';
const supabaseKey = 'sb_publishable_7AdGD_DrhsIjU4yyGBrVmg_TDXJ0UtB';

/// A signed-in user's tokens.
class SyncSession {
  SyncSession({required this.accessToken, required this.refreshToken, required this.expiresAt, required this.userId, required this.email});

  final String accessToken;
  final String refreshToken;
  final DateTime expiresAt;
  final String userId;
  final String email;

  bool get expiring => DateTime.now().isAfter(expiresAt.subtract(const Duration(minutes: 1)));

  Map<String, Object?> toJson() => {
    'access': accessToken,
    'refresh': refreshToken,
    'expires': expiresAt.millisecondsSinceEpoch,
    'user': userId,
    'email': email,
  };

  static SyncSession? fromJson(Object? j) {
    if (j is! Map || j['access'] is! String || j['refresh'] is! String) return null;
    return SyncSession(
      accessToken: j['access'] as String,
      refreshToken: j['refresh'] as String,
      expiresAt: DateTime.fromMillisecondsSinceEpoch((j['expires'] as num?)?.toInt() ?? 0),
      userId: j['user'] as String? ?? '',
      email: j['email'] as String? ?? '',
    );
  }

  /// From a GoTrue token answer, or from the values in the link of a
  /// confirmation e-mail (`#access_token=…&refresh_token=…&expires_in=…`).
  static SyncSession? fromTokens(Map<String, Object?> j) {
    final access = j['access_token'];
    final refresh = j['refresh_token'];
    if (access is! String || refresh is! String || access.isEmpty || refresh.isEmpty) return null;
    final claims = _jwtClaims(access);
    final user = j['user'];
    final expiresIn = int.tryParse('${j['expires_in'] ?? ''}');
    final expiresAt = int.tryParse('${j['expires_at'] ?? ''}');
    return SyncSession(
      accessToken: access,
      refreshToken: refresh,
      expiresAt: expiresAt != null ? DateTime.fromMillisecondsSinceEpoch(expiresAt * 1000) : DateTime.now().add(Duration(seconds: expiresIn ?? 3600)),
      userId: (user is Map ? user['id'] as String? : null) ?? claims['sub'] as String? ?? '',
      email: (user is Map ? user['email'] as String? : null) ?? claims['email'] as String? ?? '',
    );
  }
}

Map<String, Object?> _jwtClaims(String jwt) {
  try {
    final part = jwt.split('.')[1];
    return Map<String, Object?>.from(jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(part)))) as Map);
  } catch (_) {
    return const {};
  }
}

/// One row of the `items` table.
class RemoteItem {
  RemoteItem({required this.kind, required this.id, required this.data, required this.updatedAt, required this.deleted, this.serverAt});

  final String kind; // account, category, txn, budget, setting
  final String id;
  final Map<String, Object?> data;
  final int updatedAt; // when it changed on the device that wrote it (ms)
  final bool deleted;
  final String? serverAt; // when the server got it (the pull cursor)

  String get key => '$kind/$id';

  Map<String, Object?> toJson(String userId) => {'user_id': userId, 'kind': kind, 'id': id, 'data': data, 'updated_at': updatedAt, 'deleted': deleted};

  static RemoteItem fromJson(Map<String, Object?> j) => RemoteItem(
    kind: j['kind'] as String,
    id: j['id'] as String,
    data: j['data'] is Map ? Map<String, Object?>.from(j['data'] as Map) : const {},
    updatedAt: (j['updated_at'] as num).toInt(),
    deleted: j['deleted'] == true,
    serverAt: j['server_at'] as String?,
  );
}

/// What a user may do in a shared data set (supabase/003_permissions.sql).
/// [role] is 'owner' (their own data), 'edit' or 'view'; [accounts] are the
/// ids of the accounts a member gets, null for all. The server enforces it;
/// the app mirrors the same rules to show and send only what is allowed.
class Access {
  const Access(this.role, [this.accounts]);

  static const owner = Access('owner');

  final String role;
  final List<String>? accounts;

  bool get isOwner => role == 'owner';

  /// «Лише перегляд»: nothing can be changed.
  bool get readOnly => role == 'view';

  /// Only some accounts (and their records) are shared with this member.
  bool get limited => !isOwner && accounts != null;

  /// May change everything: accounts, categories, budgets, goals, settings.
  bool get full => isOwner || (role == 'edit' && accounts == null);

  bool canWriteTxn(String accountId, String? toAccountId) {
    if (isOwner) return true;
    if (role != 'edit') return false;
    final a = accounts;
    if (a == null) return true;
    return a.contains(accountId) && (toAccountId == null || toAccountId.isEmpty || a.contains(toAccountId));
  }

  /// Whether the server takes [r] from this user (item_writable in 003).
  bool canWrite(RemoteItem r) {
    if (r.kind == 'txn') {
      return canWriteTxn('${r.data['accountId'] ?? ''}', r.data['toAccountId'] as String?);
    }
    return full;
  }

  /// Changes when the rights change (then the device takes the data anew).
  String get signature => '$role|${accounts == null ? '*' : ([...accounts!]..sort()).join(',')}';

  Map<String, Object?> toJson() => {'role': role, 'accounts': accounts};

  static Access fromJson(Object? j) {
    if (j is! Map || j['role'] is! String) return owner;
    final a = j['accounts'];
    return Access(j['role'] as String, a is List ? [for (final x in a) '$x'] : null);
  }

  @override
  bool operator ==(Object other) => other is Access && other.signature == signature;

  @override
  int get hashCode => signature.hashCode;
}

/// A member of a shared data set and their rights. [device] marks a
/// computer connected with a code from «Більше → Дашборд» (004_devices.sql):
/// [addedBy] connected it, at [joined].
typedef LedgerMember = ({String id, String email, Access access, bool device, String? addedBy, DateTime? joined});

/// Who works in the signed-in user's data set (supabase/002_shared.sql):
/// the owner of the data and the members who joined it by invite code.
class LedgerInfo {
  LedgerInfo({required this.ledger, required this.ownerEmail, required this.members, this.access = Access.owner, this.hasRights = false, this.device = false});

  /// The owner's user id: the rows of this data set carry it.
  final String ledger;
  final String ownerEmail;
  final List<LedgerMember> members;

  /// The signed-in user's rights.
  final Access access;

  /// The server has access rights (003_permissions.sql was run).
  final bool hasRights;

  /// This user is a computer connected with a code (no account of its own).
  final bool device;

  /// The people in this data set (without connected computers).
  List<LedgerMember> get people => [
    for (final m in members)
      if (!m.device) m,
  ];

  /// The computers connected with a code.
  List<LedgerMember> get devices => [
    for (final m in members)
      if (m.device) m,
  ];

  static LedgerInfo? fromJson(Object? j) {
    if (j is! Map || j['ledger'] is! String) return null;
    final owner = j['owner'] is Map ? j['owner'] as Map : const {};
    final hasRights = j['role'] is String;
    return LedgerInfo(
      ledger: j['ledger'] as String,
      ownerEmail: owner['email'] as String? ?? '',
      members: [
        for (final m in j['members'] as List? ?? const [])
          if (m is Map && m['id'] is String)
            (
              id: m['id'] as String,
              email: m['email'] as String? ?? '',
              access: m['role'] is String ? Access.fromJson(m) : const Access('edit'),
              device: m['device'] == true,
              addedBy: m['added_by'] as String?,
              joined: DateTime.tryParse('${m['joined'] ?? ''}')?.toLocal(),
            ),
      ],
      // Before 003 a member could change everything.
      access: hasRights ? Access.fromJson(j) : const Access('edit'),
      hasRights: hasRights,
      device: j['device'] == true,
    );
  }
}

/// A failed request. [code] is GoTrue's error_code when there is one
/// (invalid_credentials, email_not_confirmed, user_already_exists, …);
/// status 0 means the server could not be reached.
class SyncException implements Exception {
  SyncException(this.status, this.code, this.message);
  final int status;
  final String code;
  final String message;

  @override
  String toString() => 'SyncException($status, $code, $message)';
}

class SyncApi {
  SyncApi({http.Client? client, this.url = supabaseUrl, this.key = supabaseKey}) : _http = client ?? http.Client();

  final http.Client _http;
  final String url;
  final String key;

  Map<String, String> _headers([String? token]) => {
    'apikey': key,
    'Content-Type': 'application/json',
    'Authorization': ?(token == null ? null : 'Bearer $token'),
  };

  Future<Object?> _send(String method, String path, {Map<String, String>? query, Object? body, String? token, Map<String, String>? extra}) async {
    final uri = Uri.parse('$url$path').replace(queryParameters: query);
    final req = http.Request(method, uri)..headers.addAll({..._headers(token), ...?extra});
    if (body != null) req.body = jsonEncode(body);
    final http.Response res;
    try {
      res = await http.Response.fromStream(await _http.send(req).timeout(const Duration(seconds: 30)));
    } catch (e) {
      throw SyncException(0, 'network', '$e');
    }
    Object? json;
    if (res.body.isNotEmpty) {
      try {
        json = jsonDecode(utf8.decode(res.bodyBytes));
      } catch (_) {
        json = null;
      }
    }
    if (res.statusCode >= 400) {
      final m = json is Map ? json : const {};
      throw SyncException(
        res.statusCode,
        '${m['error_code'] ?? m['code'] ?? m['error'] ?? res.statusCode}',
        '${m['msg'] ?? m['message'] ?? m['error_description'] ?? res.reasonPhrase ?? ''}',
      );
    }
    return json;
  }

  Future<SyncSession> signIn(String email, String password) async {
    final j = await _send('POST', '/auth/v1/token', query: {'grant_type': 'password'}, body: {'email': email, 'password': password});
    return SyncSession.fromTokens(Map<String, Object?>.from(j as Map)) ?? (throw SyncException(500, 'bad_answer', 'No session'));
  }

  /// A new account. Null when the server wants the e-mail confirmed first.
  /// [redirect] is where the link in the confirmation e-mail leads (it must
  /// be listed in the project's Redirect URLs, else the Site URL is used).
  Future<SyncSession?> signUp(String email, String password, {String? redirect}) async {
    final j = await _send('POST', '/auth/v1/signup', query: redirect == null ? null : {'redirect_to': redirect}, body: {'email': email, 'password': password});
    return j is Map ? SyncSession.fromTokens(Map<String, Object?>.from(j)) : null;
  }

  Future<SyncSession> refresh(String refreshToken) async {
    final j = await _send('POST', '/auth/v1/token', query: {'grant_type': 'refresh_token'}, body: {'refresh_token': refreshToken});
    return SyncSession.fromTokens(Map<String, Object?>.from(j as Map)) ?? (throw SyncException(401, 'bad_answer', 'No session'));
  }

  /// A user without e-mail or password, for a computer connected with a
  /// code (needs «Allow anonymous sign-ins» in the Supabase project).
  Future<SyncSession> signInAnonymously() async {
    final j = await _send('POST', '/auth/v1/signup', body: const {'data': {}});
    return SyncSession.fromTokens(Map<String, Object?>.from(j as Map)) ?? (throw SyncException(500, 'bad_answer', 'No session'));
  }

  Future<void> signOut(String token) => _send('POST', '/auth/v1/logout', token: token);

  /// Sends a link to set a new password.
  Future<void> recover(String email, {String? redirect}) =>
      _send('POST', '/auth/v1/recover', query: redirect == null ? null : {'redirect_to': redirect}, body: {'email': email});

  Future<void> setPassword(String token, String password) => _send('PUT', '/auth/v1/user', token: token, body: {'password': password});

  /// Deletes the user and, through the database cascade, all their rows.
  Future<void> deleteAccount(String token) => _send('POST', '/rest/v1/rpc/delete_my_account', token: token, body: const {});

  /// The data set the user works in; null when the server has no shared
  /// accounting yet (002_shared.sql not run): then it is the user's own.
  Future<LedgerInfo?> ledger(String token) async {
    try {
      return LedgerInfo.fromJson(await _send('POST', '/rest/v1/rpc/ledger_info', token: token, body: const {}));
    } on SyncException catch (e) {
      if (e.status == 404 || e.code == 'PGRST202') return null;
      rethrow;
    }
  }

  /// A one-day, one-use code that lets someone join this user's data.
  /// With [role] / [accounts] (003_permissions.sql) the code gives those
  /// rights; without them, full access.
  Future<String> createInvite(String token, {String? role, List<String>? accounts}) async => '${await _send('POST', '/rest/v1/rpc/create_invite', token: token, body: {
    'role': ?role,
    if (role != null) 'accounts': accounts,
  })}';

  /// The owner changes a member's rights.
  Future<void> setMemberAccess(String token, String userId, Access access) =>
      _send('POST', '/rest/v1/rpc/set_member_access', token: token, body: {'who': userId, 'role': access.role, 'accounts': access.accounts});

  /// A 10-minute, one-use code that connects a computer to this data.
  Future<String> createDeviceCode(String token) async => '${await _send('POST', '/rest/v1/rpc/create_device_code', token: token, body: const {})}';

  Future<void> cancelDeviceCode(String token) => _send('POST', '/rest/v1/rpc/cancel_device_code', token: token, body: const {});

  Future<void> removeDevice(String token, String userId) => _send('POST', '/rest/v1/rpc/remove_device', token: token, body: {'who': userId});

  Future<void> joinLedger(String token, String code) => _send('POST', '/rest/v1/rpc/join_ledger', token: token, body: {'invite': code});

  Future<void> leaveLedger(String token) => _send('POST', '/rest/v1/rpc/leave_ledger', token: token, body: const {});

  Future<void> removeMember(String token, String userId) => _send('POST', '/rest/v1/rpc/remove_member', token: token, body: {'who': userId});

  /// Rows that reached the server at or after [since] (all when null).
  Future<List<RemoteItem>> pull(String token, {String? since, int offset = 0, int limit = 1000}) async {
    final j = await _send(
      'GET',
      '/rest/v1/items',
      token: token,
      query: {
        'select': 'kind,id,data,updated_at,deleted,server_at',
        'server_at': ?(since == null ? null : 'gte.$since'),
        'order': 'server_at.asc,kind.asc,id.asc',
        'offset': '$offset',
        'limit': '$limit',
      },
    );
    return [for (final r in j as List) RemoteItem.fromJson(Map<String, Object?>.from(r as Map))];
  }

  /// Every row's kind/id key (to find what a restored backup no longer has).
  Future<Set<String>> keys(String token) async {
    final out = <String>{};
    for (var offset = 0; ; offset += 1000) {
      final j = await _send(
        'GET',
        '/rest/v1/items',
        token: token,
        query: {'select': 'kind,id', 'order': 'kind.asc,id.asc', 'offset': '$offset', 'limit': '1000'},
      );
      final rows = j as List;
      for (final r in rows) {
        out.add('${(r as Map)['kind']}/${r['id']}');
      }
      if (rows.length < 1000) return out;
    }
  }

  Future<bool> hasAny(String token) async {
    final j = await _send('GET', '/rest/v1/items', token: token, query: {'select': 'id', 'limit': '1'});
    return (j as List).isNotEmpty;
  }

  /// Inserts or updates rows. The server keeps a row's newer version when
  /// [RemoteItem.updatedAt] is older than what it has.
  Future<void> push(String token, String userId, List<RemoteItem> rows) => _send(
    'POST',
    '/rest/v1/items',
    token: token,
    query: {'on_conflict': 'user_id,kind,id'},
    extra: {'Prefer': 'resolution=merge-duplicates,return=minimal'},
    body: [for (final r in rows) r.toJson(userId)],
  );
}
