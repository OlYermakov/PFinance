// Photos of a record: picking one (camera or gallery), the thumbnail in the
// record editor and the full-screen view.
import 'dart:typed_data';

import 'package:file_saver/file_saver.dart' show MimeType;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../data/photos.dart';
import '../l10n/l10n.dart';
import 'pwa.dart';
import 'share_file.dart';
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
  const PhotoThumb({super.key, required this.id, this.all = const [], this.onRemove, this.onLongPress});
  final String id;

  /// The record's photos, to swipe through after a tap on this one.
  final List<String> all;
  final VoidCallback? onRemove;

  /// MM: a long press on a saved photo brings up its cross.
  final VoidCallback? onLongPress;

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
                        onLongPress: onLongPress,
                        onTap: () => Navigator.push(context, AppRoute<void>(
                            fullWidth: true,
                            builder: (_) => AuroraBackground(
                              child: PhotoPage(ids: all.contains(id) ? all : [id], index: all.contains(id) ? all.indexOf(id) : 0),
                            ),
                          )),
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

/// The photos of a record on a black screen (MM): swipe between them, pinch
/// to zoom, a counter in the header and a button to save the picture.
class PhotoPage extends StatefulWidget {
  const PhotoPage({super.key, required this.ids, this.index = 0});
  final List<String> ids;
  final int index;

  @override
  State<PhotoPage> createState() => _PhotoPageState();
}

class _PhotoPageState extends State<PhotoPage> {
  late int _index = widget.index;
  late final _pages = PageController(initialPage: widget.index);

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final bytes = await _bytes(widget.ids[_index]);
      if (bytes == null) return;
      final d = DateTime.now();
      String two(int v) => v.toString().padLeft(2, '0');
      final name = 'pfinance-photo-${d.year}${two(d.month)}${two(d.day)}_${two(d.hour)}${two(d.minute)}${two(d.second)}';
      // The share sheet has «Зберегти зображення»; where a browser cannot
      // share files the picture is downloaded.
      if (!await shareFile(bytes, '$name.jpg', 'image/jpeg')) {
        await saveFileToDevice(name: name, bytes: bytes, extension: 'jpg', mimeType: MimeType.jpeg);
      }
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося зберегти фото: {0}', [e]))));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    appBar: AppBar(
      backgroundColor: Colors.black,
      foregroundColor: Colors.white,
      surfaceTintColor: Colors.transparent,
      systemOverlayStyle: SystemUiOverlayStyle.light,
      centerTitle: true,
      title: Text(tr('{0} з {1}', [_index + 1, widget.ids.length]), style: const TextStyle(color: Colors.white, fontSize: 17)),
      actions: [IconButton(tooltip: tr('Зберегти фото'), icon: const Icon(Icons.file_download_outlined), onPressed: _save)],
    ),
    body: SafeArea(
      child: PageView.builder(
        controller: _pages,
        itemCount: widget.ids.length,
        onPageChanged: (i) => setState(() => _index = i),
        itemBuilder: (context, i) => FutureBuilder<Uint8List?>(
          future: _bytes(widget.ids[i]),
          builder: (context, snap) => snap.data == null
              ? const SizedBox.expand()
              : InteractiveViewer(
                  maxScale: 6,
                  child: Center(child: Image.memory(snap.data!, fit: BoxFit.contain, gaplessPlayback: true)),
                ),
        ),
      ),
    ),
  );
}
