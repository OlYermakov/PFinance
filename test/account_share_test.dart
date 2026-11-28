import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/ui/accounts_page.dart';

void main() {
  test('account share of assets and liabilities', () {
    expect(accountShare(2500, 10000, -4000), '25,0 %');
    expect(accountShare(-1000, 10000, -4000), '25,0 %');
    expect(accountShare(1, 100000, 0), '<0,1 %');
    expect(accountShare(0, 10000, 0), isNull);
    expect(accountShare(-500, 10000, 0), isNull);
  });
}
