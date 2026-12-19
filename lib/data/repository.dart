import 'package:sembast/sembast.dart';

import 'db_factory_io.dart' if (dart.library.js_interop) 'db_factory_web.dart';
import 'models.dart';
import 'sync_api.dart';

/// Local persistence. All records live in sembast stores keyed by id.
/// Deletions are soft (tombstones) so a future sync can propagate them.
class Repository {
  Repository(this.db);

  final Database db;

  static Future<Repository> open() async => Repository(await openAppDatabase('money_app.db'));

  final accounts = stringMapStoreFactory.store('accounts');
  final categories = stringMapStoreFactory.store('categories');
  final txns = stringMapStoreFactory.store('transactions');
  final budgets = stringMapStoreFactory.store('budgets');
  final settings = StoreRef<String, Object?>('settings');

  // ---- Sync bookkeeping (never in backups) --------------------------------
  // Keys are "kind/id": "txn/<id>", "setting/prefs", …
  /// Session, pull cursor and flags.
  final syncMeta = StoreRef<String, Object?>('sync');

  /// When each record last changed (ms), here or on the device it came from.
  final stamps = StoreRef<String, int>('sync_stamps');

  /// Records changed on this device and not yet sent, with their stamp.
  final dirty = StoreRef<String, int>('sync_dirty');

  /// Settings that travel between devices; rate caches and flags stay local.
  static const syncedSettings = {'prefs', 'repeats', 'goals', 'templates'};

  /// Preferences that belong to one device: its PIN lock, backup and
  /// install hints, rate timestamp and home-screen icon.
  static const localPrefs = {'pin', 'biometrics', 'lockAfter', 'reminder', 'reminderMinutes', 'reminderOnlyEmpty', 'lastBackup', 'autoBackup', 'lastAutoBackupDay', 'installHintHidden', 'ratesUpdated', 'appIcon'};

  /// Called after a local change that should be sent (set by the syncer).
  void Function()? onLocalChange;

  StoreRef<String, Map<String, Object?>>? _storeOf(String kind) => switch (kind) {
    'account' => accounts,
    'category' => categories,
    'txn' => txns,
    'budget' => budgets,
    _ => null,
  };

  static String kindOf(Entity e) => switch (e) {
    Account() => 'account',
    Category() => 'category',
    Txn() => 'txn',
    Budget() => 'budget',
    _ => throw ArgumentError('Unknown entity ${e.runtimeType}'),
  };

  /// Marks [key] as changed here now: a stamp newer than any it had.
  Future<void> _touch(DatabaseClient c, String key) async {
    final old = await stamps.record(key).get(c) ?? 0;
    final now = DateTime.now().millisecondsSinceEpoch;
    final at = now > old ? now : old + 1;
    await stamps.record(key).put(c, at);
    await dirty.record(key).put(c, at);
  }

  Future<List<T>> _all<T>(StoreRef<String, Map<String, Object?>> store, T Function(Map<String, Object?>) parse) async {
    final recs = await store.find(db);
    return recs.map((r) => parse(r.value)).toList();
  }

  Future<List<Account>> loadAccounts() => _all(accounts, Account.fromJson);
  Future<List<Category>> loadCategories() => _all(categories, Category.fromJson);
  Future<List<Txn>> loadTxns() => _all(txns, Txn.fromJson);
  Future<List<Budget>> loadBudgets() => _all(budgets, Budget.fromJson);

  Future<void> put(Entity e) async {
    final kind = kindOf(e);
    await db.transaction((t) async {
      await _storeOf(kind)!.record(e.id).put(t, e.toJson());
      await _touch(t, '$kind/${e.id}');
    });
    onLocalChange?.call();
  }

  /// Saves many records in one transaction and asks for one sync: a reset
  /// of thousands of records is a few batch writes instead of thousands of
  /// single ones (in the browser each single write costs about a millisecond).
  Future<void> putAll(Iterable<Entity> list) async {
    if (list.isEmpty) return;
    final byKind = <String, List<Entity>>{};
    for (final e in list) {
      byKind.putIfAbsent(kindOf(e), () => []).add(e);
    }
    final now = DateTime.now().millisecondsSinceEpoch;
    await db.transaction((t) async {
      for (final MapEntry(key: kind, value: es) in byKind.entries) {
        await _storeOf(kind)!.records([for (final e in es) e.id]).put(t, [for (final e in es) e.toJson()]);
        // As _touch: a stamp newer than any each record had.
        final keys = [for (final e in es) '$kind/${e.id}'];
        final old = await stamps.records(keys).get(t);
        final at = [for (final o in old) o == null || now > o ? now : o + 1];
        await stamps.records(keys).put(t, at);
        await dirty.records(keys).put(t, at);
      }
    });
    onLocalChange?.call();
  }

