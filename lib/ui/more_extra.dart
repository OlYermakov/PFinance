part of 'more_page.dart';

void _push(BuildContext context, Widget page) => Navigator.push(context, AppRoute(builder: (_) => AuroraBackground(child: page)));

// ---- Налаштування записів (MM: Transaction Settings) -----------------------------

class _TxnSettingsPage extends StatelessWidget {
  const _TxnSettingsPage();

  static String startLabel(StartPage s) => switch (s) {
    StartPage.day => tr('День'),
    StartPage.calendar => tr('Календар'),
    StartPage.month => tr('Місяць'),
    StartPage.summary => tr('Підсумок'),
    StartPage.stats => tr('Статистика'),
    StartPage.accounts => tr('Рахунки'),
  };

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final pr = store.prefs;
    Future<void> pick<T>(
      String title,
      Map<T, String> options,
      T current,
      void Function(Prefs p, T v) set, {
      String? note,
      Map<T, Color>? colors,
      _Spot? spot,
    }) async {
      final v = await _choose<T>(context, title, options, current, note: note, colors: colors, preview: spot == null ? null : _SettingPreview(spot));
      if (v != null) store.updatePrefs((p) => set(p, v));
    }

    final timeLabels = {
      0: tr('Немає, спад.'),
      1: tr('Немає, зрост.'),
      4: tr('Показ у списку, спад.'),
      5: tr('Показ у списку, зрост.'),
      2: tr('Лише введення, спад.'),
      3: tr('Лише введення, зрост.'),
    };
    final weekdays = {1: tr('Понеділок'), 2: tr('Вівторок'), 3: tr('Середа'), 4: tr('Четвер'), 5: tr('Пʼятниця'), 6: tr('Субота'), 7: tr('Неділя')};
    final shiftLabels = {0: '', 1: tr(' · пт'), 2: tr(' · пн')};
    final swipeLabels = {'tabs': tr('Зміна вкладки'), 'period': tr('Зміна періоду'), 'delete': tr('Видалення запису'), 'off': tr('Вимкнено')};
    return Scaffold(
      appBar: AppBar(title: Text(tr('Налаштування записів'))),
      body: ListView(
        children: [
          _Group(
            children: [
              _Item(
                null,
                tr('Початок місяця'),
                value: '${pr.monthStartDay}${shiftLabels[pr.monthStartShift]}',
                onTap: () => showModalBottomSheet<void>(
                  context: context,
                  showDragHandle: true,
                  isScrollControlled: true,
                  constraints: const BoxConstraints(maxWidth: 520),
                  builder: (_) => const _MonthStartSheet(),
                ),
              ),
              _Item(
                null,
                tr('Початок тижня'),
                value: weekdays[pr.weekStart],
                onTap: () => pick<int>(
                  tr('Початок тижня'),
                  {
                    for (final d in [7, 1, 2, 3, 4, 5, 6]) d: weekdays[d]!,
                  },
                  pr.weekStart,
                  (p, v) => p.weekStart = v,
                  colors: {7: AppPalette.of(context).expense, 6: saturdayColor},
                ),
              ),
              _Item(
                null,
                tr('Перенесення залишку'),
                value: _onOff(pr.carryOver),
                onTap: () => pick<bool>(
                  tr('Перенесення залишку'),
                  {false: tr('Вимк.'), true: tr('Увімк.')},
                  pr.carryOver,
                  (p, v) => p.carryOver = v,
                  spot: _Spot.carry,
                  note: tr('Перенесення додає залишок попередніх місяців до підсумку «Разом» поточного.'),
                ),
              ),
              _Item(
                null,
                tr('Налаштування періоду'),
                value: pr.weeklyPeriod ? tr('Тижні') : tr('Місяці'),
                onTap: () => pick<bool>(
                  tr('Налаштування періоду'),
                  {false: tr('Місяці'), true: tr('Тижні')},
                  pr.weeklyPeriod,
                  (p, v) => p.weeklyPeriod = v,
                  note: tr(
                    '«Тижні»: у записах (День, Підсумок) і в Статистиці стрілки перемикають тижні, і всі підсумки рахуються за тиждень. Тиждень починається з дня, вибраного в «Початку тижня». Календар і бюджет лишаються помісячними.',
                  ),
                ),
              ),
              _Item(
                null,
                tr('Колір доходів і витрат'),
                value: {'green': tr('Дохід зелений'), 'blue': tr('Дохід синій'), 'accent': tr('Дохід за акцентом')}[pr.incomeColor] ?? tr('Дохід за акцентом'),
                onTap: () => pick<String>(
                  tr('Колір доходів'),
                  {
                    'green': tr('Дохід зелений, витрати червоні'),
                    'blue': tr('Дохід синій, витрати червоні'),
                    'accent': tr('Дохід за акцентом, витрати червоні'),
                  },
                  pr.incomeColor,
                  (p, v) => p.incomeColor = v,
                  spot: _Spot.colors,
                ),
              ),
              _Item(
                null,
                tr('Автозаповнення'),
                value: _onOff(pr.noteSuggestions),
                onTap: () => pick<bool>(
                  tr('Автозаповнення'),
                  {false: tr('Вимк.'), true: tr('Увімк.')},
                  pr.noteSuggestions,
                  (p, v) => p.noteSuggestions = v,
                  note: tr('Під час введення нотатки показує схожі нотатки з попередніх записів. Вибір підказки заповнює категорію, рахунок і суму.'),
                ),
              ),
              _Item(
                null,
                tr('Введення часу'),
                value: timeLabels[_timeKey(pr)],
                onTap: () => pick<int>(
                  tr('Введення часу'),
                  timeLabels,
                  _timeKey(pr),
                  (p, v) {
                    p.timeMode = v ~/ 2;
                    p.timeAsc = v.isOdd;
                  },
                  spot: _Spot.time,
                  note: tr(
                    '«Немає» — без часу; «Показ у списку» — час видно в записах; «Лише введення» — час лише в редакторі. Спад./зрост. — порядок записів у дні.',
                  ),
                ),
              ),
              _Item(
                null,
                tr('Стартовий екран'),
                value: startLabel(pr.startPage),
                onTap: () => pick<StartPage>(
                  tr('Стартовий екран'),
                  {for (final s in StartPage.values) s: startLabel(s)},
                  pr.startPage,
                  (p, v) => p.startPage = v,
                  spot: _Spot.tabs,
                ),
              ),
              _Item(
                null,
                tr('Свайп'),
                value: swipeLabels[pr.swipe],
                onTap: () => pick<String>(tr('Свайп у списку записів'), swipeLabels, pr.swipe, (p, v) => p.swipe = v),
              ),
              _Item(
                null,
                tr('Показати деталі'),
                value: _onOff(pr.showNote),
                onTap: () => pick<bool>(
                  tr('Показати деталі'),
                  {false: tr('Вимк.'), true: tr('Увімк.')},
                  pr.showNote,
                  (p, v) => p.showNote = v,
                  spot: _Spot.note,
                  note: tr('Опис запису (поле «Опис» у редакторі) показується в списку сірим одразу після нотатки.'),
                ),
              ),
              _Item(
                null,
                tr('Порядок введення'),
                value: pr.amountFirst ? tr('Спершу сума') : tr('Спершу рахунок'),
                onTap: () => pick<bool>(
                  tr('Порядок введення'),
                  {false: tr('Спершу рахунок'), true: tr('Спершу сума')},
                  pr.amountFirst,
                  (p, v) => p.amountFirst = v,
                  note: tr('З чого починається новий запис: з вибору рахунку чи з введення суми.'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Which part of the sample screen a setting changes.
enum _Spot { note, colors, time, carry, tabs }

/// MM-style picture in a setting sheet: a small sample of the records screen
/// with the part the setting changes outlined in red.
class _SettingPreview extends StatelessWidget {
  const _SettingPreview(this.spot);
  final _Spot spot;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final muted = scheme.onSurfaceVariant;
    final red = AppPalette.of(context).expense;
    final inc = incomeColor(context, store);
    Widget mark(_Spot s, Widget child) => spot != s
        ? child
        : Container(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
            decoration: BoxDecoration(
              border: Border.all(color: red, width: 2),
              borderRadius: BorderRadius.circular(8),
            ),
            child: child,
          );
    TextStyle st(double size, Color c, [FontWeight w = FontWeight.w500]) => TextStyle(fontSize: size, color: c, fontWeight: w);
    Widget col(String label, String v, Color c) => Column(
      children: [
        Text(label, style: st(11, muted)),
        const SizedBox(height: 2),
        Text(v, style: st(13, c, FontWeight.w600)),
      ],
    );
    final divider = Divider(height: 1, color: scheme.outlineVariant.withValues(alpha: 0.4));
    return IgnorePointer(
      child: Container(
        decoration: BoxDecoration(
          color: Theme.of(context).scaffoldBackgroundColor,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: scheme.outlineVariant.withValues(alpha: 0.5)),
        ),
        padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('Липень 2026'), textAlign: TextAlign.center, style: st(13, scheme.onSurface, FontWeight.w600)),
            const SizedBox(height: 8),
            Center(
              child: mark(
                _Spot.tabs,
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final (i, t) in [tr('День'), tr('Календар'), tr('Місяць'), tr('Підсумок')].indexed)
                      Container(
                        margin: const EdgeInsets.symmetric(horizontal: 2),
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(color: i == 0 ? scheme.primary : null, borderRadius: BorderRadius.circular(20)),
                        child: Text(t, style: st(11, i == 0 ? scheme.onPrimary : muted)),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            divider,
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                mark(_Spot.colors, col(tr('Дохід'), '1 200,00 €', inc)),
                mark(_Spot.colors, col(tr('Витрати'), '25,00 €', red)),
                mark(_Spot.carry, col(tr('Разом'), '1 175,00 €', scheme.onSurface)),
              ],
            ),
            const SizedBox(height: 6),
            divider,
            const SizedBox(height: 6),
            Row(
              children: [
                Text('06', style: st(18, scheme.onSurface, FontWeight.w700)),
                const SizedBox(width: 6),
                Text(tr('пн'), style: st(11, muted)),
                const Spacer(),
                Text('25,00 €', style: st(12, red)),
              ],
            ),
            const SizedBox(height: 6),
            Row(
              children: [
                SizedBox(
                  width: 64,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(tr('Їжа'), style: st(12, muted)),
                      if (spot == _Spot.time) mark(_Spot.time, Text('12:30', style: st(11, muted))),
                    ],
                  ),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Align(
                        alignment: Alignment.centerLeft,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(tr('Обід '), style: st(13, scheme.onSurface)),
                            mark(_Spot.note, Text(tr('бізнес-ланч'), style: st(13, muted, FontWeight.w400))),
                          ],
                        ),
                      ),
                      Text(tr('Готівка'), style: st(11, muted)),
                    ],
                  ),
                ),
                Text('25,00 €', style: st(13, red)),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// MM «Введ. часу» as one key: none 0/1, input only 2/3, shown in lists 4/5; odd = ascending.
int _timeKey(Prefs p) => (p.timeMode == 0 ? 0 : (p.timeMode == 1 ? 2 : 4)) + (p.timeAsc ? 1 : 0);

/// MM «Дата поч. місяця»: a grid of days 1–31 and what to do when that day is a weekend.
class _MonthStartSheet extends StatelessWidget {
  const _MonthStartSheet();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final pr = store.prefs;
    final scheme = Theme.of(context).colorScheme;
    final muted = scheme.onSurfaceVariant;
    final r = store.periodRange(store.currentPeriod);
    final last = r.end.subtract(const Duration(days: 1));
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 0, 4, 10),
            child: Text(tr('Початок місяця'), style: Theme.of(context).textTheme.titleMedium),
          ),
          GridView.count(
            crossAxisCount: 7,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 4,
            crossAxisSpacing: 4,
            childAspectRatio: 1.25,
            children: [
              for (var d = 1; d <= 31; d++)
                Material(
                  color: d == pr.monthStartDay ? scheme.primary : panelColor(context),
                  borderRadius: BorderRadius.circular(10),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () => store.updatePrefs((p) => p.monthStartDay = d),
                    child: Center(
                      child: Text(
                        '$d',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: d == pr.monthStartDay ? FontWeight.w700 : FontWeight.w500,
                          color: d == pr.monthStartDay ? scheme.onPrimary : scheme.onSurface,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 16, 4, 4),
            child: Text(tr('Якщо цей день — вихідний:'), style: TextStyle(fontSize: 13, color: muted)),
          ),
          for (final (v, l) in [(0, tr('Без змін')), (1, tr('Попередня пʼятниця')), (2, tr('Наступний понеділок'))])
            ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 4),
              dense: true,
              title: Text(l, style: const TextStyle(fontSize: 15)),
              trailing: pr.monthStartShift == v ? Icon(Icons.check_rounded, color: scheme.primary) : null,
              onTap: () => store.updatePrefs((p) => p.monthStartShift = v),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 8, 4, 0),
            child: Text(
              tr('Поточний місяць: {0} – {1}. ', [DateFormat('d.M.yyyy').format(r.start), DateFormat('d.M.yyyy').format(last)]) +
                  tr('Якщо в місяці немає обраного дня, він починається в останній день.'),
              style: TextStyle(fontSize: 12, color: muted),
            ),
          ),
        ],
      ),
    );
  }
}

