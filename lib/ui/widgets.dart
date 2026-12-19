import 'dart:math' as math;

import 'package:flutter/foundation.dart' show defaultTargetPlatform, kIsWeb;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'biometrics.dart';
import 'format.dart';
import 'glass.dart';
import 'theme.dart';
import '../l10n/l10n.dart';


export 'glass.dart';

/// "‹ Листопад 2026 ›" switcher with a slide animation between periods.
class MonthSwitcher extends StatelessWidget {
  const MonthSwitcher({super.key, required this.month, required this.onChanged, this.compact = false, this.year = false, this.week = false});
  final DateTime month;
  final ValueChanged<DateTime> onChanged;
  final bool compact;
  final bool year; // step by years and show just the year (MM "Місяці")
  final bool week; // MM «Налаштування періоду: Тижні»: [month] is a week start

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final r = week ? store.weekRange(month) : store.periodRange(month);
    final custom = week || store.prefs.monthStartDay != 1;
    final label = year
        ? '${month.year}'
        : custom
        ? rangeTitle(r.start, r.end.subtract(const Duration(days: 1)))
        : monthTitle(month);
    Widget arrow(IconData icon, String tip, int delta) => _RoundButton(
      icon: icon,
      tooltip: tip,
      onTap: () => onChanged(week ? DateTime(month.year, month.month, month.day + 7 * delta) : DateTime(month.year, month.month + delta * (year ? 12 : 1))),
    );
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        arrow(Icons.chevron_left_rounded, tr('Попередній період'), -1),
        SizedBox(
          width: compact ? 150 : 176,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 260),
            transitionBuilder: (child, a) => FadeTransition(
              opacity: a,
              child: SlideTransition(
                position: Tween(begin: const Offset(0, 0.35), end: Offset.zero).animate(a),
                child: child,
              ),
            ),
            child: Text(
              label,
              key: ValueKey(label),
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700, fontSize: 15),
            ),
          ),
        ),
        arrow(Icons.chevron_right_rounded, tr('Наступний період'), 1),
      ],
    );
  }
}

class _RoundButton extends StatelessWidget {
  const _RoundButton({required this.icon, required this.onTap, this.tooltip});
  final IconData icon;
  final VoidCallback onTap;
  final String? tooltip;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: tooltip ?? '',
    child: GlassCard(
      radius: 14,
      blur: 14,
      onTap: onTap,
      child: SizedBox(width: 34, height: 34, child: Icon(icon, size: 22)),
    ),
  );
}

/// Hero card: glass tinted with the theme's aurora.
class GradientCard extends StatelessWidget {
  const GradientCard({super.key, required this.child, this.padding});
  final Widget child;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return GlassCard(padding: padding ?? const EdgeInsets.all(20), child: child);
  }
}

/// Number that animates (counts) to its new value.
class AnimatedMoney extends StatelessWidget {
  const AnimatedMoney(this.minor, this.currency, {super.key, this.style, this.sign = false});
  final int minor;
  final String currency;
  final TextStyle? style;
  final bool sign;

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(end: minor.toDouble()),
      duration: const Duration(milliseconds: 600),
      curve: Curves.easeOutCubic,
      builder: (context, v, _) => Text(money(v.round(), currency, sign: sign), style: style),
    );
  }
}

/// Whether a category icon was set ('•' was the old placeholder).
bool hasIcon(String? e) => e != null && e.trim().isNotEmpty && e != '•';

/// Prefix "emoji " for a label, or nothing when the category has no icon.
String iconPrefix(String? e) => hasIcon(e) ? '$e ' : '';

