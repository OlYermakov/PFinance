import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'edit_transaction.dart' show pickAmount;
import 'export_pf.dart' show exportRecords;
import 'format.dart';
import 'theme.dart';
import 'transactions_page.dart' show DayCard;
import 'widgets.dart';
import '../l10n/l10n.dart';
import 'pwa.dart';

/// Opens the record search (MM: the magnifier at the top left of «Записи»).
Future<void> openSearch(BuildContext context) => Navigator.of(context).push(AppRoute<void>(builder: (_) => const AuroraBackground(child: SearchPage())));

/// Periods the search can be limited to.
enum SearchPeriod { all, month, prevMonth, threeMonths, year, prevYear }

/// Whether [t] matches [query]: note, description, part note, category,
/// accounts. Case does not matter.
bool searchMatches(AppStore store, Txn t, String query) {
  if (query.isEmpty) return true;
  final q = query.toLowerCase();
  return t.note.toLowerCase().contains(q) ||
      t.memo.toLowerCase().contains(q) ||
      t.partNote.toLowerCase().contains(q) ||
      txnTitle(store, t).toLowerCase().contains(q) ||
      (store.account(t.accountId)?.name.toLowerCase().contains(q) ?? false) ||
      (store.account(t.toAccountId)?.name.toLowerCase().contains(q) ?? false);
}

class SearchPage extends StatefulWidget {
  const SearchPage({super.key});

  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  final _text = TextEditingController();
  final _focus = FocusNode();
  bool _filters = false;
  SearchPeriod _period = SearchPeriod.all;
  final Set<String> _accounts = {};
  final Set<String> _categories = {};
  final Set<String> _tags = {};
  int? _min, _max; // in base currency

