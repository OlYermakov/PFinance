import 'dart:io';

import 'package:flutter/services.dart';

/// Answered by ios/Runner/AppDelegate.swift.
const _channel = MethodChannel('pfinance/biometrics');

Future<String?> kind() async {
  if (!Platform.isIOS) return null;
  try {
    return await _channel.invokeMethod<String>('kind');
  } catch (_) {
    return null;
  }
}

Future<bool> auth(String reason) async {
  if (!Platform.isIOS) return false;
  try {
    return await _channel.invokeMethod<bool>('auth', reason) ?? false;
  } catch (_) {
    return false;
  }
}
