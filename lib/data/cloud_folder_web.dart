import 'dart:typed_data';

import 'local_backups.dart' show LocalBackup;

// The site has no such folder. The preview of the iPhone app
// (PF_PREVIEW_APP) keeps the copies in memory, only to show the pages.
const supported = bool.fromEnvironment('PF_PREVIEW_APP');

String? _folder;
final _files = <String, (Uint8List, DateTime)>{};

Future<String?> folderName() async => _folder;

Future<String?> pickFolder() async => _folder = 'PFinance';

Future<void> forgetFolder() async => _folder = null;

Future<List<LocalBackup>> listBackups() async => [for (final e in _files.entries) LocalBackup(e.key, e.value.$2, e.value.$1.length)];

Future<void> saveBackup(String name, Uint8List bytes, DateTime at) async => _files[name] = (bytes, at);

Future<Uint8List> readBackup(String name) async => _files[name]!.$1;

Future<void> deleteBackup(String name) async => _files.remove(name);
