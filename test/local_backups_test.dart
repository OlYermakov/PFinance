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
