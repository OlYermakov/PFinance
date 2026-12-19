import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'edit_transaction.dart' show openTxnEditor;
import 'format.dart';
import 'goals_page.dart' show openGoals;
import 'home.dart' show AddButton;
import 'more_page.dart' show currencySymbol;
import 'stats_page.dart' show slicesFor, CategoryRow, Slice;
import 'theme.dart';
import 'widgets.dart';
import '../l10n/l10n.dart';
import 'pwa.dart';

Map<AccountKind, (String, IconData)> get kindLabels => {
  AccountKind.cash: (tr('Готівка'), Icons.payments_outlined),
  AccountKind.card: (tr('Картки'), Icons.credit_card_rounded),
  AccountKind.bank: (tr('Банк'), Icons.account_balance_outlined),
  AccountKind.savings: (tr('Заощадження'), Icons.savings_outlined),
  AccountKind.credit: (tr('Кредити'), Icons.credit_score_outlined),
  AccountKind.investment: (tr('Інвестиції'), Icons.trending_up_rounded),
  AccountKind.other: (tr('Інше'), Icons.wallet_outlined),
};

String groupOf(Account a) => (a.group?.trim().isNotEmpty ?? false) ? a.group!.trim() : kindLabels[a.kind]!.$1;

/// Change of an account's balance caused by [t].
int accountDelta(Txn t, String accountId) {
  var d = 0;
  if (t.accountId == accountId) d += t.type == TxType.income ? t.amount : -t.amount;
  if (t.type == TxType.transfer && t.toAccountId == accountId) d += t.toAmount ?? t.amount;
  return d;
}

// ---- Main list --------------------------------------------------------------------

class AccountsPage extends StatelessWidget {
  const AccountsPage({super.key});

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = AppPalette.of(context);
    final scheme = Theme.of(context).colorScheme;
    final base = store.baseCurrency;
    final nw = store.netWorthBase();
    final groups = <String, List<Account>>{};
    for (final a in store.accounts.where((a) => !a.archived)) {
      groups.putIfAbsent(groupOf(a), () => []).add(a);
    }
    final hidden = store.accounts.where((a) => a.archived).length;
    final muted = scheme.onSurfaceVariant;