// ---- Копіювання записів (MM: Copy-Paste Settings) -------------------------------------

class _CopyPastePage extends StatelessWidget {
  const _CopyPastePage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final pr = store.prefs;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Копіювання записів'))),
      body: ListView(
        children: [
          const SizedBox(height: 12),
          _Group(
            children: [
              _Item(null, tr('Копіювання'), value: _onOff(pr.copyPaste), onTap: () => store.updatePrefs((p) => p.copyPaste = !p.copyPaste)),
              if (pr.copyPaste)
                _Item(
                  null,
                  tr('Дата копії'),
                  value: pr.copyToToday ? tr('Сьогодні') : tr('Як в оригіналі'),
                  onTap: () => store.updatePrefs((p) => p.copyToToday = !p.copyToToday),
                ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Text(tr('Коли увімкнено, у відкритому записі є кнопка «Копіювати».'), style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
      ),
    );
  }
}

// ---- Повторювані записи (MM: Repeat Setting) ----------------------------------------

class RepeatsPage extends StatefulWidget {
  const RepeatsPage({super.key});

  @override
  State<RepeatsPage> createState() => _RepeatsPageState();
}

class _RepeatsPageState extends State<RepeatsPage> {
  bool _delete = false;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final now = DateTime.now();
    final line = scheme.onSurface.withValues(alpha: 0.08);
    final rules = [...store.repeats]..sort((a, b) => (a.nextAfter(now) ?? DateTime(9999)).compareTo(b.nextAfter(now) ?? DateTime(9999)));
    Widget section(TxType type, String label, Color color) {
      final list = rules.where((r) => r.template.type == type).toList();
      if (list.isEmpty) return const SizedBox.shrink();
      // Like MM: what falls due in the coming month (today up to the same day next month).
      final from = DateTime(now.year, now.month, now.day), to = DateTime(now.year, now.month + 1, now.day);
      var total = 0;
      for (final r in list) {
        for (final d in r.occurrences) {
          if (!d.isBefore(to) || (r.end != null && d.isAfter(r.end!))) break;
          if (!d.isBefore(from)) total += store.repeatBase(r.template);
        }
      }
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 10),
            child: Row(
              children: [
                Expanded(
                  child: Text(label, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 15)),
                ),
                if (type != TxType.transfer) Text(money(total, store.baseCurrency), style: TextStyle(color: color, fontSize: 16)),
              ],
            ),
          ),
          Container(
            decoration: BoxDecoration(
              color: panelColor(context),
              border: Border(top: BorderSide(color: line)),
            ),
            child: Column(children: [for (final r in list) _row(context, store, r, now, color, line)]),
          ),
        ],
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(tr('Повторювані записи')),
        actions: [
          IconButton(
            tooltip: tr('Видалення'),
            icon: Icon(_delete ? Icons.check_rounded : Icons.delete_outline_rounded),
            onPressed: () => setState(() => _delete = !_delete),
          ),
          IconButton(
            tooltip: tr('Новий повторюваний запис'),
            icon: const Icon(Icons.add_rounded),
            onPressed: () async {
              if (await denyChange(context) || !context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('Заповни запис і натисни ⟳ «Повтор» біля дати'))));
              openTxnEditor(context);
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 40),
        children: [
          _Group(
            children: [
              _Item(
                null,
                tr('Коли створювати записи'),
                value: store.prefs.repeatInAdvance ? tr('Наперед на період') : tr('У день платежу'),
                onTap: () async {
                  final v = await _choose<bool>(context, tr('Коли створювати записи'), {
                    false: tr('У день платежу'),
                    true: tr('Наперед на весь період'),
                  }, store.prefs.repeatInAdvance);
                  if (v == null) return;
                  await store.updatePrefs((p) => p.repeatInAdvance = v);
                  await store.runRepeats();
                },
              ),
            ],
          ),
          if (rules.isEmpty) EmptyState(icon: Icons.repeat_rounded, text: tr('Повторюваних записів ще немає.\nДодай запис і натисни ⟳ «Повтор» біля дати.')),
          section(TxType.income, tr('Доходи'), incomeColor(context, store)),
          section(TxType.expense, tr('Витрати'), p.expense),
          section(TxType.transfer, tr('Перекази'), scheme.onSurface),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, AppStore store, RepeatRule r, DateTime now, Color color, Color line) {
    final scheme = Theme.of(context).colorScheme;
    final t = r.template;
    final next = r.nextAfter(now);
    final top = store.topCategory(t.categoryId);
    final cat = store.category(t.categoryId);
    final catText = t.type == TxType.transfer
        ? '${store.account(t.accountId)?.name ?? ''} → ${store.account(t.toAccountId)?.name ?? ''}'
        : [top?.name, if (cat != null && top != null && cat.id != top.id) cat.name].whereType<String>().join('/');
    final acc = t.type == TxType.transfer ? '' : store.account(t.accountId)?.name ?? '';
    final cur = store.shownCurrency(t);
    final muted = TextStyle(color: scheme.onSurfaceVariant, fontSize: 13);
    return InkWell(
      onTap: () => openTxnEditor(context, repeat: r),
      child: Container(
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: line)),
        ),
        padding: const EdgeInsets.fromLTRB(12, 10, 16, 10),
        child: Row(
          children: [
            if (_delete)
              IconButton(
                icon: const MinusBadge(),
                onPressed: () async {
                  if (await _confirm(context, tr('Зупинити повтор?'), tr('Нові записи більше не створюватимуться. Уже створені залишаться.'))) {
                    await store.deleteRepeat(r);
                  }
                },
              ),
            SizedBox(
              width: 96,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(next == null ? tr('завершено') : '${next.day}.${next.month}.', style: muted),
                  Text(repeatLabel(r.every), maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                ],
              ),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t.note.isNotEmpty ? t.note : txnTitle(store, t), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16)),
                  Text([catText, acc].where((s) => s.isNotEmpty).join('   '), maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(money(store.shownAmount(t), cur), style: TextStyle(color: color, fontSize: 16)),
          ],
        ),
      ),
    );
  }
}

// ---- Рахунки (MM: Accounts) -----------------------------------------------------------

/// Account settings (MM: the pencil on the account picker).
Widget accountsSettingsPage() => const _AccountsMenu();

