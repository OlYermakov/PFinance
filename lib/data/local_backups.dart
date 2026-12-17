// Backup copies kept inside the app (MM: «Збереж./Відновл. на пристрій»):
// files in the app's own folder on iPhone, the browser's storage on the web.
// They go when the app is deleted or the site's data is cleared.
import 'dart:typed_data';

import 'local_backups_io.dart' if (dart.library.js_interop) 'local_backups_web.dart' as impl;

class LocalBackup {
  const LocalBackup(this.name, this.at, this.size);

  /// File name, e.g. pfinance-backup-20261217_174716.json.
  final String name;
  final DateTime at;

  /// Bytes.
  final int size;
}

String localBackupName(DateTime d) {
  String two(int v) => v.toString().padLeft(2, '0');
  return 'pfinance-backup-${d.year}${two(d.month)}${two(d.day)}_${two(d.hour)}${two(d.minute)}${two(d.second)}.json';
}

/// Newest first.
Future<List<LocalBackup>> listLocalBackups() async => (await impl.listBackups())..sort((a, b) => b.at.compareTo(a.at));

Future<void> saveLocalBackup(String name, Uint8List bytes, DateTime at) => impl.saveBackup(name, bytes, at);

Future<Uint8List> readLocalBackup(String name) => impl.readBackup(name);

Future<void> deleteLocalBackup(String name) => impl.deleteBackup(name);
