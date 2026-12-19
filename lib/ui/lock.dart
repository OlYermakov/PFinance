import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:material_ui/material_ui.dart';

import '../state/app_store.dart';
import 'glass.dart' show AuroraBackground;
import 'home.dart' show LockScreen;

/// The time the lock goes by; tests move it.
DateTime Function() lockClock = DateTime.now;

/// The PIN lock over the whole app, pages opened on top of the tabs
/// included. The pages stay as they were underneath (an open record keeps
/// what was typed) and come back after the PIN.
///
/// In the iPhone/iPad app, which iOS keeps alive in the background for days,
/// the lock comes back when the app returns after being away at least
/// `prefs.lockAfter` seconds (0 = every time), and while it is away the
/// screen is covered, so the app switcher shows no amounts. In the
/// browser a PIN is asked when the page opens, as before.
class AppLockGuard extends StatefulWidget {
  const AppLockGuard({super.key, required this.store, required this.child, this.native = !kIsWeb});
  final AppStore store;
  final Widget child;

  /// Lock on leaving the screen (the iPhone app); tests set it.
  final bool native;

  @override
  State<AppLockGuard> createState() => _AppLockGuardState();
}

class _AppLockGuardState extends State<AppLockGuard> {
  AppLifecycleListener? _life;
  bool _cover = false;
  DateTime? _hiddenAt;

  bool get _hasPin => widget.store.prefs.pin != null;

  @override
  void initState() {
    super.initState();
    if (!widget.native) return;
    _life = AppLifecycleListener(
      // Control Center, the app switcher: hide the amounts first.
      onInactive: () {
        if (_hasPin && !_cover) setState(() => _cover = true);
      },
      // Really left the screen: the PIN is needed to come back.
      onHide: () {
        if (widget.store.prefs.lockAfter <= 0) {
          if (_hasPin) FocusManager.instance.primaryFocus?.unfocus();
          widget.store.lock();
        } else {
          _hiddenAt = lockClock();
        }
      },
      // Back on screen: away longer than the chosen time asks for the PIN.
      onShow: () {
        final at = _hiddenAt;
        _hiddenAt = null;
        if (at != null && lockClock().difference(at).inSeconds >= widget.store.prefs.lockAfter) {
          if (_hasPin) FocusManager.instance.primaryFocus?.unfocus();
          widget.store.lock();
        }
      },
      onResume: () {
        widget.store.syncReminder(); // a new day may have begun
        if (_cover) setState(() => _cover = false);
      },
    );
  }

  @override
  void dispose() {
    _life?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locked = !widget.store.unlocked;
    final hide = locked || (_cover && _hasPin);
    return Stack(
      fit: StackFit.expand,
      children: [
        // Kept alive but not shown, touched or read out while locked.
        Offstage(
          offstage: hide,
          child: TickerMode(enabled: !hide, child: widget.child),
        ),
        if (locked)
          Overlay(
            initialEntries: [OverlayEntry(builder: (_) => const AuroraBackground(child: LockScreen()))],
          )
        else if (hide)
          const AuroraBackground(child: SizedBox.expand()),
      ],
    );
  }
}