class _AccountsMenu extends StatelessWidget {
  const _AccountsMenu();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(tr('Рахунки'))),
      body: ListView(
        children: [
          _Group(
            children: [
              _Item(null, tr('Групи рахунків'), onTap: () => _push(context, const _AccountGroupsPage())),
              _Item(null, tr('Рахунки'), onTap: () => _push(context, const EditAccountsPage())),
              _Item(null, tr('Налаштування балансу рахунку'), onTap: () => _push(context, const _AccountFlagsPage(transfer: false))),
              _Item(null, tr('Налаштування Переказ-Витрата'), onTap: () => _push(context, const _AccountFlagsPage(transfer: true))),
              _Item(
                null,
                tr('Видалені рахунки'),
                value: store.deletedAccounts.isEmpty ? null : '${store.deletedAccounts.length}',
                onTap: () => _push(context, const _DeletedAccountsPage()),
              ),
              _Item(
                null,
                tr('Відображення витрат по карті'),
                value: store.prefs.cardDisplay == 'balance' ? tr('B. Як залишок') : tr('A. На момент'),
                onTap: () => _cardDisplay(context),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

Future<void> _cardDisplay(BuildContext context) async {
  final store = StoreScope.read(context);
  final v = await showSheetDialog<String>(
    context: context,
    builder: (context) {
      final cur = store.prefs.cardDisplay;
      Widget opt(String key, String label) => ListTile(
        title: Text(label, style: TextStyle(color: key == cur ? Theme.of(context).colorScheme.primary : null)),
        trailing: key == cur ? Icon(Icons.check_rounded, color: Theme.of(context).colorScheme.primary) : null,
        onTap: () => Navigator.pop(context, key),
      );
      return AlertDialog(
        title: Text(tr('Відображення витрат по карті')),
        contentPadding: const EdgeInsets.fromLTRB(0, 16, 0, 8),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: EdgeInsets.fromLTRB(24, 0, 24, 12),
              child: Text(
                tr('Для карток із датою розрахунку. A: витрати видно лише в балансі на момент покупки. ') +
                    tr('B: на картці окремо видно суму до сплати за закритий період і витрати поточного періоду.'),
              ),
            ),
            opt('moment', tr('A. На момент')),
            opt('balance', tr('B. Як залишок')),
          ],
        ),
        actions: [TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати')))],
      );
    },
  );
  if (v != null) await store.updatePrefs((p) => p.cardDisplay = v);
}

class _AccountGroupsPage extends StatelessWidget {
  const _AccountGroupsPage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final groups = <String, List<Account>>{};
    for (final a in store.accounts) {
      groups.putIfAbsent(groupOf(a), () => []).add(a);
    }
    return Scaffold(
      appBar: AppBar(
        title: Text(tr('Групи рахунків')),
        actions: [IconButton(tooltip: tr('Новий рахунок'), icon: const Icon(Icons.add_rounded), onPressed: () => editAccount(context))],
      ),
      body: ListView(
        children: [
          _Group(
            children: [
              for (final e in groups.entries)
                _Item(
                  null,
                  e.key,
                  subtitle: e.value.map((a) => a.name).join(', '),
                  value: '${e.value.length}',
                  onTap: () async {
                    final v = await _askText(context, tr('Назва групи'), initial: e.key);
                    if (v == null || v.isEmpty || v == e.key) return;
                    for (final a in e.value) {
                      await store.saveAccount(a.copyWith(group: v));
                    }
                  },
                ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Text(tr('Торкнись групи, щоб перейменувати. Групу рахунку можна змінити й у самому рахунку.'), style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
      ),
    );
  }
}

/// Switch list per account: include in totals, or count transfers into it as expenses.
class _AccountFlagsPage extends StatelessWidget {
  const _AccountFlagsPage({required this.transfer});
  final bool transfer;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    // MM: transfer-expense is not offered for cash, bank and card accounts.
    final list = transfer ? store.accounts.where((a) => a.kind != AccountKind.bank && a.kind != AccountKind.card && !a.isCard).toList() : store.accounts;
    final groups = <String, List<Account>>{};
    for (final a in list) {
      groups.putIfAbsent(groupOf(a), () => []).add(a);
    }
    bool checked(Account a) => transfer ? store.prefs.transferExpense.contains(a.id) : a.includeInTotal;
    void toggle(Account a) {
      final v = !checked(a);
      transfer
          ? store.updatePrefs((p) => p.transferExpense = v ? [...p.transferExpense, a.id] : ([...p.transferExpense]..remove(a.id)))
          : store.saveAccount(a.copyWith(includeInTotal: v));
    }

    return Scaffold(
      appBar: AppBar(
        title: FittedBox(fit: BoxFit.scaleDown, child: Text(transfer ? tr('Переказ-Витрата') : tr('Налаштування балансу рахунку'))),
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          // MM «Налаштування балансу рахунку»: totals of the ticked accounts.
          if (!transfer) _balanceHeader(context, store),
          Container(
            color: panelColor(context),
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
            child: Text(
              transfer
                  ? tr('Сума, переказана зі звичайного рахунку на вибраний рахунок, показується як витрата на вкладках «Записи» та «Статистика». ') +
                        tr('Це зручно для рахунків, з яких гроші важко швидко повернути: заощадження, інвестиції, позики, страхування. ') +
                        tr('Для готівки, банківських рахунків і карток цього налаштування немає. ') +
                        tr('Сума, переказана з вибраного рахунку на звичайний, показується як дохід.')
                  : tr('Позначені рахунки входять у загальні суми активів, пасивів і «Разом».'),
              style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 14, height: 1.35),
            ),
          ),
          for (final e in groups.entries) ...[
            if (transfer) _Band(e.key) else _balanceBand(context, store, e.key, e.value),
            _Group(
              children: [
                for (final a in e.value)
                  InkWell(
                    onTap: () => toggle(a),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      child: Row(
                        children: [
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 150),
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              color: checked(a) ? scheme.primary : Colors.transparent,
                              borderRadius: BorderRadius.circular(5),
                              border: Border.all(color: checked(a) ? scheme.primary : scheme.outline, width: 1.5),
                            ),
                            child: checked(a) ? Icon(Icons.check_rounded, size: 18, color: scheme.onPrimary) : null,
                          ),
                          const SizedBox(width: 14),
                          Expanded(child: Text(a.name, style: const TextStyle(fontSize: 16))),
                          if (!transfer)
                            (() {
                              final v = store.balanceOf(a);
                              return Text(
                                money(v, a.currency),
                                style: TextStyle(
                                  fontSize: 15,
                                  color: !checked(a) ? scheme.onSurfaceVariant : (v < 0 ? AppPalette.of(context).expense : incomeColor(context, store)),
                                ),
                              );
                            })(),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// «Рахунок · Зобов'язання · Всього» over the accounts counted in totals.
Widget _balanceHeader(BuildContext context, AppStore store) {
  final nw = store.netWorthBase();
  final cur = store.baseCurrency;
  final scheme = Theme.of(context).colorScheme;
  Widget stat(String label, int v, Color? color) => Expanded(
    child: Column(
      children: [
        Text(label, style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant)),
        const SizedBox(height: 2),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            formatPlainMoney(v, cur),
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500, color: color),
          ),
        ),
      ],
    ),
  );
  return Container(
    color: panelColor(context),
    padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
    child: Row(
      children: [
        stat(tr('Рахунок'), nw.assets, incomeColor(context, store)),
        stat(tr('Зобовʼязання'), -nw.liabilities, AppPalette.of(context).expense),
        stat(tr('Всього'), nw.total, null),
      ],
    ),
  );
}

/// A group's name with the sum of its unticked (grey) and ticked accounts.
Widget _balanceBand(BuildContext context, AppStore store, String name, List<Account> accounts) {
  final scheme = Theme.of(context).colorScheme;
  final cur = store.baseCurrency;
  var inc = 0, exc = 0;
  for (final a in accounts) {
    final v = store.toBase(store.balanceOf(a), a.currency);
    if (a.includeInTotal) {
      inc += v;
    } else {
      exc += v;
    }
  }
  final anyInc = accounts.any((a) => a.includeInTotal), anyExc = accounts.any((a) => !a.includeInTotal);
  return Padding(
    padding: const EdgeInsets.fromLTRB(20, 16, 16, 6),
    child: Row(
      children: [
        Expanded(
          child: Text(name, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 14)),
        ),
        if (anyExc) Text(money(exc, cur), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 14)),
        if (anyExc && anyInc) const SizedBox(width: 16),
        if (anyInc)
          Text(
            money(inc, cur),
            style: TextStyle(color: inc < 0 ? AppPalette.of(context).expense : incomeColor(context, store), fontSize: 14, fontWeight: FontWeight.w500),
          ),
      ],
    ),
  );
}

class _DeletedAccountsPage extends StatelessWidget {
  const _DeletedAccountsPage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final list = store.deletedAccounts;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Видалені рахунки'))),
      body: ListView(
        children: [
          if (list.isEmpty)
            EmptyState(icon: Icons.delete_outline_rounded, text: tr('Видалених рахунків немає'))
          else
            _Group(
              children: [
                for (final a in list)
                  _Item(null, a.name, subtitle: groupOf(a), value: tr('Відновити'), onTap: () => store.saveAccount(a.copyWith(deleted: false))),
              ],
            ),
        ],
      ),
    );
  }
}

// ---- Бюджет (MM: Budget Setting) -------------------------------------------------------

/// Budget settings (MM "Налашт. бюджету"), opened from Stats → Бюджет too.
Widget budgetSettingsPage([TxType type = TxType.expense]) => _BudgetPage(type: type);

/// MM: the pencil on a budget line opens that category's budget by month.
Widget budgetCategoryPage(String key, String name, {int? year}) => _BudgetCategoryPage(budgetKey: key, name: name, year: year);

class _BudgetPage extends StatefulWidget {
  const _BudgetPage({this.type = TxType.expense});
  final TxType type;

  @override
  State<_BudgetPage> createState() => _BudgetPageState();
}

/// Budget key → the budget in the base currency, if any.
Budget? _budgetOf(AppStore store, String? key) => store.budgets.where((b) => b.categoryId == key && b.currency == store.baseCurrency).firstOrNull;

class _BudgetPageState extends State<_BudgetPage> {
  late TxType _type = widget.type;
  final _open = <String>{};
  late DateTime _month = StoreScope.read(context).currentPeriod;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final cur = store.baseCurrency;
    final cats = store.categoriesOf(_type);
    final muted = scheme.onSurfaceVariant;
    int at(String? key) => _budgetOf(store, key)?.amountAt(_month) ?? 0;
    // MM: transfer-expense accounts count as expense under their group; the
    // group row opens to «<group> (Все)» and one row per account.
    final groups = <String, List<Account>>{};
    if (_type == TxType.expense) {
      for (final a in store.accounts) {
        if (store.prefs.transferExpense.contains(a.id)) groups.putIfAbsent(groupOf(a), () => []).add(a);
      }
    }
    final line = scheme.onSurface.withValues(alpha: 0.08);
    final accent = _type == TxType.expense ? p.expense : incomeColor(context, store);

    Widget tab(TxType t, String label) => Expanded(
      child: InkWell(
        onTap: () => setState(() => _type = t),
        child: Container(
          height: 46,
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(color: _type == t ? accent : line, width: _type == t ? 3 : 1),
            ),
          ),
          alignment: Alignment.center,
          child: Text(label, style: TextStyle(fontSize: 16, color: _type == t ? scheme.onSurface : muted)),
        ),
      ),
    );

    Widget row(String title, int amount, {String? subtitle, double indent = 16, Color? bg, VoidCallback? onTap}) => Material(
      color: bg ?? panelColor(context),
      child: InkWell(
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 52),
          padding: EdgeInsets.fromLTRB(indent, 7, 16, 7),
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: line)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(title, style: const TextStyle(fontSize: 16)),
                    if (subtitle != null && subtitle.isNotEmpty)
                      Text(
                        subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 13, color: muted),
                      ),
                  ],
                ),
              ),
              if (amount != 0) Text(money(amount, cur), style: const TextStyle(fontSize: 16)),
            ],
          ),
        ),
      ),
    );

    void open(String key, String name) => Navigator.push(
      context,
      AppRoute<void>(
        builder: (_) => AuroraBackground(
          child: _BudgetCategoryPage(budgetKey: key, name: name),
        ),
      ),
    );
    void toggle(String k) => setState(() => _open.contains(k) ? _open.remove(k) : _open.add(k));
    final sub = Color.lerp(panelColor(context), Colors.black, 0.18);
    return Scaffold(
      appBar: AppBar(title: Text(tr('Налашт. бюджету')), centerTitle: true),
      body: Column(
        children: [
          SizedBox(
            height: 44,
            child: Row(
              children: [
                IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => setState(() => _month = DateTime(_month.year, _month.month - 1))),
                Expanded(
                  child: Text(
                    monthTitle(_month),
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                ),
                IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => setState(() => _month = DateTime(_month.year, _month.month + 1))),
              ],
            ),
          ),
          Row(children: [tab(TxType.income, tr('Дохід')), tab(TxType.expense, tr('Витр.'))]),
          Expanded(
            child: cats.isEmpty && groups.isEmpty
                ? EmptyState(icon: Icons.track_changes_rounded, text: tr('Спершу додай категорії'))
                : ListView(
                    padding: const EdgeInsets.only(bottom: 40),
                    children: [
                      for (final c in cats) ...[
                        () {
                          final subs = store.subcategoriesOf(c.id);
                          // MM: a main category with no budget shows the sum of its subcategories'.
                          final own = at(c.id);
                          final total = own != 0 ? own : subs.fold<int>(0, (s, x) => s + at(x.id));
                          return row(
                            c.name,
                            total,
                            subtitle: subs.map((s) => s.name).join('  '),
                            onTap: subs.isEmpty ? () => open(c.id, c.name) : () => toggle(c.id),
                          );
                        }(),
                        if (_open.contains(c.id)) ...[
                          row(tr('{0} (Все)', [c.name]), at(c.id), indent: 28, bg: sub, onTap: () => open(c.id, c.name)),
                          for (final x in store.subcategoriesOf(c.id)) row(x.name, at(x.id), indent: 28, bg: sub, onTap: () => open(x.id, x.name)),
                        ],
                      ],
                      for (final e in groups.entries) ...[
                        row(
                          e.key,
                          at('grp:${e.key}') + e.value.fold<int>(0, (s, a) => s + at('acc:${a.id}')),
                          subtitle: e.value.map((a) => a.name).join('  '),
                          onTap: () => toggle('grp:${e.key}'),
                        ),
                        if (_open.contains('grp:${e.key}')) ...[
                          row(tr('{0} (Все)', [e.key]), at('grp:${e.key}'), indent: 28, bg: sub, onTap: () => open('grp:${e.key}', tr('{0} (Все)', [e.key]))),
                          for (final a in e.value) row(a.name, at('acc:${a.id}'), indent: 28, bg: sub, onTap: () => open('acc:${a.id}', a.name)),
                        ],
                      ],
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

/// MM: one category's budget — the default and each month of a year.
class _BudgetCategoryPage extends StatefulWidget {
  const _BudgetCategoryPage({required this.budgetKey, required this.name, this.year});
  final String budgetKey;
  final String name;
  final int? year;

  @override
  State<_BudgetCategoryPage> createState() => _BudgetCategoryPageState();
}

class _BudgetCategoryPageState extends State<_BudgetCategoryPage> {
  late int _year = widget.year ?? StoreScope.read(context).currentPeriod.year;

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final red = AppPalette.of(context).expense;
    final cur = store.baseCurrency;
    final now = store.currentPeriod;
    final b = _budgetOf(store, widget.budgetKey);
    final line = scheme.onSurface.withValues(alpha: 0.08);
    Budget base() => b ?? Budget(categoryId: widget.budgetKey, amount: 0, currency: cur);
    final monthName = DateFormat('LLL', locale);

    Widget row(Widget lead, int amount, VoidCallback onTap) => Material(
      color: panelColor(context),
      child: InkWell(
        onTap: onTap,
        child: Container(
          height: 50,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: line)),
          ),
          child: Row(
            children: [
              Expanded(child: lead),
              Text(money(amount, cur), style: const TextStyle(fontSize: 16)),
            ],
          ),
        ),
      ),
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.name),
        centerTitle: true,
        actions: [
          if (b != null)
            IconButton(
              tooltip: tr('Видалити бюджет'),
              icon: const Icon(Icons.delete_outline_rounded),
              onPressed: () async {
                if (await _confirm(context, tr('Видалити бюджет «{0}»?', [widget.name]), tr('Бюджет цієї категорії буде прибрано з усіх місяців.'))) {
                  await store.saveBudget(b.copyWith(deleted: true));
                  if (context.mounted) Navigator.pop(context);
                }
              },
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 40),
        children: [
          SizedBox(
            height: 44,
            child: Row(
              children: [
                IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => setState(() => _year--)),
                Expanded(
                  child: Text(
                    '$_year',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                ),
                IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => setState(() => _year++)),
              ],
            ),
          ),
          _InfoHeader(
            Icons.edit_note_rounded,
            tr('Бюджет можна налаштувати на кожен місяць. Зміна бюджету за замовчуванням діє з поточного місяця далі. ') +
                tr('Якщо бюджет основної категорії нульовий, показується сума бюджетів підкатегорій.'),
          ),
          row(Text(tr('Бюджет за замовчуванням'), style: TextStyle(fontSize: 16)), b?.amountAt(now) ?? 0, () async {
            final v = await pickAmount(context, title: tr('Бюджет за замовчуванням'), back: widget.name, initial: b?.amountAt(now) ?? 0, currency: cur);
            if (v != null) await store.saveBudget(base().withDefault(v, now));
          }),
          for (var m = 12; m >= 1; m--)
            () {
              final month = DateTime(_year, m);
              final isNow = month == now;
              return row(
                Align(
                  alignment: Alignment.centerLeft,
                  child: Container(
                    width: 58,
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    decoration: BoxDecoration(
                      border: Border.all(color: isNow ? red : scheme.onSurfaceVariant.withValues(alpha: 0.5)),
                      borderRadius: BorderRadius.circular(5),
                    ),
                    child: Text(
                      monthName.format(month),
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 14, color: isNow ? red : scheme.onSurfaceVariant),
                    ),
                  ),
                ),
                b?.amountAt(month) ?? 0,
                () async {
                  final v = await pickAmount(context, title: monthTitle(month), back: widget.name, initial: b?.amountAt(month) ?? 0, currency: cur);
                  if (v != null) await store.saveBudget(base().withMonth(month, v));
                },
              );
            }(),
        ],
      ),
    );
  }
}

