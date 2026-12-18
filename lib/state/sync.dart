// Optional cloud sync. Off until the user signs in; the app always works on
// its local data and exchanges changes with the server in the background:
// pull what other devices sent, then push what changed here. The newer
// change of a record wins (see Repository.applyRemote and the server trigger).
import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:async';

import 'package:flutter/widgets.dart';

import '../data/repository.dart';
import '../data/sync_api.dart';
import '../l10n/l10n.dart';
import 'app_store.dart';

/// Where the links of sign-up and password e-mails lead: the iPhone app
/// opens them itself (the «pfinance» address in ios/Runner/Info.plist), the
/// site keeps the project's Site URL.
const authRedirect = kIsWeb ? null : 'pfinance://auth';

/// The session part of such a link ("access_token=…&type=…" or an error),
/// from the address the app was opened with; '' for any other address.
String authLinkFragment(String location) {
  final i = location.indexOf('#');
  if (i < 0) return '';
  final f = location.substring(i + 1);
  return f.contains('access_token=') || f.contains('error') ? f : '';
}

class Syncer {
  Syncer(this.store, {SyncApi? api}) : api = api ?? SyncApi();

  final AppStore store;
  SyncApi api;
  Repository get repo => store.repo;

  SyncSession? session;
  DateTime? lastSync;
  String? lastError;
  bool busy = false;

  /// Who shares this data (null before the first exchange, or when the
  /// server has no shared accounting).
  LedgerInfo? ledger;

  /// Whether this user works in someone else's data.
  bool get isMember => ledger != null && session != null && ledger!.ledger != session!.userId;

  /// Signed in through a password-reset link: ask for a new password.
  bool needsNewPassword = false;

  bool get signedIn => session != null;

  /// This browser is a computer connected with a code from the phone
  /// («Більше → Дашборд»): it has no account of its own.
  bool device = false;

  Timer? _debounce;
  Timer? _timer;
  AppLifecycleListener? _life;
  bool _again = false;
  bool _started = false;

  /// Reads the saved session. With [background] it also syncs on start,
  /// every few minutes, when the app comes back, and after local changes.
  Future<void> init({bool background = true}) async {
    session = SyncSession.fromJson(await repo.getMeta('session'));
    device = session != null && await repo.getMeta('device') == true;
    final last = await repo.getMeta('lastSync');
    lastSync = last is int ? DateTime.fromMillisecondsSinceEpoch(last) : null;
    repo.onLocalChange = _changed;
    if (!background || _started) return;
    _started = true;
    _timer = Timer.periodic(const Duration(minutes: 3), (_) => unawaited(syncNow()));
    try {
      _life = AppLifecycleListener(onResume: () => unawaited(syncNow()));
    } catch (_) {
      // No widgets binding (plain tests).
    }
    if (signedIn) unawaited(syncNow());
  }

  void dispose() {
    _debounce?.cancel();
    _timer?.cancel();
    _life?.dispose();
  }

  void _changed() {
    if (!signedIn || !_started) return;
    _debounce?.cancel();
    _debounce = Timer(const Duration(seconds: 2), () => unawaited(syncNow()));
  }

  void _notify() => store.syncChanged();

  // ---- Account ---------------------------------------------------------------

  Future<void> _setSession(SyncSession? s) async {
    session = s;
    await repo.setMeta('session', s?.toJson());
  }

  Future<void> signIn(String email, String password) async {
    await _setSession(await api.signIn(email.trim(), password));
    await _newAccount(); // a full exchange on the first sync
    _notify();
    await syncNow();
  }

  /// Creates the account. Returns false when the e-mail must be confirmed
  /// first (the link in the letter opens the app signed in).
  Future<bool> signUp(String email, String password) async {
    final s = await api.signUp(email.trim(), password, redirect: authRedirect);
    if (s == null) return false;
    await _setSession(s);
    await _newAccount();
    _notify();
    await syncNow();
    return true;
  }