class EmojiAvatar extends StatelessWidget {
  const EmojiAvatar({super.key, required this.emoji, required this.color, this.size = 40});
  final String emoji;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    alignment: Alignment.center,
    decoration: BoxDecoration(
      gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [color.withValues(alpha: 0.34), color.withValues(alpha: 0.12)]),
      borderRadius: BorderRadius.circular(size * 0.34),
      border: Border.all(color: hairline(context, 0.14)),
    ),
    child: hasIcon(emoji)
        ? Text(emoji, style: TextStyle(fontSize: size * 0.48))
        : Container(
            width: size * 0.26,
            height: size * 0.26,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
  );
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.text, this.art});
  final IconData icon;

  /// Drawn instead of [icon] when set (e.g. [CrosshairIcon]).
  final Widget? art;
  final String text;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme.onSurfaceVariant;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 24),
      child: Column(
        children: [
          art == null
              ? Icon(icon, size: 48, color: c.withValues(alpha: 0.5))
              : IconTheme(
                  data: IconThemeData(size: 48, color: c.withValues(alpha: 0.5)),
                  child: art!,
                ),
          const SizedBox(height: 12),
          Text(
            text,
            textAlign: TextAlign.center,
            style: TextStyle(color: c),
          ),
        ],
      ),
    );
  }
}

/// Three-column "Дохід · Витрати · Разом" strip (Money Manager style summary).
class TotalsStrip extends StatelessWidget {
  const TotalsStrip({super.key, required this.income, required this.expense, required this.currency, this.carry});
  final int? carry; // balance carried over from earlier periods
  final int income;
  final int expense;
  final String currency;

  @override
  Widget build(BuildContext context) {
    final p = AppPalette.of(context);
    final store = StoreScope.of(context);
    final incColor = incomeColor(context, store);
    Widget cell(String label, int v, Color? color, {bool sign = false}) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: Theme.of(context).colorScheme.onSurfaceVariant)),
          const SizedBox(height: 1),
          FittedBox(
            child: AnimatedMoney(
              v,
              currency,
              sign: sign,
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15, color: color),
            ),
          ),
        ],
      ),
    );
    return GlassCard(
      radius: 22,
      padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 8),
      child: Column(
        children: [
          Row(
            children: [
              cell(tr('Дохід'), income, incColor),
              cell(tr('Витрати'), expense, p.expense),
              cell(tr('Разом'), income - expense + (carry ?? 0), null, sign: true),
            ],
          ),
          if (carry != null)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text(
                tr('з них перенесено з минулих періодів: {0}', [money(carry!, currency, sign: true)]),
                style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
              ),
            ),
        ],
      ),
    );
  }
}

/// Income colour follows the "income blue / green" setting.
Color incomeColor(BuildContext context, AppStore store) => switch (store.prefs.incomeColor) {
  'blue' => const Color(0xFF4C9BF5),
  'accent' => Theme.of(context).colorScheme.primary,
  _ => AppPalette.of(context).income,
};

String txnTitle(AppStore store, Txn t) {
  if (t.type == TxType.transfer) return tr('Переказ');
  final c = store.category(t.categoryId);
  if (c == null) return tr('Без категорії');
  final top = store.topCategory(t.categoryId);
  return top != null && top.id != c.id ? '${top.name} · ${c.name}' : c.name;
}

const colorChoices = <int>[
  0xFF1FB8E6, 0xFF00E5D4, 0xFF7C5CFC, 0xFF4C8CF2, 0xFF30D158, 0xFFFF9F0A, //
  0xFFFF375F, 0xFFBF5AF2, 0xFFFFD60A, 0xFF8E8E93, 0xFFE05780, 0xFF2B2B2B,
];

class ColorPickerRow extends StatelessWidget {
  const ColorPickerRow({super.key, required this.value, required this.onChanged});
  final int value;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 10,
    runSpacing: 10,
    children: [
      for (final c in colorChoices)
        GestureDetector(
          onTap: () => onChanged(c),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: Color(c),
              shape: BoxShape.circle,
              border: Border.all(color: c == value ? Theme.of(context).colorScheme.onSurface : Colors.white24, width: c == value ? 3 : 1),
            ),
          ),
        ),
    ],
  );
}