// ---- Теги (MM: Tag Settings) -------------------------------------------------------------

class _TagsPage extends StatelessWidget {
  const _TagsPage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final tags = store.tags();
    final cur = store.baseCurrency;
    return Scaffold(
      appBar: AppBar(
        title: Text(tr('Теги')),
        actions: [
          IconButton(
            tooltip: tr('Новий тег'),
            icon: const Icon(Icons.add_rounded),
            onPressed: () async {
              final v = await _askText(context, tr('Новий тег'), hint: tr('наприклад, відпустка'));
              final t = v?.replaceAll('#', '').trim().replaceAll(RegExp(r'\s+'), '_');
              if (t == null || t.isEmpty) return;
              store.updatePrefs((p) => p.savedTags = {...p.savedTags, t}.toList());
            },
          ),
        ],
      ),
      body: ListView(
        children: [
          _InfoHeader(
            Icons.sell_outlined,
            tr('Теги додають до запису додаткову інформацію. Наприклад, тег «відпустка» допоможе швидко знайти всі витрати на поїздку.'),
          ),
          const SizedBox(height: 12),
          if (tags.isNotEmpty)
            _Group(
              children: [
                for (final t in tags)
                  _Item(
                    Icons.tag_rounded,
                    t.tag,
                    subtitle: '${t.count} ${t.count == 1 ? tr('запис') : tr('записів')}',
                    value: t.count == 0 ? null : money(t.sum, cur, sign: true),
                    trailing: t.count == 0 && store.prefs.savedTags.contains(t.tag)
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded),
                            onPressed: () => store.updatePrefs((p) => p.savedTags = [...p.savedTags]..remove(t.tag)),
                          )
                        : null,
                    onTap: t.count == 0 ? null : () => _showTag(context, t.tag),
                  ),
              ],
            ),
        ],
      ),
    );
  }

  void _showTag(BuildContext context, String tag) {
    final store = StoreScope.read(context);
    final list = store.txns.where((t) => '${t.note} ${t.memo}'.toLowerCase().contains('#$tag')).toList();
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.7,
        builder: (context, ctrl) => ListView(
          controller: ctrl,
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 24),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
              child: Text('#$tag', style: Theme.of(context).textTheme.titleLarge),
            ),
            for (final t in list) TxnTile(txn: t),
          ],
        ),
      ),
    );
  }
}

// ---- Резервна копія (MM: Backup) --------------------------------------------------

class _BackupPage extends StatefulWidget {
  const _BackupPage();

  @override
  State<_BackupPage> createState() => _BackupPageState();
}

class _BackupPageState extends State<_BackupPage> {
  final _persisted = persistStorage();

  late Future<String?> _folder = cloudFolderName();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = store.prefs;
    final last = p.lastBackup == 0 ? tr('Ще не було') : DateFormat('d MMM y, HH:mm', locale).format(DateTime.fromMillisecondsSinceEpoch(p.lastBackup));
    return Scaffold(
      appBar: AppBar(title: Text(tr('Резервна копія'))),
      body: ListView(
        children: [
          _Band(tr('Захист даних')),
          _Group(
            children: [
              _Item(null, tr('Остання копія'), value: last),
              _Item(
                null,
                tr('Автоматична копія'),
                value: p.autoBackup ? tr('Щодня') : tr('Вимк.'),
                onTap: () async {
                  final v = await _choose<bool>(
                    context,
                    tr('Автоматична копія'),
                    {true: tr('Щодня'), false: tr('Вимк.')},
                    p.autoBackup,
                    note: cloudFolderSupported
                        ? tr('Раз на день, якщо є нові записи, PFinance сам зберігає копію: у теку iCloud Drive, якщо її обрано, інакше в сам застосунок. Лишаються {0} останніх автоматичних копій. Копію за сьогодні PFinance оновлює ще й тоді, коли ти закриваєш або згортаєш його, тож у ній є й останні зміни.', [autoBackupsKept])
                        : tr('Раз на день, якщо є нові записи, PFinance сам зберігає копію на пристрої. Лишаються {0} останніх автоматичних копій. Копію за сьогодні PFinance оновлює ще й тоді, коли ти закриваєш або згортаєш його, тож у ній є й останні зміни.', [autoBackupsKept]),
                  );
                  if (v != null) await store.updatePrefs((p) => p.autoBackup = v);
                },
              ),
              if (!isApp)
                FutureBuilder<bool?>(
                  future: _persisted,
                  builder: (context, s) => _Item(
                    null,
                    tr('Сховище браузера'),
                    subtitle: s.data == true ? tr('Браузер не стиратиме дані') : tr('Може стерти дані, якщо бракує місця'),
                    value: switch (s.data) {
                      true => tr('Захищене'),
                      false => tr('Не захищене'),
                      null => s.connectionState == ConnectionState.done ? tr('Невідомо') : '…',
                    },
                  ),
                ),
              if (!isStandalone && !isApp)
                _Item(null, tr('Додати на головний екран'), subtitle: tr('Як застосунок: надійніше й без інтернету'), onTap: () => showInstallHelp(context)),
            ],
          ),
          _Band(tr('Експорт / імпорт')),
          _Group(
            children: [
              if (cloudFolderSupported)
                FutureBuilder<String?>(
                  future: _folder,
                  builder: (context, f) => _Item(
                    null,
                    'iCloud Drive',
                    subtitle: f.data == null ? tr('Обрати теку для копій') : tr('Тека «{0}»', [f.data!]),
                    onTap: () async {
                      await Navigator.push(context, AppRoute(builder: (_) => const AuroraBackground(child: _LocalBackupsPage(place: BackupPlace.cloudFolder))));
                      if (mounted) setState(() => _folder = cloudFolderName());
                    },
                  ),
                ),
              _Item(
                null,
                tr('Зберегти / відновити на пристрої'),
                subtitle: tr('Копії в самому застосунку'),
                onTap: () => _push(context, const _LocalBackupsPage()),
              ),
              _Item(null, tr('Імпорт з Money Manager'), subtitle: tr('Файл резервної копії .mmbak'), onTap: () => _importMm(context)),
              _Item(null, tr('Експорт даних'), subtitle: tr('Excel, CSV або PDF-звіт'), onTap: () => exportRecords(context)),
            ],
          ),
          _Band(tr('Інше')),
          _Group(
            children: [
              _Item(
                null,
                tr('Повне скидання'),
                danger: true,
                onTap: () async {
                  if (await denyChange(context) || !context.mounted) return;
                  if (await _confirm(
                    context,
                    tr('Видалити всі дані?'),
                    tr('Усі записи, рахунки, категорії й налаштування буде видалено без можливості відновлення.'),
                  )) {
                    await store.resetAll();
                  }
                },
              ),
              _Item(
                null,
                tr('Скинути лише записи (решта залишиться)'),
                onTap: () async {
                  if (await denyChange(context) || !context.mounted) return;
                  if (await _confirm(
                    context,
                    tr('Видалити всі записи?'),
                    tr('Записи, повтори й бюджети буде видалено. Рахунки, категорії й налаштування залишаться.'),
                  ) && context.mounted) {
                    final messenger = ScaffoldMessenger.of(context);
                    await _busy(context, tr('Видаляю записи…'), store.resetContents);
                    messenger.showSnackBar(SnackBar(content: Text(tr('Записи видалено'))));
                  }
                },
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Text(isApp ? tr('Дані зберігаються лише на цьому пристрої. Роби резервну копію час від часу.') : tr('Дані зберігаються лише в цьому браузері. Роби резервну копію час від часу.'), style: Theme.of(context).textTheme.bodySmall),
          ),
        ],
      ),
    );
  }
}

// ---- Копії на пристрої (MM: Збереж./Відновл. на пристрій) ---------------------------------

class _LocalBackupsPage extends StatefulWidget {
  const _LocalBackupsPage({this.place = BackupPlace.device});
  final BackupPlace place;

  @override
  State<_LocalBackupsPage> createState() => _LocalBackupsPageState();
}

class _LocalBackupsPageState extends State<_LocalBackupsPage> {
  List<LocalBackup>? _list;
  bool _saving = false;
  String? _folder; // the chosen folder (iCloud Drive)
  bool _ready = false;