  /// Signs out on this device. Its data stays here, except on a connected
  /// computer: there it disconnects and the data goes.
  Future<void> signOut() async {
    final s = session;
    final wasDevice = device;
    if (wasDevice) {
      try {
        await _fresh();
        await api.deleteAccount(session!.accessToken); // its anonymous user
      } catch (_) {}
      await _dropDeviceData();
    }
    await _setSession(null);
    await _newAccount();
    lastError = null;
    _notify();
    if (s != null && !wasDevice) {
      try {
        await api.signOut(s.accessToken);
      } catch (_) {}
    }
  }

  Future<void> _dropDeviceData() async {
    device = false;
    await repo.setMeta('device', null);
    await repo.wipeForSync();
    await store.reloadData();
  }

  // ---- Computers connected with a code («Більше → Дашборд») ------------------

  /// A code that connects a computer (10 minutes, used once); a new one
  /// replaces the previous.
  Future<String> createDeviceCode() async {
    await _fresh();
    return api.createDeviceCode(session!.accessToken);
  }

  Future<void> cancelDeviceCode() async {
    await _fresh();
    await api.cancelDeviceCode(session!.accessToken);
  }

  /// Reads who shares the data now (to see a computer connect).
  Future<void> refreshLedger() async {
    if (!signedIn) return;
    try {
      await _fresh();
      ledger = await api.ledger(session!.accessToken);
      _notify();
    } catch (_) {}
  }

  /// Disconnects a computer: it can no longer read the data and empties itself.
  Future<void> removeDevice(String userId) async {
    await _fresh();
    await api.removeDevice(session!.accessToken, userId);
    await _syncSettled();
  }

  /// Connects this browser with [code] from the phone and takes the data.
  /// Returns null when connected, otherwise why not: 'signed_in',
  /// 'has_data', 'invalid', 'disabled', 'network' or 'error'.
  Future<String?> linkDevice(String code) async {
    if (signedIn) return 'signed_in';
    // Records kept only in this browser would be replaced.
    if (await repo.hasOwnRecords()) return 'has_data';
    try {
      await _setSession(await api.signInAnonymously());
      await _newAccount();
      device = true;
      await repo.setMeta('device', true);
      await api.joinLedger(session!.accessToken, code.replaceAll(RegExp(r'\s'), '').toUpperCase());
    } on SyncException catch (e) {
      final s = session;
      if (s != null) {
        try {
          await api.deleteAccount(s.accessToken); // the unused anonymous user
        } catch (_) {}
      }
      device = false;
      await repo.setMeta('device', null);
      await _setSession(null);
      await _newAccount();
      if (e.message == 'invite_invalid' || e.message == 'invite_own') return 'invalid';
      if (e.code.contains('anonymous') || e.message.toLowerCase().contains('anonymous')) return 'disabled';
      if (e.status == 0) return 'network';
      return 'error';
    }
    _notify();
    await syncNow();
    return null;
  }

  /// Deletes the account and everything on the server; this device keeps
  /// its data.
  Future<void> deleteAccount() async {
    await _fresh();
    await api.deleteAccount(session!.accessToken);
    await _setSession(null);
    await _newAccount();
    lastError = null;
    _notify();
  }

  Future<void> _newAccount() async {
    await repo.setMeta('cursor', null);
    await repo.setMeta('ledger', null);
    await repo.setMeta('access', null);
    ledger = null;
    store.setAccess(Access.owner);
  }

  Future<void> recover(String email) => api.recover(email.trim(), redirect: authRedirect);

  // ---- Shared accounting ------------------------------------------------------

