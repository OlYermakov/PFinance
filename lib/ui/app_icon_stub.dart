import 'dart:io';

import 'package:flutter/services.dart';

/// Answered by ios/Runner/AppDelegate.swift.
const _channel = MethodChannel('pfinance/app_icon');

/// The iPhone app asks iOS for another icon on the home screen; iOS itself
/// does nothing when that icon is already set.
void applyAppIcon(int i) {
  if (!Platform.isIOS) return;
  _channel.invokeMethod<void>('set', i).catchError((Object _) {});
}

void applyPageColor(int argb) {}