    Widget stat(String label, int v, Color? color) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 12, color: muted)),
          const SizedBox(height: 1),
          FittedBox(
            child: AnimatedMoney(
              v,
              base,
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15, color: color),
            ),
          ),
        ],
      ),
    );

    return SafeArea(
      bottom: false,
      // MM: the title and totals stay put; only the accounts scroll.
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                Row(
                  children: [
                    // Savings goals; the badge counts goals behind their pace.
                    SizedBox(
                      width: 80,
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: IconButton(
                          visualDensity: VisualDensity.compact,
                          tooltip: tr('Цілі'),
                          icon: Badge(
                            isLabelVisible: store.goalsBehind > 0,
                            label: Text('${store.goalsBehind}'),
                            backgroundColor: p.expense,
                            textColor: Colors.white,
                            offset: const Offset(6, -5),
                            child: const CrosshairIcon(),
                          ),
                          onPressed: () => openGoals(context),
                        ),
                      ),
                    ),
                    Expanded(
                      child: Text(
                        tr('Рахунки'),
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600, fontSize: 15.5),
                      ),
                    ),
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      tooltip: tr('Редагувати список'),
                      icon: const Icon(Icons.edit_outlined),
                      onPressed: () => _push(context, const EditAccountsPage()),
                    ),
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      tooltip: tr('Новий рахунок'),
                      icon: const Icon(Icons.add_rounded),
                      onPressed: () => editAccount(context),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                GradientCard(
                  padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                  child: Row(
                    children: [
                      stat(tr('Активи'), nw.assets, incomeColor(context, store)),
                      stat(tr('Пасиви'), -nw.liabilities, p.expense),
                      stat(tr('Разом'), nw.total, null),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
              children: [
                for (final e in groups.entries) ...[
                  const SizedBox(height: 10),
                  Builder(
                    builder: (context) {
                      var inc = 0, exc = 0;
                      for (final a in e.value) {
                        final v = store.toBase(store.balanceOf(a), a.currency);
                        if (a.includeInTotal) {
                          inc += v;
                        } else {
                          exc += v;
                        }
                      }
                      final anyInc = e.value.any((a) => a.includeInTotal), anyExc = e.value.any((a) => !a.includeInTotal);
                      return Padding(
                        padding: const EdgeInsets.fromLTRB(8, 0, 8, 4),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                e.key,
                                style: TextStyle(color: muted, fontWeight: FontWeight.w500, fontSize: 15),
                              ),
                            ),
                            if (anyExc) Text(money(exc, base), style: TextStyle(color: muted)),
                            if (anyExc && anyInc) const SizedBox(width: 16),
                            if (anyInc)
                              Text(
                                money(inc, base),
                                style: TextStyle(color: inc < 0 ? p.expense : incomeColor(context, store), fontWeight: FontWeight.w700),
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                  GlassCard(
                    radius: 22,
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(
                      children: [
                        for (final (i, a) in e.value.indexed) ...[
                          if (i > 0) Divider(height: 1, indent: 16, color: hairline(context, 0.06)),
                          _AccountRow(account: a, assets: nw.assets, liabilities: nw.liabilities),
                        ],
                      ],
                    ),
                  ),
                ],
                if (hidden > 0)
                  Padding(
                    padding: const EdgeInsets.only(top: 14),
                    child: Center(
                      child: TextButton(onPressed: () => _push(context, const EditAccountsPage()), child: Text(tr('Приховані рахунки: {0}', [hidden]))),
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    tr('Сірим показано рахунки, що не входять у загальні підсумки.'),
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

void _push(BuildContext context, Widget page) => Navigator.of(context).push(AppRoute<void>(builder: (_) => AuroraBackground(child: page)));

/// Share of an account in the totals, e.g. «12,3 %». Asset accounts are a
/// share of «Активи», accounts in debt a share of «Пасиви»; null when the
/// account is outside the totals or empty.
String? accountShare(int balanceBase, int assets, int liabilities) {
  final whole = balanceBase >= 0 ? assets : liabilities;
  if (balanceBase == 0 || whole == 0) return null;
  final pct = balanceBase / whole * 100;
  if (pct < 0.05) return '<0,1 %';
  return '${pct.toStringAsFixed(1).replaceAll('.', ',')} %';
}

class _AccountRow extends StatelessWidget {
  const _AccountRow({required this.account, required this.assets, required this.liabilities});
  final Account account;
  final int assets, liabilities;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final balance = store.balanceOf(account);
    final cycle = store.prefs.cardDisplay == 'balance' ? store.cardCycle(account) : null;
    final color = !account.includeInTotal
        ? scheme.onSurfaceVariant
        : balance < 0
        ? AppPalette.of(context).expense
        : incomeColor(context, store);
    final share = account.includeInTotal ? accountShare(store.toBase(balance, account.currency), assets, liabilities) : null;
    return InkWell(
      onTap: () => _push(context, AccountPage(account: account)),
      onLongPress: () => editAccount(context, existing: account),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
        child: Row(
          children: [
            Container(
              width: 4,
              height: 20,
              decoration: BoxDecoration(color: Color(account.color), borderRadius: BorderRadius.circular(2)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(account.name, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500)),
                  if (cycle != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      tr('До сплати {0} · до {1}.{2}', [money(-cycle.payable, account.currency), cycle.due.day, cycle.due.month.toString().padLeft(2, '0')]),
                      style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant),
                    ),
                    Text(
                      tr('Поточний цикл {0}', [money(cycle.outstanding, account.currency)]),
                      style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant),
                    ),
                  ],
                ],
              ),
            ),
            if (share != null) ...[Text(share, style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant)), const SizedBox(width: 10)],
            AnimatedMoney(
              balance,
              account.currency,
              style: TextStyle(fontWeight: FontWeight.w500, fontSize: 15, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

/// Kept for older call sites: opens the account page.
void openStatement(BuildContext context, Account a) => _push(context, AccountPage(account: a));

// ---- Account page: daily / monthly / annually -----------------------------------------

enum _AccView { day, month, year }

class AccountPage extends StatefulWidget {
  const AccountPage({super.key, required this.account});
  final Account account;

  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  _AccView _view = _AccView.day;
  late DateTime _month = StoreScope.read(context).currentPeriod;
  late int _year = DateTime.now().year;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final a = store.account(widget.account.id) ?? widget.account;
    final cur = a.currency;
    final p = AppPalette.of(context);
    final scheme = Theme.of(context).colorScheme;
    final muted = scheme.onSurfaceVariant;

    // Running balance after every record, oldest first.
    final all = store.txns.where((t) => t.accountId == a.id || t.toAccountId == a.id).toList()
      ..sort((x, y) {
        final c = x.date.compareTo(y.date);
        return c != 0 ? c : x.updatedAt.compareTo(y.updatedAt);
      });
    final after = <String, int>{};
    var run = a.initialBalance;
    for (final t in all) {
      run += accountDelta(t, a.id);
      after[t.id] = run;
    }
    int balanceAt(DateTime end) {
      var b = a.initialBalance;
      for (final t in all) {
        if (!t.date.isBefore(end)) break;
        b += accountDelta(t, a.id);
      }
      return b;
    }

    ({int dep, int wd}) sums(DateTime s, DateTime e) {
      var dep = 0, wd = 0;
      for (final t in all) {
        if (t.date.isBefore(s) || !t.date.isBefore(e)) continue;
        final d = accountDelta(t, a.id);
        if (d >= 0) {
          dep += d;
        } else {
          wd -= d;
        }
      }
      return (dep: dep, wd: wd);
    }

    final firstYear = all.isEmpty ? DateTime.now().year : all.first.date.year;
    final ({DateTime start, DateTime end}) range = switch (_view) {
      _AccView.day => store.periodRange(_month),
      _AccView.month => (start: store.periodRange(DateTime(_year, 1)).start, end: store.periodRange(DateTime(_year + 1, 1)).start),
      _AccView.year => (start: DateTime(firstYear), end: DateTime(DateTime.now().year + 2)),
    };
    final total = sums(range.start, range.end);
    final title = switch (_view) {
      _AccView.day => store.prefs.monthStartDay == 1 ? monthTitle(_month) : rangeTitle(range.start, range.end.subtract(const Duration(days: 1))),
      _AccView.month => '$_year',
      _AccView.year => '$firstYear – ${DateTime.now().year}',
    };

    Widget cell(String label, String v, Color? c) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: muted)),
          const SizedBox(height: 2),
          FittedBox(
            child: Text(
              v,
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15, color: c),
            ),
          ),
        ],
      ),
    );
    String plain(int v) => money(v, cur).replaceAll(RegExp(r'[^\d\s ,.−+-]'), '').trim();

    final Widget body = switch (_view) {
      _AccView.day => _dayList(store, a, all, after, range, muted, p, scheme),
      _AccView.month => Column(
        children: [
          for (var m = 12; m >= 1; m--)
            () {
              final r = store.periodRange(DateTime(_year, m));
              final s = sums(r.start, r.end);
              final now = DateTime.now();
              return _PeriodRow(
                title: monthTitle(DateTime(_year, m)).split(' ').first,
                subtitle: '${r.start.day}.${r.start.month}. – ${r.end.subtract(const Duration(days: 1)).day}.${r.end.subtract(const Duration(days: 1)).month}.',
                dep: s.dep,
                wd: s.wd,
                end: balanceAt(r.end),
                currency: cur,
                current: !now.isBefore(r.start) && now.isBefore(r.end),
                onTap: () => setState(() {
                  _month = DateTime(_year, m);
                  _view = _AccView.day;
                }),
              );
            }(),
        ],
      ),
      _AccView.year => Column(
        children: [
          for (var y = DateTime.now().year + 1; y >= firstYear; y--)
            () {
              final s = sums(DateTime(y), DateTime(y + 1));
              return _PeriodRow(
                title: '$y',
                subtitle: '1.1.$y – 31.12.$y',
                dep: s.dep,
                wd: s.wd,
                end: balanceAt(DateTime(y + 1)),
                currency: cur,
                current: y == DateTime.now().year,
                onTap: () => setState(() {
                  _year = y;
                  _view = _AccView.month;
                }),
              );
            }(),
        ],
      ),
    };

    return Scaffold(
      appBar: AppBar(
        title: Text(a.name),
        centerTitle: true,
        actions: [
          IconButton(
            tooltip: tr('Графік'),
            icon: const Icon(Icons.bar_chart_rounded),
            onPressed: () => _push(context, _AccountChartPage(account: a)),
          ),
          IconButton(
            tooltip: tr('Змінити рахунок'),
            icon: const Icon(Icons.edit_outlined),
            onPressed: () => editAccount(context, existing: a),
          ),
        ],
      ),
      floatingActionButton: AddButton(accountId: a.id),
      // MM: period, tabs and totals stay put; only the records scroll.
      // Swipe left / right steps the month (by days) or the year (by months).
      body: SwipePeriods(
        onStep: (d) => setState(() {
          if (_view == _AccView.day) {
            _month = DateTime(_month.year, _month.month + d);
          } else if (_view == _AccView.month) {
            _year += d;
          }
        }),
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                children: [
                  Row(
                    children: [
                      if (_view != _AccView.year)
                        IconButton(
                          icon: const Icon(Icons.chevron_left_rounded),
                          onPressed: () => setState(() => _view == _AccView.day ? _month = DateTime(_month.year, _month.month - 1) : _year--),
                        )
                      else
                        const SizedBox(width: 48),
                      Expanded(
                        child: Text(
                          title,
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                      if (_view != _AccView.year)
                        IconButton(
                          icon: const Icon(Icons.chevron_right_rounded),
                          onPressed: () => setState(() => _view == _AccView.day ? _month = DateTime(_month.year, _month.month + 1) : _year++),
                        )
                      else
                        const SizedBox(width: 48),
                    ],
                  ),
                  PillTabs<_AccView>(
                    value: _view,
                    items: {_AccView.day: tr('По днях'), _AccView.month: tr('По місяцях'), _AccView.year: tr('По роках')},
                    onChanged: (v) => setState(() => _view = v),
                  ),
                  const SizedBox(height: 8),
                  GlassCard(
                    radius: 20,
                    padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 6),
                    child: Row(
                      children: [
                        cell(tr('Надходження'), plain(total.dep), incomeColor(context, store)),
                        cell(tr('Списання'), plain(total.wd), p.expense),
                        cell(tr('Разом'), plain(total.dep - total.wd), null),
                        if (_view != _AccView.year) cell(tr('Баланс'), plain(balanceAt(range.end)), null),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 100), children: [body]),
            ),
          ],
        ),
      ),
    );
  }

  Widget _dayList(
    AppStore store,
    Account a,
    List<Txn> all,
    Map<String, int> after,
    ({DateTime start, DateTime end}) r,
    Color muted,
    AppPalette p,
    ColorScheme scheme,
  ) {
    final list = all.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end)).toList().reversed.toList();
    if (list.isEmpty) return EmptyState(icon: Icons.receipt_long_outlined, text: tr('Записів за цей період немає'));
    final days = <DateTime, List<Txn>>{};
    for (final t in list) {
      days.putIfAbsent(DateTime(t.date.year, t.date.month, t.date.day), () => []).add(t);
    }
    final cur = a.currency;
    return Column(
      children: [
        for (final e in days.entries) ...[
          GlassCard(
            radius: 20,
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Column(
              children: [
                // MM: tapping the date line starts a new record on that day
                // in this account.
                InkWell(
                  onTap: () => openTxnEditor(context, date: e.key, accountId: a.id),
                  child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 5, 14, 5),
                  child: Row(
                    children: [
                      Text('${e.key.day}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                        decoration: BoxDecoration(
                          color: (weekendColor(context, e.key.weekday) ?? scheme.primary).withValues(alpha: 0.25),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          weekdayShort(e.key),
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: weekendColor(context, e.key.weekday)),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text('${e.key.month.toString().padLeft(2, '0')}.${e.key.year}', style: TextStyle(color: muted, fontSize: 12)),
                      const Spacer(),
                      Text(
                        money(e.value.map((t) => accountDelta(t, a.id)).where((d) => d > 0).fold(0, (s, d) => s + d), cur),
                        style: TextStyle(color: scheme.primary, fontSize: 14.5, fontWeight: FontWeight.w500),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        money(-e.value.map((t) => accountDelta(t, a.id)).where((d) => d < 0).fold(0, (s, d) => s + d), cur),
                        style: TextStyle(color: p.expense, fontSize: 14.5, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
                ),
                for (final t in e.value) ...[
                  Divider(height: 1, color: hairline(context, 0.06)),
                  InkWell(
                    onTap: () => openTxnEditor(context, existing: t),
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(14, 6, 14, 6),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SizedBox(
                            width: 92,
                            child: Text(
                              t.type == TxType.transfer
                                  ? tr('Переказ')
                                  : [
                                      store.topCategory(t.categoryId)?.name ?? tr('Без категорії'),
                                      if (store.category(t.categoryId)?.parentId != null) store.category(t.categoryId)!.name,
                                    ].join('\n'),
                              style: TextStyle(color: muted, fontSize: 11.5),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  t.type == TxType.transfer
                                      ? '${store.account(t.accountId)?.name ?? '?'} → ${store.account(t.toAccountId)?.name ?? '?'}'
                                      : t.note,
                                  style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500),
                                ),
                                if (t.type == TxType.transfer && t.note.isNotEmpty) Text(t.note, style: TextStyle(color: muted, fontSize: 11.5)),
                                if (t.type != TxType.transfer) Text(a.name, style: TextStyle(color: muted, fontSize: 11.5)),
                              ],
                            ),
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                money(accountDelta(t, a.id).abs(), cur),
                                style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500, color: accountDelta(t, a.id) >= 0 ? incomeColor(context, store) : p.expense),
                              ),
                              Text(tr('Баланс {0}', [money(after[t.id] ?? 0, cur)]), style: TextStyle(color: muted, fontSize: 11.5)),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 10),
        ],
      ],
    );
  }
}

class _PeriodRow extends StatelessWidget {
  const _PeriodRow({
    required this.title,
    required this.subtitle,
    required this.dep,
    required this.wd,
    required this.end,
    required this.currency,
    required this.current,
    required this.onTap,
  });
  final String title;
  final String subtitle;
  final int dep;
  final int wd;
  final int end;
  final String currency;
  final bool current;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = scheme.onSurfaceVariant;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: GlassCard(
        radius: 18,
        tint: current ? scheme.primary : null,
        onTap: onTap,
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  Text(subtitle, style: TextStyle(color: muted, fontSize: 12)),
                ],
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  money(dep, currency),
                  style: TextStyle(color: scheme.primary, fontWeight: FontWeight.w600),
                ),
                Text(money(dep - wd, currency, sign: true), style: TextStyle(color: muted, fontSize: 12)),
              ],
            ),
            const SizedBox(width: 18),
            SizedBox(
              width: 100,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    money(wd, currency),
                    style: TextStyle(color: p.expense, fontWeight: FontWeight.w600),
                  ),
                  Text('(${money(end, currency)})', style: TextStyle(color: muted, fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---- Balance chart -----------------------------------------------------------------

class _AccountChartPage extends StatefulWidget {
  const _AccountChartPage({required this.account});
  final Account account;

  @override
  State<_AccountChartPage> createState() => _AccountChartPageState();
}

enum _ChartPeriod { week, month, year }

class _AccountChartPageState extends State<_AccountChartPage> {
  _ChartPeriod _period = _ChartPeriod.month;
  late DateTime _anchor = DateTime.now();

  /// The period [i] steps away from the one holding [_anchor].
  ({String label, DateTime start, DateTime end}) _pointAt(AppStore store, int i) {
    switch (_period) {
      case _ChartPeriod.week:
        final w = store.weekOf(_anchor);
        final s = DateTime(w.year, w.month, w.day + 7 * i);
        return (label: '${s.day}.${s.month.toString().padLeft(2, '0')}', start: s, end: DateTime(s.year, s.month, s.day + 7));
      case _ChartPeriod.month:
        final m = DateTime(_anchor.year, _anchor.month + i);
        final r = store.periodRange(m);
        return (label: monthTitle(m).substring(0, 3), start: r.start, end: r.end);
      case _ChartPeriod.year:
        return (label: '${_anchor.year + i}', start: DateTime(_anchor.year + i), end: DateTime(_anchor.year + i + 1));
    }
  }

  void _step(int d) => setState(() {
    _anchor = switch (_period) {
      _ChartPeriod.week => DateTime(_anchor.year, _anchor.month, _anchor.day + 7 * d),
      _ChartPeriod.month => DateTime(_anchor.year, _anchor.month + d),
      _ChartPeriod.year => DateTime(_anchor.year + d, _anchor.month),
    };
  });

  Future<void> _pickPeriod() async {
    final v = await chooseOption(context, tr('Період'), {
      _ChartPeriod.week: tr('Тижні'),
      _ChartPeriod.month: tr('Місяці'),
      _ChartPeriod.year: tr('Раз в рік'),
    }, _period);
    if (v != null && mounted) setState(() => _period = v);
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final a = store.account(widget.account.id) ?? widget.account;
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final all = store.txns.where((t) => t.accountId == a.id || t.toAccountId == a.id).toList();
    int balanceAt(DateTime end) => a.initialBalance + all.where((t) => t.date.isBefore(end)).fold(0, (s, t) => s + accountDelta(t, a.id));

    // MM: the whole history scrolls sideways; the selected period sits
    // right of the middle with two periods after it.
    final first = all.isEmpty ? _anchor : all.map((t) => t.date).reduce((x, y) => x.isBefore(y) ? x : y);
    var back = 4;
    while (back < 120 && _pointAt(store, -back).start.isAfter(first)) {
      back++;
    }
    final points = [for (var i = -back; i <= 2; i++) _pointAt(store, i)];
    final values = [for (final pt in points) balanceAt(pt.end)];
    final sel = points[back];
    final inPeriod = all.where((t) => !t.date.isBefore(sel.start) && t.date.isBefore(sel.end)).toList();
    final inc = slicesFor(store, inPeriod.where((t) => t.type == TxType.income && t.accountId == a.id));
    final exp = slicesFor(store, inPeriod.where((t) => t.type == TxType.expense && t.accountId == a.id));
    // Transfers grouped by the other account, as in MM.
    (List<Slice>, List<String>) transfers(bool out) {
      final by = <String, int>{};
      for (final t in inPeriod.where((t) => t.type == TxType.transfer && (out ? t.accountId == a.id : t.toAccountId == a.id))) {
        final other = out ? t.toAccountId : t.accountId;
        if (other != null) by[other] = (by[other] ?? 0) + store.baseAmount(t);
      }
      final ids = by.keys.toList()..sort((x, y) => by[y]!.compareTo(by[x]!));
      return ([for (final id in ids) Slice(null, by[id]!)], [for (final id in ids) store.account(id)?.name ?? '—']);
    }

    final (outT, outN) = transfers(true);
    final (inT, inN) = transfers(false);
    int sum(List<Slice> l) => l.fold<int>(0, (s, x) => s + x.amount);
    final base = store.baseCurrency;
    final title = switch (_period) {
      _ChartPeriod.week => rangeTitle(sel.start, sel.end.subtract(const Duration(days: 1))),
      _ChartPeriod.month => monthTitle(_anchor),
      _ChartPeriod.year => '${_anchor.year}',
    };
    final short = switch (_period) {
      _ChartPeriod.week => tr('Т'),
      _ChartPeriod.month => tr('М'),
      _ChartPeriod.year => tr('Р'),
    };

    return Scaffold(
      appBar: AppBar(
        title: Text(a.name),
        centerTitle: true,
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: OutlinedButton(
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(56, 36),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                shape: const StadiumBorder(),
              ),
              onPressed: _pickPeriod,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(short, style: const TextStyle(fontWeight: FontWeight.w700)),
                  const Icon(Icons.expand_more_rounded, size: 18),
                ],
              ),
            ),
          ),
        ],
      ),
      body: SwipePeriods(
        onStep: _step,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 40),
          children: [
            Row(
              children: [
                IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => _step(-1)),
                Expanded(
                  child: Text(
                    title,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => _step(1)),
              ],
            ),
            GlassCard(
              padding: const EdgeInsets.fromLTRB(0, 16, 0, 8),
              child: HistoryTrend(
                labels: [for (final pt in points) pt.label],
                values: values,
                selected: back,
                currency: a.currency,
                color: scheme.primary,
                onTap: (i) => _step(i - back),
                onStep: _step,
              ),
            ),
            const SizedBox(height: 14),
            for (final (label, slices, names, color, always) in [
              (tr('Доходи'), inc, null, incomeColor(context, store), true),
              (tr('Витрати'), exp, null, p.expense, true),
              (tr('Перекази: вихід'), outT, outN, scheme.onSurface, false),
              (tr('Перекази: вхід'), inT, inN, scheme.onSurface, false),
            ])
              if (always || slices.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(8, 8, 8, 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          label,
                          style: TextStyle(color: scheme.onSurfaceVariant, fontWeight: FontWeight.w600),
                        ),
                      ),
                      Text(
                        money(sum(slices), base),
                        style: TextStyle(color: color, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
                if (slices.isEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
                    child: Text(tr('Немає'), style: TextStyle(color: scheme.onSurfaceVariant)),
                  )
                else
                  GlassCard(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(
                      children: [
                        for (final (i, s) in slices.indexed) CategoryRow(slice: s, total: sum(slices), currency: base, index: i, fallbackName: names?[i]),
                      ],
                    ),
                  ),
              ],
          ],
        ),
      ),
    );
  }
}

