import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'accounts_page.dart' show groupOf;
import 'format.dart';
import 'theme.dart';
import 'transactions_page.dart' show TransactionsPage;
import 'widgets.dart';
import '../l10n/l10n.dart';

/// The filter of the «Записи» tab (MM: the funnel at the top right): ticked
/// accounts, income and expense categories. Kept while the app is open.
class RecordFilter {
  const RecordFilter({this.accounts = const {}, this.income = const {}, this.expense = const {}});
  final Set<String> accounts;
  final Set<String> income; // category ids (a parent takes its subcategories)
  final Set<String> expense;

  bool get isEmpty => accounts.isEmpty && income.isEmpty && expense.isEmpty;
  bool get byCategory => income.isNotEmpty || expense.isNotEmpty;

  /// Whether [t] passes: on a ticked account (either side of a transfer)
  /// and, when categories are ticked, in one of them. Transfers drop out as
  /// soon as a category is ticked, as in MM.
  bool matches(AppStore store, Txn t) {
    if (accounts.isNotEmpty && !accounts.contains(t.accountId) && !accounts.contains(t.toAccountId)) return false;
    if (!byCategory) return true;
    final cat = store.category(t.categoryId);
    final top = cat?.parentId ?? cat?.id;
    final set = switch (t.type) {
      TxType.income => income,
      TxType.expense => expense,
      TxType.transfer => const <String>{},
    };
    return set.contains(t.categoryId) || set.contains(top);
  }

  /// One line naming what is ticked: accounts, then categories.
  String label(AppStore store) {
    final acc = [
      for (final a in store.accounts)
        if (accounts.contains(a.id)) a.name,
    ];
    String cats(Set<String> ids) => [for (final id in ids) ?store.category(id)?.name].join(', ');
    return [
      if (acc.isNotEmpty) acc.join(', '),
      if (income.isNotEmpty || expense.isNotEmpty) [cats(income), cats(expense)].where((s) => s.isNotEmpty).join(', '),
    ].join('\n');
  }
}

/// The last filter applied: the filter page opens with its ticks.
RecordFilter? lastRecordFilter;

/// Opens the filter page on [month]; «Фільтр» shows the matching records on
/// a page of their own, as MM does.
Future<void> openRecordFilter(BuildContext context, DateTime month) => Navigator.of(context).push(
  AppRoute<void>(
    builder: (_) => AuroraBackground(child: FilterPage(month: month)),
  ),
);

enum _Tab { income, expense, account }

class FilterPage extends StatefulWidget {
  const FilterPage({super.key, required this.month});
  final DateTime month;

  @override
  State<FilterPage> createState() => _FilterPageState();
}

class _FilterPageState extends State<FilterPage> {
  late DateTime _month = widget.month;
  late final Set<String> _accounts = {...?lastRecordFilter?.accounts};
  late final Set<String> _income = {...?lastRecordFilter?.income};
  late final Set<String> _expense = {...?lastRecordFilter?.expense};
  _Tab _tab = _Tab.account;
  final Set<String> _open = {}; // expanded categories

  RecordFilter get _filter => RecordFilter(accounts: {..._accounts}, income: {..._income}, expense: {..._expense});

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = scheme.onSurfaceVariant;
    final incColor = incomeColor(context, store);
    final base = store.baseCurrency;
    final line = hairline(context, 0.12);
    final all = store.txnsInPeriod(_month);
    final f = _filter;
    final picked = all.where((t) => f.matches(store, t)).toList();
    final tot = store.totalsBase(all), sel = store.totalsBase(picked);
    // Transfers within the ticked accounts (only while no category is ticked).
    var transfer = 0;
    if (_accounts.isNotEmpty && !f.byCategory) {
      for (final t in picked.where((t) => t.type == TxType.transfer && store.flowOf(t) == null)) {
        final out = _accounts.contains(t.accountId), into = _accounts.contains(t.toAccountId);
        if (out && !into) transfer -= store.baseAmount(t);
        if (into && !out) transfer += store.baseAmount(t);
      }
    }

