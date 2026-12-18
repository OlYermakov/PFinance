// The snapshot the Home Screen widgets draw: goals and this month's expenses.
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';
import 'package:money_app/state/widget_snapshot.dart';

String n(Object? v) => '$v'.replaceAll(RegExp('[\u00a0\u202f]'), ' ');

void main() {
  test('goals and expenses as the widgets show them', () async {
    await initializeDateFormatting();
    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    final acc = store.accounts.first;
    final food = Category(name: 'Харчі', type: TxType.expense), home = Category(name: 'Комуналка', type: TxType.expense);
    await store.saveCategory(food);
    await store.saveCategory(home);
    final now = DateTime(2026, 12, 18, 12);
    Txn spend(int amount, Category c, DateTime d) => Txn(type: TxType.expense, amount: amount, accountId: acc.id, categoryId: c.id, date: d);
    // November: 3 000,00 in 30 days; December so far: 900,00 + 300,00.
    await store.saveTxn(spend(300000, home, DateTime(2026, 11, 10)));
    await store.saveTxn(spend(90000, home, DateTime(2026, 12, 2)));
    await store.saveTxn(spend(30000, food, DateTime(2026, 12, 5)));
    await store.saveTxn(Txn(type: TxType.income, amount: 200000, accountId: acc.id, date: DateTime(2026, 12, 1)));
    await store.saveGoal(Goal(name: 'Авто', emoji: '🚗', amount: 3000000, currency: store.baseCurrency, manual: 1290000, created: DateTime(2026, 1, 1)));

    final s = widgetSnapshot(store, now: now);
    final spendMap = s['spend'] as Map, goals = s['goals'] as Map;
    final cats = spendMap['cats'] as List;
    expect(cats.map((c) => (c as Map)['name']), ['Комуналка', 'Харчі']);
    expect((cats.first as Map)['pct'], '75%');
    expect((cats.first as Map)['share'], 1.0);
    expect((cats.last as Map)['color'], 'F5813F');
    expect(n(spendMap['total']), contains('1 200'));
    expect(n(spendMap['totalExact']), contains('1 200,00'));
    // One whole month with records: 3 000 / 30 days.
    expect(n(spendMap['day']), contains('100'));
    expect(n(spendMap['week']), contains('700'));
    expect(n(spendMap['perMonth']), contains('3 000'));
    // 1 200 by 18 December against 3 000 by 18 November.
    expect(n(spendMap['vs']), '−60 %');
    expect(spendMap['vsGood'], true);
    expect(spendMap['diffNeg'], false);

    expect(goals['count'], '1');
    expect(goals['pct'], 43);
    final g = (goals['items'] as List).single as Map;
    expect(g['name'], '🚗 Авто');
    expect(g['pct'], 43);
    expect(n(g['line']), contains('12 900'));
    expect(g['kind'], 'pace');

    // Budget: 1 000,00 for «Комуналка», 900,00 of it spent; 14 days left.
    await store.saveBudget(Budget(categoryId: home.id, amount: 100000, currency: store.baseCurrency));
    final s2 = widgetSnapshot(store, now: now);
    final budget = s2['budget'] as Map;
    expect(budget['has'], true);
    expect(n(budget['left']), contains('100'));
    expect(budget['leftNeg'], false);
    expect(budget['pct'], '90%');
    expect(n(budget['perDay']), startsWith('7')); // 100 / 14 days
    final row = (budget['rows'] as List).single as Map;
    expect(row['name'], 'Комуналка');
    expect(row['over'], false);
    expect(n(row['line']), contains('900'));

    // Accounts: the totals of the Accounts tab and the accounts themselves.
    final accounts = s2['accounts'] as Map;
    final items = accounts['items'] as List;
    expect(items.length, store.accounts.where((a) => !a.archived).length);
    expect((items.first as Map)['name'], isNotEmpty);
    expect(accounts['totalNeg'], store.netWorthBase().total < 0);

    // Month in short and the calendar of expenses.
    final month = s2['month'] as Map;
    expect(n(month['income']), contains('2 000'));
    expect(n(month['expense']), contains('1 200'));
    expect(month['totalNeg'], false);
    expect((month['line'] as List).length, 18); // one point a day up to today
    expect((month['prevLine'] as List).length, 30);
    expect((month['prevLine'] as List).last, 1.0); // November's 3 000 is the taller line
    expect((month['line'] as List).last, closeTo(0.4, 0.001));
    expect(month['todayIso'], '2026-12-18');
    final cal = s2['calendar'] as Map;
    final days = cal['days'] as List;
    expect(days.length, 31);
    expect(cal['lead'], 1); // 1 December 2026 is a Tuesday, the week starts on Monday
    expect((cal['weekdays'] as List).length, 7);
    expect(cal['weekends'], ['', '', '', '', '', 'sat', 'sun']);
    expect((days[4] as Map)['we'], 'sat'); // 5 December 2026
    expect((days[5] as Map)['we'], 'sun');
    expect((days[1] as Map)['level'], 1.0); // 2 December, the dearest day
    expect((days[4] as Map)['level'], closeTo(0.2 + 0.8 / 3, 0.001));
    expect((days[0] as Map)['level'], 0.0);
    expect((days[17] as Map)['iso'], '2026-12-18');
    expect(cal['quiet'], '16'); // 18 days so far, two of them with expenses
    expect(n(cal['topAmount']), contains('900'));
  });

  test('an empty book gives empty widgets, not an error', () async {
    await initializeDateFormatting();
    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    final s = widgetSnapshot(store, now: DateTime(2026, 12, 18));
    expect((s['spend'] as Map)['cats'], isEmpty);
    expect((s['goals'] as Map)['items'], isEmpty);
    expect((s['budget'] as Map)['has'], false);
    expect((s['budget'] as Map)['rows'], isEmpty);
    expect(((s['month'] as Map)['line'] as List).every((v) => v == 0), true);
    expect(((s['calendar'] as Map)['days'] as List).length, 31);
    expect((s['calendar'] as Map)['topDay'], '—');
  });
}