/// Sums [value] of [txns] into consecutive periods that start at [starts] and
/// end at [end], in one pass (a scan of all records per period made long
/// histories lag).
List<int> sumByPeriod(Iterable<Txn> txns, List<DateTime> starts, DateTime end, int Function(Txn) value) {
  final out = List<int>.filled(starts.length, 0);
  if (starts.isEmpty) return out;
  for (final t in txns) {
    if (t.date.isBefore(starts.first) || !t.date.isBefore(end)) continue;
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      final mid = (lo + hi + 1) >> 1;
      if (t.date.isBefore(starts[mid])) {
        hi = mid - 1;
      } else {
        lo = mid;
      }
    }
    out[lo] += value(t);
  }
  return out;
}

/// Months (or years) for a chart over the whole history (MM): from the
/// first record up to two after [selected], at least four before it.
/// Returns them with the index of [selected].
(List<DateTime>, int) historyPeriods(DateTime? first, DateTime selected, {bool years = false}) {
  DateTime at(int i) => years ? DateTime(selected.year + i, selected.month) : DateTime(selected.year, selected.month + i);
  var back = 4;
  while (first != null && back < 120 && (years ? at(-back).year > first.year : at(-back).isAfter(DateTime(first.year, first.month)))) {
    back++;
  }
  return ([for (var i = -back; i <= 2; i++) at(i)], back);
}

