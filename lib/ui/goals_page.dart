import 'dart:math' as math;

import 'package:intl/intl.dart' show DateFormat;
import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'accounts_page.dart' show TrendLine;
import 'edit_transaction.dart' show pickAmount;
import 'format.dart';
import 'theme.dart';
import 'widgets.dart';
import '../l10n/l10n.dart';

/// Opens the savings goals (the target button on the Accounts tab).
void openGoals(BuildContext context) => Navigator.push(context, AppRoute(builder: (_) => const AuroraBackground(child: GoalsPage())));

String _month(DateTime d) => DateFormat('LLLL y', locale).format(d);

/// Month after «до»: the format form (genitive in uk/pl: «до червня 2027»).
String _untilMonth(DateTime d) => DateFormat('MMMM y', locale).format(d);

/// The goal's name with its emoji in front.
String goalTitle(Goal g) => '${iconPrefix(g.emoji)}${g.name}';

class GoalsPage extends StatefulWidget {
  const GoalsPage({super.key});

  @override
  State<GoalsPage> createState() => _GoalsPageState();
}

class _GoalsPageState extends State<GoalsPage> {
  bool _showDone = false;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final muted = scheme.onSurfaceVariant;
    final base = store.baseCurrency;
    // A goal that has reached its amount moves to «Досягнуті»; one whose
    // accounts fell below the amount again comes back (Alex: «Досягнуто» at
    // 97 % is wrong).
    final reached = store.goals.where((g) => g.achieved == null && store.goalReached(g)).toList();
    final dropped = store.goals.where((g) => g.achieved != null && !store.goalReached(g)).toList();
    if (reached.isNotEmpty || dropped.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) async {
        for (final g in reached) {
          await store.saveGoal(g.copyWith(achieved: () => DateTime.now()));
        }
        for (final g in dropped) {
          await store.saveGoal(g.copyWith(achieved: () => null));
        }
      });
    }
    final active = store.goals.where((g) => !store.goalReached(g)).toList();
    final done = store.goals.where(store.goalReached).toList();
    var saved = 0, target = 0, monthly = 0;
    for (final g in active) {
      final pace = store.goalPace(g);
      saved += store.convertNow(pace.saved, g.currency, base) ?? 0;
      target += store.convertNow(g.amount, g.currency, base) ?? 0;
      monthly += store.convertNow(pace.perMonth ?? 0, g.currency, base) ?? 0;
    }

    Widget stat(String label, int v, Color? color) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 12, color: muted)),
          const SizedBox(height: 1),
          FittedBox(
            child: Text(
              money(v, base),
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15, color: color),
            ),
          ),
        ],
      ),
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(tr('Цілі')),
        actions: [IconButton(tooltip: tr('Нова ціль'), icon: const Icon(Icons.add_rounded), onPressed: () => editGoal(context))],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 40),
        children: [
          if (store.goals.isEmpty) ...[
            EmptyState(
              icon: Icons.track_changes_rounded,
              art: const CrosshairIcon(),
              text: tr('Постав ціль: на що збираєш, скільки й до коли. Прогрес рахується із залишку обраних рахунків.'),
            ),
            Center(
              child: FilledButton.icon(
                style: FilledButton.styleFrom(shape: const StadiumBorder()),
                onPressed: () => editGoal(context),
                icon: const Icon(Icons.add_rounded),
                label: Text(tr('Нова ціль')),
              ),
            ),
          ] else ...[
            if (active.isNotEmpty)
              GradientCard(
                padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                child: Row(
                  children: [stat(tr('Відкладено'), saved, incomeColor(context, store)), stat(tr('Ціль'), target, null), stat(tr('Щомісяця'), monthly, null)],
                ),
              ),
            const SizedBox(height: 10),
            for (final g in active) ...[GoalCard(goal: g), const SizedBox(height: 8)],
            if (done.isNotEmpty) ...[
              InkWell(
                onTap: () => setState(() => _showDone = !_showDone),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(8, 10, 8, 10),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(tr('Досягнуті · {0}', [done.length]), style: TextStyle(color: muted, fontSize: 14.5)),
                      ),
                      Icon(_showDone ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded, color: muted),
                    ],
                  ),
                ),
              ),
              if (_showDone)
                for (final g in done) ...[GoalCard(goal: g), const SizedBox(height: 8)],
            ],
          ],
        ],
      ),
    );
  }
}

