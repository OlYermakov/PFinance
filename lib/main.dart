import 'package:intl/date_symbol_data_local.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/rendering.dart' show SemanticsBinding, SemanticsHandle;
import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';

import 'data/background_task.dart';
import 'data/repository.dart';
import 'l10n/l10n.dart';
import 'state/app_store.dart';
import 'state/widget_snapshot.dart';
import 'state/sync.dart' show authLinkFragment;
import 'ui/biometrics.dart';
import 'ui/app_icon.dart';
import 'ui/home.dart';
import 'ui/lock.dart';
import 'ui/pwa.dart';
import 'ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // iPhone/iPad (Safari, home-screen app): text fields become real page
  // fields, so the first tap brings up the keyboard (iOS 27 shows it only
  // for a tap on a real field, not for one the app focuses itself).
  if (isIos) _iosTextFields = SemanticsBinding.instance.ensureSemantics();
  await initializeDateFormatting();
  AppStore.deviceLanguage = languageFor(WidgetsBinding.instance.platformDispatcher.locale.toLanguageTag());
  // The site was opened from an e-mail link; so was the iPhone app, when the
  // link started it.
  final link = kIsWeb ? takeAuthLink() : authLinkFragment(WidgetsBinding.instance.platformDispatcher.defaultRouteName);
  final pcCode = takeDeviceCode();
  final store = AppStore(await Repository.open());
  await store.load();
  await store.sync.init();
  if (link.isNotEmpty) await store.sync.takeLink(link);
  // A computer's dashboard passed the code from the phone: connect, take the
  // data and go back to the dashboard (it says why when that failed).
  if (pcCode.isNotEmpty) {
    final error = await store.sync.linkDevice(pcCode);
    openDashboard(error: error == 'signed_in' ? null : error);
  }
  // An e-mail link opened while the iPhone app was already running.
  if (!kIsWeb) WidgetsBinding.instance.addObserver(_LinkObserver(store));
  applyAppIcon(store.prefs.appIcon);
  hapticsOn = store.prefs.haptics;
  // One automatic backup copy a day, as soon as there is something new.
  store.addListener(store.autoBackup);
  store.autoBackup();
  // …and once more as the app goes to the background, so that the copy also
  // holds what was added after it (iOS gives the app time to finish).
  AppLifecycleListener(onHide: () => keepAlive(() => store.autoBackup(leaving: true)));
  // The daily reminder follows the settings and today's records.
  store.addListener(store.syncReminder);
  store.syncReminder();
  // The Home Screen widgets show the goals and this month's expenses.
  final widgets = HomeWidgetSync(store);
  store.addListener(widgets.call);
  widgets();
  runApp(MoneyApp(store: store));
  // Ask the browser to keep the data even when the device runs low on space.
  persistStorage();
}

/// A phone lying on its side: keeps every page clear of the camera island
/// and the rounded corners (lists and settings rows ignore side insets).
Widget _sideSafe(BuildContext context, Widget child, bool dark) {
  final pad = MediaQuery.paddingOf(context);
  if (pad.left == 0 && pad.right == 0) return child;
  return ColoredBox(
    color: Color(dark ? 0xFF111318 : 0xFFF2F3F7),
    child: SafeArea(top: false, bottom: false, child: child),
  );
}

/// Kept for the app's whole life: semantics stay on while it is held.
// ignore: unused_element
SemanticsHandle? _iosTextFields;

/// Takes the «pfinance://auth#…» links of sign-up and password e-mails. It is
/// registered before the app's own navigator, which knows no such routes.
class _LinkObserver with WidgetsBindingObserver {
  _LinkObserver(this.store);
  final AppStore store;

  @override
  Future<bool> didPushRouteInformation(RouteInformation routeInformation) async {
    final link = authLinkFragment(routeInformation.uri.toString());
    if (link.isNotEmpty) await store.sync.takeLink(link);
    return true;
  }
}

class MoneyApp extends StatelessWidget {
  const MoneyApp({super.key, required this.store});
  final AppStore store;

  @override
  Widget build(BuildContext context) {
    return StoreScope(
      store: store,
      child: ListenableBuilder(
        listenable: store,
        builder: (context, _) {
          final t = themeById(store.themeId);
          return MaterialApp(
            title: 'PFinance',
            debugShowCheckedModeBanner: false,
            theme: buildTheme(t, Brightness.light),
            darkTheme: buildTheme(t, Brightness.dark),
            themeMode: store.themeMode,
            themeAnimationDuration: const Duration(milliseconds: 450),
            themeAnimationCurve: Curves.easeOutCubic,
            locale: Locale(lang),
            supportedLocales: [for (final l in languages.keys) Locale(l)],
            localizationsDelegates: GlobalMaterialLocalizations.delegates,
            builder: (context, child) {
              final dark = Theme.of(context).brightness == Brightness.dark;
              applyPageColor(dark ? 0xFF111318 : 0xFFF2F3F7);
              var app = _sideSafe(context, _iosHomeScreenFix(context, child!), dark);
              if (!kIsWeb) {
                // Tabs have no app bar: they set the iPhone status-bar icons here.
                app = AnnotatedRegion<SystemUiOverlayStyle>(value: statusBarStyle(Theme.of(context).brightness), child: app);
              }
              return AppLockGuard(store: store, child: app);
            },
            // The iPhone app may be started by an e-mail link: it is taken in
            // main(), the navigator always starts at the tabs.
            initialRoute: kIsWeb ? null : '/',
            home: const HomeShell(),
          );
        },
      ),
    );
  }
}

/// On iPhone, the app opened from the home screen sits below the status bar
/// (status bar style "default", not translucent), so nothing covers its top edge. After the phone
/// turns, iOS still reports the status bar height as a top safe-area inset,
/// which pushed every screen down. The top inset is always 0 there.
final bool _iosHomeScreen = isIos && isStandalone;

Widget _iosHomeScreenFix(BuildContext context, Widget child) {
  if (!_iosHomeScreen) return child;
  final mq = MediaQuery.of(context);
  if (mq.padding.top == 0 && mq.viewPadding.top == 0) return child;
  return MediaQuery(
    data: mq.copyWith(padding: mq.padding.copyWith(top: 0), viewPadding: mq.viewPadding.copyWith(top: 0)),
    child: child,
  );
}