  BackupPlace get _place => widget.place;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  Future<void> _reload() async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final folder = _place.cloud ? await cloudFolderName() : null;
      final list = _place.cloud && folder == null ? <LocalBackup>[] : await _place.list();
      if (!mounted) return;
      setState(() {
        _folder = folder;
        _list = list;
        _ready = true;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _list = [];
        _ready = true;
      });
      messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося відкрити теку: {0}', [e]))));
    }
  }

  Future<void> _pickFolder() async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      if (await pickCloudFolder() == null) return;
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося відкрити теку: {0}', [e]))));
      return;
    }
    await _reload();
  }

  Future<void> _folderMenu() async {
    final action = await chooseOption<String>(context, tr('Тека «{0}»', [_folder ?? '']), {'change': tr('Обрати іншу теку'), 'forget': tr('Відʼєднати теку')}, '');
    if (action == 'change') await _pickFolder();
    if (action == 'forget') {
      await forgetCloudFolder();
      await _reload();
    }
  }

  static String _size(int bytes) => bytes >= 1048576
      ? tr('{0} МБ', [(bytes / 1048576).toStringAsFixed(1).replaceAll('.', ',')])
      : tr('{0} КБ', [(bytes / 1024).ceil()]);

  Future<void> _save() async {
    if (_saving) return;
    final store = StoreScope.read(context);
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _saving = true);
    try {
      final now = DateTime.now();
      await _place.save(localBackupName(now), Uint8List.fromList(utf8.encode(await store.exportJson(photos: true))), now);
      await store.markBackedUp();
      await _reload();
      messenger.showSnackBar(SnackBar(content: Text(tr('Резервну копію збережено'))));
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося зберегти копію: {0}', [e]))));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _open(LocalBackup b) async {
    final action = await chooseOption<String>(context, b.name, {'share': tr('Поділитися'), 'restore': tr('Відновити'), 'delete': tr('Видалити')}, '', colors: {'delete': Theme.of(context).colorScheme.error});
    if (action == null || !mounted) return;
    final store = StoreScope.read(context);
    final messenger = ScaffoldMessenger.of(context);
    switch (action) {
      case 'share':
        final bytes = await _place.read(b.name);
        if (await shareFileResult(bytes, b.name, 'application/json') == ShareResult.unsupported) {
          await saveFileToDevice(name: b.name.replaceAll('.json', ''), bytes: bytes, extension: 'json', mimeType: MimeType.json);
        }
      case 'restore':
        if (await denyChange(context) || !mounted) return;
        if (!await _confirm(context, tr('Відновити з копії?'), tr('Поточні дані буде замінено даними з файлу.')) || !mounted) return;
        try {
          final bytes = await _place.read(b.name);
          if (!mounted) return;
          await _busy(context, tr('Відновлюю дані…'), () => store.importJson(utf8.decode(bytes)));
          messenger.showSnackBar(SnackBar(content: Text(tr('Дані відновлено'))));
        } catch (e) {
          messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося прочитати файл: {0}', [e]))));
        }
      case 'delete':
        if (!await _confirm(context, tr('Видалити копію?'), b.name)) return;
        await _place.delete(b.name);
        await _reload();
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final list = _list;
    final df = DateFormat('d.M.y, HH:mm', locale);
    final noFolder = _place.cloud && _ready && _folder == null;
    return Scaffold(
      appBar: AppBar(
        title: Text(_place.cloud ? 'iCloud Drive' : tr('Копії на пристрої')),
        actions: [
          if (_place.cloud && _folder != null) IconButton(tooltip: tr('Тека'), icon: const Icon(Icons.folder_outlined), onPressed: _folderMenu),
        ],
      ),
      body: ListView(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
            child: Row(
              children: [
                Icon(Icons.cloud_upload_outlined, size: 34, color: scheme.primary),
                const SizedBox(width: 16),
                Expanded(
                  child: Text(
                    _place.cloud
                        ? (_folder == null
                              ? tr('Обери один раз теку в iCloud Drive, і PFinance зберігатиме копії в ній. Вони лишаться, навіть якщо видалити PFinance.')
                              : tr('Копії зберігаються в теці «{0}» у Файлах. Вони лишаться, навіть якщо видалити PFinance.', [_folder!]))
                        : isApp
                        ? tr('Копії зберігаються в самому застосунку. Якщо видалити PFinance, вони теж зникнуть.')
                        : tr('Копії зберігаються в цьому браузері. Якщо очистити дані сайту, вони теж зникнуть.'),
                    style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
            child: FilledButton(
              style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(46), shape: const StadiumBorder()),
              onPressed: !_ready || _saving ? null : (noFolder ? _pickFolder : _save),
              child: Text(noFolder ? tr('Обрати теку') : tr('Зберегти'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w400)),
            ),
          ),
          if (noFolder)
            const SizedBox()
          else if (list == null)
            const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator()))
          else if (list.isEmpty)
            Padding(
              padding: const EdgeInsets.all(32),
              child: Center(child: Text(tr('Копій ще немає'), style: TextStyle(color: scheme.onSurfaceVariant))),
            )
          else
            _Group(
              children: [
                for (final b in list) _Item(null, b.name, subtitle: '${df.format(b.at)} · ${_size(b.size)}', onTap: () => _open(b)),
              ],
            ),
          if (!_place.cloud) ...[
            const SizedBox(height: 16),
            _Group(
              children: [
                _Item(null, tr('Відновити з файлу'), subtitle: tr('Файл копії з іншого місця чи пристрою'), onTap: () => _import(context)),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

// ---- Нагадування (MM: Alarm Setting) -------------------------------------------------------

class _AlarmPage extends StatelessWidget {
  const _AlarmPage();

  static String _time(int minutes) => '${(minutes ~/ 60).toString().padLeft(2, '0')}:${(minutes % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = store.prefs;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Нагадування'))),
      body: ListView(
        children: [
          _InfoHeader(Icons.notifications_none_rounded, tr('PFinance нагадає в обраний час дня внести витрати й доходи.')),
          const SizedBox(height: 12),
          if (!reminderSupported)
            _Group(
              children: [
                _Item(
                  null,
                  tr('Нагадування'),
                  value: tr('скоро'),
                  onTap: () => _info(
                    context,
                    tr('Нагадування'),
                    tr('Щоденне нагадування працюватиме у версії застосунку для телефона. Браузер не вміє надійно надсилати сповіщення, коли сторінку закрито.'),
                  ),
                ),
              ],
            )
          else
            _Group(
              children: [
                _Item(
                  null,
                  tr('Щоденне нагадування'),
                  value: p.reminder ? tr('Увімк.') : tr('Вимк.'),
                  onTap: () async {
                    final v = await _choose<bool>(context, tr('Щоденне нагадування'), {true: tr('Увімк.'), false: tr('Вимк.')}, p.reminder);
                    if (v == null || v == p.reminder) return;
                    // iOS asks for the right to show notifications once.
                    if (v && !await askReminderPermission()) {
                      if (context.mounted) {
                        _info(context, tr('Сповіщення вимкнені'), tr('Дозволь сповіщення для PFinance у «Параметри» iPhone → «Сповіщення», а потім увімкни нагадування ще раз.'));
                      }
                      return;
                    }
                    await store.updatePrefs((p) => p.reminder = v);
                  },
                ),
                if (p.reminder) ...[
                  _Item(
                    null,
                    tr('Час'),
                    value: _time(p.reminderMinutes),
                    onTap: () async {
                      final v = await _choose<int>(context, tr('Час'), {for (var m = 6 * 60; m < 24 * 60; m += 30) m: _time(m)}, p.reminderMinutes);
                      if (v != null) await store.updatePrefs((p) => p.reminderMinutes = v);
                    },
                  ),
                  _Item(
                    null,
                    tr('Якщо сьогодні немає записів'),
                    subtitle: tr('Не нагадувати в день, коли записи вже є'),
                    value: p.reminderOnlyEmpty ? tr('Увімк.') : tr('Вимк.'),
                    onTap: () async {
                      final v = await _choose<bool>(
                        context,
                        tr('Якщо сьогодні немає записів'),
                        {true: tr('Увімк.'), false: tr('Вимк.')},
                        p.reminderOnlyEmpty,
                        note: tr('Нагадування на сьогодні скасовується, щойно зʼявляється запис із сьогоднішньою датою. Такі нагадування плануються на {0} днів наперед і оновлюються щоразу, коли відкриваєш PFinance.', [reminderDaysAhead]),
                      );
                      if (v != null) await store.updatePrefs((p) => p.reminderOnlyEmpty = v);
                    },
                  ),
                ],
              ],
            ),
        ],
      ),
    );
  }
}

// ---- Стиль (MM: Style) ---------------------------------------------------------------

class _ThemePage extends StatelessWidget {
  const _ThemePage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    Widget radio(bool on) =>
        Icon(on ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded, color: on ? scheme.primary : scheme.onSurfaceVariant);
    return Scaffold(
      appBar: AppBar(title: Text(tr('Стиль'))),
      body: ListView(
        children: [
          _Group(
            children: [
              for (final (m, icon) in const [
                (ThemeMode.system, Icons.sync_rounded),
                (ThemeMode.dark, Icons.dark_mode_outlined),
                (ThemeMode.light, Icons.light_mode_outlined),
              ])
                _Item(icon, _modeLabel(m), trailing: radio(store.themeMode == m), onTap: () => store.setThemeMode(m)),
            ],
          ),
          const SizedBox(height: 12),
          _Group(
            children: [
              _Item(Icons.apps_rounded, tr('Іконка застосунку'), onTap: () => _pickAppIcon(context)),
              if (isApp)
                _Item(
                  Icons.vibration_rounded,
                  tr('Вібровідгук'),
                  value: store.prefs.haptics ? tr('Увімк.') : tr('Вимк.'),
                  onTap: () async {
                    final v = await _choose<bool>(
                      context,
                      tr('Вібровідгук'),
                      {true: tr('Увімк.'), false: tr('Вимк.')},
                      store.prefs.haptics,
                      note: tr('Легкий відгук під пальцем на клавішах суми й PIN-коду, перемикачах, вкладках і кнопці «+».'),
                    );
                    if (v == null) return;
                    hapticsOn = v;
                    await store.updatePrefs((p) => p.haptics = v);
                    tapFeedback();
                  },
                ),
            ],
          ),
          _Band(tr('Статистика')),
          _Group(
            children: [
              _Item(
                null,
                tr('Головний графік'),
                value: statsChartLabels[statsChartOf(store.prefs.statsChart)],
                onTap: () async {
                  final v = await _choose<StatsChart>(
                    context,
                    tr('Головний графік'),
                    statsChartLabels,
                    statsChartOf(store.prefs.statsChart),
                    note: tr('Графік над списком категорій у «Статистиці». Список і відсотки під ним однакові для всіх.'),
                  );
                  if (v != null) await store.updatePrefs((p) => p.statsChart = v.name);
                },
              ),
              _Item(
                null,
                tr('Середнє значення'),
                value: store.prefs.statsAverage ? tr('Увімк.') : tr('Вимк.'),
                onTap: () async {
                  final v = await _choose<bool>(
                    context,
                    tr('Середнє значення'),
                    {false: tr('Вимк.'), true: tr('Увімк.')},
                    store.prefs.statsAverage,
                    note: tr(
                      'Картка над графіком у «Статистиці»: середня сума за день, для періоду, довшого за тиждень, ще й за тиждень, а для року чи довгого періоду — за місяць.',
                    ),
                  );
                  if (v != null) await store.updatePrefs((p) => p.statsAverage = v);
                },
              ),
            ],
          ),
          _Band(tr('Колір акценту')),
          _Group(
            children: [
              for (final t in appThemes)
                _Item(
                  null,
                  t.name,
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 18,
                        height: 18,
                        decoration: BoxDecoration(color: t.accent, shape: BoxShape.circle),
                      ),
                      const SizedBox(width: 14),
                      radio(store.themeId == t.id),
                    ],
                  ),
                  onTap: () => store.setTheme(t.id),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

// ---- Довідка --------------------------------------------------------------------

/// Help: sections of expandable topics with a search field on top.
List<(String, List<(String, String)>)> _helpSections() => [
  (
    tr('Початок'),
    [
      (
        tr('Як влаштований PFinance'),
        tr(
          'Унизу чотири вкладки:\n• «Записи» — усі доходи, витрати й перекази по днях.\n• «Статистика» — на що йдуть гроші, бюджет і нотатки.\n• «Рахунки» — залишки на всіх рахунках.\n• «Більше» — налаштування, резервна копія й ця довідка.\nКругла кнопка «+» посередині додає новий запис з будь-якої вкладки.',
        ),
      ),
      (
        tr('Перші кроки'),
        isApp
            ? tr(
                '1. «Більше → Основна валюта»: обери валюту, в якій рахуються всі підсумки.\n2. Вкладка «Рахунки» → «+»: додай рахунки (готівка, картки, заощадження) з їхніми поточними залишками.\n3. «Більше → Категорії витрат» і «Категорії доходів»: створи свої категорії. Готових категорій немає, щоб список був саме твоїм.\n4. Вноси записи кнопкою «+».',
              )
            : tr(
                '1. «Більше → Основна валюта»: обери валюту, в якій рахуються всі підсумки.\n2. Вкладка «Рахунки» → «+»: додай рахунки (готівка, картки, заощадження) з їхніми поточними залишками.\n3. «Більше → Категорії витрат» і «Категорії доходів»: створи свої категорії. Готових категорій немає, щоб список був саме твоїм.\n4. Додай PFinance на головний екран телефона (див. «Дані й копії»).\n5. Вноси записи кнопкою «+».',
              ),
      ),
    ],
  ),
  (
    tr('Записи'),
    [
      (
        tr('Додати витрату або дохід'),
        tr(
          '1. Натисни «+».\n2. Угорі обери тип: «Витрата», «Дохід» або «Переказ».\n3. У панелі знизу обери рахунок і категорію, введи суму на клавіатурі й натисни «ОК».\n4. За бажанням допиши «Нотатку» (наприклад, назву магазину) та «Опис» (подробиці).\n5. «Зберегти» закриває редактор. «Далі» зберігає запис і одразу відкриває новий з тими самими датою й рахунком.\nЩо вводиться першим, сума чи рахунок, задається в «Налаштування записів → Порядок введення».',
        ),
      ),
      (
        tr('Фото до запису'),
        isApp
            ? tr('У редакторі запису торкнись значка камери в рядку «Опис» і обери «Камера» або «Галерея». Фото зʼявиться під описом: торкнись його, щоб відкрити на весь екран, де фото можна гортати й зберегти. Хрестик прибирає фото; у вже збереженому записі він зʼявляється після довгого натискання на фото. До запису можна додати до {0} фото, а в списку такий запис позначено маленьким значком картинки. Фото зберігаються лише на цьому iPhone: синхронізація їх не передає. У резервну копію вони потрапляють, коли зберігаєш її кнопкою «Зберегти»; автоматична копія фото не містить.', [photosPerRecord])
            : tr('У редакторі запису торкнись значка камери в рядку «Опис» і обери зображення. Фото зʼявиться під описом: торкнись його, щоб відкрити на весь екран, де фото можна гортати й зберегти. Хрестик прибирає фото; у вже збереженому записі він зʼявляється після довгого натискання на фото. До запису можна додати до {0} фото, а в списку такий запис позначено маленьким значком картинки. Фото зберігаються лише на цьому пристрої: синхронізація їх не передає. У резервну копію вони потрапляють, коли зберігаєш її кнопкою «Зберегти»; автоматична копія фото не містить.', [photosPerRecord]),
      ),
      (
        tr('Дата й час'),
        tr(
          'Торкнись дати вгорі редактора, щоб обрати інший день. «Сьогодні» повертає поточну дату. Час запису можна вводити, якщо його увімкнено в «Налаштування записів → Введення часу».',
        ),
      ),
      (
        tr('Переказ між рахунками'),
        tr(
          'Обери тип «Переказ», вкажи рахунки «Звідки» і «Куди» та суму. Кнопка зі стрілками міняє рахунки місцями. Якщо банк бере комісію, впиши її в поле «Комісія»: вона піде у витрати. Якщо рахунки в різних валютах, у полі «Зараховано» вкажи, скільки надійшло на другий рахунок.',
        ),
      ),
      (
        tr('Один чек на кілька категорій'),
        tr(
          'Коли в одному чеку різні речі (наприклад, продукти й побутова хімія):\n1. Введи загальну суму чека, рахунок і нотатку (магазин).\n2. Біля категорії натисни «Розділити».\n3. Для кожної частини обери категорію й суму, за бажанням — свою нотатку. «+ Додати частину» додає ще одну, «×» прибирає.\n4. «Залишок для розподілу» показує, скільки суми ще не розподілено. Поки він не 0, «Зберегти» неактивне. Дотик до залишку додає його до останньої частини.\nУ «Записах» чек — один рядок з розбивкою за категоріями, а рахунок зменшується один раз на всю суму. У Статистиці, Бюджеті й на сторінці категорії кожна частина рахується у своїй категорії з позначкою «частина чека». Змінюється, копіюється й видаляється чек цілком. Повторюваний запис і переказ розділити не можна.',
        ),
      ),
      (
        tr('Сума в іншій валюті'),
        tr(
          'Під час введення суми торкнись значка глобуса над клавіатурою й обери валюту. Запис зберігає суму так, як ти її ввів, а рахунок рахує її у своїй валюті. Курс береться на дату запису, тому старі записи не змінюються, коли курс змінюється. Потрібну валюту спершу додай у «Більше → Додаткові валюти».',
        ),
      ),
      (
        tr('Змінити або видалити запис'),
        tr(
          'Торкнись запису в списку, зміни потрібне й натисни «Зберегти». Значок кошика внизу редактора видаляє запис, застосунок перепитає. Якщо в «Налаштування записів → Свайп» обрано «Видалення запису», запис можна видалити свайпом, а «Повернути» на панелі знизу скасовує видалення.',
        ),
      ),
      (
        tr('Кошик'),
        tr(
          'Видалений запис 30 днів лежить у «Більше → Кошик». Торкнись його й натисни «Відновити»: запис повернеться на свій рахунок і дату з усією історією змін. Чек із частинами повертається цілком. Через 30 днів запис зникає з кошика.',
        ),
      ),
      (
        tr('Історія змін'),
        tr(
          'У редакторі збереженого запису вгорі є значок годинника зі стрілкою. Він показує, коли запис змінювали (у спільному обліку — і ким) і що саме змінилося: сума, рахунок, категорія, дата, нотатка. Кнопка «Відновити» біля попередньої версії повертає її, а поточна версія лишається в історії. Зберігаються останні 20 версій.',
        ),
      ),
      (
        tr('Копія запису'),
        tr(
          'Увімкни «Більше → Копіювання записів». Тоді у відкритому записі буде кнопка «Копіювати»: вона створює такий самий запис на сьогодні або на дату оригіналу, як обрано в тих самих налаштуваннях.',
        ),
      ),
      (
        tr('Шаблони'),
        tr(
          'Зірочка вгорі редактора відкриває шаблони. «Зберегти поточний запис як шаблон» запамʼятовує тип, рахунок, категорію, суму й нотатку. Торкнись шаблону, щоб заповнити ним новий запис. Зручно для частих записів: оренда, кава, проїзд.',
        ),
      ),
      (
        tr('Підказки нотаток'),
        tr(
          'Коли пишеш нотатку, над полем зʼявляються всі нотатки з попередніх записів і частин чеків, що містять набрані літери: спершу з обраної категорії (разом з її підкатегоріями), потім з інших; довгий список прокручується. У переказі підказуються нотатки інших переказів. Торкнись підказки, щоб вписати її. Вимикається в «Налаштування записів → Автозаповнення».',
        ),
      ),
      (
        tr('Теги'),
        tr(
          'Кнопка «Тег» у редакторі додає тег до запису. Можна й просто написати в нотатці, наприклад, #відпустка. Підсумки за кожним тегом — у «Більше → Теги».',
        ),
      ),
      (
        tr('Пошук'),
        tr(
          'Лупа зліва вгорі вкладки «Записи» відкриває пошук по всіх записах: за нотаткою, описом, категорією або рахунком. Кнопка з повзунками праворуч угорі показує фільтри — період, рахунки, категорії (з підкатегоріями), теги й суму від–до у базовій валюті. Над результатами підсумки: дохід, витрати й перекази.',
        ),
      ),
      (
        tr('Фільтр записів'),
        tr(
          'Лійка праворуч угорі вкладки «Записи» відкриває фільтр, як у MM. Кільця вгорі показують, яку частку доходів і витрат місяця займає обране. На вкладці «Рахунок» познач рахунки (поруч доходи, витрати й перекази кожного за місяць), на вкладках «Дохід» і «Витрати» — категорії (стрілка розгортає підкатегорії, колонка «Рахунок» — сума лише з обраних рахунків). «Фільтр» відкриває окрему сторінку з відповідними записами: День, Календар і Місяць з підсумками. Унизу — смуга з обраним; «Редагувати» повертає до фільтра, хрестик угорі закриває все. Сама вкладка «Записи» лишається без фільтра. Коли обрано категорії, перекази не показуються.',
        ),
      ),
    ],
  ),
  (
    tr('Вкладка «Записи»'),
    [
      (
        tr('День, Календар, Місяць, Підсумок'),
        tr(
          '• «День» — записи по днях із сумами за кожен день.\n• «Календар» — місяць сіткою. Торкнись дня, щоб побачити його записи або «Додати на цей день».\n• «Місяць» — підсумки за місяцями року й за тижнями місяця.\n• «Підсумок» — витрати за рахунками, бюджет, найближчі повтори й експорт в Excel.\nСтрілки біля назви періоду гортають місяці, а на «Місяці» — роки.',
        ),
      ),
      (
        tr('Рядок підсумків'),
        tr(
          'Під вкладками видно «Дохід», «Витрати» й «Разом» за період. Якщо увімкнено «Налаштування записів → Перенесення залишку», «Разом» включає залишок попередніх місяців.',
        ),
      ),
      (
        tr('Свайп'),
        tr(
          'Свайп ліворуч чи праворуч перемикає вкладки «День · Календар · Місяць · Підсумок». У «Налаштування записів → Свайп» можна обрати зміну періоду, видалення запису або вимкнути свайп.',
        ),
      ),
    ],
  ),
  (
    tr('Повторювані записи'),
    [
      (
        tr('Створити повтор'),
        tr(
          '1. Заповни запис як звичайно.\n2. Торкнись «Повтор» біля дати й обери, як часто: щодня, у будні, щотижня, щомісяця, в кінці місяця, раз на рік тощо.\n3. Збережи запис. Далі такі записи створюватимуться самі.\nУ записі, створеному з повтору, біля рахунку видно період.',
        ),
      ),
      (
        tr('Змінити або зупинити повтор'),
        tr(
          '«Більше → Повторювані записи» показує всі повтори. Торкнись повтору, щоб змінити суму, категорію чи період, або зупини його: нові записи більше не створюватимуться, а вже створені залишаться. «Коли створювати записи»: у день платежу або наперед на весь період. Найближчі повтори видно у «Записи → Підсумок».',
        ),
      ),
    ],
  ),
  (
    tr('Статистика'),
    [
      (
        tr('Графіки й перемикання періодів'),
        tr(
          'На сторінках категорії, нотатки, бюджету й рахунку графік гортається пальцем убік по всій історії: спочатку видно обраний місяць і сусідні. Торкнись точки, щоб обрати її період. Стрілки «« »» на краях графіка й свайп уліво чи вправо по екрану перемикають місяць (або рік чи тиждень, якщо обрано такий період): уліво — наступний, управо — попередній. На самій вкладці «Статистика» свайп перемикає «Доходи» і «Витрати».',
        ),
      ),
      (
        tr('Що є на вкладці'),
        tr(
          'Угорі три вкладки: «Статистика», «Бюджет» і «Нотатки». Кнопка праворуч обирає період: тиждень, місяць, рік, довільний «Період», «Список» (категорії разом із їхніми записами) або «Тренд» (доходи й витрати за 6 місяців). Під назвою періоду перемикай «Доходи» і «Витрати» — дотиком або свайпом по екрану: вліво — «Витрати», вправо — «Доходи».',
        ),
      ),
      (
        tr('Середні значення'),
        tr(
          'Над графіком картка із середнім значенням: «Середнє за день» (лише завершені періоди: дні до сьогодні, повні тижні й повні місяці, що вже минули; поруч видно, скільки їх), для місяця й довших періодів ще «Середнє за тиждень», а для року чи довгого «Періоду» — «Середнє за місяць». Рахується для того, що обрано: доходів або витрат. Картку вмикають і вимикають у «Більше → Стиль → Середнє значення».',
        ),
      ),
      (
        tr('Графік і список категорій'),
        tr(
          'Графік показує частки категорій, а список під ним — суми й відсотки від більшої до меншої. Торкнись категорії, щоб відкрити її записи й підкатегорії за той самий період. Вигляд графіка змінюється в «Більше → Стиль → Головний графік».',
        ),
      ),
      (
        tr('Як читати «троянду»'),
        tr(
          'Кожна пелюстка — категорія: що довша пелюстка, то більше витрачено. Кольорові смуги в пелюстці — тижні місяця (у режимі «Рік» — квартали). Торкнись пелюстки або тижня в легенді, щоб виділити його. Якщо в «Стиль → Головний графік» обрано «Смуги за рангом», біля кожної смуги видно її частку у відсотках, а окремого списку категорій під графіком немає; торкнись смуги, щоб відкрити категорію.',
        ),
      ),
      (
        tr('Нотатки'),
        tr(
          'Записи згруповано за нотаткою: скільки разів і на яку суму. Торкнись «К-сть» або «Сума», щоб змінити сортування. Торкнись рядка, щоб відкрити сторінку нотатки: графік сум за місяці (за роки в режимі «Рік») і записи по днях. Стрілки вгорі й точки на графіку перемикають період.',
        ),
      ),
    ],
  ),
  (
    tr('Бюджет'),
    [
      (
        tr('Задати бюджет'),
        tr(
          '«Статистика → Бюджет → Налашт. бюджету» або «Більше → Бюджет». Задай загальний бюджет і, за бажанням, ліміти для окремих категорій. Бюджет за замовчуванням діє з поточного місяця далі, а суму на окремий місяць можна змінити. Якщо бюджет основної категорії нульовий, показується сума бюджетів її підкатегорій.',
        ),
      ),
      (
        tr('Період бюджету'),
        tr(
          'Кнопка праворуч від вкладок обирає період, як і на сусідніх вкладках: тиждень, місяць, рік або довільний «Період». Бюджети задаються на місяць, тож для тижня береться частка місячного ліміту за його дні, а для року чи «Періоду» — сума місяців (неповний місяць — пропорційно дням). «Список» і «Тренд» на вкладці «Бюджет» не показуються. Сторінки категорії відкриваються за тим самим періодом.',
        ),
      ),
      (
        tr('Як читати смугу бюджету'),
        tr(
          'Смуга показує, яку частину ліміту вже витрачено: синя — у межах, червона — перевищено. Позначка «Сьогодні» показує, скільки мало б бути витрачено на цей день, щоб рівномірно вкластися в місяць. У завершеному чи майбутньому періоді позначки немає. Під смугою — витрачена сума й залишок. Торкнись категорії, у якої є бюджети підкатегорій, щоб побачити смугу категорії й окремі смуги для кожної підкатегорії. Торкнись смуги категорії чи підкатегорії, щоб відкрити її бюджет: «Бюджет», «Використано» й «Доступно» за місяць, графік витрат (стовпчики) проти бюджету (лінія) і записи по днях. Олівець угорі відкриває бюджет категорії по місяцях: перемикач року, «Бюджет за замовчуванням» і суму на кожен місяць; кошик видаляє бюджет. Торкнись місяця чи бюджету за замовчуванням, щоб ввести суму на калькуляторі й натиснути «Зберегти». Під бюджетами — категорії без бюджету з їхньою сумою за місяць; дотик до такої категорії відкриває її бюджет. Якщо дохід перевищив бюджет, смуга червона, а перевищення показано зі знаком «+».',
        ),
      ),
    ],
  ),
  (
    tr('Рахунки'),
    [
      (
        tr('Цілі заощаджень'),
        tr(
          'Кнопка з прицілом зліва вгорі на вкладці «Рахунки» відкриває «Цілі». «+» додає ціль: назва з емодзі, сума, валюта, термін (місяць або без терміну), рахунки, з яких рахується прогрес, і сума, вже відкладена поза рахунками. Прогрес = залишок обраних рахунків плюс відкладене вручну, тож переказ на такий рахунок одразу рухає смугу. На картці видно, скільки відкладати щомісяця, щоб встигнути, або червоним, на скільки ти відстаєш від рівномірного графіка; червона цифра на кнопці — кількість таких цілей. Сторінка цілі показує графік накопиченого з лінією цілі, середній внесок за 3 місяці й прогноз. Досягнута ціль переходить у «Досягнуті». Цілі нічого не змінюють у записах, статистиці й бюджеті.',
        ),
      ),
      (
        tr('Вкладка «Рахунки»'),
        tr(
          'Угорі «Активи», «Пасиви» й «Разом». Нижче рахунки за групами з поточними залишками. Сірим показано рахунки, що не входять у загальні підсумки. Відсоток поруч із залишком — частка рахунку: для рахунку з плюсом це частка від «Активів», для рахунку в мінусі (кредит, борг) — частка від «Пасивів». Залишки в інших валютах спершу переводяться в основну валюту за поточним курсом. Для сірих рахунків відсоток не показується. Які рахунки входять у підсумки, обирається галочками в «Більше → Рахунки → Налаштування балансу рахунку» (там же видно суми позначених і непозначених рахунків по групах) або в налаштуваннях самого рахунку.',
        ),
      ),
      (
        tr('Додати чи змінити рахунок'),
        tr(
          '«+» угорі додає рахунок: група, назва, валюта й початковий залишок. Довге натискання на рахунок відкриває його налаштування. Олівець угорі вмикає редагування списку: перетягни рахунок, щоб змінити порядок; значок ока приховує рахунок; кошик видаляє рахунок разом з його записами.',
        ),
      ),
      (
        tr('Сторінка рахунку'),
        tr(
          'Торкнись рахунку, щоб побачити його записи по днях, місяцях або роках: надходження, списання й баланс після кожного запису. «Графік» показує, як змінювався баланс. На графіку гортай пальцем убік, щоб переглянути всю історію балансу; торкнись точки, щоб обрати період. Кнопка праворуч угорі перемикає «Тижні», «Місяці» або «Раз в рік». Під графіком доходи й витрати рахунку за обраний період по категоріях, а також перекази з рахунку й на рахунок з відсотками. Кнопка «+» унизу праворуч додає запис одразу з цим рахунком і в його валюті. Торкнись рядка з датою дня, щоб додати запис на цей день одразу з цим рахунком.',
        ),
      ),
      (
        tr('Кредитна картка'),
        tr(
          'У налаштуваннях рахунку увімкни «Картка з датою розрахунку» й задай дату розрахунку, дату платежу та рахунок, з якого сплачується картка. Тоді на картці видно суму «До сплати» й поточний цикл. Як показувати витрати по картці — у «Більше → Рахунки → Відображення витрат по карті».',
        ),
      ),
      (
        tr('Переказ-Витрата'),
        tr(
          '«Більше → Рахунки → Налаштування Переказ-Витрата». Перекази на позначені рахунки (заощадження, інвестиції, позики) рахуються як витрати, а перекази з них — як доходи.',
        ),
      ),
      (tr('Видалені рахунки'), tr('«Більше → Рахунки → Видалені рахунки»: тут видалений рахунок можна відновити.')),
    ],
  ),
  (
    tr('Налаштування'),
    [
      (
        tr('Місяць від зарплати'),
        tr(
          '«Налаштування записів → Початок місяця»: день 1–31, з якого починається місяць, і що робити, якщо він випадає на вихідний: без змін, попередня пʼятниця чи наступний понеділок.',
        ),
      ),
      (
        tr('Тижні замість місяців'),
        tr(
          '«Налаштування записів → Налаштування періоду → Тижні»: у «Записах» і «Статистиці» стрілки гортають тижні, а підсумки рахуються за тиждень. Календар і бюджет лишаються помісячними. Перший день тижня задається в «Початку тижня».',
        ),
      ),
      (
        tr('Категорії'),
        tr(
          '«Більше → Категорії витрат» або «Категорії доходів»: додай, перейменуй чи видали категорію, перетягни, щоб змінити порядок. Торкнись категорії, щоб додати підкатегорії. Значок-емодзі необовʼязковий. Записи видаленої категорії залишаються, але без категорії.',
        ),
      ),
      (
        tr('Валюти й курси'),
        tr(
          '«Основна валюта» — у ній рахуються всі підсумки. «Додаткові валюти» — інші валюти та їхні курси: введи курс вручну або натисни «Оновити курси», а «Оновлювати курси щодня» робить це автоматично. Там само налаштовуються символ спереду чи позаду суми й десяткові. Якщо для запису в іншій валюті ще немає курсу (наприклад, внесено без інтернету), він рахується як 0, а в «Статистиці», «Бюджеті» й «Підсумку» з’являється червоне попередження.',
        ),
      ),
      (
        tr('Вигляд і мова'),
        isApp
            ? tr(
                '«Більше → Стиль»: світла чи темна тема, колір акценту й головний графік статистики. «Налаштування записів → Колір доходів і витрат»: зелені чи сині доходи. «Стиль → Іконка застосунку» змінює значок на головному екрані, «Стиль → Вібровідгук» вмикає чи вимикає відгук кнопок. «Мова» — мова інтерфейсу.',
              )
            : tr(
                '«Більше → Стиль»: світла чи темна тема, колір акценту й головний графік статистики. «Налаштування записів → Колір доходів і витрат»: зелені чи сині доходи. «Стиль → Іконка застосунку» змінює значок на головному екрані, «Мова» — мову інтерфейсу.',
              ),
      ),
      (tr('PIN-код'), tr('«Більше → PIN-код»: 4 цифри, які застосунок питатиме під час відкриття. Застосунок для iPhone питає PIN щоразу, коли до нього повертаєшся, а в перемикачі застосунків суми приховані. Там само PIN-код можна змінити або вимкнути, а в застосунку для iPhone ще й увімкнути Face ID, щоб не вводити PIN щоразу.')),
      if (reminderSupported) (tr('Нагадування'), tr('«Більше → Нагадування»: увімкни щоденне нагадування й обери час. У цей час iPhone покаже сповіщення, навіть якщо PFinance закритий. «Якщо сьогодні немає записів» прибирає нагадування в день, коли записи вже внесено. Перший раз iPhone спитає дозвіл на сповіщення.')),
      if (homeWidgetsSupported || isApp) (tr('Віджети'), tr('Віджети показують твої фінанси просто на екрані «Додому» й на екрані блокування. Екран «Додому»: затисни порожнє місце на екрані iPhone, натисни «Змінити», потім «Додати віджет», знайди PFinance і обери віджет: «Цілі» (усі цілі), «Ціль» (одна ціль), «Витрати» (категорії цього місяця), «Середні» (середні витрати за день, тиждень і місяць), «Бюджет» (скільки лишилось до кінця місяця й на день та категорії, найближчі до ліміту; червона смуга означає перевищення, риска на смузі показує сьогоднішній день), «Рахунки» («Разом», «Активи», «Пасиви» й залишки рахунків у тому ж порядку, що у вкладці «Рахунки»), місяць коротко (дохід, витрати й «Разом», а в середньому розмірі ще й лінія витрат цього місяця проти минулого) і «Календар витрат» (що насиченіший колір дня, то більше того дня витрачено). Більшість віджетів мають малий, середній і великий розмір. Екран блокування: затисни екран блокування, натисни «Налаштувати», обери екран блокування, торкнись поля віджетів і додай із PFinance кільце першої цілі, залишок бюджету або витрати за сьогодні. Віджети оновлюються, коли ти відкриваєш PFinance і щось змінюєш. Віджет видно без PIN-коду, тож не додавай його, якщо суми не мають бачити інші.')),
    ],
  ),
  (
    tr('Дані й копії'),
    [
      (
        tr('Де зберігаються дані'),
        isApp
            ? tr(
                'На цьому пристрої, у застосунку. Якщо увімкнути «Більше → Синхронізація», копія даних зберігається ще й на сервері в ЄС, і доступ до неї маєш лише ти і ті, кого ти запросив у спільний облік. Без синхронізації дані є лише тут: якщо видалити застосунок або змінити телефон без перенесення даних, записи зникнуть, тому регулярно роби резервну копію.',
              )
            : tr(
                'На цьому пристрої, у браузері. Якщо увімкнути «Більше → Синхронізація», копія даних зберігається ще й на сервері в ЄС, і доступ до неї маєш лише ти і ті, кого ти запросив у спільний облік. Без синхронізації дані є лише тут: якщо очистити дані сайту в браузері або змінити телефон, записи зникнуть, тому регулярно роби резервну копію.',
              ),
      ),
      (
        tr('Синхронізація'),
        tr(
          '«Більше → Синхронізація»: створи акаунт (email і пароль) і увійди тим самим акаунтом на інших пристроях. Записи, рахунки, категорії, бюджети, повтори, цілі, шаблони й налаштування стануть однакові всюди. PIN-код, іконка застосунку й автоматична копія на кожному пристрої свої.\nЗміни надсилаються самі за кілька секунд, а з інших пристроїв приходять під час відкриття застосунку й кожні кілька хвилин. Без інтернету все працює як завжди і синхронізується пізніше. Якщо запис змінили на двох пристроях, залишається пізніша зміна.\nНовий пристрій без записів отримує дані акаунта замість своїх стартових рахунків. Відновлення з резервної копії й повне скидання змінюють дані на всіх пристроях.\n«Вийти» залишає дані на цьому пристрої. «Видалити акаунт» стирає акаунт і всі дані на сервері.',
        ),
      ),
      if (!isApp)
      (
        tr('Версія для комп’ютера'),
        tr(
          'На комп’ютері з широким екраном сайт PFinance сам відкриває дашборд: ті самі записи, рахунки, бюджети й цілі на великому екрані. Дані він бере із застосунку в цьому браузері сам, без імпорту й окремого входу; якщо ввімкнено «Більше → Синхронізація», підтягуються й зміни з інших пристроїв. Дашборд лише показує дані й нічого не змінює, а мова й курси валют у ньому завжди ті самі, що в застосунку. Щоб додати запис, натисни кнопку «Застосунок» (іконка телефона) вгорі дашборда, і застосунок відкриється в тій самій вкладці. Назад веде пункт «Дашборд» першим у списку «Більше» (на широкому екрані). На телефоні, планшеті й у застосунку, доданому на головний екран, завжди відкривається застосунок.',
        ),
      ),
      (
        tr('Дашборд на компʼютері за кодом'),
        tr(
          'Як «ПК Менеджер» у Money Manager: на телефоні відкрий «Більше → Дашборд» і натисни «Старт». З’являться адреса сайту й код із 6 знаків. Введи адресу в браузері компʼютера, а в дашборді введи код і натисни «Підключити». Компʼютер отримає ті самі дані й права, що й ти, без email і пароля. Код діє 10 хвилин і працює один раз, а кожне натискання «Старт» дає новий. Потрібна увімкнена синхронізація, а компʼютер може бути в будь-якій мережі. Підключені компʼютери видно на тому самому екрані: «Відключити» забирає доступ, і дані зникають з компʼютера під час наступної синхронізації.',
        ),
      ),
      (
        tr('Спільний облік'),
        tr(
          '«Більше → Синхронізація → Спільний облік»: кілька людей, кожен зі своїм акаунтом, ведуть одні й ті самі рахунки, записи, категорії, бюджети й цілі. Власник даних натискає «Запросити людину» й передає код. Запрошений входить у PFinance зі своїм акаунтом і вводить код у «Приєднатися за кодом». Код діє добу й працює один раз.\nПісля приєднання на пристроях запрошеного замість його даних будуть спільні. Його власні дані залишаються на сервері й повертаються після «Вийти зі спільного обліку». Власник може прибрати учасника, тоді в того теж повернуться його власні дані.\nЗміни всіх учасників синхронізуються так само, як між твоїми пристроями. Дашборд PF, підключений акаунтом будь-якого учасника, показує спільні дані. Якщо власник видалить акаунт, спільні дані буде видалено.',
        ),
      ),
      (
        tr('Права учасників'),
        tr(
          'Запрошуючи людину, власник обирає її права: «Повне редагування» або «Лише перегляд», і всі рахунки або лише вибрані. Змінити права чи прибрати учасника можна будь-коли: натисни на нього в «Спільному обліку». Права перевіряє сервер, тож обійти їх не можна.\nУчасник із правом лише перегляду бачить дані, але замість «+» у нього око, а записи відкриваються без змін. Учасник із вибраними рахунками бачить лише ці рахунки та їхні записи; у переказі на інший рахунок друга сторона показана як «Інший рахунок», і такий запис змінює лише власник. Бюджети, цілі й повторювані записи йому не показуються, а категорії, рахунки й налаштування змінюють лише власник і учасники з повним доступом до всіх рахунків.\nКоли права змінюються, пристрій учасника сам заново завантажує дані.',
        ),
      ),
      if (!isApp)
      (
        tr('Додати на головний екран'),
        tr(
          'iPhone: відкрий PFinance у Safari → «Поділитися» → «На початковий екран» → «Додати». Android і комп’ютер: меню браузера → «Установити застосунок». Так PFinance відкривається на весь екран, працює без інтернету, а браузер не стирає дані.',
        ),
      ),
      (
        tr('Резервна копія'),
        tr(
          '«Більше → Резервна копія». «Автоматична копія»: раз на день, якщо є нові записи, PFinance сам зберігає копію, лишаються 10 останніх автоматичних копій. «Зберегти / відновити на пристрої»: кнопка «Зберегти» кладе копію в сам застосунок, а нижче список усіх копій, і автоматичних теж. Торкнись копії, щоб відновити з неї дані, видалити її або поділитися нею. Копії в застосунку зникають разом із ним, тому важливі зберігай ще й поза ним. Рядок «Відновити з файлу» під списком бере файл копії з іншого місця чи пристрою й повертає всі дані з нього, поточні дані буде замінено. Копію за сьогодні PFinance оновлює ще й тоді, коли ти закриваєш або згортаєш його, тож у ній є й останні зміни.',
        ),
      ),
      if (cloudFolderSupported)
        (
          tr('Копії в iCloud Drive'),
          tr(
            '«Більше → Резервна копія → iCloud Drive». Обери один раз теку в iCloud Drive (вікно «Файли»), і PFinance зберігатиме копії в ній: кнопкою «Зберегти» і автоматично раз на день. Такі копії лишаються, навіть якщо видалити PFinance, і їх видно у «Файлах» на всіх твоїх пристроях Apple. Торкнись копії, щоб відновити з неї дані, видалити її або поділитися нею. Значок теки вгорі дає обрати іншу теку або відʼєднати її.',
          ),
        ),
      (
        tr('Перейти з Money Manager'),
        tr(
          '«Резервна копія → Імпорт з Money Manager» і обери файл .mmbak. Рахунки, категорії, записи, повтори й бюджети буде замінено даними з файлу, налаштування вигляду залишаться.',
        ),
      ),
      (
        tr('Експорт'),
        tr(
          '«Більше → Резервна копія → Експорт даних» або кнопка внизу «Підсумку»: спершу обери формат, потім період (місяць, минулий місяць, рік, минулий рік або все). Excel (.xlsx) — таблиця з усіма записами, яку імпортує дашборд PF. CSV — проста таблиця для будь-якого застосунку чи сервісу: дата, час, тип, рахунок, категорія, нотатка, сума у валюті рахунку та в базовій валюті; роздільник, десятковий знак і дата — як прийнято в країні мови застосунку. PDF-звіт — для друку: підсумки, доходи й витрати за категоріями з частками та список усіх записів. Кнопка «Поділитися» вгорі на сторінці пошуку чи результатів фільтра експортує лише відібрані записи в будь-якому з цих форматів.',
        ),
      ),
      (
        tr('Скидання даних'),
        tr(
          '«Скинути лише записи» видаляє записи, повтори й бюджети, а рахунки, категорії й налаштування залишає. «Повне скидання» видаляє все без можливості відновлення.',
        ),
      ),
    ],
  ),
];

class _HelpPage extends StatefulWidget {
  const _HelpPage();

  @override
  State<_HelpPage> createState() => _HelpPageState();
}

class _HelpPageState extends State<_HelpPage> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final q = _query.trim().toLowerCase();
    final sections = [
      for (final (name, topics) in _helpSections())
        (
          name,
          [
            for (final t in topics)
              if (q.isEmpty || '${t.$1}\n${t.$2}'.toLowerCase().contains(q)) t,
          ],
        ),
    ].where((s) => s.$2.isNotEmpty).toList();
    return Scaffold(
      appBar: AppBar(title: Text(tr('Довідка'))),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
            child: TextField(
              onChanged: (v) => setState(() => _query = v),
              decoration: InputDecoration(
                hintText: tr('Пошук у довідці'),
                prefixIcon: const Icon(Icons.search_rounded),
                isDense: true,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(24),
                  borderSide: BorderSide(color: hairline(context, 0.2)),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(24),
                  borderSide: BorderSide(color: hairline(context, 0.2)),
                ),
              ),
            ),
          ),
          if (sections.isEmpty)
            Padding(
              padding: const EdgeInsets.all(32),
              child: Text(
                tr('Нічого не знайдено'),
                textAlign: TextAlign.center,
                style: TextStyle(color: scheme.onSurfaceVariant),
              ),
            ),
          for (final (name, topics) in sections) ...[
            _Band(name),
            _Group(
              children: [
                for (final (t, d) in topics)
                  ExpansionTile(
                    key: PageStorageKey('$name/$t/${q.isNotEmpty}'),
                    initiallyExpanded: q.isNotEmpty,
                    shape: const Border(),
                    collapsedShape: const Border(),
                    tilePadding: const EdgeInsets.symmetric(horizontal: 20),
                    childrenPadding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
                    expandedAlignment: Alignment.centerLeft,
                    title: Text(t, style: const TextStyle(fontSize: 15)),
                    children: [Text(d, style: TextStyle(fontSize: 14, height: 1.45, color: scheme.onSurfaceVariant))],
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// What a record is about, for lists outside «Записи» (trash, history).
String txnLabel(AppStore store, Txn t) {
  if (t.type == TxType.transfer) {
    final path = '${store.account(t.accountId)?.name ?? '?'} → ${store.account(t.toAccountId)?.name ?? '?'}';
    return t.note.isNotEmpty ? '${t.note} · $path' : path;
  }
  final cat = store.category(t.categoryId)?.name ?? tr('Без категорії');
  return t.note.isNotEmpty ? '${t.note} · $cat' : cat;
}

/// «Більше → Кошик»: records deleted in the last 30 days; a tap puts one back.
class _TrashPage extends StatelessWidget {
  const _TrashPage();

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final list = store.trash();
    final time = DateFormat('d MMM y, HH:mm', locale);
    return Scaffold(
      appBar: AppBar(title: Text(tr('Кошик'))),
      // Built lazily: after «Скинути лише записи» it can hold thousands.
      body: ListView.builder(
        itemCount: list.length + (list.isEmpty ? 2 : 1),
        itemBuilder: (context, i) {
          if (i == 0) {
            return Column(
              children: [
                _InfoHeader(Icons.delete_outline_rounded, tr('Видалені записи зберігаються тут 30 днів. Торкнись запису, щоб його відновити.')),
                const SizedBox(height: 12),
              ],
            );
          }
          if (list.isEmpty) {
            return Padding(
              padding: const EdgeInsets.all(24),
              child: Text(tr('Кошик порожній.'), textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            );
          }
          // One row of the group, with the same panel and lines as _Group.
          final line = BorderSide(color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.08));
          return DecoratedBox(
            decoration: BoxDecoration(
              color: panelColor(context),
              border: Border(top: line, bottom: i == list.length ? line : BorderSide.none),
            ),
            child: _row(context, store, list[i - 1], time),
          );
        },
      ),
    );
  }

  Widget _row(BuildContext context, AppStore store, Txn t, DateFormat time) {
    final parts = store.deletedWith(t);
    final cur = store.account(t.accountId)?.currency ?? store.baseCurrency;
    final sum = parts.fold(0, (s, x) => s + x.amount);
    final who = t.by.isEmpty ? '' : ' · ${t.by}';
    return _Item(
      null,
      txnLabel(store, t),
      subtitle: '${tr('Видалено {0}', [time.format(t.updatedAt)])}$who',
      trailing: Padding(
        padding: const EdgeInsets.only(left: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              money(sum, cur),
              style: TextStyle(
                fontSize: 15,
                color: switch (t.type) {
                  TxType.expense => AppPalette.of(context).expense,
                  TxType.income => incomeColor(context, store),
                  _ => null,
                },
              ),
            ),
            const SizedBox(height: 3),
            Text(shortDate(t.date), style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant)),
          ],
        ),
      ),
      onTap: store.canWriteTxn(t) ? () => _restore(context, store, t) : null,
    );
  }

  Future<void> _restore(BuildContext context, AppStore store, Txn t) async {
    final ok = await showSheetDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Відновити запис?')),
        content: Text(txnLabel(store, t)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(tr('Скасувати'))),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: Text(tr('Відновити'))),
        ],
      ),
    );
    if (ok != true) return;
    await store.restoreTxn(t);
    if (context.mounted) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(tr('Запис відновлено'))));
    }
  }
}
