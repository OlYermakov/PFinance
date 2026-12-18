// The daily reminder: which moments are planned.
import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/reminder.dart';

void main() {
  test('reminders are planned 30 days ahead, today only while it is still to come', () {
    DateTime at(int ms) => DateTime.fromMillisecondsSinceEpoch(ms);
    final morning = DateTime(2026, 12, 18, 9, 30);

    // 21:00 is still ahead: today is the first one.
    final ahead = reminderTimes(morning, 21 * 60, skipToday: false);
    expect(ahead.length, reminderDaysAhead);
    expect(at(ahead.first), DateTime(2026, 12, 18, 21));
    expect(at(ahead.last), DateTime(2027, 1, 16, 21));

    // Today already has records: the first one is tomorrow's.
    final skipped = reminderTimes(morning, 21 * 60, skipToday: true);
    expect(skipped.length, reminderDaysAhead - 1);
    expect(at(skipped.first), DateTime(2026, 12, 19, 21));

    // 08:00 has passed: tomorrow, whatever today holds.
    expect(at(reminderTimes(morning, 8 * 60, skipToday: false).first), DateTime(2026, 12, 19, 8));
  });
}
