// A folder the person picked once in the iPhone «Файли» window, usually in
// iCloud Drive (MM: «iCloud»). The app keeps the right to that folder and
// reads and writes backup copies there. Only the iPhone/iPad app has it.
import 'dart:typed_data';

import 'cloud_folder_io.dart' if (dart.library.js_interop) 'cloud_folder_web.dart' as impl;
import 'local_backups.dart' show LocalBackup;

/// Whether this build can keep copies in a chosen folder at all.
bool get cloudFolderSupported => impl.supported;

/// Name of the chosen folder, null when none is chosen (or it is gone).
Future<String?> cloudFolderName() => impl.folderName();

/// Opens the system window to choose a folder; null when cancelled.
Future<String?> pickCloudFolder() => impl.pickFolder();

Future<void> forgetCloudFolder() => impl.forgetFolder();

Future<List<LocalBackup>> listCloudBackups() => impl.listBackups();

Future<void> saveCloudBackup(String name, Uint8List bytes, DateTime at) => impl.saveBackup(name, bytes, at);

Future<Uint8List> readCloudBackup(String name) => impl.readBackup(name);

Future<void> deleteCloudBackup(String name) => impl.deleteBackup(name);
