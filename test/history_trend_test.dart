import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/ui/accounts_page.dart';
import 'package:money_app/ui/widgets.dart';

void main() {
  Widget app(List<int> values, List<int> steps, List<int> swipes) => MaterialApp(
    home: Scaffold(
      body: SwipePeriods(
        onStep: swipes.add,
        child: ListView(
          children: [
            SizedBox(
              width: 350,
              child: HistoryTrend(
                labels: [for (var i = 0; i < values.length; i++) '$i'],
                values: values,
                selected: values.length - 3,
                currency: 'EUR',
                color: Colors.red,
                onTap: (_) {},
                onStep: steps.add,
              ),
            ),
            const SizedBox(height: 400),
          ],
        ),
      ),
    ),
  );

  testWidgets('edge arrows step the period', (t) async {
    final steps = <int>[], swipes = <int>[];
    await t.pumpWidget(app(List.generate(20, (i) => i * 100), steps, swipes));
    await t.pumpAndSettle();
    await t.tap(find.byIcon(Icons.keyboard_double_arrow_left_rounded));
    await t.tap(find.byIcon(Icons.keyboard_double_arrow_right_rounded));
    expect(steps, [-1, 1]);
    expect(swipes, isEmpty);
  });

  testWidgets('a long chart scrolls instead of switching the period', (t) async {
    final steps = <int>[], swipes = <int>[];
    await t.pumpWidget(app(List.generate(20, (i) => i * 100), steps, swipes));
    await t.pumpAndSettle();
    final sc = find.byType(SingleChildScrollView);
    final before = t.widget<SingleChildScrollView>(sc).controller!.offset;
    await t.fling(sc, const Offset(300, 0), 1000);
    await t.pumpAndSettle();
    expect(t.widget<SingleChildScrollView>(sc).controller!.offset, lessThan(before));
    expect(swipes, isEmpty);
  });

  testWidgets('a swipe outside the chart switches the period', (t) async {
    final steps = <int>[], swipes = <int>[];
    await t.pumpWidget(app(List.generate(20, (i) => i * 100), steps, swipes));
    await t.pumpAndSettle();
    await t.flingFrom(const Offset(200, 500), const Offset(-300, 0), 1000);
    await t.pumpAndSettle();
    expect(swipes, [1]);
  });

  test('sumByPeriod puts each record into its period in one pass', () {
    Txn t(int y, int m, int d, int a) => Txn(type: TxType.expense, amount: a, accountId: 'a', date: DateTime(y, m, d));
    final starts = [DateTime(2026, 1), DateTime(2026, 2), DateTime(2026, 3)];
    final txns = [t(2025, 12, 31, 1), t(2026, 1, 1, 10), t(2026, 1, 31, 20), t(2026, 2, 15, 300), t(2026, 3, 31, 4000), t(2026, 4, 1, 50000)];
    expect(sumByPeriod(txns, starts, DateTime(2026, 4), (x) => x.amount), [30, 300, 4000]);
    expect(sumByPeriod(txns, const [], DateTime(2026, 4), (x) => x.amount), isEmpty);
  });
}
