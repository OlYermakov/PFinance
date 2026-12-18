// What the Home Screen and Lock Screen widgets show: the goals, this month's
// expenses, the budget, the accounts, the month in short and the calendar of
// expenses, as texts already formatted the way the app shows them (language, number
// style, currency), so the widgets need no logic of their own.
import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:intl/intl.dart';

import '../data/home_widgets.dart';
import '../data/models.dart';
import '../l10n/l10n.dart';
import '../ui/accounts_page.dart' show accountShare, groupOf;
import '../ui/format.dart' as fmt;
import '../ui/stats_page.dart' show budgetTotals;
import 'app_store.dart';

/// Colours of the categories by rank, biggest first (as in Statistics).
const widgetRankColors = ['F0544F', 'F5813F', 'F8AE3C', 'F2D04B', 'B9D24A', '6CC35F', '3FB89A', '3DA8D8', '4F7FDB', '7D66D6', 'A75CCB', 'D95AA0'];

/// How many goals and categories a snapshot carries (the large widgets show
/// the first few).
const widgetGoals = 6, widgetCategories = 8, widgetBudgets = 6, widgetAccounts = 10;

/// An amount without decimals ("3 235 €"), whatever the decimals setting.
String _whole(int minor, String cur) {
  final was = fmt.showDecimals;
  fmt.showDecimals = false;
  try {
    return fmt.money(minor, cur);
  } finally {
    fmt.showDecimals = was;
  }
}

String _wholePlain(int minor, String cur) {
  final was = fmt.showDecimals;
  fmt.showDecimals = false;
  try {
    return fmt.formatPlainMoney(minor, cur);
  } finally {
    fmt.showDecimals = was;
  }
}

String _shortMonth(DateTime m) => DateFormat.MMM(fmt.locale).format(m);

Map<String, Object?> widgetSnapshot(AppStore store, {DateTime? now}) {
  now ??= DateTime.now();
  return {
    'v': 2,
    'goals': _goals(store, now),
    'spend': _spend(store, now),
    'budget': _budget(store, now),
    'accounts': _accounts(store),
    'month': _month(store, now),
    'calendar': _calendar(store, now),
  };
}

String _iso(DateTime d) => DateFormat('yyyy-MM-dd').format(d);

String _pct(int part, int whole) => whole <= 0 ? '0%' : '${(part * 100 / whole).round()}%';

/// The month's budget as on the Budget tab: what is left, how much that is a
/// day, and the categories closest to their limit first.
Map<String, Object?> _budget(AppStore store, DateTime now) {
  final base = store.baseCurrency;
  final month = store.periodOf(now);
  final r = store.periodRange(month);
  // a member with chosen accounts sees no budgets
  final b = store.access.limited ? null : budgetTotals(store, month, base, TxType.expense);
  final limit = b?.limitTotal ?? 0, spent = b?.spentTotal ?? 0;
  final left = limit - spent;
  final today = DateTime(now.year, now.month, now.day);
  final daysLeft = math.max(1, (r.end.difference(today).inHours / 24).round());
  final pace = (now.difference(r.start).inMinutes / math.max(1, r.end.difference(r.start).inMinutes)).clamp(0.0, 1.0);
  final rows = <({String name, int limit, int spent})>[
    for (final x in b?.rows ?? const <Budget>[])
      (
        name: x.categoryId!.startsWith('grp:') ? x.categoryId!.substring(4) : store.category(x.categoryId)?.name ?? '—',
        limit: x.amount,
        spent: b!.spentFor(x.categoryId!),
      ),
  ]..sort((a, c) => (c.spent * a.limit).compareTo(a.spent * c.limit));
  return {
    'title': tr('Бюджет'),
    'empty': tr('Бюджету ще немає'),
    'has': limit > 0,
    'month': _shortMonth(month),
    'leftLabel': tr('Залишилось'),
    'left': _whole(left, base),
    'leftNeg': left < 0,
    'perDayLabel': tr('на день'),
    'perDay': _whole(left > 0 ? left ~/ daysLeft : 0, base),
    'limitLabel': tr('Бюджет'),
    'limit': _whole(limit, base),
    'spentLabel': tr('Використано'),
    'spent': _whole(spent, base),
    'share': limit <= 0 ? 0.0 : (spent / limit).clamp(0.0, 1.0),
    'over': spent > limit,
    'pace': pace,
    'pct': _pct(spent, limit),
    'line': tr('{0} з {1}', [_wholePlain(spent, base), _whole(limit, base)]),
    'rows': [
      for (final x in rows.take(widgetBudgets))
        {
          'name': x.name,
          'pct': _pct(x.spent, x.limit),
          'share': x.limit <= 0 ? 0.0 : (x.spent / x.limit).clamp(0.0, 1.0),
          'over': x.spent > x.limit,
          'line': tr('{0} з {1}', [_wholePlain(x.spent, base), _whole(x.limit, base)]),
          'left': _whole(x.limit - x.spent, base),
        },
    ],
  };
}

