import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  test('split receipt: parts count apart, the account once, delete and restore as a whole', () async {
    final s = AppStore(Repository(await openMemoryDatabase(newId())));
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final acc = s.accounts.first;
    final before = s.balanceOf(acc);
    final food = Category(name: 'Food', type: TxType.expense);
    final home = Category(name: 'Home', type: TxType.expense);
    await s.saveCategory(food);
    await s.saveCategory(home);
    final id = newId();
    final day = DateTime(2026, 12, 6, 12);
    Txn part(int amount, Category c) => Txn(type: TxType.expense, amount: amount, accountId: acc.id, categoryId: c.id, date: day, note: 'Shop', splitId: id);
    final a = part(5500, food), b = part(2500, home);
    await s.saveSplit([a, b]);

    expect(s.balanceOf(acc), before - 8000);
    expect(s.splitParts(id).map((t) => t.amount), [5500, 2500]);
    expect(s.splitTotal(id), 8000);
    expect(s.txns.where((t) => t.categoryId == home.id).single.amount, 2500);

    // Editing drops a removed part.
    await s.saveSplit([
      Txn.fromJson({...a.toJson(), 'amount': 8000}),
    ], oldSplitId: id);
    expect(s.splitParts(id).length, 1);
    expect(s.balanceOf(acc), before - 8000);

    await s.saveSplit([a, b], oldSplitId: id);
    await s.deleteTxn(b);
    expect(s.splitParts(id), isEmpty);
    expect(s.balanceOf(acc), before);
    await s.restoreTxn(b);
    expect(s.splitParts(id).length, 2);

    expect(Txn.fromJson(b.toJson()).splitId, id);
  });
}