  @override
  void initState() {
    super.initState();
    _focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  String _periodName(SearchPeriod p) => switch (p) {
    SearchPeriod.all => tr('Все'),
    SearchPeriod.month => tr('Цей місяць'),
    SearchPeriod.prevMonth => tr('Минулий місяць'),
    SearchPeriod.threeMonths => tr('Останні 3 місяці'),
    SearchPeriod.year => tr('Цей рік'),
    SearchPeriod.prevYear => tr('Минулий рік'),
  };

  ({DateTime start, DateTime end})? _range(AppStore store) {
    final m = store.currentPeriod;
    ({DateTime start, DateTime end}) year(int y) => (start: store.periodRange(DateTime(y, 1)).start, end: store.periodRange(DateTime(y, 12)).end);
    return switch (_period) {
      SearchPeriod.all => null,
      SearchPeriod.month => store.periodRange(m),
      SearchPeriod.prevMonth => store.periodRange(DateTime(m.year, m.month - 1)),
      SearchPeriod.threeMonths => (start: store.periodRange(DateTime(m.year, m.month - 2)).start, end: store.periodRange(m).end),
      SearchPeriod.year => year(m.year),
      SearchPeriod.prevYear => year(m.year - 1),
    };
  }

  static final _tagRe = RegExp(r'#([\p{L}\p{N}_-]+)', unicode: true);

  List<Txn> _results(AppStore store) {
    final r = _range(store);
    final q = _text.text.trim();
    // A ticked category also takes its subcategories.
    final cats = <String>{
      for (final id in _categories) ...[id, ...store.subcategoriesOf(id).map((c) => c.id)],
    };
    final list = store.txns.where((t) {
      if (r != null && (t.date.isBefore(r.start) || !t.date.isBefore(r.end))) return false;
      if (_accounts.isNotEmpty && !_accounts.contains(t.accountId) && !_accounts.contains(t.toAccountId)) return false;
      if (cats.isNotEmpty && !cats.contains(t.categoryId)) return false;
      if (_tags.isNotEmpty) {
        final own = {for (final m in _tagRe.allMatches('${t.note} ${t.memo}')) m.group(1)!.toLowerCase()};
        if (!_tags.any(own.contains)) return false;
      }
      if (_min != null || _max != null) {
        final v = store.baseAmount(t);
        if (_min != null && v < _min!) return false;
        if (_max != null && v > _max!) return false;
      }
      return searchMatches(store, t, q);
    }).toList();
    list.sort((a, b) => b.date.compareTo(a.date));
    return list;
  }

  bool get _anyFilter => _period != SearchPeriod.all || _accounts.isNotEmpty || _categories.isNotEmpty || _tags.isNotEmpty || _min != null || _max != null;

  /// Bottom sheet with ticks; returns the new selection or null.
  Future<Set<String>?> _pickMany(String title, List<({String id, String label, bool sub})> items, Set<String> current) {
    final sel = {...current};
    return showModalBottomSheet<Set<String>>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      constraints: const BoxConstraints(maxWidth: 520, maxHeight: 640),
      builder: (context) => StatefulBuilder(
        builder: (context, set) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 8, 4),
              child: Row(
                children: [
                  Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
                  if (sel.isNotEmpty)
                    TextButton(
                      style: TextButton.styleFrom(shape: const StadiumBorder()),
                      onPressed: () => set(sel.clear),
                      child: Text(tr('Очистити')),
                    ),
                ],
              ),
            ),
            Flexible(
              child: ListView(
                shrinkWrap: true,
                children: [
                  for (final it in items)
                    CheckboxListTile(
                      dense: true,
                      contentPadding: EdgeInsets.only(left: it.sub ? 40 : 20, right: 16),
                      title: Text(it.label, style: TextStyle(fontSize: it.sub ? 14 : 15)),
                      value: sel.contains(it.id),
                      onChanged: (on) => set(() => on == true ? sel.add(it.id) : sel.remove(it.id)),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
              child: FilledButton(
                style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(46), shape: const StadiumBorder()),
                onPressed: () => Navigator.pop(context, sel),
                child: Text(tr('Готово')),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final p = AppPalette.of(context);
    final muted = scheme.onSurfaceVariant;
    final line = hairline(context, 0.12);
    final base = store.baseCurrency;
    final results = _results(store);
    final tot = store.totalsBase(results);
    final transfers = results.where((t) => t.type == TxType.transfer).fold(0, (s, t) => s + store.baseAmount(t));

    Widget row(String label, Widget child, {VoidCallback? onTap}) => InkWell(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 46),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: line)),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 96,
              child: Text(label, style: TextStyle(color: muted, fontSize: 14.5)),
            ),
            Expanded(child: child),
          ],
        ),
      ),
    );
    Text value(String v, {bool empty = false}) => Text(
      empty ? tr('Усі') : v,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontSize: 15, color: empty ? muted : null),
    );
    Widget amount(int? v, String hint, ValueChanged<int?> set) => Expanded(
      child: InkWell(
        onTap: () async {
          final r = await pickAmount(context, title: tr('Сума'), back: tr('Пошук'), initial: v ?? 0, currency: base);
          if (r != null && mounted) setState(() => set(r == 0 ? null : r));
        },
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Text(
            v == null ? hint : money(v, base),
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 15, color: v == null ? muted : null),
          ),
        ),
      ),
    );

    final accounts = store.accounts.where((a) => !a.archived || _accounts.contains(a.id)).toList();
    final tags = store.tags().map((t) => t.tag).toList();

    final filters = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        row(
          tr('Періоди'),
          value(_periodName(_period)),
          onTap: () async {
            final v = await chooseOption<SearchPeriod>(context, tr('Періоди'), {for (final s in SearchPeriod.values) s: _periodName(s)}, _period);
            if (v != null && mounted) setState(() => _period = v);
          },
        ),
        row(
          tr('Рахунки'),
          value(accounts.where((a) => _accounts.contains(a.id)).map((a) => a.name).join(', '), empty: _accounts.isEmpty),
          onTap: () async {
            final v = await _pickMany(tr('Рахунки'), [for (final a in accounts) (id: a.id, label: a.name, sub: false)], _accounts);
            if (v != null && mounted) {
              setState(
                () => _accounts
                  ..clear()
                  ..addAll(v),
              );
            }
          },
        ),
        row(
          tr('Категорія'),
          value(_categories.map((id) => store.category(id)?.name ?? '').where((n) => n.isNotEmpty).join(', '), empty: _categories.isEmpty),
          onTap: () async {
            final items = <({String id, String label, bool sub})>[];
            for (final type in [TxType.expense, TxType.income]) {
              for (final c in store.categoriesOf(type)) {
                items.add((id: c.id, label: '${c.emoji.isEmpty ? '' : '${c.emoji} '}${c.name}', sub: false));
                for (final s in store.subcategoriesOf(c.id)) {
                  items.add((id: s.id, label: s.name, sub: true));
                }
              }
            }
            final v = await _pickMany(tr('Категорія'), items, _categories);
            if (v != null && mounted) {
              setState(
                () => _categories
                  ..clear()
                  ..addAll(v),
              );
            }
          },
        ),
        if (tags.isNotEmpty || _tags.isNotEmpty)
          row(
            tr('Тег'),
            value(_tags.map((t) => '#$t').join(' '), empty: _tags.isEmpty),
            onTap: () async {
              final v = await _pickMany(tr('Тег'), [
                for (final t in {...tags, ..._tags}) (id: t, label: '#$t', sub: false),
              ], _tags);
              if (v != null && mounted) {
                setState(
                  () => _tags
                    ..clear()
                    ..addAll(v),
                );
              }
            },
          ),
        row(
          tr('Сума'),
          Row(
            children: [
              amount(_min, tr('Мін.'), (v) => _min = v),
              Text('~', style: TextStyle(color: muted, fontSize: 16)),
              amount(_max, tr('Макс.'), (v) => _max = v),
            ],
          ),
        ),
        if (_anyFilter)
          Align(
            alignment: Alignment.centerRight,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(0, 4, 8, 0),
              child: TextButton(
                style: TextButton.styleFrom(shape: const StadiumBorder()),
                onPressed: () => setState(() {
                  _period = SearchPeriod.all;
                  _accounts.clear();
                  _categories.clear();
                  _tags.clear();
                  _min = _max = null;
                }),
                child: Text(tr('Скинути фільтри')),
              ),
            ),
          ),
      ],
    );

    Widget cell(String label, int v, Color? color) => Expanded(
      child: Column(
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: muted)),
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

    final days = <DateTime, List<Txn>>{};
    for (final t in results) {
      days.putIfAbsent(DateTime(t.date.year, t.date.month, t.date.day), () => []).add(t);
    }
    final entries = days.entries.toList();

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(tooltip: tr('Закрити'), icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
        title: Text(_periodName(_period)),
        centerTitle: true,
        actions: [
          IconButton(
            tooltip: tr('Експорт'),
            icon: const Icon(Icons.ios_share_rounded),
            onPressed: results.isEmpty
                ? null
                : () => exportRecords(
                    context,
                    txns: results,
                    title: [tr('Пошук'), if (_text.text.trim().isNotEmpty) '«${_text.text.trim()}»', _periodName(_period)].join(' · '),
                  ),
          ),
          IconButton(
            tooltip: tr('Фільтри'),
            isSelected: _filters,
            icon: Badge(isLabelVisible: _anyFilter && !_filters, smallSize: 8, backgroundColor: scheme.primary, child: const Icon(Icons.tune_rounded)),
            onPressed: () => setState(() => _filters = !_filters),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 8, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _text,
                    focusNode: _focus,
                    autofocus: autoFocusText,
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      hintText: tr('Нотатка, категорія або рахунок'),
                      prefixIcon: const Icon(Icons.search_rounded),
                      isDense: true,
                      filled: true,
                      fillColor: panelColor(context),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(color: line),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(color: line),
                      ),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                ),
                if (_focus.hasFocus || _text.text.isNotEmpty)
                  TextButton(
                    style: TextButton.styleFrom(shape: const StadiumBorder()),
                    onPressed: () => setState(() {
                      _text.clear();
                      _focus.unfocus();
                    }),
                    child: Text(tr('Скасувати')),
                  )
                else
                  const SizedBox(width: 8),
              ],
            ),
          ),
          AnimatedSize(
            duration: const Duration(milliseconds: 200),
            alignment: Alignment.topCenter,
            child: _filters ? filters : const SizedBox(width: double.infinity),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: GlassCard(
              radius: 22,
              padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 8),
              child: Row(
                children: [
                  cell(tr('Дохід'), tot.income, incomeColor(context, store)),
                  cell(tr('Витрати'), tot.expense, p.expense),
                  cell(tr('Переказ'), transfers, null),
                ],
              ),
            ),
          ),
          Expanded(
            child: entries.isEmpty
                ? ListView(
                    children: [EmptyState(icon: Icons.search_off_rounded, text: tr('Нічого не знайдено'))],
                  )
                : ListView.builder(
                    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                    padding: const EdgeInsets.only(bottom: 40),
                    itemCount: entries.length,
                    itemBuilder: (context, i) => Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                      child: DayCard(day: entries[i].key, txns: entries[i].value),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
