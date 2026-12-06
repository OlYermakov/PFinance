import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'accounts_page.dart' show groupOf, HistoryTrend, sumByPeriod;
import 'transactions_page.dart' show DayCard;
import 'category_page.dart';
import 'format.dart';
import 'rose_chart.dart';
import 'stats_charts.dart';
import 'more_page.dart' show budgetCategoryPage, budgetSettingsPage;
import 'edit_transaction.dart' show openTxnEditor;
import 'theme.dart';
import 'widgets.dart';
import '../l10n/l10n.dart';

class StatsPage extends StatefulWidget {
  const StatsPage({super.key});

  @override
  State<StatsPage> createState() => _StatsPageState();
}

class Slice {
  Slice(this.category, this.amount);
  final Category? category;
  final int amount;
}

/// The transfer-expense group a `grp:`/`acc:` budget key belongs to.
String? budgetGroupOf(AppStore store, String key) {
  if (key.startsWith('grp:')) return key.substring(4);
  if (!key.startsWith('acc:')) return null;
  final a = store.account(key.substring(4));
  return a == null ? null : groupOf(a);
}

/// Top-level slice key of a record: its top category, or for a transfer that
/// counts as income/expense (MM "Transfer-Expense") the group of the
/// transfer-expense account, as `grp:<group>`.
String? sliceKey(AppStore store, Txn t) {
  if (t.type != TxType.transfer) return store.topCategory(t.categoryId)?.id;
  final f = store.flowOf(t);
  if (f == null) return null;
  final a = store.account(f == TxType.expense ? t.toAccountId : t.accountId);
  return a == null ? null : 'grp:${groupOf(a)}';
}

const _groupColors = [0xFF8BD17C, 0xFF6EC6E8, 0xFFB39DDB, 0xFFF48FB1, 0xFFFFCC80];

/// MM-style colours by rank: the biggest slice is red, then orange, yellow,
/// green, teal, blue, violet, pink — a warm-to-cool scale, so the colour
/// itself tells how big a share is.
const rankPalette = [
  0xFFF0544F, // red
  0xFFF5813F, // orange
  0xFFF8AE3C, // amber
  0xFFF2D04B, // yellow
  0xFFB9D24A, // lime
  0xFF6CC35F, // green
  0xFF3FB89A, // teal
  0xFF3DA8D8, // sky
  0xFF4F7FDB, // blue
  0xFF7D66D6, // indigo
  0xFFA75CCB, // violet
  0xFFD95AA0, // pink
];

/// Colour of the slice at [rank] (0 = biggest); past the palette it's grey.
Color rankColor(int rank) => Color(rank < rankPalette.length ? rankPalette[rank] : 0xFF8E8E93);

/// The category (real, or a stand-in for an account group) behind a slice key.
Category? sliceCategory(AppStore store, String? key, TxType type) {
  if (key == null) return null;
  if (!key.startsWith('grp:')) return store.category(key);
  final name = key.substring(4);
  return Category(id: key, name: name, type: type, color: _groupColors[name.hashCode.abs() % _groupColors.length]);
}

/// Sums [txns] by top-level category (or by sub-category of [parent]).
List<Slice> slicesFor(AppStore store, Iterable<Txn> txns, {String? parent}) {
  final by = <String?, int>{};
  TxType type = TxType.expense;
  for (final t in txns) {
    final String? key;
    if (parent == null) {
      key = sliceKey(store, t);
      type = store.flowOf(t) ?? type;
    } else {
      if (store.topCategory(t.categoryId)?.id != parent) continue;
      key = t.categoryId == parent ? null : t.categoryId;
    }
    by[key] = (by[key] ?? 0) + store.baseAmount(t);
  }
  return [for (final e in by.entries) Slice(sliceCategory(store, e.key, type), e.value)]..sort((a, b) => b.amount.compareTo(a.amount));
}

enum StatsTab { stats, budget, notes }

enum StatsMode { week, month, year, custom, list, trend }

/// The period a detail page (category, budget line) shows, so it opens with
/// the same week, month, year or custom range as the screen it came from
/// (Alex). Months and years follow «Початок місяця»; weeks «Початок тижня».
class StatsPeriod {
  const StatsPeriod(this.mode, this.at, {this.custom});

  /// week, month, year or custom (other modes act as month).
  final StatsMode mode;

  /// Any day inside a week or year; for a month its accounting month
  /// (first day), as [AppStore.periodOf] gives it.
  final DateTime at;

  /// The fixed range of a custom period (end exclusive).
  final ({DateTime start, DateTime end})? custom;

  StatsMode get kind => switch (mode) {
    StatsMode.week || StatsMode.year => mode,
    StatsMode.custom when custom != null => mode,
    _ => StatsMode.month,
  };

  ({DateTime start, DateTime end}) range(AppStore store) => switch (kind) {
    StatsMode.week => () {
      final shift = (at.weekday - store.prefs.weekStart) % 7;
      final start = DateTime(at.year, at.month, at.day - shift);
      return (start: start, end: DateTime(start.year, start.month, start.day + 7));
    }(),
    StatsMode.year => store.yearRange(at.year),
    StatsMode.custom => custom!,
    _ => store.periodRange(DateTime(at.year, at.month)),
  };

  /// A custom range does not step.
  bool get steps => kind != StatsMode.custom;

  StatsPeriod step(int d) => switch (kind) {
    StatsMode.week => StatsPeriod(kind, DateTime(at.year, at.month, at.day + 7 * d)),
    StatsMode.year => StatsPeriod(kind, DateTime(at.year + d, at.month)),
    StatsMode.custom => this,
    _ => StatsPeriod(StatsMode.month, DateTime(at.year, at.month + d)),
  };

  String label(AppStore store) {
    final r = range(store);
    final last = r.end.subtract(const Duration(days: 1));
    return switch (kind) {
      StatsMode.week => '${shortDayMonth(r.start)} – ${shortDayMonth(last)}',
      StatsMode.year => '${at.year}',
      StatsMode.custom => '${shortDate(r.start)} – ${shortDate(last)}',
      _ => store.prefs.monthStartDay == 1 ? monthTitle(at) : '${shortDayMonth(r.start)} – ${shortDayMonth(last)}',
    };
  }

  /// Short label of a chart point.
  String chartLabel(AppStore store) => switch (kind) {
    StatsMode.week => () {
      final d = range(store).start;
      return '${d.day}.${d.month.toString().padLeft(2, '0')}';
    }(),
    StatsMode.year => '${at.year}',
    _ => monthTitle(at).substring(0, 3),
  };

  /// Chart points over the history from [first]: at least 4 back, 2 ahead.
  /// A custom range is charted by months; its first month is selected.
  (List<StatsPeriod>, int) history(AppStore store, DateTime? first) {
    final base = kind == StatsMode.custom ? StatsPeriod(StatsMode.month, store.periodOf(custom!.start)) : this;
    var back = 4;
    while (first != null && back < 600 && base.step(-back).range(store).end.isAfter(first)) {
      back++;
    }
    return ([for (var i = -back; i <= 2; i++) base.step(i)], back);
  }
}

Map<StatsMode, (String, String)> get statsModeLabels => {
  StatsMode.week: (tr('Тиждень'), tr('Т')),
  StatsMode.month: (tr('Місяць'), tr('М')),
  StatsMode.year: (tr('Рік'), tr('Р')),
  StatsMode.custom: (tr('Період'), tr('П')),
  StatsMode.list: (tr('Список'), tr('С')),
  StatsMode.trend: (tr('Тренд'), tr('Тр')),
};

class _StatsPageState extends State<StatsPage> {
  StatsTab _tab = StatsTab.stats;
  late StatsMode _mode = StoreScope.read(context).prefs.weeklyPeriod ? StatsMode.week : StatsMode.month;
  late DateTime _anchor = DateTime.now();
  DateTimeRange? _custom;
  TxType _type = TxType.expense;
  bool _notesByAmount = false;

  ({DateTime start, DateTime end}) _range(AppStore store) {
    final a = _anchor;
    switch (_mode) {
      case StatsMode.week:
        final shift = (a.weekday - store.prefs.weekStart) % 7;
        final start = DateTime(a.year, a.month, a.day - shift);
        return (start: start, end: DateTime(start.year, start.month, start.day + 7));
      case StatsMode.year:
        return store.yearRange(a.year);
      case StatsMode.custom:
        final r = _custom ?? DateTimeRange(start: DateTime(a.year, a.month, 1), end: DateTime(a.year, a.month + 1, 0));
        return (start: r.start, end: DateTime(r.end.year, r.end.month, r.end.day + 1));
      case StatsMode.month:
      case StatsMode.list:
      case StatsMode.trend:
        return store.periodRange(store.periodOf(a));
    }
  }

