import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  test('goals: saved from linked accounts plus manual, pace and persistence', () async {
    final s = AppStore(Repository(await openMemoryDatabase(newId())));
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final acc = s.accounts.first;
    final start = s.balanceOf(acc);
    final now = DateTime(2026, 12, 7, 12);
    await s.saveTxn(Txn(type: TxType.income, amount: 100000, accountId: acc.id, date: DateTime(2026, 8, 1)));
    await s.saveTxn(Txn(type: TxType.income, amount: 60000, accountId: acc.id, date: DateTime(2026, 11, 1)));

    final g = Goal(
      name: 'Trip',
      amount: start + 400000,
      currency: acc.currency,
      deadline: DateTime(2027, 6, 30),
      accountIds: [acc.id],
      manual: 20000,
      startSaved: start,
      created: DateTime(2026, 6, 7),
    );
    await s.saveGoal(g);

    expect(s.goalSaved(g), start + 180000);
    final p = s.goalPace(g, now: now);
    expect(p.left, 220000);
    expect(p.monthsLeft, 6);
    expect(p.perMonth, (220000 / 6).ceil());
    // Straight line from creation (start) to the deadline (start + 400 000).
    final part = now.difference(g.created).inMinutes / DateTime(2027, 6, 30).difference(g.created).inMinutes;
    // The line starts from the accounts + manual on the day the goal was set.
    expect(p.behind, 20000 + (380000 * part).round() - 180000);
    expect(p.behind, greaterThan(0));
    // Since Sep 7: only the November income.
    expect(p.avg3, 20000);

    // A stale start (e.g. an account unlinked later) must not inflate the lag.
    expect(s.goalPace(g.copyWith(startSaved: start + 290000), now: now).behind, p.behind);

    // Without a deadline there is no pace.
    final free = g.copyWith(deadline: () => null);
    expect(s.goalPace(free, now: now).perMonth, isNull);
    expect(s.goalPace(free, now: now).behind, 0);

    final again = AppStore(s.repo);
    again.fetchRatesNow = (_) async => null;
    await again.load();
    expect(again.goals.single.name, 'Trip');
    expect(again.goals.single.accountIds, [acc.id]);
    await again.deleteGoal(again.goals.single);
    expect(again.goals, isEmpty);
  });
}
