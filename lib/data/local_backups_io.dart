import 'dart:io';
import 'dart:typed_data';

import 'package:path_provider/path_provider.dart';

import 'local_backups.dart' show LocalBackup;

/// Tests point this at a temporary folder.
Future<String> Function() backupsFolder = () async => '${(await getApplicationDocumentsDirectory()).path}/backups';

Future<Directory> _dir() async => Directory(await backupsFolder()).create(recursive: true);

Future<List<LocalBackup>> listBackups() async {
  final out = <LocalBackup>[];
  await for (final f in (await _dir()).list()) {
    if (f is! File || !f.path.endsWith('.json')) continue;
    final s = await f.stat();
    out.add(LocalBackup(f.uri.pathSegments.last, s.modified, s.size));
  }
  return out;
}

Future<void> saveBackup(String name, Uint8List bytes, DateTime at) async {
  final f = File('${(await _dir()).path}/$name');
  await f.writeAsBytes(bytes, flush: true);
  await f.setLastModified(at);
}

Future<Uint8List> readBackup(String name) async => File('${(await _dir()).path}/$name').readAsBytes();

Future<void> deleteBackup(String name) async {
  final f = File('${(await _dir()).path}/$name');
  if (await f.exists()) await f.delete();
}
