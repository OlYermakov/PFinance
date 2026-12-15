import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  test('reset records only: quick, one rebuild, keeps the rest, queued for sync', () async {
    final repo = Repository(await openMemoryDatabase(newId()));
    final s = AppStore(repo);
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final food = Category(name: 'Food', type: TxType.expense);
    await s.saveCategory(food);
    final acc = s.accounts.first;
    const n = 3000;
    for (var i = 0; i < n; i++) {
      await repo.put(
        Txn(
          type: TxType.expense,
          amount: 100 + i,
          accountId: acc.id,
          categoryId: food.id,
          date: DateTime(2026, 1, 1).add(Duration(hours: i)),
          note: 'n$i',
        ),
      );
    }
    await s.saveBudget(Budget(categoryId: food.id, amount: 5000, currency: 'EUR'));
    await s.saveGoal(Goal(name: 'Car', amount: 100000, currency: 'EUR'));
    await s.saveRepeat(
      RepeatRule(
        template: Txn(type: TxType.expense, amount: 9, accountId: acc.id, categoryId: food.id, date: DateTime(2026, 1, 1)),
        every: RepeatEvery.month,
        start: DateTime(2030, 1, 1),
      ),
    );
    await s.load();
    expect(s.txns.length, n);
    final accounts = s.accounts.length, categories = s.categoriesOf(TxType.expense).length;

    var rebuilds = 0;
    s.addListener(() => rebuilds++);
    final sw = Stopwatch()..start();
    await s.resetContents();
    sw.stop();
    // ignore: avoid_print
    print('resetContents of $n records: ${sw.elapsedMilliseconds} ms, $rebuilds rebuilds');

    expect(s.txns, isEmpty);
    expect(s.budgets, isEmpty);
    expect(s.repeats, isEmpty);
    expect(s.accounts.length, accounts);
    expect(s.categoriesOf(TxType.expense).length, categories);
    expect(s.goals.length, 1);
    expect(rebuilds, lessThan(5));
    expect(sw.elapsed, lessThan(const Duration(seconds: 5)));
    // in the trash, and every record queued as a deletion for the other devices
    expect(s.trash().length, n);
    final pending = await repo.pending();
    expect(pending.where((r) => r.kind == 'txn' && r.deleted).length, n);
    // it stays so after reopening
    await s.load();
    expect(s.txns, isEmpty);
    expect(s.trash().length, n);
  });
}