  String _label(AppStore store) {
    final r = _range(store);
    final last = r.end.subtract(const Duration(days: 1));
    return switch (_mode) {
      StatsMode.week => '${shortDayMonth(r.start)} – ${shortDayMonth(last)}',
      StatsMode.year => '${_anchor.year}',
      StatsMode.custom => '${shortDate(r.start)} – ${shortDate(last)}',
      _ => store.prefs.monthStartDay == 1 ? monthTitle(store.periodOf(_anchor)) : '${shortDayMonth(r.start)} – ${shortDayMonth(last)}',
    };
  }

  void _step(int d) => setState(() {
    final a = _anchor;
    _anchor = switch (_mode) {
      StatsMode.week => DateTime(a.year, a.month, a.day + 7 * d),
      StatsMode.year => DateTime(a.year + d, a.month, a.day),
      _ => DateTime(a.year, a.month + d, a.day.clamp(1, 28)),
    };
  });

  Future<void> _pickMode() async {
    final v = await showModalBottomSheet<StatsMode>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final m in StatsMode.values)
              if (_tab != StatsTab.budget || _budgetModes.contains(m))
                ListTile(
                  title: Text(statsModeLabels[m]!.$1, style: TextStyle(color: m == _mode ? Theme.of(context).colorScheme.primary : null)),
                  trailing: m == _mode ? Icon(Icons.check_rounded, color: Theme.of(context).colorScheme.primary) : null,
                  onTap: () => Navigator.pop(context, m),
                ),
          ],
        ),
      ),
    );
    if (v == null || !mounted) return;
    if (v == StatsMode.custom) {
      final now = DateTime.now();
      final r = await showDateRangePicker(
        context: context,
        firstDate: DateTime(2000),
        lastDate: DateTime(2100),
        initialDateRange: _custom ?? DateTimeRange(start: DateTime(now.year, now.month, 1), end: now),
      );
      if (r == null) return;
      _custom = r;
    }
    setState(() => _mode = v);
  }

  /// The selected period for detail pages opened from here.
  StatsPeriod _period(AppStore store, StatsMode mode) => switch (mode) {
    StatsMode.week || StatsMode.year => StatsPeriod(mode, _anchor),
    StatsMode.custom => StatsPeriod(mode, _anchor, custom: _range(store)),
    _ => StatsPeriod(StatsMode.month, store.periodOf(_anchor)),
  };

  /// Periods the Budget tab can show (Alex): budgets are monthly, so a week
  /// gets its share of the month's limit, a year or a custom period the sum
  /// of its months' shares. «Список» and «Тренд» have no budget view.
  static const _budgetModes = {StatsMode.week, StatsMode.month, StatsMode.year, StatsMode.custom};
  StatsMode get _budgetMode => _budgetModes.contains(_mode) ? _mode : StatsMode.month;

  /// The mode the header shows on the current tab.
  StatsMode get _shown => _tab == StatsTab.budget ? _budgetMode : _mode;

  ({DateTime start, DateTime end}) _budgetRange(AppStore store) => _budgetMode == StatsMode.month ? store.periodRange(store.periodOf(_anchor)) : _range(store);

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = AppPalette.of(context);
    final scheme = Theme.of(context).colorScheme;
    final cur = store.baseCurrency;
    final r = _tab == StatsTab.budget ? _budgetRange(store) : _range(store);
    final inRange = store.txns.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end)).toList();
    final totals = store.totalsBase(inRange);
    final txns = inRange.where((t) => store.flowOf(t) == _type).toList();
    final missingRates = {for (final t in txns) store.currencyOf(t)}.where((c) => !store.hasRate(c)).toList();
    final incColor = incomeColor(context, store);

    final Widget body = switch (_tab) {
      StatsTab.stats => switch (_mode) {
        StatsMode.trend => _trend(store, cur),
        StatsMode.list => _listView(store, txns, cur),
        _ => _statsView(store, txns, cur),
      },
      StatsTab.budget => _BudgetView(
        period: _period(store, _budgetMode),
        month: store.periodOf(_anchor),
        currency: cur,
        type: _type,
        range: _budgetMode == StatsMode.month ? null : r,
        kind: statsModeLabels[_budgetMode]!.$1,
      ),
      StatsTab.notes => _notesView(store, txns, cur),
    };

    // MM: tabs, period and income/expense stay put; only the content scrolls.
    // Swipe left / right switches between «Доходи» and «Витрати».
    return GestureDetector(
      onHorizontalDragEnd: (d) {
        final v = d.primaryVelocity ?? 0;
        if (v.abs() < 300) return;
        final t = v < 0 ? TxType.expense : TxType.income;
        if (t != _type) setState(() => _type = t);
      },
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _PillTabs<StatsTab>(
                          value: _tab,
                          items: {StatsTab.stats: tr('Статистика'), StatsTab.budget: tr('Бюджет'), StatsTab.notes: tr('Нотатки')},
                          onChanged: (t) => setState(() => _tab = t),
                        ),
                      ),
                      const SizedBox(width: 10),
                      OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(56, 36),
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          shape: const StadiumBorder(),
                        ),
                        onPressed: _pickMode,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(statsModeLabels[_shown]!.$2, style: const TextStyle(fontWeight: FontWeight.w700)),
                            const Icon(Icons.expand_more_rounded, size: 18),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      if (_shown != StatsMode.custom)
                        IconButton(tooltip: tr('Попередній'), icon: const Icon(Icons.chevron_left_rounded), onPressed: () => _step(-1))
                      else
                        const SizedBox(width: 48),
                      Expanded(
                        child: GestureDetector(
                          onTap: _shown == StatsMode.custom ? _pickMode : null,
                          child: AnimatedSwitcher(
                            duration: const Duration(milliseconds: 220),
                            child: Text(
                              _tab == StatsTab.budget && _budgetMode != StatsMode.month
                                  ? _label(store)
                                  : _tab == StatsTab.budget
                                  ? (store.prefs.monthStartDay == 1
                                        ? monthTitle(store.periodOf(_anchor))
                                        : '${shortDayMonth(r.start)} – ${shortDayMonth(r.end.subtract(const Duration(days: 1)))}')
                                  : _label(store),
                              key: ValueKey('${_label(store)}$_tab'),
                              textAlign: TextAlign.center,
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700, fontSize: 15),
                            ),
                          ),
                        ),
                      ),
                      if (_shown != StatsMode.custom)
                        IconButton(tooltip: tr('Наступний'), icon: const Icon(Icons.chevron_right_rounded), onPressed: () => _step(1))
                      else
                        const SizedBox(width: 48),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      for (final (t, label, v, col) in [
                        (TxType.income, tr('Доходи'), totals.income, incColor),
                        (TxType.expense, tr('Витрати'), totals.expense, p.expense),
                      ])
                        Expanded(
                          child: InkWell(
                            onTap: () => setState(() => _type = t),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 220),
                              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                              decoration: BoxDecoration(
                                border: Border(
                                  bottom: BorderSide(color: _type == t ? col : hairline(context, 0.10), width: _type == t ? 3 : 1),
                                ),
                              ),
                              // MM: "Дохід € 1 790,32" in one line
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text.rich(
                                  TextSpan(
                                    children: [
                                      TextSpan(
                                        text: '$label  ',
                                        style: const TextStyle(fontWeight: FontWeight.w500),
                                      ),
                                      TextSpan(
                                        text: money(v, cur),
                                        style: const TextStyle(fontWeight: FontWeight.w600),
                                      ),
                                    ],
                                  ),
                                  maxLines: 1,
                                  style: TextStyle(fontSize: 14, color: _type == t ? null : scheme.onSurfaceVariant),
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  if (missingRates.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(
                        tr('Немає курсу для {0}: ці записи не враховано. Задай курс у «Більше → Додаткові валюти».', [missingRates.join(', ')]),
                        style: TextStyle(color: p.expense, fontSize: 12),
                      ),
                    ),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
                children: [KeyedSubtree(key: ValueKey('$_tab$_mode'), child: body)],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statsView(AppStore store, List<Txn> txns, String cur) {
    final slices = slicesFor(store, txns);
    final total = slices.fold<int>(0, (s, x) => s + x.amount);
    if (slices.isEmpty) return EmptyState(icon: Icons.donut_large_outlined, text: tr('Немає записів за цей період'));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ?_averageCard(store, txns, cur),
        GlassCard(padding: const EdgeInsets.symmetric(vertical: 12), child: _mainChart(store, txns, slices, total, cur)),
        // The bars already show every category with its share (Alex).
        if (statsChartOf(store.prefs.statsChart) != StatsChart.bars) ...[
          const SizedBox(height: 12),
          GlassCard(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Column(
              children: [
                for (final (i, s) in slices.indexed)
                  CategoryRow(
                    slice: s,
                    total: total,
                    currency: cur,
                    index: i,
                    onTap: s.category == null ? null : () => _openCategory(context, s.category!, rankColor(i)),
                  ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  /// KPI card (Alex): averages over finished units only — days before
  /// today, whole weeks and whole months that lie inside the period and are
  /// over. A line with no finished unit is left out; with none at all, no card.
  /// Shown when «Стиль → Середнє значення» is on.
  Widget? _averageCard(AppStore store, List<Txn> txns, String cur) {
    if (!store.prefs.statsAverage) return null;
    final r = _range(store);
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final end = r.end.isAfter(today) ? today : r.end; // finished days end before today
    int dayNo(DateTime d) => DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;
    int sumIn(DateTime from, DateTime to) => txns.where((t) => !t.date.isBefore(from) && t.date.isBefore(to)).fold(0, (a, t) => a + store.baseAmount(t));
    final days = dayNo(end) - dayNo(r.start);
    if (days <= 0) return null;
    final span = dayNo(r.end) - dayNo(r.start);
    // Whole weeks (from the chosen first weekday) inside the period and over.
    final shift = (store.prefs.weekStart - r.start.weekday) % 7;
    final w0 = DateTime(r.start.year, r.start.month, r.start.day + shift);
    final weeks = dayNo(end) < dayNo(w0) ? 0 : (dayNo(end) - dayNo(w0)) ~/ 7;
    final w1 = DateTime(w0.year, w0.month, w0.day + 7 * weeks);
    // Whole months (with the chosen first day of the month) inside and over.
    var months = 0;
    DateTime? m0, m1;
    for (var m = store.periodOf(r.start); ; m = DateTime(m.year, m.month + 1)) {
      final mr = store.periodRange(m);
      if (mr.end.isAfter(end)) break;
      if (mr.start.isBefore(r.start)) continue;
      m0 ??= mr.start;
      m1 = mr.end;
      months++;
    }
    final color = _type == TxType.expense ? AppPalette.of(context).expense : incomeColor(context, store);
    // One line per average, label left and amount right (Alex).
    Widget line(String label, int amount) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 13, color: Theme.of(context).colorScheme.onSurfaceVariant),
            ),
          ),
          const SizedBox(width: 12),
          Text(
            money(amount, cur),
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: color),
          ),
        ],
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: GlassCard(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: Column(
          children: [
            line('${tr('Середнє за день')} · ${tr('{0} дн.', ['$days'])}', (sumIn(r.start, end) / days).round()),
            if (span > 7 && weeks > 0) line('${tr('Середнє за тиждень')} · ${tr('{0} тиж.', ['$weeks'])}', (sumIn(w0, w1) / weeks).round()),
            if (span > 31 && months > 0) line('${tr('Середнє за місяць')} · ${tr('{0} міс.', ['$months'])}', (sumIn(m0!, m1!) / months).round()),
          ],
        ),
      ),
    );
  }

  /// The chart chosen in More → Стиль (the rose by default).
  Widget _mainChart(AppStore store, List<Txn> txns, List<Slice> slices, int total, String cur) {
    final names = [for (final s in slices) s.category?.name ?? tr('Без категорії')];
    final amounts = [for (final s in slices) s.amount];
    final colors = [for (var i = 0; i < slices.length; i++) rankColor(i)];
    final key = ValueKey('${_label(store)}$_type${store.prefs.statsChart}');
    return switch (statsChartOf(store.prefs.statsChart)) {
      StatsChart.rose => _rose(store, txns, slices, cur),
      StatsChart.donut => LabeledPie(key: key, slices: slices, total: total),
      StatsChart.bars => RankBars(
        key: key,
        all: true,
        names: names,
        amounts: amounts,
        colors: colors,
        currency: cur,
        onTap: (i) {
          final c = slices[i].category;
          if (c != null) _openCategory(context, c, rankColor(i));
        },
      ),
      StatsChart.treemap => TreemapChart(
        key: key,
        names: names,
        amounts: amounts,
        colors: colors,
        currency: cur,
        onTap: (i) {
          final c = slices[i].category;
          if (c != null) _openCategory(context, c, rankColor(i));
        },
      ),
      StatsChart.bubbles => BubbleChart(key: key, names: names, amounts: amounts, colors: colors, currency: cur),
      StatsChart.radial => RadialBars(key: key, names: names, amounts: amounts, colors: colors, currency: cur),
      StatsChart.cumulative => _cumulative(store, txns, cur, key),
    };
  }

  /// Day totals of the period and of the one before it, for the running line.
  Widget _cumulative(AppStore store, List<Txn> txns, String cur, Key key) {
    final r = _range(store);
    final days = r.end.difference(r.start).inDays.clamp(1, 400);
    final ({DateTime start, DateTime end}) prev = switch (_mode) {
      StatsMode.year => store.yearRange(r.start.year - 1),
      StatsMode.week || StatsMode.custom => (start: DateTime(r.start.year, r.start.month, r.start.day - days), end: r.start),
      _ => store.periodRange(store.periodOf(r.start.subtract(const Duration(days: 1)))),
    };
    final prevLabel = switch (_mode) {
      StatsMode.year => tr('минулого року'),
      StatsMode.week => tr('минулого тижня'),
      StatsMode.custom => tr('попереднього періоду'),
      _ => tr('минулого місяця'),
    };
    List<int> byDay(Iterable<Txn> list, DateTime start, int n) {
      final v = List<int>.filled(n, 0);
      for (final t in list) {
        final i = DateTime(t.date.year, t.date.month, t.date.day).difference(start).inDays;
        if (i >= 0 && i < n) v[i] += store.baseAmount(t);
      }
      return v;
    }

    final prevDays = prev.end.difference(prev.start).inDays.clamp(1, 400);
    final prevTxns = store.txns.where((t) => !t.date.isBefore(prev.start) && t.date.isBefore(prev.end) && store.flowOf(t) == _type);
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final ti = today.difference(r.start).inDays;
    int? budget;
    if (_mode == StatsMode.month && _type == TxType.expense) {
      final b = budgetTotals(store, store.periodOf(_anchor), cur, _type);
      if (b.limitTotal > 0) budget = b.limitTotal;
    }
    return CumulativeLine(
      key: key,
      current: byDay(txns, r.start, days),
      previous: byDay(prevTxns, prev.start, prevDays),
      days: days,
      today: ti >= 0 && ti < days ? ti : null,
      currency: cur,
      color: _type == TxType.income ? incomeColor(context, store) : AppPalette.of(context).expense,
      prevLabel: prevLabel,
      budget: budget,
    );
  }

  /// The rose with each petal split into parts of the period: weeks of a
  /// month (1–7, 8–14, 15–21, 22–end) or quarters of a longer period.
  Widget _rose(AppStore store, List<Txn> txns, List<Slice> slices, String cur) {
    final r = _range(store);
    final days = r.end.difference(r.start).inDays;
    final bounds = <DateTime>[];
    if (days <= 7) {
      bounds.add(r.start);
    } else if (days <= 31) {
      for (var d = 0; d + 7 <= days || bounds.isEmpty; d += 7) {
        if (bounds.length == 4) break;
        bounds.add(DateTime(r.start.year, r.start.month, r.start.day + d));
      }
    } else {
      for (var q = 0; q < 4; q++) {
        bounds.add(DateTime(r.start.year, r.start.month + q * 3, r.start.day));
      }
    }
    int partOf(DateTime d) {
      var k = 0;
      while (k + 1 < bounds.length && !d.isBefore(bounds[k + 1])) {
        k++;
      }
      return k;
    }

    final months = [tr('січ'), tr('лют'), tr('бер'), tr('кві'), tr('тра'), tr('чер'), tr('лип'), tr('сер'), tr('вер'), tr('жов'), tr('лис'), tr('гру')];
    final labels = [
      for (var k = 0; k < bounds.length; k++)
        () {
          final s = bounds[k];
          final e = (k + 1 < bounds.length ? bounds[k + 1] : r.end).subtract(const Duration(days: 1));
          return days > 31 ? '${months[s.month - 1]}–${months[e.month - 1]}' : '${s.day}–${e.day}';
        }(),
    ];
    final parts = [
      for (final sl in slices)
        () {
          final p = List<int>.filled(bounds.length, 0);
          for (final t in txns) {
            if (sliceKey(store, t) == sl.category?.id) p[partOf(t.date)] += store.baseAmount(t);
          }
          return p;
        }(),
    ];
    return RoseChart(
      key: ValueKey('${_label(store)}$_type'),
      names: [for (final s in slices) s.category?.name ?? tr('Без категорії')],
      colors: [for (var i = 0; i < slices.length; i++) rankColor(i)],
      parts: parts,
      partLabels: bounds.length > 1 ? labels : const [],
      currency: cur,
      centerLabel: tr('Разом'),
    );
  }

  /// "Список": every record of the month, grouped by category, biggest first.
  Widget _listView(AppStore store, List<Txn> txns, String cur) {
    final slices = slicesFor(store, txns);
    if (slices.isEmpty) return EmptyState(icon: Icons.list_alt_rounded, text: tr('Немає записів за цей період'));
    final total = slices.fold<int>(0, (s, x) => s + x.amount);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Column(
      children: [
        for (final (i, sl) in slices.indexed) ...[
          GlassCard(
            radius: 20,
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Column(
              children: [
                CategoryRow(slice: sl, total: total, currency: cur, index: i),
                for (final t in (txns.where((t) => sliceKey(store, t) == sl.category?.id).toList()..sort((a, b) => b.date.compareTo(a.date)))) ...[
                  Divider(height: 1, indent: 16, color: hairline(context, 0.06)),
                  InkWell(
                    onTap: () => openTxnEditor(context, existing: t),
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 56,
                            child: Text('${t.date.day.toString().padLeft(2, '0')}.${t.date.month.toString().padLeft(2, '0')}', style: TextStyle(color: muted)),
                          ),
                          Expanded(
                            child: Text(
                              [
                                if (store.category(t.categoryId)?.parentId != null) store.category(t.categoryId)!.name,
                                if (t.note.isNotEmpty) t.note,
                              ].join(' · '),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Text(money(t.amount, store.currencyOf(t)), style: const TextStyle(fontWeight: FontWeight.w600)),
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

  Widget _trend(AppStore store, String cur) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      GlassCard(
        padding: const EdgeInsets.all(16),
        child: TrendChart(month: store.periodOf(_anchor), currency: cur),
      ),
      const SizedBox(height: 10),
      Text(tr('Доходи й витрати за останні 6 місяців.'), style: Theme.of(context).textTheme.bodySmall, textAlign: TextAlign.center),
    ],
  );

  Widget _notesView(AppStore store, List<Txn> txns, String cur) {
    final groups = <String, ({int count, int sum, List<Txn> list})>{};
    for (final t in txns) {
      final k = t.note.trim();
      final g = groups[k] ?? (count: 0, sum: 0, list: <Txn>[]);
      groups[k] = (count: g.count + 1, sum: g.sum + store.baseAmount(t), list: [...g.list, t]);
    }
    final rows = groups.entries.toList()
      ..sort(
        (a, b) => _notesByAmount
            ? b.value.sum.compareTo(a.value.sum)
            : (b.value.count != a.value.count ? b.value.count.compareTo(a.value.count) : b.value.sum.compareTo(a.value.sum)),
      );
    if (rows.isEmpty) return EmptyState(icon: Icons.notes_rounded, text: tr('Немає записів за цей період'));
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final accent = Theme.of(context).colorScheme.primary;
    return GlassCard(
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
            child: Row(
              children: [
                Expanded(
                  child: Text(tr('Нотатка'), style: TextStyle(color: muted, fontSize: 13)),
                ),
                InkWell(
                  onTap: () => setState(() => _notesByAmount = false),
                  child: SizedBox(
                    width: 64,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          tr('К-сть'),
                          style: TextStyle(color: _notesByAmount ? muted : accent, fontWeight: FontWeight.w600, fontSize: 13),
                        ),
                        if (!_notesByAmount) Icon(Icons.arrow_downward_rounded, size: 14, color: accent),
                      ],
                    ),
                  ),
                ),
                InkWell(
                  onTap: () => setState(() => _notesByAmount = true),
                  child: SizedBox(
                    width: 110,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          tr('Сума'),
                          style: TextStyle(color: _notesByAmount ? accent : muted, fontWeight: FontWeight.w600, fontSize: 13),
                        ),
                        if (_notesByAmount) Icon(Icons.arrow_downward_rounded, size: 14, color: accent),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          for (final e in rows) ...[
            Divider(height: 1, color: hairline(context, 0.07)),
            InkWell(
              onTap: () => _openNote(context, e.key, e.value.list),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        e.key.isEmpty ? tr('Без нотатки') : e.key,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: e.key.isEmpty ? muted : null, fontSize: 14),
                      ),
                    ),
                    SizedBox(
                      width: 64,
                      child: Text(
                        '${e.value.count}',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: muted),
                      ),
                    ),
                    SizedBox(
                      width: 110,
                      child: Text(
                        money(e.value.sum, cur),
                        textAlign: TextAlign.end,
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14.5),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  void _openNote(BuildContext context, String note, List<Txn> list) {
    final store = StoreScope.read(context);
    Navigator.of(context).push(
      AppRoute<void>(
        builder: (_) => CategoryStatsPage.note(
          note: note,
          type: _type,
          period: _period(store, _mode),
          backLabel: tr('Назад'),
          color: _type == TxType.income ? incomeColor(context, store) : AppPalette.of(context).expense,
        ),
      ),
    );
  }

  void _openCategory(BuildContext context, Category c, Color color) {
    final store = StoreScope.read(context);
    Navigator.push(
      context,
      AppRoute<void>(
        builder: (_) => CategoryStatsPage(category: c, type: _type, period: _period(store, _mode), color: color),
      ),
    );
  }
}

class _PillTabs<T> extends StatelessWidget {
  const _PillTabs({required this.value, required this.items, required this.onChanged});
  final T value;
  final Map<T, String> items;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) => PillTabs<T>(value: value, items: items, onChanged: onChanged);
}

/// Budget rows of a month (top-level categories in their order, then
/// transfer-expense groups) and the month's total limit and spending. The
/// Budget tab and the Summary both use this, so their totals always agree.
({List<Budget> rows, int limitTotal, int spentTotal, int Function(String key) spentFor}) budgetTotals(
  AppStore store,
  DateTime month,
  String currency,
  TxType type, {
  ({DateTime start, DateTime end})? range,
}) {
  final r = range ?? store.periodRange(month);
  final txns = store.txns.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end) && store.flowOf(t) == type).toList();
  int spentFor(String key) => txns.where((t) => budgetKeyMatches(store, key, t)).fold(0, (s, t) => s + store.baseAmount(t));
  final (:rows, :overall) = range == null ? _budgetRows(store, month, currency, type) : _budgetRowsIn(store, range, currency, type);
  final limitTotal = overall?.amount ?? rows.fold<int>(0, (s, b) => s + b.amount);
  final spentTotal = overall != null ? txns.fold<int>(0, (s, t) => s + store.baseAmount(t)) : rows.fold<int>(0, (s, b) => s + spentFor(b.categoryId!));

  return (rows: rows, limitTotal: limitTotal, spentTotal: spentTotal, spentFor: spentFor);
}

/// Whether record [t] counts towards budget [key] (category, its
/// sub-categories, or a `grp:` transfer-expense group).
bool budgetKeyMatches(AppStore store, String key, Txn t) =>
    key.startsWith('grp:') ? sliceKey(store, t) == key : (t.categoryId == key || store.topCategory(t.categoryId)?.id == key);

/// Budget rows of any period (week, year): each month's limits weighted by
/// the share of that month's days inside [range], summed per row.
({List<Budget> rows, Budget? overall}) _budgetRowsIn(AppStore store, ({DateTime start, DateTime end}) range, String currency, TxType type) {
  int dayNo(DateTime d) => DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;
  final sums = <String, int>{};
  var overall = 0;
  var hasOverall = false;
  var m = store.periodOf(range.start);
  while (true) {
    final mr = store.periodRange(m);
    if (!mr.start.isBefore(range.end)) break;
    final from = mr.start.isAfter(range.start) ? mr.start : range.start;
    final to = mr.end.isBefore(range.end) ? mr.end : range.end;
    final share = (dayNo(to) - dayNo(from)) / (dayNo(mr.end) - dayNo(mr.start));
    if (share > 0) {
      final (:rows, overall: o) = _budgetRows(store, m, currency, type);
      for (final b in rows) {
        sums[b.categoryId!] = (sums[b.categoryId!] ?? 0) + (b.amount * share).round();
      }
      if (o != null) {
        hasOverall = true;
        overall += (o.amount * share).round();
      }
    }
    m = DateTime(m.year, m.month + 1);
  }
  final order = {for (final (i, c) in store.categoriesOf(type).indexed) c.id: i};
  final keys = sums.keys.where((k) => sums[k]! > 0).toList()..sort((a, b) => (order[a] ?? 1 << 20).compareTo(order[b] ?? 1 << 20));
  return (
    rows: [for (final k in keys) Budget(id: 'per:$k', categoryId: k, amount: sums[k]!, currency: currency)],
    overall: hasOverall && overall > 0 ? Budget(id: 'per:all', amount: overall, currency: currency) : null,
  );
}

/// The month's budget rows and the overall budget, from budgets alone (no
/// records), so it stays cheap when called for every month of the history.
({List<Budget> rows, Budget? overall}) _budgetRows(AppStore store, DateTime month, String currency, TxType type) {
  // Top-level categories in their own order, then transfer-expense groups.
  // MM budgets a transfer-expense account (`acc:<id>`) or its whole group
  // (`grp:<group>`); the Budget tab shows one row per group with their sum.
  final order = {for (final (i, c) in store.categoriesOf(type).indexed) c.id: i};
  // Amounts as they stand in this month (MM: budgets can differ by month); a
  // category with no budget of its own shows the sum of its subcategories'.
  final all = [for (final b in store.budgets.where((b) => b.currency == currency)) b.atMonth(month)];
  final mine = <Budget>[
    for (final b in all)
      if (b.categoryId != null && b.amount > 0 && store.category(b.categoryId)?.parentId == null) b,
  ];
  for (final c in store.categoriesOf(type)) {
    if (mine.any((b) => b.categoryId == c.id)) continue;
    final subs = {for (final x in store.subcategoriesOf(c.id)) x.id};
    final sum = all.where((b) => subs.contains(b.categoryId)).fold<int>(0, (a, b) => a + b.amount);
    if (sum > 0) mine.add(Budget(id: 'sub:${c.id}', categoryId: c.id, amount: sum, currency: currency));
  }
  final groupSums = <String, int>{};
  if (type == TxType.expense) {
    for (final b in mine) {
      final g = budgetGroupOf(store, b.categoryId!);
      if (g != null) groupSums['grp:$g'] = (groupSums['grp:$g'] ?? 0) + b.amount;
    }
  }
  final rows = [
    ...mine.where((b) => order.containsKey(b.categoryId)).toList()..sort((a, b) => order[a.categoryId]!.compareTo(order[b.categoryId]!)),
    for (final e in groupSums.entries) Budget(id: e.key, categoryId: e.key, amount: e.value, currency: currency),
  ];
  final overall = type == TxType.expense ? all.where((b) => b.categoryId == null && b.amount > 0).firstOrNull : null;
  return (rows: rows, overall: overall);
}

/// Money Manager–style budget list: what is left this month on top, the
/// month's total budget with a "today" marker, then one row per budgeted
/// top-level category (or transfer-expense group) of the selected type.
class _BudgetView extends StatelessWidget {
  const _BudgetView({required this.period, required this.month, required this.currency, required this.type, this.range, required this.kind});

  /// The selected period, passed on to the pages a row opens (Alex).
  final StatsPeriod period;
  final DateTime month;
  final String currency;
  final TxType type;

  /// A week or a year instead of [month]; null for the month.
  final ({DateTime start, DateTime end})? range;

  /// The period's name for «Залишилось (…)» and «Бюджет (…)».
  final String kind;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final r = range ?? store.periodRange(month);
    final (:rows, :limitTotal, :spentTotal, :spentFor) = budgetTotals(store, month, currency, type, range: range);

    final now = DateTime.now();
    final pace = now.isBefore(r.start)
        ? 0.0
        : now.isAfter(r.end)
        ? 1.0
        : now.difference(r.start).inMinutes / r.end.difference(r.start).inMinutes;
    String nameOf(String id) => id.startsWith('grp:') ? id.substring(4) : store.category(id)?.name ?? '—';
    // MM: categories without a budget follow the budgets, with their amount.
    final budgeted = {for (final b in rows) b.categoryId};
    final rest = [
      for (final c in store.categoriesOf(type))
        if (!budgeted.contains(c.id) && spentFor(c.id) > 0) c,
    ];
    Widget plainRow(Category c) => InkWell(
      onTap: () => Navigator.push(context, AppRoute<void>(builder: (_) => AuroraBackground(child: budgetCategoryPage(c.id, c.name)))),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Expanded(
              child: Text(c.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15)),
            ),
            Text(formatPlainMoney(spentFor(c.id), currency), style: const TextStyle(fontSize: 15)),
          ],
        ),
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 4, 0, 14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(tr('Залишилось ({0})', [kind]), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12)),
                    const SizedBox(height: 6),
                    AnimatedMoney(limitTotal - spentTotal, currency, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w500)),
                  ],
                ),
              ),
              Material(
                color: hairline(context, 0.06),
                borderRadius: BorderRadius.circular(8),
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => Navigator.push(context, AppRoute<void>(builder: (_) => AuroraBackground(child: budgetSettingsPage(type)))),
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(12, 8, 6, 8),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(tr('Налашт. бюджету'), style: TextStyle(fontSize: 12)),
                        Icon(Icons.chevron_right_rounded, size: 18),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        if (rows.isEmpty && limitTotal == 0)
          GlassCard(
            padding: const EdgeInsets.all(18),
            child: Text(
              tr(
                'Бюджетів ще немає. Задай місячний ліміт для категорій у «Налашт. бюджету». Позначка «Сьогодні» показує, скільки мало б бути витрачено на цей день.',
              ),
              style: TextStyle(color: scheme.onSurfaceVariant),
            ),
          )
        else ...[
          GlassCard(
            padding: EdgeInsets.zero,
            child: BudgetRow(
              title: tr('Бюджет ({0})', [kind]),
              limit: limitTotal,
              spent: spentTotal,
              pace: pace,
              currency: currency,
              showToday: true,
              index: 0,
              income: type == TxType.income,
            ),
          ),
          const SizedBox(height: 12),
          if (rows.isNotEmpty || rest.isNotEmpty)
            GlassCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final (i, b) in rows.indexed) ...[
                    if (i > 0) Divider(height: 1, color: hairline(context, 0.07)),
                    InkWell(
                      // MM: a category with budgeted sub-categories opens them.
                      onTap: () => Navigator.push(
                        context,
                        AppRoute<void>(
                          builder: (_) => AuroraBackground(
                            child: subBudgets(store, b.categoryId!, month, currency).isNotEmpty
                                ? _BudgetCategoryPage(categoryId: b.categoryId!, period: period, currency: currency, type: type)
                                : BudgetDetailPage(categoryId: b.categoryId!, period: period, currency: currency, type: type),
                          ),
                        ),
                      ),
                      child: BudgetRow(
                        title: nameOf(b.categoryId!),
                        limit: b.amount,
                        spent: spentFor(b.categoryId!),
                        pace: pace,
                        currency: currency,
                        showToday: false,
                        index: i + 1,
                        income: type == TxType.income,
                      ),
                    ),
                  ],
                  for (final (i, c) in rest.indexed) ...[if (rows.isNotEmpty || i > 0) Divider(height: 1, color: hairline(context, 0.07)), plainRow(c)],
                ],
              ),
            ),
        ],
      ],
    );
  }
}

