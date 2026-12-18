// The pages of the PFinance website the app links to: the privacy policy
// and support (also the addresses given in the App Store).
import 'package:url_launcher/url_launcher.dart';

import '../l10n/l10n.dart' as l10n;
import 'pwa.dart' show siteAddress;

/// The address of [page] on the PFinance website, in the app's language
/// ("privacy/" → https://…/PFinance/privacy/?lang=uk). The pages have all
/// the app's languages.
String sitePage(String page) {
  final base = siteAddress.replaceFirst(RegExp(r'dashboard/$'), '');
  final local = base.startsWith('localhost') || base.startsWith('127.0.0.1');
  return '${local ? 'http' : 'https'}://$base$page?lang=${l10n.lang}';
}

/// Opens [page] of the website in the browser (Safari on iPhone).
Future<void> openSitePage(String page) async {
  try {
    await launchUrl(Uri.parse(sitePage(page)), mode: LaunchMode.externalApplication);
  } catch (_) {
    // No browser to open it with: nothing to do.
  }
}
