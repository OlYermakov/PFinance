import 'dart:io';

import 'package:flutter/services.dart';

/// Answered by ios/Runner/AppDelegate.swift (beginBackgroundTask).
const _channel = MethodChannel('pfinance/background');

Future<T> keepAlive<T>(Future<T> Function() work) async {
  int? id;
  if (Platform.isIOS) {
    try {
      id = await _channel.invokeMethod<int>('begin');
    } catch (_) {
      // An older build without the channel: the work still runs, only without extra time.
    }
  }
  try {
    return await work();
  } finally {
    if (id != null) {
      try {
        await _channel.invokeMethod<void>('end', id);
      } catch (_) {}
    }
  }
}
