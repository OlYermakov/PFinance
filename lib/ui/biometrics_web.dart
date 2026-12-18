// The site has no Face ID. The preview of the iPhone app (PF_PREVIEW_APP)
// shows the setting, and the «face» always passes.
const _preview = bool.fromEnvironment('PF_PREVIEW_APP');

Future<String?> kind() async => _preview ? 'face' : null;

Future<bool> auth(String reason) async => _preview;
