// The site cannot show a notification while it is closed. The preview of the
// iPhone app (PF_PREVIEW_APP) only shows the settings.
const supported = bool.fromEnvironment('PF_PREVIEW_APP');

Future<bool> permission() async => supported;

Future<void> plan({int? minutes, List<int>? times, required String title, required String body}) async {}