    // Per-account sums of the month (all records, like MM).
    final byAcc = <String, ({int inc, int tin, int exp, int tout})>{};
    void add(String? id, {int inc = 0, int tin = 0, int exp = 0, int tout = 0}) {
      if (id == null) return;
      final o = byAcc[id] ?? (inc: 0, tin: 0, exp: 0, tout: 0);
      byAcc[id] = (inc: o.inc + inc, tin: o.tin + tin, exp: o.exp + exp, tout: o.tout + tout);
    }

    for (final t in all) {
      final v = store.baseAmount(t);
      switch (t.type) {
        case TxType.income:
          add(t.accountId, inc: v);
        case TxType.expense:
          add(t.accountId, exp: v);
        case TxType.transfer:
          add(t.accountId, tout: v);
          add(t.toAccountId, tin: v);
      }
    }

    // Per-category sums of the month: all, and within the ticked accounts.
    final catAll = <String, int>{}, catAcc = <String, int>{};
    for (final t in all.where((t) => t.type != TxType.transfer)) {
      final c = store.category(t.categoryId);
      final ids = [?t.categoryId, ?c?.parentId];
      final v = store.baseAmount(t);
      final inAcc = _accounts.isEmpty || _accounts.contains(t.accountId);
      for (final id in ids) {
        catAll[id] = (catAll[id] ?? 0) + v;
        if (inAcc && _accounts.isNotEmpty) catAcc[id] = (catAcc[id] ?? 0) + v;
      }
    }

