import 'dart:io';
import 'dart:typed_data';

import 'package:path_provider/path_provider.dart';

/// Tests point this at a temporary folder.
Future<String> Function() photosFolder = () async => '${(await getApplicationDocumentsDirectory()).path}/photos';

Future<Directory> _dir() async => Directory(await photosFolder()).create(recursive: true);

Future<List<String>> listPhotos() async => [
  await for (final f in (await _dir()).list())
    if (f is File && f.path.endsWith('.jpg')) f.uri.pathSegments.last.replaceAll('.jpg', ''),
];

Future<void> savePhoto(String id, Uint8List bytes) async => File('${(await _dir()).path}/$id.jpg').writeAsBytes(bytes, flush: true);

Future<Uint8List?> readPhoto(String id) async {
  final f = File('${(await _dir()).path}/$id.jpg');
  return await f.exists() ? f.readAsBytes() : null;
}

Future<void> deletePhoto(String id) async {
  final f = File('${(await _dir()).path}/$id.jpg');
  if (await f.exists()) await f.delete();
}
