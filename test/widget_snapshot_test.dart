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
  });

  test('an empty book gives empty widgets, not an error', () async {
    await initializeDateFormatting();
    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    final s = widgetSnapshot(store, now: DateTime(2026, 12, 18));
    expect((s['spend'] as Map)['cats'], isEmpty);
    expect((s['goals'] as Map)['items'], isEmpty);
  });
}