/// A goal's bar: name, deadline, progress, «X з Y», and the pace.
class GoalCard extends StatelessWidget {
  const GoalCard({super.key, required this.goal});
  final Goal goal;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant);
    final g = goal;
    final pace = store.goalPace(g);
    final share = g.amount <= 0 ? 0.0 : (pace.saved / g.amount).clamp(0.0, 1.0);
    final done = store.goalReached(g);
    final String right;
    Color? rightColor;
    if (done) {
      right = tr('Досягнуто ✓');
      rightColor = incomeColor(context, store);
    } else if (pace.behind > 0) {
      right = tr('відстаєш на {0}', [money(pace.behind, g.currency)]);
      rightColor = p.expense;
    } else if (pace.perMonth != null) {
      right = tr('≈ {0}/міс', [money(pace.perMonth!, g.currency)]);
    } else {
      right = '${(share * 100).floor()} %';
    }
    return GlassCard(
      radius: 22,
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      onTap: () => Navigator.push(
        context,
        AppRoute(
          builder: (_) => AuroraBackground(child: GoalPage(goalId: g.id)),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  goalTitle(g),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
                ),
              ),
              Text(g.deadline == null ? tr('без терміну') : tr('до {0}', [_untilMonth(g.deadline!)]), style: muted),
            ],
          ),
          const SizedBox(height: 9),
          GoalBar(share: share),
          const SizedBox(height: 7),
          Row(
            children: [
              Expanded(
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: formatPlainMoney(pace.saved, g.currency),
                        style: TextStyle(color: scheme.onSurface, fontWeight: FontWeight.w500),
                      ),
                      TextSpan(text: ' ${tr('з')} ${money(g.amount, g.currency)}'),
                    ],
                  ),
                  style: muted,
                ),
              ),
              Text(right, style: muted.copyWith(color: rightColor)),
            ],
          ),
        ],
      ),
    );
  }
}

/// Progress bar in the theme's gradient (as the pill tabs).
class GoalBar extends StatelessWidget {
  const GoalBar({super.key, required this.share, this.height = 8});
  final double share;
  final double height;

  @override
  Widget build(BuildContext context) {
    final p = AppPalette.of(context);
    return Container(
      height: height,
      decoration: BoxDecoration(color: hairline(context, 0.10), borderRadius: BorderRadius.circular(height)),
      alignment: Alignment.centerLeft,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: share),
        duration: const Duration(milliseconds: 600),
        curve: Curves.easeOutCubic,
        builder: (context, v, _) => FractionallySizedBox(
          widthFactor: v,
          child: Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [p.gradient.first, p.gradient.last]),
              borderRadius: BorderRadius.circular(height),
            ),
          ),
        ),
      ),
    );
  }
}

// ---- One goal -------------------------------------------------------------------

class GoalPage extends StatefulWidget {
  const GoalPage({super.key, required this.goalId});
  final String goalId;

  @override
  State<GoalPage> createState() => _GoalPageState();
}

class _GoalPageState extends State<GoalPage> {
  int? _selected;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final g = store.goals.where((x) => x.id == widget.goalId).firstOrNull;
    if (g == null) return const Scaffold();
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = scheme.onSurfaceVariant;
    final pace = store.goalPace(g);
    final share = g.amount <= 0 ? 0.0 : (pace.saved / g.amount).clamp(0.0, 1.0);
    final now = DateTime.now();

    // The last 7 month ends from the linked accounts' history (also before
    // the goal was set), this month = today.
    final months = [for (var i = 6; i >= 0; i--) DateTime(now.year, now.month - i)];
    final values = [for (final m in months) m.year == now.year && m.month == now.month ? pace.saved : store.goalSaved(g, DateTime(m.year, m.month + 1, 0))];
    final sel = (_selected ?? months.length - 1).clamp(0, months.length - 1);