/// Section title used across pages.
class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key, this.trailing});
  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 20, 4, 8),
    child: Row(
      children: [
        Expanded(
          child: Text(text, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        ),
        ?trailing,
      ],
    ),
  );
}

/// Full-screen 4-digit PIN keypad (MM "Passcode"): message, four circles and
/// a plain number pad at the bottom. [onComplete] returns false to reject
/// the code (the pad then clears and shows [errorText]).
class PinPad extends StatefulWidget {
  const PinPad({super.key, required this.message, required this.onComplete, this.errorText, this.onClose, this.title, this.biometricIcon, this.onBiometric});

  /// Face ID / Touch ID key to the left of «0» (the lock screen).
  final IconData? biometricIcon;
  final VoidCallback? onBiometric;
  final String? title;
  final String message;
  final String? errorText;
  final Future<bool> Function(String code) onComplete;
  final VoidCallback? onClose;

  @override
  State<PinPad> createState() => _PinPadState();
}

class _PinPadState extends State<PinPad> {
  String _code = '';
  bool _wrong = false;

  @override
  void didUpdateWidget(PinPad old) {
    super.didUpdateWidget(old);
    if (old.message != widget.message) _code = '';
  }

  Future<void> _tap(String d) async {
    if (_code.length >= 4) return;
    setState(() {
      _wrong = false;
      _code += d;
    });
    if (_code.length == 4) {
      final ok = await widget.onComplete(_code);
      if (!mounted) return;
      if (!ok) {
        if (!kIsWeb && hapticsOn) HapticFeedback.heavyImpact();
        setState(() {
          _wrong = true;
          _code = '';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    Widget key(String label, {VoidCallback? onTap, IconData? icon}) => Expanded(
      child: InkWell(
        onTap: () {
          tapFeedback();
          (onTap ?? () => _tap(label))();
        },
        child: SizedBox(
          height: 76,
          child: Center(
            child: icon != null ? Icon(icon, size: 30) : Text(label, style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w300)),
          ),
        ),
      ),
    );
    return Scaffold(
      backgroundColor: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF111318) : const Color(0xFFF2F3F7),
      appBar: AppBar(
        automaticallyImplyLeading: false,
        leading: widget.onClose == null ? null : IconButton(icon: const Icon(Icons.close_rounded), onPressed: widget.onClose),
        title: Text(widget.title ?? tr('PIN-код')),
        centerTitle: true,
      ),
      body: SafeArea(
        child: Column(
          children: [
            const Spacer(flex: 2),
            Icon(Icons.lock_rounded, size: 40, color: scheme.onSurface),
            const SizedBox(height: 20),
            Text(widget.message, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w500)),
            const SizedBox(height: 24),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < 4; i++)
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 10),
                    width: 18,
                    height: 18,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: i < _code.length ? scheme.onSurface : Colors.transparent,
                      border: Border.all(color: scheme.onSurface, width: 1.4),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 20,
              child: _wrong && widget.errorText != null ? Text(widget.errorText!, style: TextStyle(color: scheme.error)) : null,
            ),
            const Spacer(flex: 3),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                children: [
                  for (final row in const [
                    ['1', '2', '3'],
                    ['4', '5', '6'],
                    ['7', '8', '9'],
                  ])
                    Row(children: [for (final d in row) key(d)]),
                  Row(
                    children: [
                      if (widget.biometricIcon != null) key('', icon: widget.biometricIcon, onTap: widget.onBiometric) else const Expanded(child: SizedBox()),
                      key('0'),
                      key(
                        '',
                        icon: Icons.backspace_outlined,
                        onTap: () {
                          if (_code.isNotEmpty) setState(() => _code = _code.substring(0, _code.length - 1));
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}

/// The app's segmented switch (as «День · Календар · Місяць · Підсумок»): a
/// rounded track and a sliding gradient pill under the chosen item. Every
/// switch in the app uses this shape. [pillColors] tints the pill per item
/// (e.g. the record type colour); otherwise it is the app gradient.
class PillTabs<T> extends StatelessWidget {
  const PillTabs({super.key, required this.value, required this.items, required this.onChanged, this.pillColors, this.height = 30});
  final T value;
  final Map<T, String> items;
  final ValueChanged<T> onChanged;
  final Map<T, Color>? pillColors;
  final double height;

  @override
  Widget build(BuildContext context) {
    final p = AppPalette.of(context);
    final keys = items.keys.toList();
    final idx = keys.indexOf(value);
    final tint = pillColors?[value];
    final colors = tint == null
        ? [p.gradient.first.withValues(alpha: 0.85), p.gradient.last.withValues(alpha: 0.85)]
        : [tint.withValues(alpha: 0.85), Color.lerp(tint, Colors.white, 0.18)!.withValues(alpha: 0.85)];
    return GlassCard(
      radius: 999,
      padding: const EdgeInsets.all(3),
      child: LayoutBuilder(
        builder: (context, c) {
          final w = c.maxWidth / keys.length;
          return SizedBox(
            height: height,
            child: Stack(
              children: [
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 320),
                  curve: Curves.easeOutBack,
                  left: idx * w,
                  top: 0,
                  bottom: 0,
                  width: w,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      gradient: LinearGradient(colors: colors),
                      boxShadow: [BoxShadow(color: colors.first.withValues(alpha: 0.35), blurRadius: 14)],
                    ),
                  ),
                ),
                Row(
                  children: [
                    for (final k in keys)
                      Expanded(
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () {
                            if (k != value) tapFeedback();
                            onChanged(k);
                          },
                          child: Center(
                            child: AnimatedDefaultTextStyle(
                              duration: const Duration(milliseconds: 200),
                              style: TextStyle(
                                fontFamily: 'Outfit',
                                fontFamilyFallback: const ['Manrope'],
                                fontWeight: FontWeight.w600,
                                fontSize: 13,
                                color: k == value ? Colors.white : Theme.of(context).colorScheme.onSurfaceVariant,
                              ),
                              child: Text(items[k]!, maxLines: 1, overflow: TextOverflow.ellipsis),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// MM: Saturday is blue and Sunday red wherever a day of the week shows
/// (day headers, calendars, weekday names); other days keep their colour.
const saturdayColor = Color(0xFF4F9DF0);

/// The colour of [weekday] (DateTime.monday..sunday), null on weekdays.
Color? weekendColor(BuildContext context, int weekday) => switch (weekday) {
  DateTime.saturday => saturdayColor,
  DateTime.sunday => AppPalette.of(context).expense,
  _ => null,
};

/// Short weekday names in display order, starting from [first] (DateTime.monday..sunday).
List<String> weekdayNames(int first) => [
  for (var i = 0; i < 7; i++) [tr('Пн'), tr('Вт'), tr('Ср'), tr('Чт'), tr('Пт'), tr('Сб'), tr('Нд')][(first - 1 + i) % 7],
];

/// MM's delete mark: a solid red circle with a white bar.
class MinusBadge extends StatelessWidget {
  const MinusBadge({super.key, this.size = 24});
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(color: AppPalette.of(context).expense, shape: BoxShape.circle),
    alignment: Alignment.center,
    child: Container(
      width: size * 0.46,
      height: 2.4,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(2)),
    ),
  );
}

/// The app's option sheet: title, optional note/preview, a list with a check.
Future<T?> chooseOption<T>(BuildContext context, String title, Map<T, String> options, T current, {String? note, Map<T, Color>? colors, Widget? preview}) =>
    showModalBottomSheet<T>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      constraints: const BoxConstraints(maxWidth: 520, maxHeight: 640),
      builder: (context) => ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
            child: Text(title, style: Theme.of(context).textTheme.titleMedium),
          ),
          if (preview != null) Padding(padding: const EdgeInsets.fromLTRB(20, 4, 20, 12), child: preview),
          if (note != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
              child: Text(note, style: TextStyle(fontSize: 13, height: 1.35, color: Theme.of(context).colorScheme.onSurfaceVariant)),
            ),
          for (final e in options.entries)
            ListTile(
              title: Text(e.value, style: TextStyle(color: colors?[e.key])),
              trailing: e.key == current ? Icon(Icons.check_rounded, color: Theme.of(context).colorScheme.primary) : null,
              onTap: () => Navigator.pop(context, e.key),
            ),
        ],
      ),
    );

/// Divider / border colour that shows in both themes: white lines on dark,
/// slightly stronger black lines on light.
Color hairline(BuildContext context, double alpha) =>
    Theme.of(context).brightness == Brightness.dark ? Colors.white.withValues(alpha: alpha) : Colors.black.withValues(alpha: (alpha * 2).clamp(0, 1));

/// The app's replacement for [showDialog]: the same dialog content, but it
/// slides up from the bottom as a full-width panel with rounded top corners
/// (like the other bottom panels), never floating in the middle.
Future<T?> showSheetDialog<T>({required BuildContext context, required WidgetBuilder builder, bool barrierDismissible = true}) => showGeneralDialog<T>(
  context: context,
  barrierDismissible: barrierDismissible,
  barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
  barrierColor: Colors.black54,
  transitionDuration: const Duration(milliseconds: 260),
  pageBuilder: (ctx, _, _) {
    final theme = Theme.of(ctx);
    final w = math.min(MediaQuery.sizeOf(ctx).width, 520.0);
    return Theme(
      data: theme.copyWith(
        dialogTheme: theme.dialogTheme.copyWith(
          alignment: Alignment.bottomCenter,
          insetPadding: EdgeInsets.zero,
          constraints: BoxConstraints(minWidth: w, maxWidth: w),
          shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
        ),
      ),
      child: Builder(builder: builder),
    );
  },
  transitionBuilder: (ctx, a, _, child) => SlideTransition(
    position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic)),
    child: child,
  ),
);

/// Swipe left / right to step the page's period (MM): left = next, right =
/// previous. Charts that scroll sideways keep their own drags.
class SwipePeriods extends StatelessWidget {
  const SwipePeriods({super.key, required this.onStep, required this.child});
  final ValueChanged<int> onStep;
  final Widget child;

  @override
  Widget build(BuildContext context) => GestureDetector(
    onHorizontalDragEnd: (d) {
      final v = d.primaryVelocity ?? 0;
      if (v.abs() >= 300) onStep(v < 0 ? 1 : -1);
    },
    child: child,
  );
}

/// Page route for every inner page: the iOS slide (with swipe-from-edge to go
/// back) but quicker than the default 300 ms, so pages feel close to the
/// instant main tabs (Alex, v0.9.104).
class AppRoute<T> extends MaterialPageRoute<T> {
  AppRoute({required super.builder, super.settings, super.fullscreenDialog, this.fullWidth = false});

  /// Pages keep phone width on a big screen (iPad), centred like the tabs;
  /// [fullWidth] opts out (photo viewer).
  final bool fullWidth;

  /// Same width as the tabs' content column in the wide layout.
  static const double maxWidth = 760;

  @override
  Widget buildContent(BuildContext context) {
    final page = super.buildContent(context);
    final mq = MediaQuery.of(context);
    if (fullWidth || mq.size.width <= maxWidth + 60) return page;
    return AuroraBackground(
      child: Center(
        child: SizedBox(
          width: maxWidth,
          child: MediaQuery(
            data: mq.copyWith(size: Size(maxWidth, mq.size.height), padding: mq.padding.copyWith(left: 0, right: 0), viewPadding: mq.viewPadding.copyWith(left: 0, right: 0)),
            child: page,
          ),
        ),
      ),
    );
  }

  /// Quick fade in the browser; the iPhone app slides pages at the pace iOS does.
  static Duration get speed => Duration(milliseconds: !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS ? 350 : 150);

  @override
  Duration get transitionDuration => speed;

  @override
  Duration get reverseTransitionDuration => speed;
}

/// Red note under a total when some of [txns] have no rate to the base
/// currency and so count as 0 (Alex: Statistics, Budget and Summary alike).
class MissingRatesNote extends StatelessWidget {
  const MissingRatesNote({super.key, required this.txns, this.padding = const EdgeInsets.only(top: 10)});
  final Iterable<Txn> txns;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final missing = {
      for (final t in txns)
        if (!t.deleted && !store.hasBaseValue(t)) store.currencyOf(t),
    }.toList()..sort();
    if (missing.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: padding,
      child: Text(
        tr('Немає курсу для {0}: ці записи не враховано. Задай курс у «Більше → Додаткові валюти».', [missing.join(', ')]),
        style: TextStyle(color: AppPalette.of(context).expense, fontSize: 12),
      ),
    );
  }
}

/// Crosshair of the savings goals: two rings cut by four rounded bars and
/// a dot in the middle. Takes the colour and size of the surrounding
/// [IconTheme], so it sits next to the material icons.
class CrosshairIcon extends StatelessWidget {
  const CrosshairIcon({super.key, this.size, this.color});
  final double? size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final theme = IconTheme.of(context);
    final s = size ?? theme.size ?? 24;
    return SizedBox.square(
      dimension: s,
      child: CustomPaint(painter: _CrosshairPainter(color ?? theme.color ?? Theme.of(context).colorScheme.onSurface)),
    );
  }
}

class _CrosshairPainter extends CustomPainter {
  _CrosshairPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final u = size.shortestSide / 24; // drawn on a 24-unit grid
    final c = size.center(Offset.zero);
    Paint ring(double w) => Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * u;
    final bar = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 1.9 * u;
    // Rings, broken where the bars cross them.
    // The inner ring is thinner than the outer one.
    for (final (r, w) in [(8.6 * u, 1.7), (5.2 * u, 0.9)]) {
      final gap = math.asin(((1.9 / 2 + 0.75) * u / r).clamp(0.0, 1.0));
      for (var q = 0; q < 4; q++) {
        canvas.drawArc(Rect.fromCircle(center: c, radius: r), q * math.pi / 2 + gap, math.pi / 2 - 2 * gap, false, ring(w));
      }
    }
    // Bars from outside the big ring to inside the small one.
    const outer = 11.0, inner = 3.6;
    for (final d in const [Offset(0, -1), Offset(1, 0), Offset(0, 1), Offset(-1, 0)]) {
      canvas.drawLine(c + d * (outer * u), c + d * (inner * u), bar);
    }
    canvas.drawCircle(c, 2.0 * u, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_CrosshairPainter old) => old.color != color;
}

/// Shared accounting with limited rights: tells the member why this cannot
/// be changed and returns true. [record] asks about adding records, otherwise
/// about accounts, categories, budgets, goals and the other shared setup.
Future<bool> denyChange(BuildContext context, {bool record = false}) async {
  final store = StoreScope.read(context);
  if (record ? store.canAddTxn : store.canEditSetup) return false;
  await showSheetDialog<void>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(store.readOnly ? tr('Лише перегляд') : tr('Змінити не можна')),
      content: Text(
        store.readOnly
            ? tr('Власник дав тобі доступ лише для перегляду: додавати й змінювати дані не можна.')
            : tr('Це може змінити лише власник даних або учасник із повним доступом.'),
      ),
      actions: [FilledButton(onPressed: () => Navigator.pop(c), child: Text(tr('Зрозуміло')))],
    ),
  );
  return true;
}
