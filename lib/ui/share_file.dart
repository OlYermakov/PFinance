import 'package:file_saver/file_saver.dart';
import 'package:flutter/foundation.dart';

import 'share_file_io.dart' if (dart.library.js_interop) 'share_file_web.dart' as impl;

enum ShareResult { shared, cancelled, unsupported }

/// Opens the system share sheet with a file (iPhone: "Save to Files" for
/// iCloud Drive, Mail, Messages…). [ShareResult.unsupported] when the browser
/// can't share files, so the caller can fall back to a download.
Future<ShareResult> shareFileResult(Uint8List bytes, String name, String mime) => impl.shareFileResult(bytes, name, mime);

/// Same, true unless unsupported (a closed sheet counts as handled).
Future<bool> shareFile(Uint8List bytes, String name, String mime) async => await shareFileResult(bytes, name, mime) != ShareResult.unsupported;

/// Saves a file where the user can find it: a download in the browser; in
/// the iPhone/iPad app the system «Зберегти у Файли» window (the app's own
/// folder is hidden from the Files app). False when the user closed that
/// window without saving.
Future<bool> saveFileToDevice({required String name, required Uint8List bytes, required String extension, required MimeType mimeType}) async {
  if (kIsWeb) {
    await FileSaver.instance.saveFile(name: name, bytes: bytes, fileExtension: extension, mimeType: mimeType);
    return true;
  }
  return await FileSaver.instance.saveAs(name: name, bytes: bytes, fileExtension: extension, mimeType: mimeType) != null;
}
