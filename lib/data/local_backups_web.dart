import 'dart:convert';
import 'dart:typed_data';

import 'package:sembast_web/sembast_web.dart';

import 'local_backups.dart' show LocalBackup;

// A database of its own, so the copies are not loaded with the app's data.
Future<Database>? _db;
Future<Database> _open() => _db ??= databaseFactoryWeb.openDatabase('pfinance_backups');

final _meta = stringMapStoreFactory.store('meta');
final _data = StoreRef<String, String>('data');

Future<List<LocalBackup>> listBackups() async => [
  for (final r in await _meta.find(await _open()))
    LocalBackup(r.key, DateTime.fromMillisecondsSinceEpoch(r.value['at'] as int), r.value['size'] as int),
];

Future<void> saveBackup(String name, Uint8List bytes, DateTime at) async {
  final db = await _open();
  await db.transaction((t) async {
    await _data.record(name).put(t, utf8.decode(bytes));
    await _meta.record(name).put(t, {'at': at.millisecondsSinceEpoch, 'size': bytes.length});
  });
}

Future<Uint8List> readBackup(String name) async => Uint8List.fromList(utf8.encode(await _data.record(name).get(await _open()) ?? ''));

Future<void> deleteBackup(String name) async {
  final db = await _open();
  await db.transaction((t) async {
    await _data.record(name).delete(t);
    await _meta.record(name).delete(t);
  });
}
