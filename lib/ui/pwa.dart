// Home-screen app (PWA) and browser storage helpers. Web only; elsewhere the
// stub answers "installed" so no hints are shown.
import 'package:flutter/foundation.dart' show kIsWeb;

import 'pwa_stub.dart' if (dart.library.js_interop) 'pwa_web.dart' as impl;

/// The iPhone/iPad app, not a web page: no browser storage, no «add to the
/// home screen», no site to come back to.
bool get isApp => !kIsWeb || _previewApp;

/// A web build made with --dart-define=PF_PREVIEW_APP=true shows the iPhone
/// app's texts and rows, for checking them in a browser. Never set for the site.
const _previewApp = bool.fromEnvironment('PF_PREVIEW_APP');

/// Running from the home screen (not in a browser tab).
bool get isStandalone => impl.isStandalone;

/// iPhone or iPad Safari: the only way to install is Share → «На початковий екран».
bool get isIos => impl.isIos;

/// Ask the browser not to clear this site's data under storage pressure.
/// Returns whether the data is now protected (null when unknown).
Future<bool?> persistStorage() => impl.persistStorage();

/// Sign-in values from the link of a confirmation or password-reset e-mail
/// ('' when the page was not opened from one). Read once, before runApp.
String takeAuthLink() => impl.takeAuthLink();

/// Opens the desktop dashboard (web/dashboard) in this tab; with [error],
/// the dashboard says why a code from the phone did not connect.
void openDashboard({String? error}) => impl.openDashboard(error: error);

/// The code from the phone a computer's dashboard passed ("?pc=…"); ''
/// when none. Read once, before runApp.
String takeDeviceCode() => impl.takeDeviceCode();

/// The dashboard's address to type on a computer (northbeam-apps.github.io/PFinance/dashboard/).
String get siteAddress => impl.siteAddress;

/// Whether a text field may take the focus by itself (autofocus, or the app
/// moving to the next field). Not on iPhone/iPad: iOS 27 shows no keyboard
/// for a field the app focused, and then not even for a tap on it. There the
/// field waits unfocused for the user's tap, which opens the keyboard.
bool get autoFocusText => !isIos;
