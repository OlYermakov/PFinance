// The daily «enter your records» notification of the iPhone/iPad app. The
// phone itself shows it at the chosen time; no server is involved.
import 'reminder_io.dart' if (dart.library.js_interop) 'reminder_web.dart' as impl;

/// Whether this build can show notifications at all.
bool get reminderSupported => impl.supported;

/// Asks iOS for the right to show notifications (its own window, once).
Future<bool> askReminderPermission() => impl.permission();

/// How many days ahead single reminders are planned when each day depends
/// on whether records were entered; the plan is renewed on every opening.
const reminderDaysAhead = 30;

/// The moments (ms) of the coming reminders at [minutes] past midnight:
/// today's is left out when it has passed or [skipToday] is set.
List<int> reminderTimes(DateTime now, int minutes, {required bool skipToday}) => [
  for (var d = 0; d < reminderDaysAhead; d++)
    if (DateTime(now.year, now.month, now.day + d, minutes ~/ 60, minutes % 60) case final at when at.isAfter(now) && !(d == 0 && skipToday))
      at.millisecondsSinceEpoch,
];

/// Replaces the planned reminders: every day at [minutes] past midnight, or,
/// with [times], only at those moments. With neither, none.
Future<void> planReminders({int? minutes, List<int>? times, String title = '', String body = ''}) =>
    impl.plan(minutes: minutes, times: times, title: title, body: body);