  Future<Object?> getSetting(String key) => settings.record(key).get(db);
  Future<void> setSetting(String key, Object? value) async {
    if (!syncedSettings.contains(key)) {
      await settings.record(key).put(db, value);
      return;
    }
    await db.transaction((t) async {
      await settings.record(key).put(t, value);
      await _touch(t, 'setting/$key');
    });
    onLocalChange?.call();
  }

  // ---- Sync ------------------------------------------------------------------

  Future<Object?> getMeta(String key) => syncMeta.record(key).get(db);
  Future<void> setMeta(String key, Object? value) async {
    if (value == null) {
      await syncMeta.record(key).delete(db);
    } else {
      await syncMeta.record(key).put(db, value);
    }
  }

  /// Whether this device has records of its own (not only starter accounts).
  Future<bool> hasOwnRecords() async {
    for (final r in await txns.find(db)) {
      if (r.value['deleted'] != true) return true;
    }
    return false;
  }

  /// Every record and synced setting here, by key.
  Future<Set<String>> localKeys() async => {
    for (final kind in ['account', 'category', 'txn', 'budget'])
      for (final k in await _storeOf(kind)!.findKeys(db)) '$kind/$k',
    for (final k in await settings.findKeys(db))
      if (syncedSettings.contains(k)) 'setting/$k',
  };

  /// Queues everything for sending. With [now] each gets a fresh stamp so it
  /// replaces what the server has (a restored backup); otherwise records keep
  /// their stamps (0 when never synced) and newer server versions win.
  Future<Set<String>> markAllDirty({bool now = false}) async {
    final keys = await localKeys();
    await db.transaction((t) async {
      for (final k in keys) {
        if (now) {
          await _touch(t, k);
        } else {
          await dirty.record(k).put(t, await stamps.record(k).get(t) ?? 0);
        }
      }
    });
    return keys;
  }

  /// Queues [keys] (records this device no longer has) as deletions.
  Future<void> markGone(Iterable<String> keys) => db.transaction((t) async {
    for (final k in keys) {
      await _touch(t, k);
    }
  });

  /// A fresh device joining an account that has data: drop its starter
  /// accounts and settings so the account's data comes in clean.
  Future<void> wipeForSync() => db.transaction((t) async {
    for (final s in [accounts, categories, txns, budgets]) {
      await s.delete(t);
    }
    for (final k in syncedSettings) {
      if (k != 'prefs') await settings.record(k).delete(t);
    }
    await stamps.delete(t);
    await dirty.delete(t);
  });

  /// Drops the records and synced settings that are not in [keep] (the keys
  /// the server still gives this user), without sending anything: a member
  /// with chosen accounts loses what is no longer shared with them.
  /// Returns whether anything was dropped.
  Future<bool> dropMissing(Set<String> keep) async {
    var changed = false;
    await db.transaction((t) async {
      for (final kind in ['account', 'category', 'txn', 'budget']) {
        final store = _storeOf(kind)!;
        for (final id in await store.findKeys(t)) {
          final key = '$kind/$id';
          if (keep.contains(key) || await dirty.record(key).get(t) != null) continue;
          await store.record(id).delete(t);
          await stamps.record(key).delete(t);
          await dirty.record(key).delete(t);
          changed = true;
        }
      }
      for (final id in syncedSettings) {
        final key = 'setting/$id';
        if (id == 'prefs' || keep.contains(key) || await settings.record(id).get(t) == null) continue;
        await settings.record(id).delete(t);
        await stamps.record(key).delete(t);
        await dirty.record(key).delete(t);
        changed = true;
      }
    });
    return changed;
  }

  /// Rows waiting to be sent, with the stamps they were queued with.
  Future<List<RemoteItem>> pending() async {
    final out = <RemoteItem>[];
    for (final r in await dirty.find(db)) {
      final i = r.key.indexOf('/');
      final kind = r.key.substring(0, i);
      final id = r.key.substring(i + 1);
      final store = _storeOf(kind);
      Map<String, Object?>? data;
      if (store != null) {
        data = await store.record(id).get(db);
      } else if (kind == 'setting') {
        final v = await settings.record(id).get(db);
        if (v != null) {
          data = {'v': id == 'prefs' && v is Map ? {for (final e in v.entries) if (!localPrefs.contains(e.key)) e.key as String: e.value} : v};
        }
      }
      out.add(
        RemoteItem(
          kind: kind,
          id: id,
          data: data == null ? const {} : _plain(data) as Map<String, Object?>,
          updatedAt: r.value,
          deleted: data == null || (store != null && data['deleted'] == true),
        ),
      );
    }
    return out;
  }