/// Budgets of [parentId]'s sub-categories in [month], in their own order.
List<Budget> subBudgets(AppStore store, String parentId, DateTime month, String currency) {
  if (parentId.startsWith('grp:')) return const [];
  final subs = store.subcategoriesOf(parentId);
  final all = [for (final b in store.budgets.where((b) => b.currency == currency)) b.atMonth(month)];
  return [for (final c in subs) ...all.where((b) => b.categoryId == c.id && b.amount > 0).take(1)];
}

/// MM: a category from the Budget tab with its sub-categories' budgets.
class _BudgetCategoryPage extends StatefulWidget {
  const _BudgetCategoryPage({required this.categoryId, required this.period, required this.currency, required this.type});
  final String categoryId;
  final StatsPeriod period;
  final String currency;
  final TxType type;

  @override
  State<_BudgetCategoryPage> createState() => _BudgetCategoryPageState();
}

class _BudgetCategoryPageState extends State<_BudgetCategoryPage> {
  late StatsPeriod _p = widget.period;

  void _detail(String id, String back) => Navigator.push(
    context,
    AppRoute<void>(
      builder: (_) => AuroraBackground(
        child: BudgetDetailPage(categoryId: id, period: _p, currency: widget.currency, type: widget.type, backLabel: back),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final r = _p.range(store);
    final (:rows, limitTotal: _, spentTotal: _, :spentFor) = _totalsIn(store, _p, widget.currency, widget.type);
    final own = rows.where((b) => b.categoryId == widget.categoryId).firstOrNull;
    final subs = _p.kind == StatsMode.month
        ? subBudgets(store, widget.categoryId, _p.at, widget.currency)
        : [
            for (final c in store.subcategoriesOf(widget.categoryId))
              if (budgetLimitIn(store, c.id, _p, widget.currency, widget.type) case final a when a > 0)
                Budget(id: 'per:${c.id}', categoryId: c.id, amount: a, currency: widget.currency),
          ];
    final pace = _paceOf(r);
    final name = store.category(widget.categoryId)?.name ?? '—';
    final bad = widget.type == TxType.expense;

    return Scaffold(
      appBar: AppBar(
        leadingWidth: 140,
        leading: TextButton.icon(
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.chevron_left_rounded, size: 28),
          label: Text(tr('Назад'), style: const TextStyle(fontSize: 16)),
          style: TextButton.styleFrom(foregroundColor: scheme.onSurface, alignment: Alignment.centerLeft),
        ),
        title: Text(name),
        centerTitle: true,
      ),
      body: SwipePeriods(
        onStep: (d) => setState(() => _p = _p.step(d)),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 40),
          children: [
            _periodHeader(context, store, _p, (d) => setState(() => _p = _p.step(d))),
            const SizedBox(height: 4),
            if (own == null && subs.isEmpty)
              GlassCard(
                padding: const EdgeInsets.all(18),
                child: Text(
                  _p.kind == StatsMode.month ? tr('Для цього місяця бюджету немає.') : tr('Для цього періоду бюджету немає.'),
                  style: TextStyle(color: scheme.onSurfaceVariant),
                ),
              )
            else
              GlassCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    if (own != null)
                      InkWell(
                        onTap: () => _detail(widget.categoryId, tr('Назад')),
                        child: BudgetRow(
                          title: name,
                          limit: own.amount,
                          spent: spentFor(widget.categoryId),
                          pace: pace,
                          currency: widget.currency,
                          showToday: true,
                          index: 0,
                          income: !bad,
                        ),
                      ),
                    for (final (i, b) in subs.indexed) ...[
                      if (own != null || i > 0) Divider(height: 1, color: hairline(context, 0.07)),
                      InkWell(
                        onTap: () => _detail(b.categoryId!, name),
                        child: BudgetRow(
                          title: store.category(b.categoryId)?.name ?? '—',
                          limit: b.amount,
                          spent: spentFor(b.categoryId!),
                          pace: pace,
                          currency: widget.currency,
                          showToday: own == null && i == 0,
                          index: i + 1,
                          income: !bad,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The budget of [id] (a category, sub-category or `grp:` group) in [month].
int budgetLimitOf(AppStore store, String id, DateTime month, String currency, TxType type) {
  final row = _budgetRows(store, month, currency, type).rows.where((b) => b.categoryId == id).firstOrNull;
  if (row != null) return row.amount;
  return store.budgets.where((b) => b.currency == currency && b.categoryId == id).map((b) => b.atMonth(month).amount).firstOrNull ?? 0;
}

/// Months touching [range] with the share of each month's days inside it.
List<(DateTime, double)> _monthShares(AppStore store, ({DateTime start, DateTime end}) range) {
  int dayNo(DateTime d) => DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;
  final out = <(DateTime, double)>[];
  for (var m = store.periodOf(range.start); ; m = DateTime(m.year, m.month + 1)) {
    final mr = store.periodRange(m);
    if (!mr.start.isBefore(range.end)) break;
    final from = mr.start.isAfter(range.start) ? mr.start : range.start;
    final to = mr.end.isBefore(range.end) ? mr.end : range.end;
    final share = (dayNo(to) - dayNo(from)) / (dayNo(mr.end) - dayNo(mr.start));
    if (share > 0) out.add((m, share));
  }
  return out;
}

/// The budget of [id] for any [period]: a month's own limit, or for a week,
/// year or custom range each month's limit weighted by its days inside.
int budgetLimitIn(AppStore store, String id, StatsPeriod period, String currency, TxType type) {
  if (period.kind == StatsMode.month) return budgetLimitOf(store, id, period.at, currency, type);
  return _monthShares(store, period.range(store)).fold<double>(0, (a, e) => a + budgetLimitOf(store, id, e.$1, currency, type) * e.$2).round();
}

/// [budgetTotals] for a [StatsPeriod].
({List<Budget> rows, int limitTotal, int spentTotal, int Function(String key) spentFor}) _totalsIn(
  AppStore store,
  StatsPeriod p,
  String currency,
  TxType type,
) {
  final month = p.kind == StatsMode.month;
  return budgetTotals(store, month ? p.at : store.periodOf(p.range(store).start), currency, type, range: month ? null : p.range(store));
}

/// «‹ period ›» row of the budget detail pages; a custom range has no arrows.
Widget _periodHeader(BuildContext context, AppStore store, StatsPeriod p, void Function(int) step) => Row(
  children: [
    p.steps ? IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => step(-1)) : const SizedBox(width: 48),
    Expanded(
      child: Text(
        p.label(store),
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    p.steps ? IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => step(1)) : const SizedBox(width: 48),
  ],
);

/// How far through [r] now is: 0 before it, 1 after it.
double _paceOf(({DateTime start, DateTime end}) r) {
  final now = DateTime.now();
  if (now.isBefore(r.start)) return 0;
  if (!now.isBefore(r.end)) return 1;
  return now.difference(r.start).inMinutes / r.end.difference(r.start).inMinutes;
}

/// MM: one budget line opened from the Budget tab: budget, used and left,
/// a chart of spending (bars) against the budget (line), the records by day.
class BudgetDetailPage extends StatefulWidget {
  const BudgetDetailPage({super.key, required this.categoryId, required this.period, required this.currency, required this.type, this.backLabel});
  final String categoryId;
  final StatsPeriod period;
  final String currency;
  final TxType type;
  final String? backLabel;

  @override
  State<BudgetDetailPage> createState() => _BudgetDetailPageState();
}

class _BudgetDetailPageState extends State<BudgetDetailPage> {
  late StatsPeriod _p = widget.period;

  void _go(int d) => setState(() => _p = _p.step(d));

  bool _matches(AppStore store, Txn t) => budgetKeyMatches(store, widget.categoryId, t);

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final id = widget.categoryId, cur = widget.currency, type = widget.type;
    final name = id.startsWith('grp:') ? id.substring(4) : store.category(id)?.name ?? '—';
    final r = _p.range(store);
    final txns = store.txns.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end) && store.flowOf(t) == type && _matches(store, t)).toList();
    final spent = txns.fold<int>(0, (s, t) => s + store.baseAmount(t));
    final limit = budgetLimitIn(store, id, _p, cur, type);
    final mine = store.txns.where((t) => store.flowOf(t) == type && _matches(store, t)).toList();
    final first = mine.isEmpty ? null : mine.map((t) => t.date).reduce((x, y) => x.isBefore(y) ? x : y);
    final (months, sel) = _p.history(store, first);
    final limits = [for (final m in months) budgetLimitIn(store, id, m, cur, type)];
    // One pass over the records: each goes to its period (was a full scan of
    // all records per month, which made the page lag on a long history).
    final spends = months.isEmpty ? <int>[] : sumByPeriod(mine, [for (final m in months) m.range(store).start], months.last.range(store).end, store.baseAmount);
    final days = <DateTime, List<Txn>>{};
    for (final t in txns..sort((a, b) => b.date.compareTo(a.date))) {
      days.putIfAbsent(DateTime(t.date.year, t.date.month, t.date.day), () => []).add(t);
    }
    final over = spent > limit && type == TxType.expense;
    Widget cell(String label, int v, Color? c) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant)),
          const SizedBox(height: 2),
          FittedBox(
            child: Text(
              money(v, cur),
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: c),
            ),
          ),
        ],
      ),
    );

