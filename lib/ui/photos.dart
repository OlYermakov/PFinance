// Photos of a record: picking one (camera or gallery), the thumbnail in the
// record editor and the full-screen view.
import 'dart:typed_data';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../data/photos.dart';
import '../l10n/l10n.dart';
import 'pwa.dart';
import 'widgets.dart';

/// Tests replace the picker.
Future<Uint8List?> Function(bool camera) takePicture = (camera) async {
  final f = await ImagePicker().pickImage(
    source: camera && !kIsWeb ? ImageSource.camera : ImageSource.gallery,
    maxWidth: photoMaxSide,
    maxHeight: photoMaxSide,
    imageQuality: photoQuality,
  );
  return f?.readAsBytes();
};

/// MM: the camera in the «Опис» row asks «Камера / Галерея». A browser has
/// its own chooser (with the camera on a phone), so the site opens it at once.
Future<Uint8List?> pickPhoto(BuildContext context) async {
  var camera = false;
  if (isApp) {
    final from = await chooseOption<String>(context, tr('Фото'), {'camera': tr('Камера'), 'gallery': tr('Галерея')}, '');
    if (from == null) return null;
    camera = from == 'camera';
  }
  return takePicture(camera);
}

// The bytes of the pictures shown lately, so a rebuild does not read them again.
final _cache = <String, Future<Uint8List?>>{};

Future<Uint8List?> _bytes(String id) {
  if (_cache.length > 40) _cache.remove(_cache.keys.first);
  return _cache[id] ??= readPhoto(id);
}

void forgetPhoto(String id) => _cache.remove(id);

/// The wide thumbnail under «Опис» (MM), with a cross to take the photo off.
class PhotoThumb extends StatelessWidget {
  const PhotoThumb({super.key, required this.id, this.onRemove});
  final String id;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: SizedBox(
          height: 150,
          child: Stack(
            fit: StackFit.expand,
            children: [
              FutureBuilder<Uint8List?>(
                future: _bytes(id),
                builder: (context, snap) => snap.data == null
                    ? ColoredBox(color: scheme.onSurface.withValues(alpha: 0.06))
                    : GestureDetector(
                        onTap: () => Navigator.push(context, AppRoute<void>(builder: (_) => AuroraBackground(child: PhotoPage(bytes: snap.data!)))),
                        child: Image.memory(snap.data!, fit: BoxFit.cover, cacheWidth: 1040, gaplessPlayback: true),
                      ),
              ),
              if (onRemove != null)
                Positioned(
                  top: 0,
                  right: 0,
                  child: Material(
                    color: Colors.black45,
                    child: InkWell(
                      onTap: onRemove,
                      child: Tooltip(
                        message: tr('Прибрати фото'),
                        child: const SizedBox(width: 36, height: 36, child: Icon(Icons.close_rounded, size: 20, color: Colors.white)),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The whole photo; pinch to zoom.
class PhotoPage extends StatelessWidget {
  const PhotoPage({super.key, required this.bytes});
  final Uint8List bytes;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.transparent,
    appBar: AppBar(title: Text(tr('Фото'))),
    body: SafeArea(
      child: InteractiveViewer(
        maxScale: 6,
        child: Center(child: Image.memory(bytes, fit: BoxFit.contain)),
      ),
    ),
  );
}
