import 'dart:convert';
import 'dart:typed_data';

import 'package:sembast_web/sembast_web.dart';

// A database of its own, so the pictures are not loaded with the app's data.
Future<Database>? _db;
Future<Database> _open() => _db ??= databaseFactoryWeb.openDatabase('pfinance_photos');

final _data = StoreRef<String, String>('data');

Future<List<String>> listPhotos() async => _data.findKeys(await _open());

Future<void> savePhoto(String id, Uint8List bytes) async => _data.record(id).put(await _open(), base64Encode(bytes));

Future<Uint8List?> readPhoto(String id) async {
  final s = await _data.record(id).get(await _open());
  return s == null ? null : base64Decode(s);
}

Future<void> deletePhoto(String id) async => _data.record(id).delete(await _open());