    String? forecast;
    if (pace.left > 0 && pace.avg3 > 0) {
      final m = (pace.left / pace.avg3).ceil();
      final at = DateTime(now.year, now.month + m);
      final d = g.deadline;
      forecast = d == null || !at.isAfter(DateTime(d.year, d.month + 1, 0))
          ? tr('встигаєш до {0}', [_untilMonth(at)])
          : tr('за цим темпом — до {0}', [_untilMonth(at)]);
    }

    Widget row(String k, String v, {Color? color}) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: hairline(context, 0.07))),
      ),
      child: Row(
        children: [
          Text(k, style: TextStyle(color: muted, fontSize: 14.5)),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              v,
              textAlign: TextAlign.right,
              style: TextStyle(fontSize: 14.5, color: color),
            ),
          ),
        ],
      ),
    );

    final accounts = [for (final id in g.accountIds) ?store.account(id)];
    return Scaffold(
      appBar: AppBar(
        title: Text(goalTitle(g)),
        actions: [
          IconButton(
            tooltip: tr('Змінити'),
            icon: const Icon(Icons.edit_outlined),
            onPressed: () => editGoal(context, existing: g),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 40),
        children: [
          const SizedBox(height: 8),
          Center(
            child: SizedBox(
              width: 150,
              height: 150,
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: share),
                duration: const Duration(milliseconds: 700),
                curve: Curves.easeOutCubic,
                builder: (context, v, _) => CustomPaint(
                  painter: _RingPainter(share: v, colors: [p.gradient.last, p.gradient.first], track: hairline(context, 0.10)),
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('${(share * 100).floor()} %', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
                        Text(formatPlainMoney(pace.saved, g.currency), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        Text('${tr('з')} ${money(g.amount, g.currency)}', style: TextStyle(fontSize: 12, color: muted)),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Text(
            store.goalReached(g)
                ? tr('Досягнуто ✓')
                : [
                    tr('Залишилось {0}', [money(pace.left, g.currency)]),
                    if (g.deadline != null) tr('{0} міс. до {1}', [pace.monthsLeft, _untilMonth(g.deadline!)]),
                  ].join(' · '),
            textAlign: TextAlign.center,
            style: TextStyle(color: store.goalReached(g) ? incomeColor(context, store) : muted, fontSize: 13.5),
          ),
          if (accounts.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
              child: GlassCard(
                radius: 22,
                padding: const EdgeInsets.fromLTRB(8, 12, 8, 10),
                child: TrendLine(
                  labels: [for (final m in months) DateFormat('LLL', locale).format(m)],
                  values: values,
                  selected: sel,
                  currency: g.currency,
                  color: p.gradient.first,
                  target: g.amount,
                  onTap: (i) => setState(() => _selected = i),
                ),
              ),
            ),
          const SizedBox(height: 12),
          if (pace.perMonth != null) row(tr('Відкладати щомісяця'), '≈ ${money(pace.perMonth!, g.currency)}'),
          if (pace.behind > 0) row(tr('Відставання від графіка'), money(pace.behind, g.currency), color: p.expense),
          if (accounts.isNotEmpty)
            row(tr('Середній внесок за 3 міс.'), money(pace.avg3, g.currency), color: pace.avg3 > 0 ? incomeColor(context, store) : null),
          row(tr('Рахунки'), accounts.isEmpty ? tr('вручну') : accounts.map((a) => a.name).join(', ')),
          if (g.manual != 0) row(tr('Відкладено вручну'), money(g.manual, g.currency)),
          if (forecast != null) row(tr('Прогноз'), forecast),
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.share, required this.colors, required this.track});
  final double share;
  final List<Color> colors;
  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    const w = 14.0;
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
    if (share >= 1) {
      canvas.drawCircle(
        rect.center,
        rect.width / 2,
        Paint()
          ..shader = SweepGradient(colors: colors, transform: const GradientRotation(-math.pi / 2)).createShader(rect)
          ..style = PaintingStyle.stroke
          ..strokeWidth = w,
      );
      return;
    }
    // A round cap reaches this far beyond the arc's end. Near 100 % the end
    // cap would run onto the start cap and leave a lump at the top (Alex), so
    // the arc stops a small gap short of its start until the goal is reached.
    final cap = (w / 2) / (rect.width / 2);
    final sweep = math.min(math.pi * 2 * share, math.pi * 2 - 2 * cap - 0.08);
    canvas.drawArc(
      rect,
      -math.pi / 2,
      sweep,
      false,
      Paint()
        // The gradient runs from the start cap to the end cap, so neither
        // cap wraps round to the other end's colour.
        ..shader = SweepGradient(
          endAngle: sweep + 2 * cap,
          colors: colors,
          transform: GradientRotation(-math.pi / 2 - cap),
        ).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = w,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.share != share || old.colors != colors;
}

// ---- New / edit goal (bottom panel) -------------------------------------------------

Future<void> editGoal(BuildContext context, {Goal? existing}) async {
  if (await denyChange(context) || !context.mounted) return;
  await showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    constraints: const BoxConstraints(maxWidth: 520),
    builder: (_) => _GoalSheet(existing: existing),
  );
}

class _GoalSheet extends StatefulWidget {
  const _GoalSheet({this.existing});
  final Goal? existing;

  @override
  State<_GoalSheet> createState() => _GoalSheetState();
}

class _GoalSheetState extends State<_GoalSheet> {
  late final _name = TextEditingController(text: widget.existing?.name ?? '');
  late final _emoji = TextEditingController(text: widget.existing?.emoji ?? '');
  late int _amount = widget.existing?.amount ?? 0;
  late String _currency = widget.existing?.currency ?? StoreScope.read(context).baseCurrency;
  late DateTime? _deadline = widget.existing?.deadline;
  late final _accounts = <String>{...?widget.existing?.accountIds};
  late int _manual = widget.existing?.manual ?? 0;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _emoji.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final store = StoreScope.read(context);
    if (_name.text.trim().isEmpty) return setState(() => _error = tr('Введи назву'));
    if (_amount <= 0) return setState(() => _error = tr('Введи суму'));
    final e = widget.existing;
    var g = (e ?? Goal(name: '', amount: 0, currency: _currency)).copyWith(
      name: _name.text.trim(),
      emoji: _emoji.text.trim(),
      amount: _amount,
      currency: _currency,
      deadline: () => _deadline,
      accountIds: _accounts.toList(),
      manual: _manual,
    );
    // The pace starts from what the goal already had when it was set.
    if (e == null) g = g.copyWith(startSaved: store.goalSaved(g));
    // A raised amount brings a reached goal back.
    if (e?.achieved != null && store.goalSaved(g) < g.amount) g = g.copyWith(achieved: () => null);
    final nav = Navigator.of(context);
    await store.saveGoal(g);
    nav.pop();
  }

  Future<void> _delete() async {
    final store = StoreScope.read(context);
    final scheme = Theme.of(context).colorScheme;
    final ok = await showSheetDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Видалити ціль?')),
        content: Text(tr('Рахунки й записи залишаться без змін.')),
        actions: [
          TextButton(
            style: TextButton.styleFrom(shape: const StadiumBorder()),
            onPressed: () => Navigator.pop(context, false),
            child: Text(tr('Ні')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(shape: const StadiumBorder(), backgroundColor: scheme.error, foregroundColor: scheme.onError),
            onPressed: () => Navigator.pop(context, true),
            child: Text(tr('Видалити')),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final nav = Navigator.of(context);
    await store.deleteGoal(widget.existing!);
    nav.pop();
    // leave the goal's own page too
    if (nav.canPop()) nav.pop();
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = scheme.onSurfaceVariant;
    final title = widget.existing == null ? tr('Нова ціль') : tr('Ціль');
    final line = hairline(context, 0.08);

    Widget row(String label, Widget child, {VoidCallback? onTap, CrossAxisAlignment align = CrossAxisAlignment.center}) => InkWell(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 50),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: line)),
        ),
        child: Row(
          crossAxisAlignment: align,
          children: [
            SizedBox(
              width: 96,
              child: Padding(
                padding: EdgeInsets.only(top: align == CrossAxisAlignment.start ? 8 : 0),
                child: Text(label, style: TextStyle(color: muted, fontSize: 14.5)),
              ),
            ),
            Expanded(child: child),
          ],
        ),
      ),
    );

    const plain = InputDecoration(
      isDense: true,
      filled: false,
      border: InputBorder.none,
      enabledBorder: InputBorder.none,
      focusedBorder: InputBorder.none,
      contentPadding: EdgeInsets.symmetric(vertical: 6),
    );
    final currencies = [store.baseCurrency, ...store.prefs.rates.keys.where((c) => c != store.baseCurrency)];
    final accounts = store.accounts.where((a) => !a.archived).toList();

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 8, 6),
              child: Row(
                children: [
                  Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
                  if (widget.existing != null) IconButton(tooltip: tr('Видалити'), icon: const Icon(Icons.delete_outline_rounded), onPressed: _delete),
                ],
              ),
            ),
            Divider(height: 1, color: line),
            row(
              tr('Назва'),
              Row(
                children: [
                  SizedBox(
                    width: 44,
                    child: TextField(
                      controller: _emoji,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 17),
                      decoration: plain.copyWith(hintText: '🎯'),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: TextField(
                      controller: _name,
                      textCapitalization: TextCapitalization.sentences,
                      style: const TextStyle(fontSize: 15),
                      decoration: plain.copyWith(hintText: tr('відпустка, авто…')),
                    ),
                  ),
                ],
              ),
            ),
            row(
              tr('Сума'),
              Text(_amount == 0 ? '' : money(_amount, _currency), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500)),
              onTap: () async {
                final v = await pickAmount(context, title: tr('Сума'), back: title, initial: _amount, currency: _currency);
                if (v != null && mounted) setState(() => _amount = v);
              },
            ),
            if (currencies.length > 1)
              row(
                tr('Валюта'),
                Text(_currency, style: const TextStyle(fontSize: 15)),
                onTap: () async {
                  final v = await chooseOption<String>(context, tr('Валюта'), {for (final c in currencies) c: c}, _currency);
                  if (v != null && mounted) setState(() => _currency = v);
                },
              ),
            row(
              tr('Термін'),
              Text(_deadline == null ? tr('без терміну') : _month(_deadline!), style: TextStyle(fontSize: 15, color: _deadline == null ? muted : null)),
              onTap: () async {
                final now = DateTime.now();
                final options = <int, String>{-1: tr('Без терміну')};
                for (var i = 0; i < 60; i++) {
                  options[i] = _month(DateTime(now.year, now.month + i));
                }
                final cur = _deadline == null ? -1 : (_deadline!.year - now.year) * 12 + _deadline!.month - now.month;
                final v = await chooseOption<int>(context, tr('Термін'), options, cur);
                if (v == null || !mounted) return;
                // the deadline is the month's last day
                setState(() => _deadline = v < 0 ? null : DateTime(now.year, now.month + v + 1, 0));
              },
            ),
            row(
              tr('Рахує з'),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final a in accounts)
                    FilterChip(
                      label: Text(a.name),
                      selected: _accounts.contains(a.id),
                      showCheckmark: true,
                      shape: const StadiumBorder(),
                      side: BorderSide(color: hairline(context, 0.14)),
                      visualDensity: VisualDensity.compact,
                      onSelected: (on) => setState(() => on ? _accounts.add(a.id) : _accounts.remove(a.id)),
                    ),
                ],
              ),
              align: CrossAxisAlignment.start,
            ),
            row(
              tr('Вручну'),
              Text(
                _manual == 0 ? tr('вже відкладено поза рахунками') : money(_manual, _currency),
                style: TextStyle(fontSize: _manual == 0 ? 13.5 : 16, color: _manual == 0 ? muted : null),
              ),
              onTap: () async {
                final v = await pickAmount(context, title: tr('Вже відкладено'), back: title, initial: _manual, currency: _currency);
                if (v != null && mounted) setState(() => _manual = v);
              },
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
                child: Text(
                  _error!,
                  style: TextStyle(color: scheme.error, fontWeight: FontWeight.w600),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: p.expense,
                  foregroundColor: Colors.white,
                  minimumSize: const Size.fromHeight(46),
                  shape: const StadiumBorder(),
                ),
                onPressed: _save,
                child: Text(tr('Зберегти'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w400)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
