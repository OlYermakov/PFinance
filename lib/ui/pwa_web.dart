import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'package:web/web.dart' as web;

bool get isStandalone {
  if (web.window.matchMedia('(display-mode: standalone)').matches) return true;
  // iOS Safari: navigator.standalone
  final s = (web.window.navigator as JSObject).getProperty<JSAny?>('standalone'.toJS);
  return s != null && s.isA<JSBoolean>() && (s as JSBoolean).toDart;
}

bool get isIos {
  final ua = web.window.navigator.userAgent;
  if (RegExp('iPhone|iPad|iPod').hasMatch(ua)) return true;
  // iPadOS reports itself as a Mac with touch.
  return ua.contains('Macintosh') && web.window.navigator.maxTouchPoints > 1;
}

Future<bool?> persistStorage() async {
  try {
    final storage = web.window.navigator.storage;
    if ((await storage.persisted().toDart).toDart) return true;
    return (await storage.persist().toDart).toDart;
  } catch (_) {
    return null;
  }
}

/// The values of a sign-in link from a Supabase e-mail
/// ("#access_token=…&refresh_token=…" or "#error=…"), removed from the
/// address bar so a reload or a shared link does not carry them.
String takeAuthLink() {
  final hash = web.window.location.hash;
  if (!hash.contains('access_token=') && !hash.contains('error_code=')) return '';
  final loc = web.window.location;
  web.window.history.replaceState(null, '', '${loc.pathname}${loc.search}');
  return hash.startsWith('#') ? hash.substring(1) : hash;
}

/// The desktop dashboard lives next to the app (base href /PFinance/).
void openDashboard({String? error}) =>
    web.window.location.assign('${web.document.baseURI}dashboard/${error == null ? '' : '?pcerr=${Uri.encodeQueryComponent(error)}'}');

/// The code typed into the dashboard on a computer ("?pc=…"), removed from
/// the address bar; '' when the page was not opened with one.
String takeDeviceCode() {
  final loc = web.window.location;
  final code = Uri.parse(loc.href).queryParameters['pc'] ?? '';
  if (code.isEmpty) return '';
  web.window.history.replaceState(null, '', loc.pathname);
  return code;
}

/// The address to type on a computer: the site without "https://".
String get siteAddress {
  final u = Uri.parse(web.document.baseURI);
  final path = u.path.endsWith('/') ? u.path.substring(0, u.path.length - 1) : u.path;
  return '${u.host}${u.hasPort && u.port != 80 && u.port != 443 ? ':${u.port}' : ''}$path';
}