/// The Accounts tab: the totals and the accounts in their own order with
/// the same balances and shares.
Map<String, Object?> _accounts(AppStore store) {
  final base = store.baseCurrency;
  final nw = store.netWorthBase();
  final groups = <String, List<Account>>{};
  for (final a in store.accounts.where((a) => !a.archived)) {
    groups.putIfAbsent(groupOf(a), () => []).add(a);
  }
  final shown = [for (final g in groups.values) ...g];
  return {
    'title': tr('Рахунки'),
    'empty': tr('Рахунків ще немає'),
    'totalLabel': tr('Разом'),
    'total': fmt.money(nw.total, base),
    'totalWhole': _whole(nw.total, base),
    'totalNeg': nw.total < 0,
    'assetsLabel': tr('Активи'),
    'assets': _whole(nw.assets, base),
    'liabLabel': tr('Пасиви'),
    'liab': _whole(-nw.liabilities, base),
    'items': [
      for (final a in shown.take(widgetAccounts))
        () {
          final balance = store.balanceOf(a);
          return {
            'name': a.name,
            'balance': fmt.money(balance, a.currency),
            'pct': a.includeInTotal ? (accountShare(store.toBase(balance, a.currency), nw.assets, nw.liabilities) ?? '') : '',
            'neg': balance < 0,
            'muted': !a.includeInTotal,
          };
        }(),
    ],
  };
}

/// Income, expenses and their difference this month (as above the Records)
/// with the running total of expenses against the previous month.
Map<String, Object?> _month(AppStore store, DateTime now) {
  final base = store.baseCurrency;
  final month = store.periodOf(now);
  final r = store.periodRange(month), prev = store.periodRange(DateTime(month.year, month.month - 1));
  int days(({DateTime start, DateTime end}) x) => (x.end.difference(x.start).inHours / 24).round();
  final n = days(r), pn = days(prev);
  final cur = List.filled(n, 0), before = List.filled(pn, 0);
  var income = 0, expense = 0;
  for (final t in store.txns) {
    if (t.deleted) continue;
    final f = store.flowOf(t);
    final inCur = !t.date.isBefore(r.start) && t.date.isBefore(r.end);
    if (inCur && f == TxType.income) income += store.baseAmount(t);
    if (f != TxType.expense) continue;
    if (inCur) {
      expense += store.baseAmount(t);
      cur[((DateTime(t.date.year, t.date.month, t.date.day).difference(r.start).inHours / 24).round()).clamp(0, n - 1)] += store.baseAmount(t);
    } else if (!t.date.isBefore(prev.start) && t.date.isBefore(prev.end)) {
      before[((DateTime(t.date.year, t.date.month, t.date.day).difference(prev.start).inHours / 24).round()).clamp(0, pn - 1)] += store.baseAmount(t);
    }
  }
  List<int> running(List<int> v, int upTo) {
    var s = 0;
    return [for (var i = 0; i < upTo; i++) s += v[i]];
  }

  final today = DateTime(now.year, now.month, now.day);
  final passed = ((today.difference(r.start).inHours / 24).round() + 1).clamp(1, n);
  final a = running(cur, passed), b = running(before, pn);
  final top = math.max(1, math.max(a.last, b.last));
  final diff = income - expense;
  return {
    'title': toBeginningOfSentenceCase(DateFormat('LLLL', fmt.locale).format(month)),
    'short': _shortMonth(month),
    'prevShort': _shortMonth(DateTime(month.year, month.month - 1)),
    'incomeLabel': tr('Дохід'),
    'income': _whole(income, base),
    'expenseLabel': tr('Витрати'),
    'expense': _whole(expense, base),
    'totalLabel': tr('Разом'),
    'total': _whole(diff, base),
    'totalNeg': diff < 0,
    // the lines of the chart, 0…1 of the taller one; one point a day
    'days': math.max(n, pn),
    'line': [for (final v in a) v / top],
    'prevLine': [for (final v in b) v / top],
    // Lock Screen: what was spent today
    'todayLabel': tr('Сьогодні'),
    'todayIso': _iso(today),
    'today': _whole(cur[passed - 1], base),
    'todayNone': _whole(0, base),
  };
}