/// [TrendLine] over a long history (MM): seven points on screen, swipe the
/// chart sideways to scroll through the rest; it opens with the selected
/// point right of the middle. «« and »» on the edges step the period.
class HistoryTrend extends StatefulWidget {
  const HistoryTrend({
    super.key,
    required this.labels,
    required this.values,
    this.bars,
    required this.selected,
    required this.currency,
    required this.color,
    required this.onTap,
    required this.onStep,
  });
  final List<String> labels;
  final List<int> values;
  final List<int>? bars;
  final int selected;
  final String currency;
  final Color color;
  final ValueChanged<int> onTap;
  final ValueChanged<int> onStep;

  @override
  State<HistoryTrend> createState() => _HistoryTrendState();
}

class _HistoryTrendState extends State<HistoryTrend> {
  ScrollController? _scroll;
  String? _key;

  @override
  void dispose() {
    _scroll?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.labels.length;
    // «« and »» sit in narrow gutters beside the chart, so they never cover a
    // point or a bar.
    Widget edge(IconData icon, int d) => SizedBox(
      width: 24,
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: () => widget.onStep(d),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Icon(icon, size: 20, color: Theme.of(context).colorScheme.onSurfaceVariant),
        ),
      ),
    );
    return Row(
      children: [
        edge(Icons.keyboard_double_arrow_left_rounded, -1),
        Expanded(
          child: LayoutBuilder(
            builder: (context, c) {
              final pw = c.maxWidth / 7;
              final width = math.max(c.maxWidth, pw * n);
              final key = '${widget.selected}|$n|${c.maxWidth}';
              if (key != _key) {
                final old = _scroll;
                if (old != null) WidgetsBinding.instance.addPostFrameCallback((_) => old.dispose());
                _scroll = ScrollController(initialScrollOffset: (pw * (widget.selected - 4)).clamp(0, width - c.maxWidth).toDouble());
                _key = key;
              }
              return SingleChildScrollView(
                key: ValueKey(key),
                controller: _scroll,
                scrollDirection: Axis.horizontal,
                child: SizedBox(
                  width: width,
                  child: TrendLine(
                    labels: widget.labels,
                    values: widget.values,
                    bars: widget.bars,
                    selected: widget.selected,
                    currency: widget.currency,
                    color: widget.color,
                    onTap: widget.onTap,
                  ),
                ),
              );
            },
          ),
        ),
        edge(Icons.keyboard_double_arrow_right_rounded, 1),
      ],
    );
  }
}

