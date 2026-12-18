// The pages of the PFinance website the app links to: the privacy policy
// and support (also the addresses given in the App Store).
import 'package:url_launcher/url_launcher.dart';

import '../l10n/l10n.dart' as l10n;
import 'pwa.dart' show siteAddress;

/// The address of [page] on the PFinance website, in the app's language
/// where the page has it ("privacy/" → https://…/PFinance/privacy/?lang=uk).
String sitePage(String page) {
  final base = siteAddress.replaceFirst(RegExp(r'dashboard/$'), '');
  final local = base.startsWith('localhost') || base.startsWith('127.0.0.1');
  return '${local ? 'http' : 'https'}://$base$page?lang=${l10n.lang == 'uk' ? 'uk' : 'en'}';
}

/// Opens [page] of the website in the browser (Safari on iPhone).
Future<void> openSitePage(String page) async {
  try {
    await launchUrl(Uri.parse(sitePage(page)), mode: LaunchMode.externalApplication);
  } catch (_) {
    // No browser to open it with: nothing to do.
  }
}