    return Scaffold(
      appBar: AppBar(
        leadingWidth: 140,
        leading: TextButton.icon(
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.chevron_left_rounded, size: 28),
          label: Text(widget.backLabel ?? tr('Назад'), overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16)),
          style: TextButton.styleFrom(foregroundColor: scheme.onSurface, alignment: Alignment.centerLeft),
        ),
        title: Text(name),
        centerTitle: true,
        actions: [
          IconButton(
            tooltip: tr('Змінити бюджет'),
            icon: const Icon(Icons.edit_outlined),
            onPressed: () => Navigator.push(
              context,
              AppRoute<void>(
                builder: (_) => AuroraBackground(child: budgetCategoryPage(id, id.startsWith('grp:') ? tr('{0} (Все)', [name]) : name, year: r.start.year)),
              ),
            ),
          ),
        ],
      ),
      body: SwipePeriods(
        onStep: _go,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 40),
          children: [
            _periodHeader(context, store, _p, _go),
            GlassCard(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
              child: Row(
                children: [
                  cell(tr('Бюджет'), limit, null),
                  // Like the bars on the Budget tab: blue, red only above the budget.
                  cell(tr('Використано'), spent, spent > limit ? p.expense : BudgetRow.blue),
                  cell(tr('Доступно'), limit - spent, over ? p.expense : null),
                ],
              ),
            ),
            const SizedBox(height: 12),
            GlassCard(
              padding: const EdgeInsets.fromLTRB(8, 16, 8, 8),
              child: HistoryTrend(
                labels: [for (final m in months) m.chartLabel(store)],
                values: limits,
                bars: spends,
                selected: sel,
                currency: cur,
                color: type == TxType.expense ? p.expense : incomeColor(context, store),
                onTap: (i) => setState(() => _p = months[i]),
                onStep: _go,
              ),
            ),
            if (days.isEmpty)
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
            for (final e in days.entries)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: DayCard(day: e.key, txns: e.value),
              ),
          ],
        ),
      ),
    );
  }
}

