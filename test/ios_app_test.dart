// The iPhone/iPad app (not the browser): status-bar icons follow the theme,
// and a PIN locks the app again each time it leaves the screen.
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/main.dart';
import 'package:money_app/state/app_store.dart';
import 'package:money_app/ui/lock.dart' show lockClock;

Future<AppStore> _store(WidgetTester t, {ThemeMode mode = ThemeMode.light, String? pin}) async {
  late AppStore store;
  await t.runAsync(() async {
    store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    await store.updatePrefs((p) {
      p.themeMode = mode;
      p.pin = pin;
    });
    store.unlock();
  });
  return store;
}

Future<void> _open(WidgetTester t, AppStore store) async {
  t.view.physicalSize = const Size(1179, 2556);
  t.view.devicePixelRatio = 1.6; // wider than a phone: the test font is wide
  addTearDown(t.view.reset);
  await t.pumpWidget(MoneyApp(store: store));
  await t.pumpAndSettle();
}

SystemUiOverlayStyle? _statusBar(WidgetTester t) => t.binding.renderViews.first.debugLayer!.find<SystemUiOverlayStyle>(const Offset(200, 10));

Future<void> _openSettingsPage(WidgetTester t) async {
  await t.tap(find.byIcon(Icons.more_horiz_rounded).last);
  await t.pumpAndSettle();
  await t.tap(find.text('Налаштування записів'));
  await t.pumpAndSettle();
}

void main() {
  for (final (mode, icons) in [(ThemeMode.light, Brightness.light), (ThemeMode.dark, Brightness.dark)]) {
    testWidgets('status bar on the ${mode.name} theme', (t) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
      await _open(t, await _store(t, mode: mode));
      // statusBarBrightness is what iOS reads: light → dark icons.
      expect(_statusBar(t)?.statusBarBrightness, icons, reason: 'tab without an app bar');
      await _openSettingsPage(t);
      expect(_statusBar(t)?.statusBarBrightness, icons, reason: 'page with an app bar');
      debugDefaultTargetPlatformOverride = null;
    });
  }

  testWidgets('PIN locks the app again after it leaves the screen, open page kept', (t) async {
    final store = await _store(t, pin: '1234');
    await _open(t, store);
    await _openSettingsPage(t);
    expect(find.text('Введи PIN-код'), findsNothing);

    // App switcher: the amounts are covered, no PIN yet.
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await t.pump();
    expect(find.text('Налаштування записів'), findsNothing);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await t.pump();
    expect(find.text('Налаштування записів'), findsOneWidget);

    // Really left the screen: the PIN is asked on return.
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await t.pump();
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await t.pumpAndSettle();
    expect(find.text('Введи PIN-код'), findsOneWidget);
    expect(find.text('Налаштування записів'), findsNothing);

    for (final d in ['1', '2', '3', '4']) {
      await t.tap(find.text(d));
      await t.pump();
    }
    await t.pumpAndSettle();
    expect(find.text('Введи PIN-код'), findsNothing);
    expect(find.text('Налаштування записів'), findsOneWidget, reason: 'the page that was open comes back');
  });

  testWidgets('«Питати PIN після згортання»: a short absence asks no PIN, a longer one does', (t) async {
    final store = await _store(t, pin: '1234');
    await t.runAsync(() => store.updatePrefs((p) => p.lockAfter = 300));
    var now = DateTime(2026, 12, 19, 20);
    lockClock = () => now;
    addTearDown(() => lockClock = DateTime.now);
    await _open(t, store);
    await _openSettingsPage(t);

    Future<void> away(Duration d) async {
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await t.pump();
      expect(find.text('Налаштування записів'), findsNothing, reason: 'covered while away');
      now = now.add(d);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await t.pumpAndSettle();
    }

    await away(const Duration(minutes: 4));
    expect(find.text('Введи PIN-код'), findsNothing);
    expect(find.text('Налаштування записів'), findsOneWidget);

    await away(const Duration(minutes: 5));
    expect(find.text('Введи PIN-код'), findsOneWidget);
  });

  testWidgets('without a PIN nothing locks or covers', (t) async {
    final store = await _store(t);
    await _open(t, store);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await t.pump();
    expect(find.text('Записи'), findsWidgets);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await t.pump();
    expect(find.text('Введи PIN-код'), findsNothing);
  });

  testWidgets('the iPhone app speaks of no browser, site or home-screen icon', (t) async {
    await _open(t, await _store(t));
    await t.tap(find.byIcon(Icons.more_horiz_rounded).last);
    await t.pumpAndSettle();
    expect(find.text('Іконка застосунку'), findsNothing);
    await t.scrollUntilVisible(find.text('Резервна копія'), 200);
    await t.tap(find.text('Резервна копія'));
    await t.pumpAndSettle();
    expect(find.text('Сховище браузера'), findsNothing);
    expect(find.text('Додати на головний екран'), findsNothing);
    expect(find.textContaining('браузер'), findsNothing);
    expect(find.text('Дані зберігаються лише на цьому пристрої. Роби резервну копію час від часу.'), findsOneWidget);
  });

  testWidgets('swipe from the left edge goes back', (t) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
    await _open(t, await _store(t));
    await _openSettingsPage(t);
    expect(find.text('Початок тижня'), findsOneWidget);
    await t.dragFrom(const Offset(4, 600), const Offset(500, 0));
    await t.pumpAndSettle();
    expect(find.text('Початок тижня'), findsNothing);
    debugDefaultTargetPlatformOverride = null;
  });

  testWidgets('a phone on its side keeps rows clear of the camera island', (t) async {
    t.view.padding = const FakeViewPadding(left: 94.4, right: 94.4); // 59 pt at 1.6
    t.view.viewPadding = const FakeViewPadding(left: 94.4, right: 94.4);
    await _open(t, await _store(t));
    await _openSettingsPage(t);
    expect(t.getTopLeft(find.text('Початок тижня')).dx, greaterThan(59));
  });
}