/// The month as a grid of days; the more was spent on a day, the stronger
/// its colour.
Map<String, Object?> _calendar(AppStore store, DateTime now) {
  final base = store.baseCurrency;
  final month = store.periodOf(now);
  final r = store.periodRange(month);
  final n = (r.end.difference(r.start).inHours / 24).round();
  final sums = List.filled(n, 0);
  for (final t in store.txns) {
    if (t.deleted || t.date.isBefore(r.start) || !t.date.isBefore(r.end) || store.flowOf(t) != TxType.expense) continue;
    sums[((DateTime(t.date.year, t.date.month, t.date.day).difference(r.start).inHours / 24).round()).clamp(0, n - 1)] += store.baseAmount(t);
  }
  final top = sums.fold(0, math.max);
  final best = top <= 0 ? -1 : sums.indexOf(top);
  final today = DateTime(now.year, now.month, now.day);
  final passed = ((today.difference(r.start).inHours / 24).round() + 1).clamp(0, n);
  final quiet = sums.take(passed).where((v) => v == 0).length;
  DateTime day(int i) => DateTime(r.start.year, r.start.month, r.start.day + i);
  final week = store.prefs.weekStart;
  // Saturday blue, Sunday red, as everywhere in the app
  String weekend(int weekday) => weekday == DateTime.saturday ? 'sat' : (weekday == DateTime.sunday ? 'sun' : '');
  return {
    'title': tr('Календар витрат'),
    'empty': tr('Витрат ще немає'),
    'month': toBeginningOfSentenceCase(DateFormat('LLLL', fmt.locale).format(month)),
    'total': _whole(sums.fold(0, (a, b) => a + b), base),
    // empty cells before the first day, so that days stand under their weekday
    'lead': (r.start.weekday - week) % 7,
    'weekdays': [
      for (var i = 0; i < 7; i++)
        () {
          final name = DateFormat.E(fmt.locale).format(DateTime(2024, 1, week + i)); // 1 January 2024 was a Monday
          return name.length > 2 ? name.substring(0, 2) : name;
        }(),
    ],
    'weekends': [for (var i = 0; i < 7; i++) weekend((week - 1 + i) % 7 + 1)],
    'topLabel': tr('Найдорожчий день'),
    'topDay': best < 0 ? '—' : DateFormat('d MMM', fmt.locale).format(day(best)),
    'topAmount': best < 0 ? '' : _whole(top, base),
    'quietLabel': tr('Днів без витрат'),
    'quiet': '$quiet',
    'days': [
      for (var i = 0; i < n; i++)
        {
          'd': '${day(i).day}',
          'iso': _iso(day(i)),
          'we': weekend(day(i).weekday),
          // a day with expenses is never as pale as an empty one
          'level': sums[i] <= 0 ? 0.0 : 0.2 + 0.8 * sums[i] / top,
          'amount': sums[i] <= 0 ? '' : _wholePlain(sums[i], base),
        },
    ],
  };
}