/// One budget line (MM): name and limit on the left; a bar with the
/// percentage, an optional «Сьогодні» marker, spent and left underneath.
/// Used by the Budget tab and the Summary so they look the same.
class BudgetRow extends StatelessWidget {
  const BudgetRow({
    super.key,
    required this.title,
    required this.limit,
    required this.spent,
    required this.pace,
    required this.currency,
    required this.showToday,
    required this.index,
    this.income = false,
  });

  /// MM: income above its budget shows the excess as «+562,58».
  final bool income;
  final String title;
  final int limit;
  final int spent;
  final double pace;
  final String currency;
  final bool showToday;
  final int index;

  static const blue = Color(0xFF55A6F7);
  static const _over = Color(0xFFF47A6C);

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final over = spent > limit;
    final ratio = limit == 0 ? (spent > 0 ? 1.0 : 0.0) : spent / limit;
    final barColor = over ? _over : blue;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, showToday && pace > 0 && pace < 1 ? 30 : 10, 16, 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11.5),
                ),
                const SizedBox(height: 4),
                Text(money(limit, currency), style: const TextStyle(fontSize: 15)),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                LayoutBuilder(
                  builder: (context, c) {
                    final x = (c.maxWidth * pace).clamp(0.0, c.maxWidth - 1);
                    return Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          height: 22,
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: Theme.of(context).brightness == Brightness.dark ? 0.28 : 0.08),
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                        TweenAnimationBuilder<double>(
                          tween: Tween(begin: 0, end: ratio.clamp(0, 1)),
                          duration: Duration(milliseconds: 600 + index.clamp(0, 10) * 50),
                          curve: Curves.easeOutCubic,
                          builder: (context, v, _) => Container(
                            height: 22,
                            width: c.maxWidth * v,
                            decoration: BoxDecoration(color: barColor, borderRadius: BorderRadius.circular(4)),
                          ),
                        ),
                        // Only the current period has a «today» (Alex): none on a finished (pace 1)
                        // or a future (pace 0) one.
                        if (pace > 0 && pace < 1)
                          Positioned(
                            left: x,
                            top: 0,
                            bottom: 0,
                            // Light enough to see on an empty bar in the dark theme.
                            child: Container(width: 1.5, color: scheme.onSurface.withValues(alpha: 0.75)),
                          ),
                        Positioned(
                          right: 8,
                          top: 0,
                          bottom: 0,
                          child: Center(
                            // White on the filled bar; on the empty track it takes the text
                            // colour, so it stays readable in the light theme.
                            child: Text('${(ratio * 100).round()}%', style: TextStyle(fontSize: 14, color: ratio >= 0.85 ? Colors.white : scheme.onSurface)),
                          ),
                        ),
                        // The bubble is centred over the line (it may reach past
                        // the bar's ends); its notch always points at the line.
                        if (showToday && pace > 0 && pace < 1) ...[
                          Positioned(
                            left: (x - 36).clamp(-130.0, c.maxWidth - 72 + 12), // centred; may reach over the title / row padding
                            top: -27,
                            width: 72,
                            height: 19,
                            child: Container(
                              alignment: Alignment.center,
                              decoration: BoxDecoration(color: const Color(0xFF55585F), borderRadius: BorderRadius.circular(10)),
                              child: FittedBox(
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 8),
                                  child: Text(tr('Сьогодні'), style: TextStyle(fontSize: 11, color: Colors.white)),
                                ),
                              ),
                            ),
                          ),
                          Positioned(
                            left: x + 0.75 - 4,
                            top: -8,
                            child: CustomPaint(size: const Size(8, 4), painter: _Notch(const Color(0xFF55585F))),
                          ),
                        ],
                      ],
                    );
                  },
                ),
                const SizedBox(height: 5),
                Row(
                  children: [
                    Expanded(
                      child: Text(formatPlainMoney(spent, currency), style: TextStyle(color: barColor, fontSize: 15)),
                    ),
                    Text(
                      income && over ? '+${formatPlainMoney(spent - limit, currency)}' : formatPlainMoney(limit - spent, currency),
                      style: const TextStyle(fontSize: 15),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Notch extends CustomPainter {
  _Notch(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size size) => canvas.drawPath(
    Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width / 2, size.height)
      ..close(),
    Paint()..color = color,
  );
  @override
  bool shouldRepaint(_Notch old) => old.color != color;
}

/// Pie with outside labels and leader lines (as in Money Manager), drawn as a
/// thick ring in the PF style.
class LabeledPie extends StatelessWidget {
  const LabeledPie({super.key, required this.slices, required this.total});
  final List<Slice> slices;
  final int total;

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontSize: 12,
      fontWeight: FontWeight.w700,
      color: Theme.of(context).colorScheme.onSurface,
      fontFamily: 'Outfit',
      fontFamilyFallback: const ['Manrope'],
    );
    final sub = style.copyWith(fontWeight: FontWeight.w500, color: Theme.of(context).colorScheme.onSurfaceVariant);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 900),
      curve: Curves.easeOutCubic,
      builder: (context, t, _) => CustomPaint(
        size: const Size.fromHeight(290),
        painter: _PiePainter(
          values: [for (final s in slices) s.amount / (total == 0 ? 1 : total)],
          colors: [for (var i = 0; i < slices.length; i++) rankColor(i)],
          names: [for (final s in slices) s.category?.name ?? tr('Без категорії')],
          progress: t,
          style: style,
          sub: sub,
        ),
      ),
    );
  }
}

