import 'dart:typed_data';
import 'dart:ui' show Offset, Rect;

import 'package:flutter/widgets.dart' show WidgetsBinding;
import 'package:share_plus/share_plus.dart' as sp;

import 'share_file.dart' show ShareResult;

/// The iPhone/iPad share sheet: «Зберегти у Файли» (iCloud Drive), Mail,
/// Messages, AirDrop… A plain web-less build has no browser download, so the
/// sheet is the only way a file leaves the app.
Future<ShareResult> shareFileResult(Uint8List bytes, String name, String mime) async {
  try {
    final r = await sp.SharePlus.instance.share(
      sp.ShareParams(
        files: [sp.XFile.fromData(bytes, mimeType: mime, name: name)],
        fileNameOverrides: [name],
        // iPad shows the sheet as a popover and needs a point to attach it to.
        sharePositionOrigin: _screenMiddle(),
      ),
    );
    return switch (r.status) {
      sp.ShareResultStatus.dismissed => ShareResult.cancelled,
      _ => ShareResult.shared,
    };
  } catch (_) {
    return ShareResult.unsupported;
  }
}

Rect _screenMiddle() {
  final views = WidgetsBinding.instance.platformDispatcher.views;
  if (views.isEmpty) return const Rect.fromLTWH(0, 0, 1, 1);
  final v = views.first;
  final size = v.physicalSize / v.devicePixelRatio;
  return Rect.fromCenter(center: size.center(Offset.zero), width: 1, height: 1);
}
