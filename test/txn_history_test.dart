import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  test('history keeps earlier versions; trash lists and restores deleted records', () async {
    final s = AppStore(Repository(await openMemoryDatabase(newId())));
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final food = Category(name: 'Food', type: TxType.expense);
    await s.saveCategory(food);
    final t = Txn(type: TxType.expense, amount: 100, accountId: s.accounts.first.id, categoryId: food.id, date: DateTime(2026, 12, 1), note: 'Lidl');
    await s.saveTxn(t);
    expect(s.txns.single.history, isEmpty);

    // an edit keeps the old version; saving the same content again adds nothing
    await s.saveTxn(Txn(id: t.id, type: TxType.expense, amount: 250, accountId: t.accountId, categoryId: food.id, date: t.date, note: 'Lidl'));
    await s.saveTxn(Txn(id: t.id, type: TxType.expense, amount: 250, accountId: t.accountId, categoryId: food.id, date: t.date, note: 'Lidl'));
    var cur = s.txns.single;
    expect(cur.amount, 250);
    expect(cur.history.length, 1);
    expect(cur.history.single.content['amount'], 100);

    // it survives storage and sync (JSON)
    expect(Txn.fromJson(cur.toJson()).history.single.content['note'], 'Lidl');

    // bringing the old version back puts the current one into history
    await s.revertTxn(cur, cur.history.single);
    cur = s.txns.single;
    expect(cur.amount, 100);
    expect(cur.history.map((h) => h.content['amount']), [100, 250]);

    // delete → trash → restore, history kept
    await s.deleteTxn(cur);
    expect(s.txns, isEmpty);
    expect(s.trash().single.id, t.id);
    await s.restoreTxn(s.trash().single);
    expect(s.txns.single.amount, 100);
    expect(s.txns.single.history.length, 2);
    expect(s.trash(), isEmpty);

    // at most TxnRev.keep versions
    for (var i = 0; i < TxnRev.keep + 5; i++) {
      await s.saveTxn(Txn(id: t.id, type: TxType.expense, amount: 1000 + i, accountId: t.accountId, categoryId: food.id, date: t.date));
    }
    expect(s.txns.single.history.length, TxnRev.keep);
  });

  test('a split receipt goes to the trash as one record and comes back whole', () async {
    final s = AppStore(Repository(await openMemoryDatabase(newId())));
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final a = Category(name: 'A', type: TxType.expense), b = Category(name: 'B', type: TxType.expense);
    await s.saveCategory(a);
    await s.saveCategory(b);
    final acc = s.accounts.first.id;
    final d = DateTime(2026, 12, 2);
    await s.saveSplit([
      Txn(type: TxType.expense, amount: 300, accountId: acc, categoryId: a.id, date: d, splitId: 'r1'),
      Txn(type: TxType.expense, amount: 200, accountId: acc, categoryId: b.id, date: d, splitId: 'r1'),
    ]);
    await s.deleteTxn(s.txns.first);
    expect(s.trash().length, 1);
    expect(s.deletedWith(s.trash().single).length, 2);
    await s.restoreTxn(s.trash().single);
    expect(s.txns.length, 2);
  });
}
