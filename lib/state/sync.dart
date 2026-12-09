// Optional cloud sync. Off until the user signs in; the app always works on
// its local data and exchanges changes with the server in the background:
// pull what other devices sent, then push what changed here. The newer
// change of a record wins (see Repository.applyRemote and the server trigger).
import 'dart:async';

import 'package:flutter/widgets.dart';

import '../data/repository.dart';
import '../data/sync_api.dart';
import '../l10n/l10n.dart';
import 'app_store.dart';

class Syncer {
  Syncer(this.store, {SyncApi? api}) : api = api ?? SyncApi();

  final AppStore store;
  SyncApi api;
  Repository get repo => store.repo;

  SyncSession? session;
  DateTime? lastSync;
  String? lastError;
  bool busy = false;

  /// Signed in through a password-reset link: ask for a new password.
  bool needsNewPassword = false;

  bool get signedIn => session != null;

  Timer? _debounce;
  Timer? _timer;
  AppLifecycleListener? _life;
  bool _again = false;
  bool _started = false;

  /// Reads the saved session. With [background] it also syncs on start,
  /// every few minutes, when the app comes back, and after local changes.
  Future<void> init({bool background = true}) async {
    session = SyncSession.fromJson(await repo.getMeta('session'));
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
    await repo.setMeta('cursor', null); // a full exchange on the first sync
    _notify();
    await syncNow();
  }

  /// Creates the account. Returns false when the e-mail must be confirmed
  /// first (the link in the letter opens the app signed in).
  Future<bool> signUp(String email, String password) async {
    final s = await api.signUp(email.trim(), password);
    if (s == null) return false;
    await _setSession(s);
    await repo.setMeta('cursor', null);
    _notify();
    await syncNow();
    return true;
  }

  /// Signs out on this device. Its data stays here.
  Future<void> signOut() async {
    final s = session;
    await _setSession(null);
    await repo.setMeta('cursor', null);
    lastError = null;
    _notify();
    if (s != null) {
      try {
        await api.signOut(s.accessToken);
      } catch (_) {}
    }
  }

  /// Deletes the account and everything on the server; this device keeps
  /// its data.
  Future<void> deleteAccount() async {
    await _fresh();
    await api.deleteAccount(session!.accessToken);
    await _setSession(null);
    await repo.setMeta('cursor', null);
    lastError = null;
    _notify();
  }

  Future<void> recover(String email) => api.recover(email.trim());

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
    await repo.setMeta('cursor', null);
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
      _ => e.message.isEmpty ? e.code : e.message,
    };
  }

  // ---- Exchange ----------------------------------------------------------------

  Future<void> _fresh() async {
    final s = session;
    if (s == null) throw SyncException(401, 'signed_out', '');
    if (!s.expiring) return;
    try {
      await _setSession(await api.refresh(s.refreshToken));
    } on SyncException catch (e) {
      if (e.status >= 400 && e.status < 500) {
        // The sign-in has ended (password changed, account deleted…).
        await _setSession(null);
        await repo.setMeta('cursor', null);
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
          await _setSession(await api.refresh(session!.refreshToken));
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
    final cursor = await repo.getMeta('cursor') as String?;
    var changed = false;
    if (cursor == null) {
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

    // Push.
    final out = await repo.pending();
    for (var i = 0; i < out.length; i += 500) {
      final part = out.sublist(i, i + 500 > out.length ? out.length : i + 500);
      await api.push(s.accessToken, s.userId, part);
      await repo.clearDirty(part);
    }
    await repo.setMeta('cursor', newest ?? DateTime.utc(1970).toIso8601String());
    if (changed) await store.reloadData();
  }
}
