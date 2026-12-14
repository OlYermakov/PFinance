import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  test('note suggestions: own category and subcategories first, then the rest', () async {
    final s = AppStore(Repository(await openMemoryDatabase(newId())));
    s.fetchRatesNow = (_) async => null;
    await s.load();
    final food = Category(name: 'Food', type: TxType.expense);
    final market = Category(name: 'Market', type: TxType.expense, parentId: food.id);
    final home = Category(name: 'Home', type: TxType.expense);
    for (final c in [food, market, home]) {
      await s.saveCategory(c);
    }
    Future<void> add(String note, Category c) =>
        s.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: s.accounts.first.id, categoryId: c.id, date: DateTime.now(), note: note));
    await add('Lidl', market);
    await add('Lidl', market);
    await add('Leroy', home);

    expect(s.noteSuggestions(food.id, 'L'), ['Lidl', 'Leroy'], reason: 'subcategory notes count for the parent');
    expect(s.noteSuggestions(home.id, 'L'), ['Leroy', 'Lidl']);
    expect(s.noteSuggestions(null, 'li'), ['Lidl']);

    // a split part's own notes are suggested in part note fields
    await s.saveTxn(
      Txn(type: TxType.expense, amount: 100, accountId: s.accounts.first.id, categoryId: home.id, date: DateTime.now(), note: 'Lidl', partNote: 'Lampe'),
    );
    expect(s.partNoteSuggestions(home.id, 'La'), ['Lampe']);
    expect(s.partNoteSuggestions(food.id, 'L').first, 'Lidl');
    // split-part notes are suggested in a record's own note too
    expect(s.noteSuggestions(home.id, 'La'), ['Lampe']);

    // every match, not only the first six
    for (var i = 0; i < 9; i++) {
      await add('Shop $i', home);
    }
    expect(s.noteSuggestions(home.id, 'Shop').length, 9);

    // transfers suggest transfer notes only, and never leak into other records
    final acc2 = Account(name: 'Second', kind: AccountKind.savings, currency: s.baseCurrency);
    await s.saveAccount(acc2);
    await s.saveTxn(
      Txn(type: TxType.transfer, amount: 100, accountId: s.accounts.first.id, toAccountId: acc2.id, date: DateTime.now(), note: 'Savings top-up'),
    );
    expect(s.noteSuggestions(null, 'sav', transfer: true), ['Savings top-up']);
    expect(s.noteSuggestions(null, 'sav'), isEmpty);
    expect(s.noteSuggestions(null, 'Lidl', transfer: true), isEmpty);
  });
}
