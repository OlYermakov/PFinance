// Photos attached to records (MM: the camera in the «Опис» row). The
// pictures stay on this device: files in the app's own folder on iPhone, the
// browser's storage on the web. A record carries only their ids, so on
// another device the same record simply shows no photo.
import 'dart:typed_data';

import 'photos_io.dart' if (dart.library.js_interop) 'photos_web.dart' as impl;

/// Longest side of a stored photo, px, and its JPEG quality: a readable
/// receipt at about 200 KB.
const photoMaxSide = 1600.0;
const photoQuality = 72;

/// Photos one record can hold.
const photosPerRecord = 4;

Future<List<String>> listPhotos() => impl.listPhotos();

Future<void> savePhoto(String id, Uint8List bytes) => impl.savePhoto(id, bytes);

Future<Uint8List?> readPhoto(String id) => impl.readPhoto(id);

Future<void> deletePhoto(String id) => impl.deletePhoto(id);