  /// Waits for a running exchange, then runs one.
  Future<void> _syncSettled() async {
    while (busy) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
    }
    await syncNow();
  }

  /// A code for someone to join this data (valid one day, used once),
  /// giving [access] when the server has access rights.
  Future<String> createInvite({Access? access}) async {
    await _fresh();
    final rights = access != null && (ledger?.hasRights ?? false);
    return api.createInvite(session!.accessToken, role: rights ? access.role : null, accounts: rights ? access.accounts : null);
  }

  /// The owner changes what [userId] may do.
  Future<void> setMemberAccess(String userId, Access access) async {
    await _fresh();
    await api.setMemberAccess(session!.accessToken, userId, access);
    await _syncSettled();
  }

  /// Joins the data of [code]'s owner: this device's changes go to the own
  /// data first, then the device takes the shared data.
  Future<void> joinLedger(String code) async {
    await _syncSettled();
    await _fresh();
    await api.joinLedger(session!.accessToken, code.trim().toUpperCase());
    await _syncSettled();
  }

  /// Back to the own data (it is still on the server as it was).
  Future<void> leaveLedger() async {
    await _syncSettled();
    await _fresh();
    await api.leaveLedger(session!.accessToken);
    await _syncSettled();
  }

  Future<void> removeMember(String userId) async {
    await _fresh();
    await api.removeMember(session!.accessToken, userId);
    await _syncSettled();
  }

  Future<void> setPassword(String password) async {
    await _fresh();
    await api.setPassword(session!.accessToken, password);
    needsNewPassword = false;
    _notify();
  }

  /// The values of a link from a Supabase e-mail (sign-up confirmation or
  /// password reset), e.g. "access_token=…&refresh_token=…&type=signup".
  /// Returns true when it held a session.
  Future<bool> takeLink(String fragment) async {
    if (!fragment.contains('access_token=') && !fragment.contains('error')) return false;
    final q = Uri.splitQueryString(fragment.startsWith('/') ? fragment.substring(1) : fragment);
    if (q['error'] != null || q['error_code'] != null) {
      lastError = q['error_code'] == 'otp_expired' ? tr('Посилання застаріло. Увійди або попроси нове.') : (q['error_description'] ?? q['error']);
      _notify();
      return false;
    }
    final s = SyncSession.fromTokens(q);
    if (s == null) return false;
    await _setSession(s);
    await _newAccount();
    needsNewPassword = q['type'] == 'recovery';
    _notify();
    unawaited(syncNow());
    return true;
  }

  /// A readable message for a failed request.
  static String message(Object e) {
    if (e is! SyncException) return '$e';
    if (e.status == 0) return tr('Немає звʼязку з сервером. Перевір інтернет.');
    return switch (e.code) {
      'invalid_credentials' || 'invalid_grant' => tr('Невірний email або пароль.'),
      'email_not_confirmed' => tr('Спершу підтверди email: відкрий посилання з листа.'),
      'user_already_exists' || 'email_exists' => tr('Такий акаунт уже є. Увійди.'),
      'weak_password' => tr('Пароль надто простий: щонайменше 6 символів.'),
      'validation_failed' || 'email_address_invalid' => tr('Перевір email.'),
      'over_email_send_rate_limit' || 'over_request_rate_limit' => tr('Забагато спроб. Спробуй за кілька хвилин.'),
      _ when e.message == 'invite_invalid' => tr('Код не підходить або вже не діє. Попроси новий.'),
      _ when e.message == 'invite_own' => tr('Це твій власний код. Його вводить інша людина.'),
      _ when e.message == 'has_members' => tr('До твоїх даних уже приєдналися інші. Щоб приєднатися до чужих, спершу прибери їх.'),
      _ when e.message == 'not_owner' => tr('Запрошувати може лише власник спільних даних.'),
      _ => e.message.isEmpty ? e.code : e.message,
    };
  }

  // ---- Exchange ----------------------------------------------------------------

  Future<void> _fresh({bool force = false}) async {
    final s = session;
    if (s == null) throw SyncException(401, 'signed_out', '');
    if (!force && !s.expiring) return;
    try {
      await _setSession(await api.refresh(s.refreshToken));
    } on SyncException catch (e) {
      if (e.status >= 400 && e.status < 500) {
        // The sign-in has ended (password changed, account deleted…). A
        // disconnected computer drops the data it was shown.
        if (device) await _dropDeviceData();
        await _setSession(null);
        await _newAccount();
        lastError = tr('Увійди знову.');
      }
      rethrow;
    }
  }

  /// One exchange with the server. Returns whether it went through.
  Future<bool> syncNow() async {
    if (!signedIn) return false;
    if (busy) {
      _again = true;
      return false;
    }
    busy = true;
    _notify();
    var ok = false;
    try {
      await _exchange();
      ok = true;
      lastError = null;
      lastSync = DateTime.now();
      await repo.setMeta('lastSync', lastSync!.millisecondsSinceEpoch);
    } on SyncException catch (e) {
      if (e.status == 401 && session != null) {
        // The token ran out early: refresh once and try again.
        try {
          await _fresh(force: true);
          await _exchange();
          ok = true;
          lastError = null;
          lastSync = DateTime.now();
          await repo.setMeta('lastSync', lastSync!.millisecondsSinceEpoch);
        } catch (e2) {
          lastError ??= message(e2);
        }
      } else {
        lastError = lastError == tr('Увійди знову.') ? lastError : message(e);
      }
    } catch (e) {
      lastError = message(e);
    } finally {
      busy = false;
      _notify();
    }
    if (_again) {
      _again = false;
      unawaited(syncNow());
    }
    return ok;
  }

  Future<void> _exchange() async {
    await _fresh();
    final s = session!;
    var changed = false;
    // Whose data: the own, or the shared data the user joined.
    final info = await api.ledger(s.accessToken);
    ledger = info;
    final ledgerId = info?.ledger ?? s.userId;
    // What this user may do there (003_permissions.sql).
    final access = info == null || ledgerId == s.userId ? Access.owner : info.access;
    final was = await repo.getMeta('ledger') as String?;
    final wasAccess = await repo.getMeta('access');
    final accessChanged = wasAccess != null && Access.fromJson(wasAccess) != access;
    store.setAccess(access);
    await repo.setMeta('access', access.toJson());
    var cursor = await repo.getMeta('cursor') as String?;
    if ((was != null && was != ledgerId) || accessChanged || (cursor == null && !access.full) || (!access.full && await repo.getMeta('replace') == true)) {
      // Joined, left, was removed or got other rights: this device takes the
      // data as the server gives it now (its unsent changes belonged to the
      // data it worked in before). A member with limited rights always
      // takes the shared data as it is.
      await repo.wipeForSync();
      await repo.setMeta('cursor', null);
      await repo.setMeta('replace', null);
      cursor = null;
      changed = true;
    } else if (cursor == null) {
      // First exchange on this device for this account.
      if (await api.hasAny(s.accessToken) && !await repo.hasOwnRecords()) {
        await repo.wipeForSync(); // a fresh device: take the account's data
        changed = true;
      } else {
        await repo.markAllDirty(); // merge: the newer version of each record wins
      }
      await repo.setMeta('replace', null);
    } else if (await repo.getMeta('replace') == true) {
      // A restored backup or a full reset: the server copy becomes this one.
      final local = await repo.markAllDirty(now: true);
      final remote = await api.keys(s.accessToken);
      await repo.markGone(remote.difference(local));
      await repo.setMeta('replace', null);
    }

    // Pull: everything since a minute before the last cursor (rows written
    // by slow transactions can carry a slightly earlier time).
    String? since;
    if (cursor != null) {
      since = DateTime.parse(cursor).toUtc().subtract(const Duration(minutes: 1)).toIso8601String();
    }
    var newest = cursor;
    for (var offset = 0; ; offset += 1000) {
      final rows = await api.pull(s.accessToken, since: since, offset: offset);
      if (rows.isEmpty) break;
      if (await repo.applyRemote(rows)) changed = true;
      newest = rows.last.serverAt ?? newest;
      if (rows.length < 1000) break;
    }
    // Push only what these rights allow; the rest stays on this device.
    final all = await repo.pending();
    final out = [for (final r in all) if (access.canWrite(r)) r];
    if (out.length < all.length) await repo.clearDirty([for (final r in all) if (!access.canWrite(r)) r]);
    for (var i = 0; i < out.length; i += 500) {
      final part = out.sublist(i, i + 500 > out.length ? out.length : i + 500);
      await api.push(s.accessToken, ledgerId, part);
      await repo.clearDirty(part);
    }
    // Chosen accounts: what is no longer shared (a record moved to another
    // account) does not come as a change, so drop what the server no
    // longer gives. After the push, so this device's new records stay.
    if (access.limited && await repo.dropMissing(await api.keys(s.accessToken))) changed = true;
    await repo.setMeta('ledger', ledgerId);
    await repo.setMeta('cursor', newest ?? DateTime.utc(1970).toIso8601String());
    if (changed) await store.reloadData();
  }
}
