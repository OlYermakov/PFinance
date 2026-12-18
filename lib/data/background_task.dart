// A little extra time from iOS to finish work when the app goes to the
// background (the automatic backup copy as the person leaves the app).
import 'background_task_io.dart' if (dart.library.js_interop) 'background_task_web.dart' as impl;

/// Runs [work], asking the system not to suspend the app before it is done.
Future<T> keepAlive<T>(Future<T> Function() work) => impl.keepAlive(work);
