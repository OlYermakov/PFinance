import 'dart:io';

import 'package:flutter/services.dart';

import 'local_backups.dart' show LocalBackup;

/// Answered by ios/Runner/AppDelegate.swift.
const _channel = MethodChannel('pfinance/cloud_folder');

bool get supported => Platform.isIOS;

Future<String?> folderName() async => supported ? await _channel.invokeMethod<String>('name') : null;

Future<String?> pickFolder() => _channel.invokeMethod<String>('pick');

Future<void> forgetFolder() => _channel.invokeMethod<void>('forget');

Future<List<LocalBackup>> listBackups() async => [
  for (final f in await _channel.invokeListMethod<Map<Object?, Object?>>('list') ?? const [])
    if ((f['name'] as String).endsWith('.json'))
      LocalBackup(f['name'] as String, DateTime.fromMillisecondsSinceEpoch((f['at'] as num).toInt()), (f['size'] as num).toInt()),
];

Future<void> saveBackup(String name, Uint8List bytes, DateTime at) =>
    _channel.invokeMethod<void>('write', {'name': name, 'bytes': bytes, 'at': at.millisecondsSinceEpoch});

Future<Uint8List> readBackup(String name) async => (await _channel.invokeMethod<Uint8List>('read', {'name': name}))!;

Future<void> deleteBackup(String name) => _channel.invokeMethod<void>('delete', {'name': name});