/// The app's line chart (account balance, category totals): value labels
/// over the points, gradient area, the selected period highlighted; tap a
/// point to open it. Every line chart in the app uses this.
class TrendLine extends StatelessWidget {
  const TrendLine({
    super.key,
    required this.labels,
    required this.values,
    required this.selected,
    required this.currency,
    required this.color,
    required this.onTap,
    this.bars,
    this.target,
  });
  final List<String> labels;
  final List<int> values;

  /// A dashed level line (a savings goal's amount).
  final int? target;

  /// Optional bars under the line (MM budget page: spent per month, the
  /// line is the budget); their values are labelled instead of the line's.
  final List<int>? bars;
  final int selected;
  final String currency;
  final Color color;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return LayoutBuilder(
      builder: (context, c) {
        final w = c.maxWidth / labels.length;
        return Column(
          children: [
            GestureDetector(
              onTapUp: (d) => onTap((d.localPosition.dx / w).floor().clamp(0, labels.length - 1)),
              child: TweenAnimationBuilder<double>(
                key: ValueKey('${values.join(',')}|${bars?.join(',')}'),
                tween: Tween(begin: 0, end: 1),
                duration: const Duration(milliseconds: 700),
                curve: Curves.easeOutCubic,
                builder: (context, t, _) => CustomPaint(
                  size: Size(c.maxWidth, 190),
                  painter: _LinePainter(
                    values: values,
                    bars: bars,
                    target: target,
                    selected: selected,
                    color: color,
                    progress: t,
                    labelStyle: TextStyle(fontSize: 10, color: muted, fontFamily: 'Outfit', fontFamilyFallback: const ['Manrope']),
                    strongColor: Theme.of(context).colorScheme.onSurface,
                    format: (v) => money(v, currency).replaceAll(RegExp(r'[^\d\s ,.−-]'), '').trim(),
                  ),
                ),
              ),
            ),
            Row(
              children: [
                for (final (i, l) in labels.indexed)
                  Expanded(
                    child: Text(
                      l,
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: i == selected ? color : muted, fontWeight: i == selected ? FontWeight.w700 : FontWeight.w500),
                    ),
                  ),
              ],
            ),
          ],
        );
      },
    );
  }
}

class _LinePainter extends CustomPainter {
  _LinePainter({
    required this.strongColor,
    required this.values,
    this.bars,
    this.target,
    required this.selected,
    required this.color,
    required this.progress,
    required this.labelStyle,
    required this.format,
  });
  final List<int> values;
  final List<int>? bars;
  final int? target;

  /// The selected value's label: readable in light and dark themes.
  final Color strongColor;
  final int selected;
  final Color color;
  final double progress;
  final TextStyle labelStyle;
  final String Function(int) format;