    Widget ring(String label, int part, int whole, Color color, int? extra) {
      final share = whole <= 0 ? 0.0 : (part / whole).clamp(0.0, 1.0);
      return Expanded(
        child: Column(
          children: [
            Text(label, style: TextStyle(color: muted, fontSize: 14)),
            const SizedBox(height: 6),
            SizedBox(
              width: 86,
              height: 86,
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: share),
                duration: const Duration(milliseconds: 500),
                curve: Curves.easeOutCubic,
                builder: (context, v, _) => CustomPaint(
                  painter: _RingPainter(share: v, color: color, track: color.withValues(alpha: 0.22)),
                  child: Center(
                    child: Text('${(share * 100).round()}%', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 6),
            FittedBox(
              child: Text(
                money(part, base),
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: color),
              ),
            ),
            if (extra != null) Text(money(extra, base), style: TextStyle(fontSize: 12, color: muted)),
          ],
        ),
      );
    }

    final accTransfersIn = _accounts.isEmpty || f.byCategory ? null : _accounts.fold(0, (s, id) => s + (byAcc[id]?.tin ?? 0));
    final accTransfersOut = _accounts.isEmpty || f.byCategory ? null : _accounts.fold(0, (s, id) => s + (byAcc[id]?.tout ?? 0));

    Widget check(bool on) =>
        Icon(on ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded, color: on ? p.expense : muted.withValues(alpha: 0.6), size: 24);

    Widget headerRow(Widget allBox, String allLabel, List<Widget> right) => Container(
      padding: const EdgeInsets.fromLTRB(16, 8, 12, 8),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: line)),
      ),
      child: Row(
        children: [
          allBox,
          const SizedBox(width: 14),
          Expanded(
            child: Text(allLabel, style: TextStyle(color: muted, fontSize: 15)),
          ),
          ...right,
        ],
      ),
    );

    // ---- Category tabs ----
    List<Widget> categoryList(TxType type, Set<String> set) {
      final cats = store.categoriesOf(type);
      final allIds = cats.map((c) => c.id).toSet();
      final allOn = allIds.isNotEmpty && allIds.every(set.contains);
      Widget sums(String id, {bool sub = false}) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (_accounts.isNotEmpty)
            SizedBox(
              width: 90,
              child: Text(
                catAcc[id] == null ? '' : money(catAcc[id]!, base),
                textAlign: TextAlign.right,
                style: TextStyle(fontSize: sub ? 12.5 : 13.5),
              ),
            ),
          SizedBox(
            width: 96,
            child: Text(
              catAll[id] == null ? '' : money(catAll[id]!, base),
              textAlign: TextAlign.right,
              style: TextStyle(fontSize: sub ? 12.5 : 13.5, color: muted),
            ),
          ),
        ],
      );
      return [
        headerRow(GestureDetector(onTap: () => setState(() => allOn ? set.clear() : set.addAll(allIds)), child: check(allOn)), tr('Все'), [
          if (_accounts.isNotEmpty)
            SizedBox(
              width: 90,
              child: Text(
                tr('Рахунок'),
                textAlign: TextAlign.right,
                style: TextStyle(color: muted, fontSize: 13),
              ),
            ),
          SizedBox(
            width: 96,
            child: Text(
              tr('Сума'),
              textAlign: TextAlign.right,
              style: TextStyle(color: muted, fontSize: 13),
            ),
          ),
          const SizedBox(width: 28),
        ]),
        for (final c in cats) ...[
          InkWell(
            onTap: () => setState(() => set.contains(c.id) ? set.remove(c.id) : set.add(c.id)),
            child: Container(
              constraints: const BoxConstraints(minHeight: 48),
              padding: const EdgeInsets.fromLTRB(16, 6, 12, 6),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: line)),
              ),
              child: Row(
                children: [
                  check(set.contains(c.id)),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      '${c.emoji.isEmpty ? '' : '${c.emoji} '}${c.name}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 15),
                    ),
                  ),
                  sums(c.id),
                  SizedBox(
                    width: 28,
                    child: store.subcategoriesOf(c.id).isEmpty
                        ? null
                        : GestureDetector(
                            onTap: () => setState(() => _open.contains(c.id) ? _open.remove(c.id) : _open.add(c.id)),
                            child: Icon(_open.contains(c.id) ? Icons.expand_less_rounded : Icons.expand_more_rounded, color: muted),
                          ),
                  ),
                ],
              ),
            ),
          ),
          if (_open.contains(c.id))
            for (final s in store.subcategoriesOf(c.id))
              InkWell(
                onTap: () => setState(() {
                  if (set.contains(c.id)) {
                    // Unticking one subcategory of a ticked parent keeps the others.
                    set.remove(c.id);
                    set.addAll(store.subcategoriesOf(c.id).map((x) => x.id).where((id) => id != s.id));
                  } else {
                    set.contains(s.id) ? set.remove(s.id) : set.add(s.id);
                  }
                }),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 42),
                  padding: const EdgeInsets.fromLTRB(44, 4, 12, 4),
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: line)),
                  ),
                  child: Row(
                    children: [
                      check(set.contains(c.id) || set.contains(s.id)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(s.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14)),
                      ),
                      sums(s.id, sub: true),
                      const SizedBox(width: 28),
                    ],
                  ),
                ),
              ),
        ],
      ];
    }

    // ---- Account tab ----
    List<Widget> accountList() {
      final accs = store.accounts.where((a) => !a.archived || _accounts.contains(a.id)).toList();
      final allOn = accs.isNotEmpty && accs.every((a) => _accounts.contains(a.id));
      final groups = <String, List<Account>>{};
      for (final a in accs) {
        groups.putIfAbsent(groupOf(a), () => []).add(a);
      }
      Widget pair(int top, int bottom, Color color) => SizedBox(
        width: 104,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(money(top, base), style: TextStyle(fontSize: 13.5, color: color)),
            Text(money(bottom, base), style: TextStyle(fontSize: 12.5, color: muted)),
          ],
        ),
      );
      return [
        headerRow(
          GestureDetector(onTap: () => setState(() => allOn ? _accounts.clear() : _accounts.addAll(accs.map((a) => a.id))), child: check(allOn)),
          tr('Все'),
          [
            SizedBox(
              width: 104,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(tr('Дохід'), style: TextStyle(color: incColor, fontSize: 13)),
                  Text(tr('Переказ на'), style: TextStyle(color: muted, fontSize: 12)),
                ],
              ),
            ),
            SizedBox(
              width: 104,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(tr('Витрати'), style: TextStyle(color: p.expense, fontSize: 13)),
                  Text(tr('Переказ з'), style: TextStyle(color: muted, fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
        for (final g in groups.entries) ...[
          Container(
            width: double.infinity,
            color: hairline(context, 0.05),
            padding: const EdgeInsets.fromLTRB(20, 8, 16, 8),
            child: Text(g.key, style: TextStyle(color: muted, fontSize: 13.5)),
          ),
          for (final a in g.value)
            InkWell(
              onTap: () => setState(() => _accounts.contains(a.id) ? _accounts.remove(a.id) : _accounts.add(a.id)),
              child: Container(
                constraints: const BoxConstraints(minHeight: 52),
                padding: const EdgeInsets.fromLTRB(16, 6, 12, 6),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: line)),
                ),
                child: Row(
                  children: [
                    check(_accounts.contains(a.id)),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Text(a.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15)),
                    ),
                    if (byAcc[a.id] != null) ...[pair(byAcc[a.id]!.inc, byAcc[a.id]!.tin, incColor), pair(byAcc[a.id]!.exp, byAcc[a.id]!.tout, p.expense)],
                  ],
                ),
              ),
            ),
        ],
      ];
    }

    final active = {_Tab.income: _income.isNotEmpty, _Tab.expense: _expense.isNotEmpty, _Tab.account: _accounts.isNotEmpty};
    final names = {_Tab.income: tr('Дохід'), _Tab.expense: tr('Витрати'), _Tab.account: tr('Рахунок')};

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(tooltip: tr('Закрити'), icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
        titleSpacing: 0,
        title: MonthSwitcher(month: _month, onChanged: (m) => setState(() => _month = m)),
        actions: const [SizedBox(width: 48)],
      ),
      body: Column(
        children: [
          // What is ticked, and «Фільтр» to apply it.
          Container(
            margin: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
            decoration: ShapeDecoration(
              color: panelColor(context),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    f.isEmpty ? tr('Обери, що показувати в записах.') : f.label(store),
                    style: TextStyle(fontSize: 14, color: f.isEmpty ? muted : null),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: p.expense, foregroundColor: Colors.white, shape: const StadiumBorder()),
                  onPressed: f.isEmpty
                      ? null
                      : () {
                          lastRecordFilter = f;
                          Navigator.of(context).push(
                            AppRoute<void>(
                              builder: (_) => AuroraBackground(
                                child: Scaffold(
                                  body: TransactionsPage(filter: f, month: _month),
                                ),
                              ),
                            ),
                          );
                        },
                  child: Text(tr('Фільтр')),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 14, 8, 6),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ring(tr('Дохід'), f.isEmpty ? tot.income : sel.income, tot.income, incColor, accTransfersIn),
                ring(tr('Витрати'), f.isEmpty ? tot.expense : sel.expense, tot.expense, p.expense, accTransfersOut),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(top: 30),
                    child: Column(
                      children: [
                        Text(tr('Разом'), style: TextStyle(color: muted, fontSize: 14)),
                        const SizedBox(height: 8),
                        FittedBox(
                          child: Text(
                            money((f.isEmpty ? tot.income - tot.expense : sel.income - sel.expense), base, sign: true),
                            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                          ),
                        ),
                        if (transfer != 0) ...[
                          const SizedBox(height: 10),
                          Text(tr('Переказ: {0}', [money(transfer, base, sign: true)]), style: TextStyle(fontSize: 12, color: muted)),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 6),
            child: PillTabs<_Tab>(
              value: _tab,
              items: {for (final t in _Tab.values) t: active[t]! ? '${names[t]} •' : names[t]!},
              onChanged: (t) => setState(() => _tab = t),
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.only(bottom: 40),
              children: switch (_tab) {
                _Tab.income => categoryList(TxType.income, _income),
                _Tab.expense => categoryList(TxType.expense, _expense),
                _Tab.account => accountList(),
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.share, required this.color, required this.track});
  final double share;
  final Color color;
  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    const w = 9.0;
    final rect = Rect.fromLTWH(w / 2, w / 2, size.width - w, size.height - w);
    canvas.drawArc(
      rect,
      0,
      math.pi * 2,
      false,
      Paint()
        ..color = track
        ..style = PaintingStyle.stroke
        ..strokeWidth = w,
    );
    if (share <= 0) return;
    canvas.drawArc(
      rect,
      -math.pi / 2,
      math.pi * 2 * share,
      false,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = w,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.share != share || old.color != color;
}
