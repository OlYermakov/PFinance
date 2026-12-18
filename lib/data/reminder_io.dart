import 'dart:io';

import 'package:flutter/services.dart';

/// Answered by ios/Runner/AppDelegate.swift.
const _channel = MethodChannel('pfinance/reminder');

bool get supported => Platform.isIOS;

Future<bool> permission() async {
  if (!supported) return false;
  try {
    return await _channel.invokeMethod<bool>('permission') ?? false;
  } catch (_) {
    return false;
  }
}

Future<void> plan({int? minutes, List<int>? times, required String title, required String body}) async {
  if (!supported) return;
  try {
    await _channel.invokeMethod<void>('plan', {'minutes': ?minutes, 'times': ?times, 'title': title, 'body': body});
  } catch (_) {
    // Notifications are not available: nothing to plan.
  }
}