class _PiePainter extends CustomPainter {
  _PiePainter({required this.values, required this.colors, required this.names, required this.progress, required this.style, required this.sub});
  final List<double> values;
  final List<Color> colors;
  final List<String> names;
  final double progress;
  final TextStyle style;
  final TextStyle sub;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = math.min(size.height / 2 - 30, size.width / 2 - 92).clamp(60.0, 115.0);
    const ring = 34.0;
    final rect = Rect.fromCircle(center: c, radius: r - ring / 2);
    var start = -math.pi / 2;
    final labels = <({double mid, int i})>[];
    for (var i = 0; i < values.length; i++) {
      final sweep = values[i] * math.pi * 2 * progress;
      if (sweep > 0.004) {
        // Flat ring, as in Money Manager.
        canvas.drawArc(
          rect,
          start,
          sweep,
          false,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = ring
            ..color = colors[i],
        );
      }
      if (values[i] >= 0.008) labels.add((mid: start + sweep / 2, i: i));
      start += sweep;
    }
    if (progress < 0.98) return;

    // Outside labels, pushed apart vertically on each side so they never overlap.
    const minGap = 30.0;
    for (final side in [1, -1]) {
      final items = [
        for (final l in labels)
          if ((math.cos(l.mid) >= 0 ? 1 : -1) == side) (l: l, y: c.dy + math.sin(l.mid) * (r + 18)),
      ]..sort((a, b) => a.y.compareTo(b.y));
      final ys = [for (final it in items) it.y];
      for (var k = 1; k < ys.length; k++) {
        if (ys[k] - ys[k - 1] < minGap) ys[k] = ys[k - 1] + minGap;
      }
      final overflow = ys.isEmpty ? 0.0 : ys.last - (size.height - 14);
      if (overflow > 0) {
        for (var k = ys.length - 1; k >= 0; k--) {
          ys[k] -= overflow;
          if (k > 0 && ys[k] - ys[k - 1] >= minGap) break;
        }
        for (var k = ys.length - 2; k >= 0; k--) {
          if (ys[k + 1] - ys[k] < minGap) ys[k] = ys[k + 1] - minGap;
        }
      }
      for (var k = 0; k < items.length; k++) {
        final l = items[k].l;
        final dir = Offset(math.cos(l.mid), math.sin(l.mid));
        final p0 = c + dir * (r + 2);
        final p1 = c + dir * (r + 14);
        final p2 = Offset(c.dx + side * (r + 28), ys[k]);
        final paint = Paint()
          ..color = colors[l.i].withValues(alpha: 0.9)
          ..strokeWidth = 1.2
          ..style = PaintingStyle.stroke;
        canvas.drawPath(
          Path()
            ..moveTo(p0.dx, p0.dy)
            ..lineTo(p1.dx, p1.dy)
            ..lineTo(p2.dx, p2.dy),
          paint,
        );
        final maxW = size.width / 2 - r - 34;
        final name = TextPainter(
          text: TextSpan(text: names[l.i], style: style),
          textDirection: TextDirection.ltr,
          maxLines: 1,
          ellipsis: '…',
        )..layout(maxWidth: maxW);
        final pct = TextPainter(
          text: TextSpan(text: '${(values[l.i] * 100).toStringAsFixed(1)} %', style: sub),
          textDirection: TextDirection.ltr,
        )..layout(maxWidth: maxW);
        final x = side == 1 ? p2.dx + 4 : p2.dx - 4 - math.max(name.width, pct.width);
        name.paint(canvas, Offset(side == 1 ? x : p2.dx - 4 - name.width, p2.dy - name.height));
        pct.paint(canvas, Offset(side == 1 ? x : p2.dx - 4 - pct.width, p2.dy));
      }
    }
  }

  @override
  bool shouldRepaint(_PiePainter old) => old.progress != progress || old.values != values;
}