Map<String, Object?> _goals(AppStore store, DateTime now) {
  final base = store.baseCurrency;
  final hidden = store.access.limited; // a member with chosen accounts sees no goals
  final active = hidden ? <Goal>[] : store.goals.where((g) => g.achieved == null).toList();
  final done = hidden ? <Goal>[] : store.goals.where((g) => g.achieved != null).toList();
  var saved = 0, target = 0, monthly = 0, behind = 0;
  final items = <Map<String, Object?>>[];
  for (final g in [...active, ...done]) {
    final pace = store.goalPace(g, now: now);
    final reached = g.achieved != null || pace.left == 0;
    final share = g.amount <= 0 ? 0.0 : (pace.saved / g.amount).clamp(0.0, 1.0);
    if (g.achieved == null) {
      saved += store.convertNow(pace.saved, g.currency, base) ?? 0;
      target += store.convertNow(g.amount, g.currency, base) ?? 0;
      monthly += store.convertNow(pace.perMonth ?? 0, g.currency, base) ?? 0;
      if (!reached && pace.behind > 0) behind++;
    }
    if (items.length >= widgetGoals) continue;
    final String status, kind;
    if (reached) {
      status = tr('Досягнуто ✓');
      kind = 'done';
    } else if (pace.behind > 0) {
      status = tr('відстаєш на {0}', [_whole(pace.behind, g.currency)]);
      kind = 'behind';
    } else if (pace.perMonth != null) {
      status = tr('≈ {0}/міс', [_whole(pace.perMonth!, g.currency)]);
      kind = 'pace';
    } else {
      status = '';
      kind = 'pace';
    }
    items.add({
      'name': g.emoji.isEmpty ? g.name : '${g.emoji} ${g.name}',
      'pct': (share * 100).floor(),
      'share': share,
      'line': tr('{0} з {1}', [_wholePlain(math.min(pace.saved, g.amount), g.currency), _whole(g.amount, g.currency)]),
      'status': status,
      'kind': kind,
      'due': g.deadline == null ? '' : DateFormat('MMM yy', fmt.locale).format(g.deadline!),
    });
  }
  final share = target <= 0 ? 0.0 : (saved / target).clamp(0.0, 1.0);
  return {
    'title': tr('Цілі'),
    'empty': tr('Цілей ще немає'),
    'count': '${active.length}',
    'behind': behind == 0 ? '' : tr('{0} відстає', [behind]),
    'pct': (share * 100).floor(),
    'share': share,
    'line': tr('{0} з {1}', [_wholePlain(saved, base), _whole(target, base)]),
    'savedLabel': tr('Відкладено'),
    'saved': _whole(saved, base),
    'targetLabel': tr('Ціль'),
    'target': _whole(target, base),
    'monthlyLabel': tr('Щомісяця'),
    'monthly': '≈ ${_whole(monthly, base)}',
    'items': items,
  };
}

