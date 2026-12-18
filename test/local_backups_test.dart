// Backup copies kept inside the app: save, list newest first, restore, delete.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/local_backups.dart';
import 'package:money_app/data/local_backups_io.dart' show backupsFolder;
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  autoBackupTests();
  test('copies on the device: save, list, restore, delete', () async {
    final dir = await Directory.systemTemp.createTemp('pf-backups');
    addTearDown(() => dir.delete(recursive: true));
    backupsFolder = () async => '${dir.path}/backups';

    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    final acc = store.accounts.first;
    await store.saveTxn(Txn(type: TxType.expense, amount: 1250, accountId: acc.id, date: DateTime(2026, 12, 1), note: 'кава'));

    expect(await listLocalBackups(), isEmpty);
    final first = DateTime(2026, 12, 16, 6, 11, 37), second = DateTime(2026, 12, 17, 17, 47, 16);
    expect(localBackupName(second), 'pfinance-backup-20261217_174716.json');
    final bytes = Uint8List.fromList(utf8.encode(await store.exportJson()));
    await saveLocalBackup(localBackupName(first), bytes, first);

    await store.saveTxn(Txn(type: TxType.expense, amount: 990, accountId: acc.id, date: DateTime(2026, 12, 2), note: 'чай'));
    await saveLocalBackup(localBackupName(second), Uint8List.fromList(utf8.encode(await store.exportJson())), second);

    final list = await listLocalBackups();
    expect(list.map((b) => b.name), [localBackupName(second), localBackupName(first)]);
    expect(list.last.size, bytes.length);
    expect(list.last.at, first);

    // Restoring the older copy brings back the data as it was then.
    await store.importJson(utf8.decode(await readLocalBackup(list.last.name)));
    expect(store.txns.where((t) => !t.deleted).map((t) => t.note), ['кава']);

    await deleteLocalBackup(list.last.name);
    expect((await listLocalBackups()).map((b) => b.name), [localBackupName(second)]);
  });
}

// The automatic copy: once a day, only with something new, newest 10 kept.
Future<void> autoBackupTests() async {
  test('automatic copy: once a day, only with changes, old ones pruned', () async {
    final dir = await Directory.systemTemp.createTemp('pf-auto');
    addTearDown(() => dir.delete(recursive: true));
    backupsFolder = () async => '${dir.path}/backups';

    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    final acc = store.accounts.first;
    expect(await store.autoBackup(), isFalse, reason: 'no records yet');

    await store.saveTxn(Txn(type: TxType.expense, amount: 500, accountId: acc.id, date: DateTime.now()));
    final day1 = DateTime.now();
    expect(await store.autoBackup(now: day1), isTrue);
    expect((await listLocalBackups()).single.name, autoBackupName(day1));
    expect(store.prefs.lastBackup, day1.millisecondsSinceEpoch);

    await Future<void>.delayed(const Duration(milliseconds: 5));
    await store.saveTxn(Txn(type: TxType.expense, amount: 700, accountId: acc.id, date: DateTime.now()));
    expect(await store.autoBackup(now: day1.add(const Duration(minutes: 1))), isFalse, reason: 'already made today');
    // Leaving the app writes today's copy again with the new record.
    expect(await store.autoBackup(now: DateTime.now(), leaving: true), isTrue, reason: 'leaving takes the new record');
    final copies = await listLocalBackups();
    expect(copies.single.name, autoBackupName(day1), reason: "today's copy is replaced, not added");
    expect(await store.autoBackup(now: DateTime.now(), leaving: true), isFalse, reason: 'leaving with nothing new');
    expect(await store.autoBackup(now: day1.add(const Duration(days: 1))), isFalse, reason: 'nothing new since the copy');

    await Future<void>.delayed(const Duration(milliseconds: 5));
    await store.saveTxn(Txn(type: TxType.expense, amount: 900, accountId: acc.id, date: DateTime.now()));
    expect(await store.autoBackup(now: day1.add(const Duration(days: 1))), isTrue, reason: 'the next day takes the new record');
    expect(await store.autoBackup(now: day1.add(const Duration(days: 2))), isFalse, reason: 'nothing new since');

    await store.updatePrefs((p) => p.autoBackup = false);
    await store.updatePrefs((p) => p.lastBackup = 0);
    expect(await store.autoBackup(now: day1.add(const Duration(days: 3))), isFalse, reason: 'switched off');
    await store.updatePrefs((p) => p.autoBackup = true);

    // A copy made by hand stays; of the automatic ones only the newest 10.
    await saveLocalBackup(localBackupName(DateTime(2026, 1, 1)), Uint8List(3), DateTime(2026, 1, 1));
    for (var i = 3; i < 15; i++) {
      await store.updatePrefs((p) => p.lastBackup = 0);
      expect(await store.autoBackup(now: day1.add(Duration(days: i))), isTrue);
    }
    final names = (await listLocalBackups()).map((b) => b.name).toList();
    expect(names.where(isAutoBackup).length, autoBackupsKept);
    expect(names.first, autoBackupName(day1.add(const Duration(days: 14))));
    expect(names, contains(localBackupName(DateTime(2026, 1, 1))));
    expect(names, isNot(contains(autoBackupName(day1))));
  });
}