class CategoryRow extends StatelessWidget {
  const CategoryRow({
    super.key,
    required this.slice,
    required this.total,
    required this.currency,
    required this.index,
    this.onTap,
    this.fallbackName,
    this.color,
  });
  final Slice slice;
  final int total;
  final String currency;
  final int index;
  final VoidCallback? onTap;
  final String? fallbackName;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = slice.category;
    final col = color ?? rankColor(index);
    final share = total == 0 ? 0.0 : slice.amount / total;
    // No fade-in per row: translucent layers on every row stutter on phones.
    return Material(
      type: MaterialType.transparency,
      child: ListTile(
        onTap: onTap,
        visualDensity: const VisualDensity(vertical: -2),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16),
        leading: Container(
          width: 54,
          padding: const EdgeInsets.symmetric(vertical: 4),
          decoration: BoxDecoration(color: col.withValues(alpha: 0.85), borderRadius: BorderRadius.circular(8)),
          child: Text(
            '${(share * 100).toStringAsFixed(1).replaceAll('.', ',')}%',
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
          ),
        ),
        title: Row(
          children: [
            if (c != null && c.parentId == null && hasIcon(c.emoji)) ...[Text(c.emoji), const SizedBox(width: 6)],
            Expanded(
              child: Text(c?.name ?? fallbackName ?? tr('Без категорії'), overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14)),
            ),
            Text(money(slice.amount, currency), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          ],
        ),
        trailing: onTap == null ? null : const Icon(Icons.chevron_right_rounded),
      ),
    );
  }
}