  @override
  void paint(Canvas canvas, Size size) {
    final all = [...values, ...?bars, ?target];
    final maxV = all.reduce(math.max).toDouble(), minV = bars == null ? values.reduce(math.min).toDouble() : math.min(0, all.reduce(math.min)).toDouble();
    final span = (maxV - minV).abs() < 1 ? 1.0 : maxV - minV;
    final w = size.width / values.length;
    const top = 24.0, bottom = 14.0;
    Offset pt(int i) => Offset(w * i + w / 2, top + (size.height - top - bottom) * (1 - (values[i] - minV) / span * progress));
    final grid = Paint()..color = (labelStyle.color ?? Colors.grey).withValues(alpha: 0.12);
    for (var i = 0; i <= 4; i++) {
      final y = top + (size.height - top - bottom) * i / 4;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
    }
    final targetY = target == null ? null : top + (size.height - top - bottom) * (1 - (target! - minV) / span);
    if (targetY != null) {
      final y = targetY;
      final dash = Paint()
        ..color = strongColor.withValues(alpha: 0.55)
        ..strokeWidth = 1.2;
      for (var x = 0.0; x < size.width; x += 9) {
        canvas.drawLine(Offset(x, y), Offset(math.min(x + 5, size.width), y), dash);
      }
    }
    if (bars != null) {
      final paint = Paint()..color = color.withValues(alpha: 0.75);
      final zero = top + (size.height - top - bottom) * (1 - (0 - minV) / span * progress);
      for (var i = 0; i < bars!.length; i++) {
        final y = top + (size.height - top - bottom) * (1 - (bars![i] - minV) / span * progress);
        canvas.drawRect(Rect.fromLTRB(w * i + w / 2 - 6, math.min(y, zero), w * i + w / 2 + 6, math.max(y, zero)), paint);
      }
    }
    final path = Path()..moveTo(pt(0).dx, pt(0).dy);
    for (var i = 1; i < values.length; i++) {
      path.lineTo(pt(i).dx, pt(i).dy);
    }
    final fill = Path.from(path)
      ..lineTo(pt(values.length - 1).dx, size.height)
      ..lineTo(pt(0).dx, size.height)
      ..close();
    if (bars == null) {
      canvas.drawPath(
        fill,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [color.withValues(alpha: 0.28), color.withValues(alpha: 0)],
          ).createShader(Offset.zero & size),
      );
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeJoin = StrokeJoin.round,
    );
    for (var i = 0; i < values.length; i++) {
      final o = pt(i);
      canvas.drawCircle(o, i == selected ? 7 : 5, Paint()..color = color);
      if (i == selected) canvas.drawCircle(o, 3, Paint()..color = Colors.white);
      final tp = TextPainter(
        text: TextSpan(
          text: format(bars?[i] ?? values[i]),
          style: labelStyle.copyWith(color: i == selected ? strongColor : null, fontWeight: i == selected ? FontWeight.w700 : null),
        ),
        textDirection: TextDirection.ltr,
      )..layout(maxWidth: w + 20);
      final ly = bars == null ? o.dy : math.min(o.dy, top + (size.height - top - bottom) * (1 - (bars![i] - minV) / span * progress));
      tp.paint(canvas, _labelSpot(i, o, ly, tp.size, size, pt, targetY));
    }
  }

  /// Where a point's value goes: above it, unless the line (or the dashed
  /// goal level) would cross the text there; then below it or nudged aside,
  /// whichever crosses the least (Alex: the line ran through the labels).
  Offset _labelSpot(int i, Offset o, double ly, Size text, Size size, Offset Function(int) pt, double? targetY) {
    final segments = <(Offset, Offset)>[
      if (i > 0) (pt(i - 1), o),
      if (i < values.length - 1) (o, pt(i + 1)),
      if (targetY != null) (Offset(0, targetY), Offset(size.width, targetY)),
    ];
    int hits(Rect r) {
      final box = r.inflate(2);
      var n = 0;
      for (final (a, b) in segments) {
        for (var k = 0; k <= 24; k++) {
          if (box.contains(Offset.lerp(a, b, k / 24)!)) {
            n++;
            break;
          }
        }
      }
      return n;
    }

    final x = o.dx - text.width / 2;
    final above = Offset(x, ly - text.height - 8);
    final spots = [
      above,
      if (bars == null && o.dy + 8 + text.height <= size.height) Offset(x, o.dy + 8),
      Offset(x - text.width / 2 - 6, ly - text.height - 4),
      Offset(x + text.width / 2 + 6, ly - text.height - 4),
    ];
    var best = above;
    var least = 1 << 30;
    for (final s in spots) {
      final r = s & text;
      if (r.left < 0 || r.right > size.width || r.top < 0) continue;
      final h = hits(r);
      if (h < least) {
        least = h;
        best = s;
      }
      if (h == 0) break;
    }
    return best;
  }

  @override
  bool shouldRepaint(_LinePainter old) =>
      old.progress != progress || old.values != values || old.bars != bars || old.target != target || old.selected != selected;
}

// ---- Settings list (MM: Рахунки → pencil = edit mode) -------------------------------------

/// Accounts by group in the Accounts-tab order, as list entries: a String is a
/// group header, an Account is a row.
List<Object> _groupedEntries(List<Account> accounts) {
  final groups = <String, List<Account>>{};
  for (final a in accounts) {
    groups.putIfAbsent(groupOf(a), () => []).add(a);
  }
  return [
    for (final e in groups.entries) ...[e.key, ...e.value],
  ];
}

/// Groups to offer when adding an account: those in use, else MM's defaults.
List<String> accountGroupNames(AppStore store) {
  final used = {for (final a in store.accounts) groupOf(a)};
  return used.isEmpty ? [tr('Готівка'), tr('Банк'), tr('Картки'), tr('Інвестиції')] : used.toList();
}

class EditAccountsPage extends StatefulWidget {
  const EditAccountsPage({super.key});

  @override
  State<EditAccountsPage> createState() => _EditAccountsPageState();
}

class _EditAccountsPageState extends State<EditAccountsPage> {
  bool _editing = false;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final entries = _groupedEntries(store.accounts);
    final line = scheme.onSurface.withValues(alpha: 0.08);

