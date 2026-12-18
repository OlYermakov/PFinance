// The Home Screen widgets of the iPhone/iPad app (goals, expenses). The app
// hands them a ready-made snapshot of texts and numbers; the widgets only
// draw it (ios/PFinanceWidgets).
import 'home_widgets_io.dart' if (dart.library.js_interop) 'home_widgets_web.dart' as impl;

/// Whether this build has Home Screen widgets.
bool get homeWidgetsSupported => impl.supported;

/// Gives the widgets a new snapshot (JSON) and asks iOS to redraw them.
Future<void> updateHomeWidgets(String json) => impl.update(json);
