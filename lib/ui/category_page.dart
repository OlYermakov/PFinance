// Category detail from Stats (MM: tap a category in the pie list): monthly
// line chart, month switcher, sub-categories and the records grouped by day.

import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'accounts_page.dart' show HistoryTrend, groupOf, openStatement, sumByPeriod;
import 'widgets.dart' show AppRoute, SwipePeriods;
import 'glass.dart';
import 'stats_page.dart' show CategoryRow, Slice, StatsMode, StatsPeriod, rankColor, sliceKey, slicesFor;
import 'transactions_page.dart' show DayCard;
import '../l10n/l10n.dart';

class CategoryStatsPage extends StatefulWidget {
  const CategoryStatsPage({super.key, required Category this.category, required this.type, required this.period, this.backLabel, this.color}) : note = null;

  /// MM «Примітка»: the same page for all records with one note.
  const CategoryStatsPage.note({super.key, required String this.note, required this.type, required this.period, this.backLabel, this.color}) : category = null;

  final Category? category;
  final String? note;
  final TxType type;

  /// The week, month, year or custom range it was opened with (Alex).
  final StatsPeriod period;
  final String? backLabel;
  final Color? color; // the slice colour it was opened from

  @override
  State<CategoryStatsPage> createState() => _CategoryStatsPageState();
}

class _CategoryStatsPageState extends State<CategoryStatsPage> {
  late StatsPeriod _p = widget.period;
  bool get _year => _p.kind == StatsMode.year;

  bool _matches(AppStore store, Txn t) {
    if (store.flowOf(t) != widget.type) return false;
    if (widget.note != null) return t.note.trim() == widget.note;
    final c = widget.category!;
    return c.parentId == null ? sliceKey(store, t) == c.id : t.categoryId == c.id;
  }

  List<Txn> _inPeriod(AppStore store, StatsPeriod p) {
    final r = p.range(store);
    return store.txns.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end) && _matches(store, t)).toList();
  }

  void _go(int d) => setState(() => _p = _p.step(d));

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final c = widget.category ?? Category(id: '', name: widget.note!.isEmpty ? tr('Без нотатки') : widget.note!, type: widget.type, color: 0);
    final color = widget.color ?? rankColor(0);
    final cur = store.baseCurrency;
    final txns = _inPeriod(store, _p);

    // Chart over the whole history; scrolls sideways (like MM).
    final mine = store.txns.where((t) => _matches(store, t)).toList();
    final first = mine.isEmpty ? null : mine.map((t) => t.date).reduce((x, y) => x.isBefore(y) ? x : y);
    final (months, sel) = _p.history(store, first);
    final values = months.isEmpty ? <int>[] : sumByPeriod(mine, [for (final m in months) m.range(store).start], months.last.range(store).end, store.baseAmount);

    // A transfer-expense group (MM): its accounts instead of sub-categories.
    final isGroup = c.id.startsWith('grp:');
    final groupAccounts = isGroup
        ? store.accounts.where((a) => store.prefs.transferExpense.contains(a.id) && groupOf(a) == c.name).toList()
        : const <Account>[];
    final List<Slice> subs = isGroup
        ? ([
            for (final a in groupAccounts)
              Slice(
                Category(id: a.id, name: a.name, type: widget.type, color: a.color),
                txns.where((t) => (widget.type == TxType.expense ? t.toAccountId : t.accountId) == a.id).fold<int>(0, (s, t) => s + store.baseAmount(t)),
              ),
          ]..sort((x, y) => y.amount.compareTo(x.amount)))
        : widget.note == null && c.parentId == null && store.subcategoriesOf(c.id).isNotEmpty
        ? slicesFor(store, txns, parent: c.id)
        : const <Slice>[];
    final subTotal = subs.fold<int>(0, (s, x) => s + x.amount);

    final days = <DateTime, List<Txn>>{};
    for (final t in txns) {
      days.putIfAbsent(DateTime(t.date.year, t.date.month, t.date.day), () => []).add(t);
    }

    return Scaffold(
      backgroundColor: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF111318) : const Color(0xFFF2F3F7),
      appBar: AppBar(
        leadingWidth: 140,
        leading: TextButton.icon(
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.chevron_left_rounded, size: 28),
          label: Text(widget.backLabel ?? tr('Назад'), overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16)),
          style: TextButton.styleFrom(foregroundColor: scheme.onSurface, alignment: Alignment.centerLeft),
        ),
        title: Text(c.name),
        centerTitle: true,
      ),
      // MM: the month and the chart stay put; the list below scrolls.
      // Swipe left / right steps the period (a custom range stays put).
      body: SwipePeriods(
        onStep: _go,
        child: Column(
          children: [
            Container(
              color: panelColor(context),
              child: Row(
                children: [
                  _p.steps ? IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => _go(-1)) : const SizedBox(width: 48),
                  Expanded(
                    child: Text(
                      _p.label(store),
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600),
                    ),
                  ),
                  _p.steps ? IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => _go(1)) : const SizedBox(width: 48),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: GlassCard(
                padding: const EdgeInsets.fromLTRB(8, 16, 8, 8),
                child: HistoryTrend(
                  labels: [for (final m in months) m.chartLabel(store)],
                  values: values,
                  selected: sel,
                  currency: cur,
                  color: color,
                  onTap: (i) => setState(() => _p = months[i]),
                  onStep: _go,
                ),
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.only(bottom: 32),
                children: [
                  if (subs.isNotEmpty)
                    Container(
                      color: panelColor(context),
                      margin: const EdgeInsets.only(top: 12),
                      child: Column(
                        children: [
                          for (final (i, s) in subs.indexed)
                            CategoryRow(
                              slice: s,
                              total: subTotal,
                              currency: cur,
                              index: i,
                              fallbackName: tr('Без підкатегорії'),
                              onTap: s.category == null
                                  ? null
                                  : isGroup
                                  ? () => openStatement(context, store.account(s.category!.id)!)
                                  : () => Navigator.push(
                                      context,
                                      AppRoute<void>(
                                        builder: (_) =>
                                            CategoryStatsPage(category: s.category!, type: widget.type, period: _p, backLabel: c.name, color: rankColor(i)),
                                      ),
                                    ),
                            ),
                        ],
                      ),
                    ),
                  if (days.isEmpty && !isGroup)
                    Padding(
                      padding: const EdgeInsets.all(32),
                      child: Text(
                        switch (_p.kind) {
                          StatsMode.year => tr('Записів за цей рік немає'),
                          StatsMode.month => tr('Записів за цей місяць немає'),
                          _ => tr('Записів за цей період немає'),
                        },
                        textAlign: TextAlign.center,
                        style: TextStyle(color: scheme.onSurfaceVariant),
                      ),
                    ),
                  // MM: a year with sub-categories shows just them, no records.
                  if (!isGroup && !(_year && subs.isNotEmpty))
                    for (final e in days.entries)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                        child: DayCard(day: e.key, txns: e.value),
                      ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