Future<void> editBudget(BuildContext context, {required String currency, Budget? existing}) async {
  final store = StoreScope.read(context);
  String? catId = existing?.categoryId;
  final ctrl = TextEditingController(text: existing == null ? '' : minorToInput(existing.amountAt(store.currentPeriod), currency));
  final used = store.budgets.where((b) => b.currency == currency && b.id != existing?.id).map((b) => b.categoryId).toSet();
  final cats = store.categoriesOf(TxType.expense).where((c) => !used.contains(c.id)).toList();

  await showSheetDialog<void>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setState) => AlertDialog(
        title: Text(existing == null ? tr('Новий бюджет') : tr('Бюджет')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButtonFormField<String?>(
              initialValue: catId,
              decoration: InputDecoration(labelText: tr('Категорія')),
              items: [
                if (!used.contains(null) || existing?.categoryId == null) DropdownMenuItem(value: null, child: Text(tr('🎯 Усі витрати'))),
                for (final c in cats) DropdownMenuItem(value: c.id, child: Text('${iconPrefix(c.emoji)}${c.name}')),
              ],
              onChanged: existing != null ? null : (v) => setState(() => catId = v),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              autofocus: true,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(labelText: tr('Ліміт на місяць'), suffixText: currency),
            ),
          ],
        ),
        actions: [
          if (existing != null)
            TextButton(
              onPressed: () {
                store.saveBudget(existing.copyWith(deleted: true));
                Navigator.pop(context);
              },
              child: Text(tr('Видалити')),
            ),
          TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати'))),
          FilledButton(
            onPressed: () {
              final v = parseMoney(ctrl.text, currency);
              if (v == null || v == 0) return;
              store.saveBudget(existing?.withDefault(v, store.currentPeriod) ?? Budget(categoryId: catId, amount: v, currency: currency));
              Navigator.pop(context);
            },
            child: Text(tr('Зберегти')),
          ),
        ],
      ),
    ),
  );
}

class TrendChart extends StatelessWidget {
  const TrendChart({super.key, required this.month, required this.currency, this.categoryId, this.type});
  final DateTime month;
  final String currency;
  final String? categoryId;
  final TxType? type;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = AppPalette.of(context);
    final inc = incomeColor(context, store);
    final months = [for (var i = 5; i >= 0; i--) DateTime(month.year, month.month - i)];
    final data = [
      for (final m in months)
        () {
          var list = store.txnsInPeriod(m);
          if (categoryId != null) list = list.where((t) => store.topCategory(t.categoryId)?.id == categoryId).toList();
          final t = store.totalsBase(list);
          return (inc: t.income, exp: t.expense);
        }(),
    ];
    final single = categoryId != null;
    final maxV = data.fold<int>(1, (m, d) => math.max(m, single ? (type == TxType.income ? d.inc : d.exp) : math.max(d.inc, d.exp)));
    final label = Theme.of(context).textTheme.labelSmall;

    return Column(
      children: [
        SizedBox(
          height: 140,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              for (final (i, d) in data.indexed)
                Expanded(
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      if (!single || type == TxType.income) _Bar(value: d.inc / maxV, color: inc, delay: i, wide: single),
                      if (!single) const SizedBox(width: 3),
                      if (!single || type == TxType.expense) _Bar(value: d.exp / maxV, color: p.expense, delay: i, wide: single),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            for (final m in months)
              Expanded(
                child: Text(monthTitle(m).substring(0, 3), textAlign: TextAlign.center, style: label),
              ),
          ],
        ),
        if (!single) ...[
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.circle, size: 10, color: inc),
              Text(tr(' Доходи   ')),
              Icon(Icons.circle, size: 10, color: p.expense),
              Text(tr(' Витрати')),
            ],
          ),
        ],
      ],
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar({required this.value, required this.color, required this.delay, this.wide = false});
  final double value;
  final Color color;
  final int delay;
  final bool wide;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: value),
    duration: Duration(milliseconds: 600 + delay * 80),
    curve: Curves.easeOutBack,
    builder: (context, v, _) => Container(
      width: wide ? 22 : 12,
      height: math.max(3, 130 * v.clamp(0, 1.1)),
      decoration: BoxDecoration(
        gradient: LinearGradient(begin: Alignment.bottomCenter, end: Alignment.topCenter, colors: [color.withValues(alpha: 0.55), color]),
        borderRadius: BorderRadius.circular(6),
        boxShadow: [BoxShadow(color: color.withValues(alpha: 0.35), blurRadius: 8)],
      ),
    ),
  );
}