    Widget header(String g) => Container(
      key: ValueKey('g:$g'),
      padding: const EdgeInsets.fromLTRB(16, 18, 16, 6),
      alignment: Alignment.centerLeft,
      child: Text(g, style: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant)),
    );

    Widget row(Account a, int i) {
      final name = Text(
        a.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(fontSize: 15, color: a.archived ? scheme.onSurfaceVariant : scheme.onSurface),
      );
      return Material(
        key: ValueKey(a.id),
        color: panelColor(context),
        child: Container(
          height: 50,
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: line)),
          ),
          child: _editing
              ? Row(
                  children: [
                    IconButton(tooltip: tr('Видалити'), icon: const MinusBadge(), onPressed: () => _delete(context, a)),
                    Expanded(child: name),
                    IconButton(
                      tooltip: a.archived ? tr('Показувати') : tr('Приховати'),
                      icon: Icon(a.archived ? Icons.visibility_off_outlined : Icons.visibility_outlined, color: scheme.onSurfaceVariant),
                      onPressed: () => store.saveAccount(a.copyWith(archived: !a.archived)),
                    ),
                    ReorderableDragStartListener(
                      index: i,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(8, 12, 16, 12),
                        child: Icon(Icons.menu_rounded, color: scheme.onSurfaceVariant),
                      ),
                    ),
                  ],
                )
              : InkWell(
                  onTap: () => editAccount(context, existing: a),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Row(children: [Expanded(child: name)]),
                  ),
                ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        leading: _editing ? IconButton(tooltip: tr('Готово'), icon: const Icon(Icons.close_rounded), onPressed: () => setState(() => _editing = false)) : null,
        title: Text(_editing ? tr('Редаг.') : tr('Рахунки')),
        centerTitle: true,
        actions: [
          if (!_editing) IconButton(tooltip: tr('Редагувати'), icon: const Icon(Icons.edit_outlined), onPressed: () => setState(() => _editing = true)),
          IconButton(tooltip: tr('Новий рахунок'), icon: const Icon(Icons.add_rounded), onPressed: () => editAccount(context)),
        ],
      ),
      body: ReorderableListView.builder(
        padding: const EdgeInsets.only(bottom: 40),
        buildDefaultDragHandles: false,
        itemCount: entries.length,
        // MM: a row can be dragged into another group; it then joins that group.
        onReorderItem: (from, to) async {
          final l = [...entries];
          final moved = l.removeAt(from);
          l.insert(to, moved);
          if (l.first is! String) {
            // Dropped above the first header: it belongs to the first group.
            final h = l.firstWhere((e) => e is String);
            l
              ..remove(h)
              ..insert(0, h);
          }
          String? g;
          var sort = 0;
          for (final e in l) {
            if (e is String) {
              g = e;
            } else if (e is Account) {
              if (e.sort != sort || groupOf(e) != g) await store.saveAccount(e.copyWith(sort: sort, group: g));
              sort++;
            }
          }
        },
        itemBuilder: (context, i) => switch (entries[i]) {
          final String g => header(g),
          final Account a => row(a, i),
          _ => const SizedBox.shrink(),
        },
      ),
    );
  }

  Future<void> _delete(BuildContext context, Account a) async {
    final store = StoreScope.read(context);
    final related = store.txns.where((t) => t.accountId == a.id || t.toAccountId == a.id).toList();
    final ok = await showSheetDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Видалити «{0}»?', [a.name])),
        content: Text(
          related.isEmpty
              ? tr('Рахунок буде видалено.')
              : tr('Разом із рахунком буде видалено {0} його записів. Якщо записи треба зберегти, краще приховай рахунок (значок ока).', [related.length]),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(tr('Скасувати'))),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () => Navigator.pop(context, true),
            child: Text(tr('Видалити')),
          ),
        ],
      ),
    );
    if (ok != true) return;
    for (final t in related) {
      await store.deleteTxn(t);
    }
    await store.saveAccount(a.copyWith(deleted: true));
  }
}

// ---- Account form (MM: Додати) ------------------------------------------------------------

Future<void> editAccount(BuildContext context, {Account? existing}) async {
  if (await denyChange(context) || !context.mounted) return;
  await Navigator.push(
    context,
    AppRoute<void>(
      builder: (_) => AuroraBackground(child: _AccountForm(existing: existing)),
    ),
  );
}

class _AccountForm extends StatefulWidget {
  const _AccountForm({this.existing});
  final Account? existing;

  @override
  State<_AccountForm> createState() => _AccountFormState();
}

class _AccountFormState extends State<_AccountForm> {
  late final AppStore store = StoreScope.read(context);
  late final Account? ex = widget.existing;
  late String group = ex == null ? (accountGroupNames(store).firstOrNull ?? tr('Банк')) : groupOf(ex!);
  late final name = TextEditingController(text: ex?.name ?? '');
  late String currency = ex?.currency ?? store.baseCurrency;
  late final amount = TextEditingController(text: ex == null || ex!.initialBalance == 0 ? '' : minorToInput(ex!.initialBalance, currency));
  late final note = TextEditingController(text: ex?.note ?? '');
  late final List<String> curList = {currency, store.baseCurrency, ...store.prefs.rates.keys}.toList();
  late int color = ex?.color ?? colorChoices.first;
  late bool include = ex?.includeInTotal ?? true;
  late bool card = ex?.isCard ?? false;
  late int settleDay = ex?.settleDay ?? 1;
  late int payDay = ex?.payDay ?? 15;
  late String? payFrom = ex?.payFrom;
  late final bool hasTxns = ex != null && store.txns.any((t) => t.accountId == ex!.id || t.toAccountId == ex!.id);