  /// Forgets that [sent] still has to be sent, unless it changed again since.
  Future<void> clearDirty(List<RemoteItem> sent) => db.transaction((t) async {
    for (final r in sent) {
      if (await dirty.record(r.key).get(t) == r.updatedAt) await dirty.record(r.key).delete(t);
    }
  });

  /// Takes the server's rows where they are newer than the local versions.
  /// Returns whether anything here changed.
  Future<bool> applyRemote(List<RemoteItem> rows) async {
    var changed = false;
    await db.transaction((t) async {
      for (final r in rows) {
        final mine = await stamps.record(r.key).get(t);
        if (mine != null && r.updatedAt <= mine) {
          // Ours is newer: make sure it goes out. Equal: it is our own echo.
          if (r.updatedAt < mine && await dirty.record(r.key).get(t) == null) await dirty.record(r.key).put(t, mine);
          continue;
        }
        final store = _storeOf(r.kind);
        if (store != null) {
          if (r.data.isEmpty) {
            await store.record(r.id).delete(t);
          } else {
            await store.record(r.id).put(t, r.data);
          }
        } else if (r.kind == 'setting' && syncedSettings.contains(r.id)) {
          if (r.deleted || !r.data.containsKey('v')) {
            await settings.record(r.id).delete(t);
          } else {
            var v = r.data['v'];
            if (r.id == 'prefs' && v is Map) {
              final local = await settings.record('prefs').get(t);
              v = {
                ...Map<String, Object?>.from(v),
                if (local is Map)
                  for (final k in localPrefs) k: local[k],
              };
            }
            await settings.record(r.id).put(t, v);
          }
        } else {
          continue;
        }
        await stamps.record(r.key).put(t, r.updatedAt);
        await dirty.record(r.key).delete(t);
        changed = true;
      }
    });
    return changed;
  }

  /// Full snapshot for backup/export.
  Future<Map<String, Object?>> exportAll() async => {
    'format': 'money_app_backup',
    'version': 1,
    'exportedAt': DateTime.now().toIso8601String(),
    'accounts': (await accounts.find(db)).map((r) => r.value).toList(),
    'categories': (await categories.find(db)).map((r) => r.value).toList(),
    'transactions': (await txns.find(db)).map((r) => r.value).toList(),
    'budgets': (await budgets.find(db)).map((r) => r.value).toList(),
    'settings': {for (final r in await settings.find(db)) r.key: r.value},
  };

  /// Replaces all data with a backup snapshot.
  Future<void> importAll(Map<String, Object?> data) async {
    if (data['format'] != 'money_app_backup') {
      throw const FormatException('Not a backup file');
    }
    // Deep-copy into plain Dart maps and lists (jsonDecode on the web returns
    // lazily converted JS-backed maps for nested values).
    List<Map<String, Object?>> list(String k) => [for (final e in (data[k] as List? ?? const [])) _plain(e) as Map<String, Object?>];
    await db.transaction((t) async {
      for (final s in [accounts, categories, txns, budgets]) {
        await s.delete(t);
      }
      await settings.delete(t);
      for (final (store, key) in [(accounts, 'accounts'), (categories, 'categories'), (txns, 'transactions'), (budgets, 'budgets')]) {
        for (final j in list(key)) {
          await store.record(j['id'] as String).put(t, j);
        }
      }
      final s = data['settings'];
      if (s is Map) {
        for (final e in s.entries) {
          await settings.record(e.key as String).put(t, _plain(e.value));
        }
      }
      // The synced copy must become exactly this backup.
      await syncMeta.record('replace').put(t, true);
    });
    onLocalChange?.call();
  }

  Future<void> wipe() async {
    await db.transaction((t) async {
      for (final s in [accounts, categories, txns, budgets]) {
        await s.delete(t);
      }
      await settings.delete(t);
      await syncMeta.record('replace').put(t, true);
    });
    onLocalChange?.call();
  }
}

Object? _plain(Object? v) => switch (v) {
  Map() => <String, Object?>{for (final e in v.entries) e.key as String: _plain(e.value)},
  List() => [for (final e in v) _plain(e)],
  _ => v,
};
