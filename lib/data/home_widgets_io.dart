import 'dart:io';

import 'package:flutter/services.dart';

/// Answered by ios/Runner/AppDelegate.swift.
const _channel = MethodChannel('pfinance/widgets');

bool get supported => Platform.isIOS;

Future<void> update(String json) async {
  if (!supported) return;
  try {
    await _channel.invokeMethod<void>('update', json);
  } catch (_) {
    // No widgets in this build: nothing to update.
  }
}