  @override
  void dispose() {
    name.dispose();
    amount.dispose();
    note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final red = AppPalette.of(context).expense;
    final muted = scheme.onSurfaceVariant;
    InputDecoration plain([String? hint]) =>
        const InputDecoration(
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          filled: false,
          isDense: true,
          contentPadding: EdgeInsets.zero,
        ).copyWith(
          hintText: hint,
          hintStyle: TextStyle(color: muted.withValues(alpha: 0.6)),
        );
    const valueStyle = TextStyle(fontSize: 15);

    return Scaffold(
      appBar: AppBar(title: Text(ex == null ? tr('Додати') : tr('Редаг.')), centerTitle: true),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 40),
        children: [
          _AccRow(
            label: tr('Група'),
            onTap: _pickGroup,
            child: Text(group, style: valueStyle),
          ),
          _AccRow(
            label: tr('Назва'),
            child: TextField(controller: name, autofocus: ex == null && autoFocusText, style: valueStyle, decoration: plain()),
          ),
          _AccRow(
            label: tr('Сума'),
            child: TextField(
              controller: amount,
              style: valueStyle,
              keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
              decoration: plain('0'),
            ),
          ),
          _AccRow(
            label: tr('Валюта'),
            height: 56,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final c in curList) _curChip(c, red, muted),
                  if (!hasTxns) _chip('+', selected: false, red: red, muted: muted, onTap: _addCurrency),
                ],
              ),
            ),
          ),
          _AccRow(
            label: tr('Деталі'),
            child: TextField(controller: note, style: valueStyle, decoration: plain()),
          ),
          const SizedBox(height: 28),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: red,
              foregroundColor: Colors.white,
              minimumSize: const Size.fromHeight(46),
              shape: const StadiumBorder(),
            ),
            onPressed: _save,
            child: Text(tr('Зберегти'), style: TextStyle(fontSize: 15, fontWeight: FontWeight.w400)),
          ),
          const SizedBox(height: 28),
          Text(tr('Додатково'), style: TextStyle(fontSize: 14, color: muted)),
          const SizedBox(height: 8),
          ColorPickerRow(value: color, onChanged: (v) => setState(() => color = v)),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(tr('Враховувати в підсумках')),
            value: include,
            onChanged: (v) => setState(() => include = v),
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(tr('Картка з датою розрахунку')),
            subtitle: Text(tr('Кредитна картка: витрати сплачуються раз на місяць')),
            value: card,
            onChanged: (v) => setState(() => card = v),
          ),
          if (card) ...[
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<int>(
                    initialValue: settleDay,
                    decoration: InputDecoration(labelText: tr('Дата розрахунку')),
                    items: [
                      for (var d = 1; d <= 31; d++) DropdownMenuItem(value: d, child: Text(tr('{0} число', [d]))),
                    ],
                    onChanged: (v) => setState(() => settleDay = v!),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: DropdownButtonFormField<int>(
                    initialValue: payDay,
                    decoration: InputDecoration(labelText: tr('Дата платежу')),
                    items: [
                      for (var d = 1; d <= 31; d++) DropdownMenuItem(value: d, child: Text(tr('{0} число', [d]))),
                    ],
                    onChanged: (v) => setState(() => payDay = v!),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String?>(
              initialValue: store.accounts.any((a) => a.id == payFrom) ? payFrom : null,
              decoration: InputDecoration(labelText: tr('Сплачується з рахунку')),
              items: [
                const DropdownMenuItem<String?>(value: null, child: Text('—')),
                for (final a in store.accounts.where((a) => a.id != ex?.id)) DropdownMenuItem<String?>(value: a.id, child: Text(a.name)),
              ],
              onChanged: (v) => setState(() => payFrom = v),
            ),
          ],
          if (hasTxns)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(tr('Валюту не можна змінити, бо в рахунку є записи.'), style: TextStyle(fontSize: 12, color: muted)),
            ),
        ],
      ),
    );
  }

  Widget _curChip(String c, Color red, Color muted) => _chip(
    currencySymbol(c) == c ? c : currencySymbol(c),
    selected: c == currency,
    red: red,
    muted: muted,
    onTap: hasTxns ? null : () => setState(() => currency = c),
  );

  Widget _chip(String text, {required bool selected, required Color red, required Color muted, VoidCallback? onTap}) => Padding(
    padding: const EdgeInsets.only(right: 8),
    child: InkWell(
      borderRadius: BorderRadius.circular(6),
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minWidth: 48),
        height: 34,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? red : null,
          borderRadius: BorderRadius.circular(6),
          border: Border.all(color: selected ? red : muted.withValues(alpha: 0.5)),
        ),
        child: Text(text, style: TextStyle(fontSize: 15, color: selected ? Colors.white : null)),
      ),
    ),
  );

  /// MM: an action sheet titled «Група рахунків» with the groups and Cancel.
  Future<void> _pickGroup() async {
    FocusScope.of(context).unfocus();
    final groups = accountGroupNames(store);
    final v = await chooseOption<String>(context, tr('Група рахунків'), {for (final g in groups) g: g, '\u0000new': tr('Нова група…')}, group);
    if (v == null || !mounted) return;
    if (v == '\u0000new') {
      final c = TextEditingController();
      final n = await showSheetDialog<String>(
        context: context,
        builder: (context) => AlertDialog(
          title: Text(tr('Нова група')),
          content: TextField(
            controller: c,
            autofocus: autoFocusText,
            decoration: InputDecoration(labelText: tr('Назва групи')),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати'))),
            FilledButton(onPressed: () => Navigator.pop(context, c.text.trim()), child: const Text('OK')),
          ],
        ),
      );
      if (n != null && n.isNotEmpty) setState(() => group = n);
      return;
    }
    setState(() => group = v);
  }

  Future<void> _addCurrency() async {
    final c = await showSheetDialog<String>(
      context: context,
      builder: (context) => SimpleDialog(
        title: Text(tr('Валюта')),
        children: [
          for (final c in currencies.where((c) => !curList.contains(c)))
            SimpleDialogOption(onPressed: () => Navigator.pop(context, c), child: Text('$c  ${currencySymbol(c)}')),
        ],
      ),
    );
    if (c == null) return;
    setState(() {
      curList.add(c);
      currency = c;
    });
  }

  void _save() {
    if (name.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('Введи назву рахунку'))));
      return;
    }
    final txt = amount.text.trim();
    final neg = txt.startsWith('-') || txt.startsWith('−');
    final v = parseMoney(neg ? txt.substring(1) : txt, currency) ?? 0;
    final base = ex ?? Account(name: '', currency: currency, sort: _sortFor(group));
    final kind = kindLabels.entries.where((e) => e.value.$1 == group).firstOrNull?.key ?? base.kind;
    store.saveAccount(
      base.copyWith(
        name: name.text.trim(),
        kind: kind,
        group: group,
        currency: currency,
        initialBalance: neg ? -v : v,
        note: note.text.trim(),
        color: color,
        includeInTotal: include,
        card: card ? (settleDay, payDay, payFrom) : (null, null, null),
      ),
    );
    Navigator.pop(context);
  }

  /// A new account goes to the end of its group, not the end of the list.
  int _sortFor(String g) {
    final all = store.accounts;
    final inGroup = all.where((a) => groupOf(a) == g).toList();
    if (inGroup.isEmpty) return all.isEmpty ? 0 : all.last.sort + 1;
    final after = inGroup.last.sort;
    // Shift the accounts behind the group down by one.
    for (final a in all.where((a) => a.sort > after)) {
      store.saveAccount(a.copyWith(sort: a.sort + 1));
    }
    return after + 1;
  }
}

/// MM form row: a grey label column and the value over a hairline.
class _AccRow extends StatelessWidget {
  const _AccRow({required this.label, required this.child, this.onTap, this.height = 50});
  final String label;
  final Widget child;
  final VoidCallback? onTap;
  final double height;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onTap,
      child: SizedBox(
        height: height,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              width: 74,
              child: Align(
                alignment: Alignment.centerLeft,
                // Long words of other languages shrink to fit instead of breaking.
                child: Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(label, maxLines: 1, style: TextStyle(fontSize: 15, color: scheme.onSurfaceVariant)),
                  ),
                ),
              ),
            ),
            Expanded(
              child: Container(
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: scheme.onSurface.withValues(alpha: 0.12))),
                ),
                alignment: Alignment.centerLeft,
                child: child,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