Map<String, Object?> _spend(AppStore store, DateTime now) {
  final base = store.baseCurrency;
  final month = store.periodOf(now);
  final r = store.periodRange(month);
  final live = store.txns.where((t) => !t.deleted).toList();
  int spent(DateTime from, DateTime to) =>
      live.where((t) => !t.date.isBefore(from) && t.date.isBefore(to) && store.flowOf(t) == TxType.expense).fold(0, (a, t) => a + store.baseAmount(t));

  // This month by top category, biggest first.
  final byCat = <String, int>{};
  var income = 0;
  for (final t in live) {
    if (t.date.isBefore(r.start) || !t.date.isBefore(r.end)) continue;
    final f = store.flowOf(t);
    if (f == TxType.income) income += store.baseAmount(t);
    if (f != TxType.expense) continue;
    final name = store.topCategory(t.categoryId)?.name ?? (t.type == TxType.transfer ? tr('Переказ') : tr('Без категорії'));
    byCat[name] = (byCat[name] ?? 0) + store.baseAmount(t);
  }
  final total = byCat.values.fold(0, (a, b) => a + b);
  final sorted = byCat.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
  final top = sorted.isEmpty ? 1 : math.max(1, sorted.first.value);
  final cats = [
    for (final (i, e) in sorted.take(widgetCategories).indexed)
      {
        'name': e.key,
        // a share that rounds to nothing still shows as «<1%»
        'pct': total <= 0 ? '0%' : ((e.value * 100 / total).round() == 0 && e.value > 0 ? '<1%' : '${(e.value * 100 / total).round()}%'),
        'amount': fmt.money(e.value, base),
        // the petal's length against the biggest category
        'share': e.value / top,
        'color': widgetRankColors[i % widgetRankColors.length],
      },
  ];

  // Averages over finished time only: the last three whole months that have
  // records; a new book without a whole month uses this month's past days.
  final today = DateTime(now.year, now.month, now.day);
  final first = live.isEmpty ? today : live.map((t) => t.date).reduce((a, b) => a.isBefore(b) ? a : b);
  var from = r.start, months = 0;
  for (var k = 1; k <= 3; k++) {
    final pr = store.periodRange(DateTime(month.year, month.month - k));
    if (pr.end.isBefore(first) || pr.end.isAtSameMomentAs(first)) break;
    from = pr.start;
    months = k;
  }
  final to = months > 0 ? r.start : today;
  final days = to.difference(from).inHours ~/ 24;
  final sum = days > 0 ? spent(from, to) : 0;
  final perDay = days > 0 ? sum / days : 0.0;
  final perMonth = months > 0 ? sum / months : perDay * 30;
  String avg(double v, {bool exact = false}) => days <= 0 ? '—' : (exact ? fmt.money(v.round(), base) : _whole(v.round(), base));

  // This month so far against the same days of the previous one.
  final prev = store.periodRange(DateTime(month.year, month.month - 1));
  final passed = now.difference(r.start);
  final prevTo = prev.start.add(passed).isAfter(prev.end) ? prev.end : prev.start.add(passed);
  final before = spent(prev.start, prevTo);
  final change = before <= 0 ? null : ((total - before) * 100 / before).round();

  final diff = income - total;
  return {
    'title': tr('Витрати'),
    'empty': tr('Витрат ще немає'),
    'month': _shortMonth(month),
    'monthLong': DateFormat('LLLL y', fmt.locale).format(month),
    'total': _whole(total, base),
    'totalExact': fmt.money(total, base),
    'cats': cats,
    'avgTitle': tr('Середні'),
    'avgSub': tr('витрати'),
    'dayLabel': tr('за день'),
    'weekLabel': tr('за тиждень'),
    'monthLabel': tr('за місяць'),
    'avgDayLabel': tr('Середнє за день'),
    'day': avg(perDay),
    'week': avg(perDay * 7),
    'perMonth': avg(perMonth),
    'dayExact': avg(perDay, exact: true),
    'weekExact': avg(perDay * 7, exact: true),
    'perMonthExact': avg(perMonth, exact: true),
    'vsLabel': '${_shortMonth(month)} vs ${_shortMonth(DateTime(month.year, month.month - 1))}',
    'vs': change == null ? '' : '${change > 0 ? '+' : (change < 0 ? '−' : '')}${change.abs()} %',
    'vsGood': (change ?? 0) <= 0,
    'income': '${tr('Доходи')} ${fmt.money(income, base)}',
    'diff': '${tr('Різниця')} ${fmt.money(diff, base)}',
    'diffNeg': diff < 0,
  };
}

/// Keeps the widgets up to date: a little after the data stops changing a
/// new snapshot is made and, when it differs from the last one, handed over.
class HomeWidgetSync {
  HomeWidgetSync(this.store);
  final AppStore store;
  Timer? _timer;
  String _sent = '';

  void call() {
    if (!homeWidgetsSupported) return;
    _timer?.cancel();
    _timer = Timer(const Duration(milliseconds: 1500), () {
      try {
        final json = jsonEncode(widgetSnapshot(store));
        if (json == _sent) return;
        _sent = json;
        updateHomeWidgets(json);
      } catch (_) {
        // A snapshot that cannot be made leaves the widgets as they were.
      }
    });
  }
}
