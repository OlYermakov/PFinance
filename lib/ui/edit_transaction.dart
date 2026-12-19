import 'biometrics.dart';
import 'dart:math' as math;
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../data/models.dart';
import '../state/app_store.dart';
import 'accounts_page.dart' show editAccount, groupOf;
import 'format.dart';
import 'more_page.dart' show CategoriesPage, accountsSettingsPage, currencyNames, currencySymbol, editCategory;
import 'theme.dart';
import 'widgets.dart';
import '../l10n/l10n.dart';
import '../data/photos.dart' show photosPerRecord;
import 'photos.dart';
import 'pwa.dart';

/// Opens the full-screen record editor (Money Manager layout: labelled rows on
/// top, a picker panel at the bottom).
Future<void> openTxnEditor(BuildContext context, {Txn? existing, DateTime? date, int? amount, RepeatRule? repeat, String? accountId}) async {
  // Shared accounting with limited rights: an existing record opens to look
  // at; adding one or changing a recurring rule may be not allowed.
  if (existing == null && await denyChange(context, record: repeat == null)) return;
  if (!context.mounted) return;
  await Navigator.of(context).push(
    AppRoute<void>(
      builder: (_) => AuroraBackground(
        child: TxnEditor(existing: existing, date: date, amount: amount, repeat: repeat, accountId: accountId),
      ),
    ),
  );
}

enum _Field { date, time, account, toAccount, category, amount, toAmount, fee, part }

/// One part of a split receipt in the editor.
class _Part {
  _Part({this.id, this.categoryId, this.expr = '', String note = '', this.origAmount, this.origAcc})
    : note = TextEditingController(text: note),
      origExpr = expr;
  final String? id;
  String? categoryId;
  String expr;
  final TextEditingController note;
  final focus = FocusNode();
  // as the record opened: an unchanged foreign amount keeps its value
  final String origExpr;
  final int? origAmount;
  final String? origAcc;
}

class TxnEditor extends StatefulWidget {
  const TxnEditor({super.key, this.existing, this.date, this.amount, this.repeat, this.accountId});
  final Txn? existing;

  /// A new record opened from an account's page starts on that account
  /// (and so in its currency).
  final String? accountId;

  /// Edit a repeating record (MM: tap a row in «Повторювані записи»): the
  /// form shows its template on the next date; saving updates the rule.
  final RepeatRule? repeat;
  final DateTime? date;
  final int? amount; // minor units of the account currency

  @override
  State<TxnEditor> createState() => _TxnEditorState();
}

class _TxnEditorState extends State<TxnEditor> {
  late TxType _type;
  late DateTime _date;
  String? _accountId;
  String? _toAccountId;
  String? _categoryId; // top-level
  String? _subId;
  String? _expanded; // category whose subcategories are open in the panel
  final _expr = <_Field, String>{_Field.amount: '', _Field.toAmount: '', _Field.fee: ''};
  bool _showFee = false;
  final _note = TextEditingController();
  final _memo = TextEditingController();

  /// Photo ids of this record; [_newPhotos] were added here and [_cutPhotos]
  /// taken off — their files go only when that is settled (saved or not).
  List<String> _photos = [];
  final _newPhotos = <String>{};
  final _cutPhotos = <String>{};
  bool _photoCrosses = false; // after a long press on a saved photo
  late final AppStore _store = StoreScope.read(context);
  final _noteFocus = FocusNode();
  final _memoFocus = FocusNode();
  _Field? _panel;
  String? _error;
  int _savedInSeries = 0;
  RepeatEvery? _repeat; // new records only
  String? _amountCur; // MM: the amount may be typed in another currency
  String? _origExpr; // amount as the edited record opened
  List<_Part>? _parts; // a split receipt: its parts (null = one category)
  int? _partIdx; // the part the panel edits
  String? _splitId; // the edited receipt's group

  bool get _isRule => widget.repeat != null;
  bool get _isNew => widget.existing == null && !_isRule;

  @override
  void initState() {
    super.initState();
    final store = StoreScope.read(context);
    final rule = widget.repeat;
    final e = widget.existing ?? rule?.template;
    _type = e?.type ?? TxType.expense;
    final now = DateTime.now();
    _repeat = rule?.every;
    _date = rule != null
        ? _ruleDate(rule)
        : e?.date ?? (widget.date != null ? DateTime(widget.date!.year, widget.date!.month, widget.date!.day, now.hour, now.minute) : now);
    // MM: a new record starts with no account chosen, unless it is opened
    // from an account's own page.
    _accountId = e?.accountId ?? store.account(widget.accountId)?.id;
    _toAccountId = e?.toAccountId;
    final c = store.category(e?.categoryId);
    if (c?.parentId != null) {
      _categoryId = c!.parentId;
      _subId = c.id;
    } else {
      _categoryId = c?.id;
    }
    _note.text = e?.note ?? '';
    _memo.text = e?.memo ?? '';
    _photos = [...?widget.existing?.photos];
    _store; // kept for dispose
    final split = widget.existing?.splitId == null ? const <Txn>[] : store.splitParts(widget.existing!.splitId!);
    if (split.length > 1) {
      _splitId = widget.existing!.splitId;
      final cur = store.account(e!.accountId)?.currency ?? store.baseCurrency;
      final typed = split.first.enteredCur;
      final foreign = typed != null && typed != cur && split.every((t) => t.enteredCur == typed && t.enteredAmount != null);
      final pc = foreign ? typed : cur;
      if (foreign) _amountCur = typed;
      _parts = [
        for (final t in split)
          _Part(
            id: t.id,
            categoryId: t.categoryId,
            expr: _input(foreign ? t.enteredAmount! : t.amount, pc),
            note: t.partNote,
            origAmount: t.amount,
            origAcc: t.accountId,
          ),
      ];
      _expr[_Field.amount] = _input(split.fold(0, (s, t) => s + (foreign ? t.enteredAmount! : t.amount)), pc);
      _origExpr = null;
    } else if (e != null) {
      final cur = store.account(e.accountId)?.currency ?? store.baseCurrency;
      if (e.enteredAmount != null && e.enteredCur != null && e.enteredCur != cur) {
        // reopen in the currency it was typed in
        _amountCur = e.enteredCur;
        _expr[_Field.amount] = _input(e.enteredAmount!, e.enteredCur!);
      } else {
        _expr[_Field.amount] = _input(e.amount, cur);
      }
      _origExpr = _expr[_Field.amount];
      if (e.toAmount != null) {
        _expr[_Field.toAmount] = _input(e.toAmount!, store.account(e.toAccountId)?.currency ?? cur);
      }
    } else {
      if (widget.amount != null) {
        _expr[_Field.amount] = _input(widget.amount!, store.account(_accountId)?.currency ?? store.baseCurrency);
      }
      // Like Money Manager: a new record starts with the account grid open
      // (or the amount, when the amount comes first).
      _panel = store.prefs.amountFirst
          ? _Field.amount
          : _accountId != null
          ? _Field.category
          : _Field.account;
    }
    // Typing a note or description: only the keyboard, no picker panel.
    for (final f in [_noteFocus, _memoFocus]) {
      f.addListener(() {
        setState(() {
          if (f.hasFocus) _panel = null;
        });
      });
    }
  }

  /// The date a repeat shows: its next occurrence (or its start).
  static DateTime _ruleDate(RepeatRule r) {
    final last = r.lastDone;
    if (last == null) return r.start;
    for (final d in r.occurrences) {
      if (d.isAfter(last)) return d;
    }
    return r.start;
  }

  @override
  void dispose() {
    // Photos added to a record that was not saved are not kept.
    for (final id in _newPhotos) {
      forgetPhoto(id);
      _store.dropPhoto(id);
    }
    _note.dispose();
    _memo.dispose();
    for (final p in _parts ?? const <_Part>[]) {
      p.note.dispose();
      p.focus.dispose();
    }
    _noteFocus.dispose();
    _memoFocus.dispose();
    _scroll.dispose();
    _hourWheel.dispose();
    _minuteWheel.dispose();
    super.dispose();
  }

  static String _input(int minor, String cur) => minorToInput(minor, cur).replaceAll('.', ',');

  final _rateAsked = <String>{};

  // MM: the form moves with what is being entered. A picker (date, account,
  // category) shows the form from the top; the amount pad and the keyboard
  // show the active field with «Зберегти / Далі» right above them.
  final _scroll = ScrollController();
  String? _lastMode;

  void _autoScroll() {
    final text = _noteFocus.hasFocus || _memoFocus.hasFocus;
    final mode = text ? 'text' : _panel?.name;
    if (mode == _lastMode) return;
    _lastMode = mode;
    final toEnd = text || _panel == _Field.amount || _panel == _Field.toAmount || _panel == _Field.fee || _panel == _Field.part;
    if (!toEnd && mode == null) return; // panel closed: leave the form where it is
    Future<void> go() async {
      if (!mounted || !_scroll.hasClients || _lastMode != mode) return;
      final target = toEnd ? _scroll.position.maxScrollExtent : 0.0;
      if ((_scroll.offset - target).abs() > 1) {
        await _scroll.animateTo(target, duration: const Duration(milliseconds: 220), curve: Curves.easeOutCubic);
      }
    }

    // after the panel has slid in / the keyboard has opened
    Future.delayed(const Duration(milliseconds: 300), go);
    if (text) Future.delayed(const Duration(milliseconds: 700), go);
  }

  static double _pow(int d) {
    var m = 1.0;
    for (var i = 0; i < d; i++) {
      m *= 10;
    }
    return m;
  }

  int? _minor(_Field f, String currency) => _minorOf(_expr[f]!, currency);

  static int? _minorOf(String expr, String currency) {
    final v = evalExpression(expr);
    if (v == null || v < 0) return null;
    var m = 1;
    for (var i = 0; i < decimalsOf(currency); i++) {
      m *= 10;
    }
    return (v * m).round();
  }

  /// MM: the amount is shown with its currency in front («€ 85,00»), in every
  /// currency alike. An empty field shows nothing.
  static String _withCur(String e, String currency) {
    if (e.isEmpty || currency.isEmpty) return e;
    final sym = currencySymbol(currency);
    return currencyFront || sym != currency ? '$sym $e' : '$e $currency';
  }

  void _open(_Field? f) {
    FocusScope.of(context).unfocus();
    setState(() {
      _panel = _panel == f && _partIdx == null ? null : f;
      _partIdx = null;
    });
  }

  // ---- split receipt -----------------------------------------------------------

  /// The currency the parts are typed in (that of the total).
  String _partCur(AppStore store) => _amountCur ?? store.account(_accountId)?.currency ?? store.baseCurrency;

  /// What is left of the total to give to the parts (in [_partCur]).
  int _remainder(AppStore store) {
    final cur = _partCur(store);
    final total = _minorOf(_expr[_Field.amount]!, cur) ?? 0;
    return total - _parts!.fold<int>(0, (s, p) => s + (_minorOf(p.expr, cur) ?? 0));
  }

  void _openPart(int i, _Field f) {
    FocusScope.of(context).unfocus();
    setState(() {
      _partIdx = i;
      _panel = f;
      _expanded = null;
    });
  }

  void _toggleSplit() {
    FocusScope.of(context).unfocus();
    setState(() {
      _error = null;
      if (_parts == null) {
        _expanded = null;
        _parts = [_Part(categoryId: _subId ?? _categoryId), _Part()];
        _partIdx = _categoryId == null ? 0 : 1;
        _panel = _Field.category;
      } else {
        _unsplit(_parts!.where((p) => p.categoryId != null).firstOrNull);
      }
    });
  }

  /// Back to one category: [keep]'s.
  void _unsplit(_Part? keep) {
    final c = StoreScope.read(context).category(keep?.categoryId);
    _categoryId = c?.parentId ?? c?.id;
    _subId = c?.parentId != null ? c!.id : null;
    final old = _parts;
    if (old != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        for (final p in old) {
          p.note.dispose();
          p.focus.dispose();
        }
      });
    }
    _parts = null;
    _partIdx = null;
    _expanded = null;
    if (_panel == _Field.part || _panel == _Field.category) _panel = null;
  }

  void _removePart(int i) => setState(() {
    final p = _parts!.removeAt(i);
    if (_parts!.length < 2) {
      _unsplit(_parts!.firstOrNull);
    } else if (_partIdx != null) {
      _panel = null;
      _partIdx = null;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      p.note.dispose();
      p.focus.dispose();
    });
  });

  void _addPart() {
    setState(() => _parts!.add(_Part()));
    _openPart(_parts!.length - 1, _Field.category);
  }

  /// MM-like shortcut: tapping the remainder gives it to the last part.
  void _giveRemainder(AppStore store) {
    final r = _remainder(store);
    final cur = _partCur(store);
    final last = _parts!.last;
    final v = (_minorOf(last.expr, cur) ?? 0) + r;
    if (r == 0 || v <= 0) return;
    setState(() => last.expr = _input(v, cur));
  }

  /// A category picked in the panel: for the record or for a part.
  void _choose(String top, String? sub) {
    final i = _partIdx;
    if (_parts != null && i != null && i < _parts!.length) {
      final part = _parts![i];
      setState(() {
        part.categoryId = sub ?? top;
        _expanded = null;
        _panel = part.expr.isEmpty ? _Field.part : null;
        if (_panel == null) _partIdx = null;
      });
      return;
    }
    setState(() {
      _categoryId = top;
      _subId = sub;
    });
    _advance(_Field.category);
  }

  /// The category shown as chosen in the panel (top level, subcategory).
  (String?, String?) _selected() {
    final i = _partIdx;
    if (_parts == null || i == null || i >= _parts!.length) return (_categoryId, _subId);
    final c = StoreScope.read(context).category(_parts![i].categoryId);
    return (c?.parentId ?? c?.id, c?.parentId != null ? c!.id : null);
  }

  /// Moves to the next empty field after a choice, as Money Manager does.
  void _advance(_Field from) {
    final store = StoreScope.read(context);
    setState(() {
      _error = null;
      if (from == _Field.amount && store.prefs.amountFirst && _accountId == null) {
        _panel = _Field.account;
      } else if (from == _Field.account && _type == TxType.transfer && _toAccountId == null) {
        _panel = _Field.toAccount;
      } else if (from == _Field.account && _type != TxType.transfer && _parts == null && _categoryId == null) {
        _panel = _Field.category;
      } else if ((from == _Field.category || from == _Field.toAccount || from == _Field.account) && _expr[_Field.amount]!.isEmpty) {
        _panel = _Field.amount;
      } else if (from == _Field.amount && _crossCurrency(store) && _expr[_Field.toAmount]!.isEmpty) {
        _panel = _Field.toAmount;
      } else {
        _panel = null;
      }
    });
    // MM: after the amount the note takes over, with the keyboard.
    // (Not on iPhone/iPad: there a tap on the note opens the keyboard.)
    if (autoFocusText && _panel == null && (from == _Field.amount || from == _Field.toAmount || from == _Field.fee) && _note.text.isEmpty) {
      _noteFocus.requestFocus();
    }
  }

  /// "Далі" (MM): go to the next field of the form, in its order.
  void _next() {
    final store = StoreScope.read(context);
    final first = store.prefs.amountFirst;
    final order = <_Field?>[
      if (first) _Field.amount,
      _Field.account,
      if (_type == TxType.transfer) _Field.toAccount,
      if (_type != TxType.transfer && _parts == null) _Field.category,
      if (!first) _Field.amount,
      if (_crossCurrency(store)) _Field.toAmount,
      if (_type == TxType.transfer && _showFee) _Field.fee,
      null, // the note
    ];
    final current = _noteFocus.hasFocus ? null : _panel;
    final i = _noteFocus.hasFocus ? order.length - 1 : (current == null ? -1 : order.indexOf(current));
    if (i == order.length - 1) {
      FocusScope.of(context).unfocus(); // past the note: just close the keyboard
      return;
    }
    final f = order[i + 1];
    if (f == null) {
      setState(() => _panel = null);
      if (autoFocusText) _noteFocus.requestFocus();
    } else {
      FocusScope.of(context).unfocus();
      setState(() => _panel = f);
    }
  }

  /// The amount in [accCur] minor units; typed in another currency it is
  /// converted with the rates from the settings.
  int? _amountIn(AppStore store, String accCur) {
    final from = _amountCur;
    if (from == null || from == accCur) return _minor(_Field.amount, accCur);
    // an edited record whose typed amount did not change keeps its value
    final e = widget.existing;
    if (e != null && e.enteredCur == from && _expr[_Field.amount] == _origExpr && store.account(e.accountId)?.currency == accCur) return e.amount;
    return _convertExpr(store, _expr[_Field.amount]!, from, accCur);
  }

  /// [expr] typed in [from] as [accCur] minor units, at the settings' rates.
  int? _convertExpr(AppStore store, String expr, String from, String accCur) {
    final v = evalExpression(expr);
    if (v == null || v < 0) return null;
    double rate(String c) => c == store.baseCurrency ? 1 : (store.prefs.rates[c] ?? 0);
    if (rate(from) == 0 || rate(accCur) == 0) return null;
    final inAcc = v * rate(from) / rate(accCur);
    var m = 1;
    for (var i = 0; i < decimalsOf(accCur); i++) {
      m *= 10;
    }
    return (inAcc * m).round();
  }

  bool _crossCurrency(AppStore store) {
    final a = store.account(_accountId), b = store.account(_toAccountId);
    return _type == TxType.transfer && a != null && b != null && a.currency != b.currency;
  }

  Future<void> _save({bool keepOpen = false, bool copy = false}) async {
    final store = StoreScope.read(context);
    final acc = store.account(_accountId);
    if (acc == null) return setState(() => _error = tr('Обери рахунок'));
    if (_parts != null && _type != TxType.transfer) return _saveSplit(store, acc, copy: copy);
    if (_type != TxType.transfer && _categoryId == null) {
      return setState(() => _error = tr('Обери категорію'));
    }
    final amount = _amountIn(store, acc.currency);
    if (amount == null || amount == 0) {
      return setState(() => _error = tr('Введи суму'));
    }
    int? toAmount;
    int? fee;
    if (_type == TxType.transfer) {
      final to = store.account(_toAccountId);
      if (to == null || to.id == acc.id) {
        return setState(() => _error = tr('Обери рахунок, куди переказ'));
      }
      if (to.currency != acc.currency) {
        toAmount = _minor(_Field.toAmount, to.currency);
        if (toAmount == null || toAmount == 0) {
          return setState(() => _error = tr('Введи суму зарахування в {0}', [to.currency]));
        }
      }
      if (_showFee) fee = _minor(_Field.fee, acc.currency);
    }
    final draft = Txn(
      id: keepOpen || copy ? null : widget.existing?.id,
      type: _type,
      amount: amount,
      accountId: acc.id,
      toAccountId: _type == TxType.transfer ? _toAccountId : null,
      toAmount: toAmount,
      categoryId: _type == TxType.transfer ? null : (_subId ?? _categoryId),
      date: copy && store.prefs.copyToToday ? DateTime.now() : _date,
      note: _note.text.trim(),
      memo: _memo.text.trim(),
      photos: copy ? const [] : _photos,
      enteredAmount: _amountCur != null && _amountCur != acc.currency ? _minor(_Field.amount, _amountCur!) : null,
      enteredCur: _amountCur != null && _amountCur != acc.currency ? _amountCur : null,
    );
    // Keep the value at the rate of the record's day, even when edited later.
    final dayRate = acc.currency == store.baseCurrency ? null : store.dayRate(draft.date, acc.currency);
    final txn = dayRate == null ? draft : draft.withBase(store.convertAt(amount, acc.currency, dayRate), store.baseCurrency);
    final messenger = ScaffoldMessenger.of(context);
    final rule = widget.repeat;
    if (rule != null && !copy) {
      if (_repeat == null) {
        await store.deleteRepeat(rule);
      } else {
        final moved = _date != _ruleDate(rule);
        await store.saveRepeat(
          rule.copyWith(
            template: txn,
            every: _repeat,
            // A new date (or period) restarts the series from that date.
            start: moved || _repeat != rule.every ? _date : null,
            lastDone: moved || _repeat != rule.every ? _date.subtract(const Duration(minutes: 1)) : null,
          ),
        );
      }
      if (mounted) Navigator.pop(context);
      return;
    }
    await store.saveTxn(txn);
    if (!copy) await _settlePhotos(store);
    if (fee != null && fee > 0) {
      // A transfer fee is an expense on the sending account.
      await store.saveTxn(
        Txn(type: TxType.expense, amount: fee, accountId: acc.id, categoryId: _feeCategory(store)?.id, date: txn.date, note: tr('Комісія за переказ')),
      );
    }
    if (_repeat != null && _isNew && !copy) {
      // This record is the first occurrence; the rule makes the next ones.
      await store.saveRepeat(RepeatRule(template: txn, every: _repeat!, start: txn.date, lastDone: txn.date));
      _repeat = null;
    }
    doneFeedback();
    if (!mounted) return;
    if (copy) {
      Navigator.pop(context);
      messenger.showSnackBar(SnackBar(content: Text(tr('Скопійовано на {0}', [shortDate(txn.date)]))));
      return;
    }
    if (keepOpen) {
      // Save and start the next record: it keeps date, account and type.
      setState(() {
        _savedInSeries++;
        _expr.updateAll((_, _) => '');
        _showFee = false;
        _note.clear();
        _memo.clear();
        _photos = [];
        _subId = null;
        _categoryId = null;
        _expanded = null;
        _error = null;
        _panel = _type == TxType.transfer ? _Field.amount : _Field.category;
      });
    } else {
      Navigator.pop(context);
    }
  }

  Future<void> _saveSplit(AppStore store, Account acc, {bool copy = false}) async {
    final parts = _parts!;
    final cur = _partCur(store);
    if (parts.any((p) => p.categoryId == null)) return setState(() => _error = tr('Обери категорію для кожної частини'));
    if (parts.any((p) => (_minorOf(p.expr, cur) ?? 0) <= 0)) return setState(() => _error = tr('Введи суму кожної частини'));
    if ((_minorOf(_expr[_Field.amount]!, cur) ?? 0) <= 0) return setState(() => _error = tr('Введи суму'));
    if (_remainder(store) != 0) return setState(() => _error = tr('Розподіли всю суму чека'));
    final foreign = cur != acc.currency;
    final splitId = copy ? newId() : (_splitId ?? newId());
    final date = copy && store.prefs.copyToToday ? DateTime.now() : _date;
    final txns = <Txn>[];
    for (final p in parts) {
      final typed = _minorOf(p.expr, cur)!;
      final int? amount = !foreign
          ? typed
          : (p.origAmount != null && p.expr == p.origExpr && p.origAcc == acc.id ? p.origAmount : _convertExpr(store, p.expr, cur, acc.currency));
      if (amount == null || amount == 0) return setState(() => _error = tr('Введи суму'));
      final draft = Txn(
        id: copy ? null : p.id,
        type: _type,
        amount: amount,
        accountId: acc.id,
        categoryId: p.categoryId,
        date: date,
        note: _note.text.trim(),
        memo: _memo.text.trim(),
        photos: copy ? const [] : _photos,
        partNote: p.note.text.trim(),
        splitId: splitId,
        enteredAmount: foreign ? typed : null,
        enteredCur: foreign ? cur : null,
      );
      final dayRate = acc.currency == store.baseCurrency ? null : store.dayRate(draft.date, acc.currency);
      txns.add(dayRate == null ? draft : draft.withBase(store.convertAt(amount, acc.currency, dayRate), store.baseCurrency));
    }
    final messenger = ScaffoldMessenger.of(context);
    await store.saveSplit(txns, oldSplitId: copy ? null : _splitId);
    if (!copy) await _settlePhotos(store);
    doneFeedback();
    if (!mounted) return;
    Navigator.pop(context);
    if (copy) messenger.showSnackBar(SnackBar(content: Text(tr('Скопійовано на {0}', [shortDate(date)]))));
  }

  /// After a save: the photos taken off lose their files, the added ones stay.
  Future<void> _settlePhotos(AppStore store) async {
    for (final id in _cutPhotos) {
      forgetPhoto(id);
      await store.dropPhoto(id);
    }
    _cutPhotos.clear();
    _newPhotos.clear();
  }

  Future<void> _addPhoto() async {
    final store = StoreScope.read(context);
    final messenger = ScaffoldMessenger.of(context);
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() => _panel = null);
    if (_photos.where(store.hasPhoto).length >= photosPerRecord) {
      messenger.showSnackBar(SnackBar(content: Text(tr('До запису можна додати не більше {0} фото', [photosPerRecord]))));
      return;
    }
    try {
      final bytes = await pickPhoto(context);
      if (bytes == null || !mounted) return;
      final id = await store.addPhoto(bytes);
      if (!mounted) return await store.dropPhoto(id);
      setState(() {
        _photos = [..._photos, id];
        _newPhotos.add(id);
      });
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося додати фото: {0}', [e]))));
    }
  }

  void _removePhoto(String id) => setState(() {
    _photos = [..._photos]..remove(id);
    _cutPhotos.add(id);
  });

  Category? _feeCategory(AppStore store) {
    final cats = store.categoriesOf(TxType.expense);
    return cats.where((c) => c.name.toLowerCase().contains(tr('коміс'))).firstOrNull ?? cats.where((c) => c.name == tr('Інше')).firstOrNull ?? cats.lastOrNull;
  }

  /// MM: the date is picked on a month calendar in the bottom panel.
  void _pickDate() {
    _calMonth = DateTime(_date.year, _date.month);
    _open(_Field.date);
  }

  DateTime _calMonth = DateTime(DateTime.now().year, DateTime.now().month);

  void _setDay(DateTime d) {
    setState(() {
      _date = DateTime(d.year, d.month, d.day, _date.hour, _date.minute);
      _calMonth = DateTime(d.year, d.month);
      _panel = _isNew && _accountId == null ? _Field.account : null;
    });
  }

  Widget _calendar(AppStore store, ColorScheme scheme) {
    final ws = store.prefs.weekStart;
    final first = _calMonth;
    final lead = (first.weekday - ws) % 7;
    final start = DateTime(first.year, first.month, 1 - lead);
    final daysIn = DateTime(first.year, first.month + 1, 0).day;
    final weeks = ((lead + daysIn) / 7).ceil();
    final names = weekdayNames(ws);
    Color? dayColor(DateTime d) => weekendColor(context, d.weekday);
    final line = hairline(context, 0.07);
    return Column(
      children: [
        SizedBox(
          height: 44,
          child: Row(
            children: [
              IconButton(icon: const Icon(Icons.chevron_left_rounded), onPressed: () => setState(() => _calMonth = DateTime(first.year, first.month - 1))),
              Expanded(
                child: Text(monthTitle(first), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16)),
              ),
              IconButton(icon: const Icon(Icons.chevron_right_rounded), onPressed: () => setState(() => _calMonth = DateTime(first.year, first.month + 1))),
            ],
          ),
        ),
        Container(
          height: 24,
          color: Colors.black.withValues(alpha: 0.18),
          child: Row(
            children: [
              for (final (i, n) in names.indexed)
                Expanded(
                  child: Center(
                    child: Text(n, style: TextStyle(fontSize: 12, color: weekendColor(context, (ws - 1 + i) % 7 + 1) ?? scheme.onSurfaceVariant)),
                  ),
                ),
            ],
          ),
        ),
        for (var w = 0; w < weeks; w++)
          Row(
            children: [
              for (var i = 0; i < 7; i++)
                Builder(
                  builder: (context) {
                    final d = DateTime(start.year, start.month, start.day + w * 7 + i);
                    final inMonth = d.month == first.month;
                    final sel = d.year == _date.year && d.month == _date.month && d.day == _date.day;
                    return Expanded(
                      child: InkWell(
                        onTap: () => _setDay(d),
                        child: Container(
                          height: 48,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: sel
                                ? scheme.onSurface
                                : (inMonth ? null : Colors.black.withValues(alpha: Theme.of(context).brightness == Brightness.dark ? 0.18 : 0.05)),
                            border: Border(
                              right: BorderSide(color: line),
                              bottom: BorderSide(color: line),
                            ),
                          ),
                          child: Text(
                            '${d.day}',
                            style: TextStyle(
                              fontSize: 17,
                              color: sel
                                  ? scheme.surface
                                  : !inMonth
                                  ? scheme.onSurfaceVariant.withValues(alpha: 0.6)
                                  : dayColor(d),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
            ],
          ),
      ],
    );
  }

  /// MM: the time is picked in the bottom panel, on hour and minute wheels.
  void _pickTime() {
    _hourWheel.dispose();
    _minuteWheel.dispose();
    _hourWheel = FixedExtentScrollController(initialItem: _date.hour);
    _minuteWheel = FixedExtentScrollController(initialItem: _date.minute);
    _open(_Field.time);
  }

  var _hourWheel = FixedExtentScrollController();
  var _minuteWheel = FixedExtentScrollController();
  var _wheelsJumping = false;

  void _setTime({int? hour, int? minute}) => setState(() => _date = DateTime(_date.year, _date.month, _date.day, hour ?? _date.hour, minute ?? _date.minute));

  Widget _timeWheels(ColorScheme scheme, Color accent) {
    Widget wheel(FixedExtentScrollController c, int count, ValueChanged<int> onPick) => SizedBox(
      width: 90,
      child: ListWheelScrollView.useDelegate(
        controller: c,
        itemExtent: 42,
        diameterRatio: 1.6,
        perspective: 0.004,
        physics: const FixedExtentScrollPhysics(),
        // iOS ticks under the finger at every hour or minute it passes.
        onSelectedItemChanged: (i) {
          if (!_wheelsJumping) tapFeedback();
          onPick(i);
        },
        childDelegate: ListWheelChildBuilderDelegate(
          childCount: count,
          builder: (context, i) => Center(
            child: Text(i.toString().padLeft(2, '0'), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w500)),
          ),
        ),
      ),
    );
    return SizedBox(
      height: 210,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // the band of the chosen time
          Container(
            height: 42,
            margin: const EdgeInsets.symmetric(horizontal: 24),
            decoration: BoxDecoration(color: accent.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(999)),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              wheel(_hourWheel, 24, (h) => _setTime(hour: h)),
              Text(':', style: TextStyle(fontSize: 24, color: scheme.onSurfaceVariant)),
              wheel(_minuteWheel, 60, (m) => _setTime(minute: m)),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _addTag() async {
    _open(null);
    final store = StoreScope.read(context);
    final ctrl = TextEditingController();
    final existing = store.tags().map((t) => t.tag).toList();
    final tag = await showSheetDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Тег')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: ctrl,
              autofocus: autoFocusText,
              decoration: const InputDecoration(prefixText: '#'),
              onSubmitted: (v) => Navigator.pop(context, v),
            ),
            if (existing.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [for (final t in existing.take(12)) ActionChip(label: Text('#$t'), onPressed: () => Navigator.pop(context, t))],
              ),
            ],
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати'))),
          FilledButton(onPressed: () => Navigator.pop(context, ctrl.text), child: Text(tr('Додати'))),
        ],
      ),
    );
    final clean = tag?.trim().replaceAll('#', '').replaceAll(RegExp(r'\s+'), '_');
    if (clean == null || clean.isEmpty) return;
    if (_tagsOf(_note.text).contains(clean.toLowerCase())) return;
    setState(() => _note.text = '${_note.text.trim()} #$clean'.trim());
  }

  static final _tagRe = RegExp(r'#([\p{L}\p{N}_-]+)', unicode: true);
  static List<String> _tagsOf(String note) => [for (final m in _tagRe.allMatches(note)) m.group(1)!.toLowerCase()];

  void _removeTag(String tag) => setState(() {
    _note.text = _note.text.replaceAll(RegExp('\\s*#${RegExp.escape(tag)}(?![\\p{L}\\p{N}_-])', unicode: true, caseSensitive: false), '').trim();
  });

  Future<void> _templates() async {
    _open(null);
    final store = StoreScope.read(context);
    final picked = await showModalBottomSheet<Txn>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, setSheet) {
          final list = StoreScope.of(context).templates.where((t) => t.type == _type).toList();
          return Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(tr('Шаблони'), style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 4),
                Text(tr('Часті записи одним дотиком: оренда, кава, проїзд.'), style: Theme.of(context).textTheme.bodySmall),
                const SizedBox(height: 12),
                for (final t in list)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Text(store.category(t.categoryId)?.emoji ?? (t.type == TxType.transfer ? '🔁' : '⭐'), style: const TextStyle(fontSize: 22)),
                    title: Text(t.note.isNotEmpty ? t.note : txnTitle(store, t)),
                    subtitle: Text('${txnTitle(store, t)} · ${store.account(t.accountId)?.name ?? ''}'),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (t.amount > 0) Text(money(t.amount, store.currencyOf(t)), style: const TextStyle(fontWeight: FontWeight.w700)),
                        IconButton(
                          tooltip: tr('Видалити шаблон'),
                          icon: const Icon(Icons.close_rounded, size: 18),
                          onPressed: () async {
                            await store.deleteTemplate(t);
                            setSheet(() {});
                          },
                        ),
                      ],
                    ),
                    onTap: () => Navigator.pop(context, t),
                  ),
                if (list.isEmpty) Padding(padding: EdgeInsets.symmetric(vertical: 12), child: Text(tr('Шаблонів ще немає.'))),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  icon: const Icon(Icons.star_outline_rounded),
                  label: Text(tr('Зберегти поточний запис як шаблон')),
                  onPressed: () async {
                    final acc = store.account(_accountId);
                    await store.saveTemplate(
                      Txn(
                        type: _type,
                        amount: acc == null ? 0 : (_amountIn(store, acc.currency) ?? 0),
                        accountId: _accountId ?? '',
                        toAccountId: _type == TxType.transfer ? _toAccountId : null,
                        categoryId: _type == TxType.transfer ? null : (_subId ?? _categoryId),
                        date: _date,
                        note: _note.text.trim(),
                        memo: _memo.text.trim(),
                      ),
                    );
                    setSheet(() {});
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
    if (picked == null || !mounted) return;
    setState(() {
      _type = picked.type;
      if (store.account(picked.accountId) != null) {
        _accountId = picked.accountId;
      }
      _toAccountId = picked.toAccountId;
      final c = store.category(picked.categoryId);
      _categoryId = c?.parentId ?? c?.id;
      _subId = c?.parentId != null ? c!.id : null;
      if (picked.amount > 0) {
        _expr[_Field.amount] = _input(picked.amount, store.currencyOf(picked));
      }
      _note.text = picked.note;
      _panel = picked.amount > 0 ? null : _Field.amount;
    });
  }

  // ---- UI --------------------------------------------------------------------------

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = AppPalette.of(context);
    final scheme = Theme.of(context).colorScheme;
    final acc = store.account(_accountId);
    final to = store.account(_toAccountId);
    final cross = _crossCurrency(store);
    final accent = switch (_type) {
      TxType.expense => p.expense,
      TxType.income => incomeColor(context, store),
      TxType.transfer => scheme.onSurface,
    };
    final title = switch (_type) {
      TxType.expense => tr('Витрата'),
      TxType.income => tr('Дохід'),
      TxType.transfer => tr('Переказ'),
    };
    final cat = store.category(_subId ?? _categoryId);
    final top = store.category(_categoryId);
    final tags = _tagsOf(_note.text);
    final cur = acc?.currency ?? store.baseCurrency;

    Widget amountText(_Field f, String currency) {
      final e = _expr[f]!;
      final v = evalExpression(e);
      final hasOp = RegExp(r'[+−×÷]').hasMatch(e);
      // MM: a foreign amount also shows its value in the main currency and
      // the exchange rate under it, always at the rate of the record's day.
      final base = store.baseCurrency;
      int? inBase;
      double? rate;
      var rateToday = false;
      if (f == _Field.amount && currency.isNotEmpty && currency != base && v != null && v > 0) {
        rate = store.dayRate(_date, currency);
        if (rate == null) {
          if (_rateAsked.add('${_date.year}-${_date.month}-${_date.day}')) store.loadDayRates(_date);
          final one = store.convertNow(_pow(decimalsOf(currency)).round(), currency, base);
          if (one != null) {
            rate = one / _pow(decimalsOf(base));
            rateToday = true;
          }
        }
        if (rate != null) inBase = store.convertAt(_minor(f, currency)!, currency, rate);
      }
      if (inBase != null) {
        final muted = TextStyle(color: scheme.onSurfaceVariant);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    _withCur(e, currency),
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500, color: accent),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                if (hasOp) Text('= ${CalcPad.fmt(v!)}  ', style: muted),
                Text(money(inBase, base), style: muted.copyWith(fontSize: 14)),
              ],
            ),
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text(
                tr('Курс обміну: {0}{1}', [rate!.toStringAsFixed(rate < 1 ? 4 : 2).replaceAll('.', ','), rateToday ? tr(' (поточний)') : '']),
                textAlign: TextAlign.right,
                style: muted.copyWith(fontSize: 12),
              ),
            ),
          ],
        );
      }
      return Row(
        children: [
          Expanded(
            child: Text(
              _withCur(e, currency),
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500, color: accent),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (hasOp && v != null) Text('= ${CalcPad.fmt(v)}', style: TextStyle(color: scheme.onSurfaceVariant)),
        ],
      );
    }

    // A record this member may not change opens only to look at.
    final locked = (widget.existing != null && !store.canWriteTxn(widget.existing!)) || (_isRule && !store.canEditSetup);
    if (locked) _panel = null;
    _autoScroll();
    final form = ListView(
      controller: _scroll,
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
      children: [
        _TypeTabs(
          value: _type,
          colors: {TxType.income: incomeColor(context, store), TxType.expense: p.expense, TxType.transfer: const Color(0xFF8E8E93)},
          onChanged: (t) => setState(() {
            if (_type != t) {
              _categoryId = null;
              _subId = null;
              _expanded = null;
              _partIdx = null;
              for (final p in _parts ?? const <_Part>[]) {
                p.categoryId = null;
              }
              if (t == TxType.transfer) _parts = null;
            }
            _type = t;
            _error = null;
            _panel = _accountId == null
                ? _Field.account
                : t == TxType.transfer
                ? (_toAccountId == null ? _Field.toAccount : _Field.amount)
                : _Field.category;
          }),
        ),
        const SizedBox(height: 8),
        _FormRow(
          label: tr('Дата'),
          accent: accent,
          active: _panel == _Field.date || _panel == _Field.time,
          onTap: _pickDate,
          trailing: _parts != null
              ? null
              : _isNew || _isRule
              ? _repeatButton(scheme)
              : switch (widget.existing == null ? null : store.repeatOf(widget.existing!)) {
                  final r? => TextButton(
                    style: TextButton.styleFrom(foregroundColor: accent, padding: const EdgeInsets.symmetric(horizontal: 6)),
                    onPressed: () => openTxnEditor(context, repeat: r),
                    child: Text(repeatLabel(r.every), style: const TextStyle(fontSize: 14)),
                  ),
                  null => null,
                },
          child: Row(
            children: [
              InkWell(
                onTap: _pickDate,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Text(_dateLabel(_date), style: _valueStyle),
                ),
              ),
              if (store.prefs.timeMode != 0) ...[
                const SizedBox(width: 14),
                InkWell(
                  onTap: _pickTime,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Text(TimeOfDay.fromDateTime(_date).format(context), style: _valueStyle),
                  ),
                ),
              ],
            ],
          ),
        ),
        ...(() {
          final accRow = _FormRow(
            label: _type == TxType.transfer ? tr('Звідки') : tr('Рахунок'),
            accent: accent,
            active: _panel == _Field.account,
            onTap: () => _open(_Field.account),
            trailing: _type == TxType.transfer
                ? IconButton(
                    tooltip: tr('Поміняти місцями'),
                    icon: const Icon(Icons.swap_vert_rounded),
                    onPressed: () => setState(() {
                      final a = _accountId;
                      _accountId = _toAccountId ?? _accountId;
                      _toAccountId = a;
                    }),
                  )
                : null,
            child: Text(acc?.name ?? '', style: _valueStyle),
          );
          final Widget catRow = _type == TxType.transfer
              ? _FormRow(
                  label: tr('Куди'),
                  accent: accent,
                  active: _panel == _Field.toAccount,
                  onTap: () => _open(_Field.toAccount),
                  child: Text(to?.name ?? '', style: _valueStyle),
                )
              : _FormRow(
                  label: tr('Категорія'),
                  accent: accent,
                  active: _panel == _Field.category && _partIdx == null,
                  onTap: _parts == null ? () => _open(_Field.category) : null,
                  trailing: _isRule || _repeat != null ? null : _splitPill(scheme),
                  child: Text(
                    _parts != null
                        ? _parts!.map((p) => store.topCategory(p.categoryId)?.name).nonNulls.toSet().join(' + ')
                        : cat == null
                        ? ''
                        : (cat.parentId != null ? '${top?.name ?? ''} / ${cat.name}' : cat.name),
                    style: _valueStyle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                );
          final Widget amountRow = _FormRow(
            label: tr('Сума'),
            accent: accent,
            active: _panel == _Field.amount,
            onTap: () => _open(_Field.amount),
            trailing: _type == TxType.transfer
                ? Padding(
                    padding: const EdgeInsets.only(left: 8),
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        visualDensity: VisualDensity.compact,
                        backgroundColor: _showFee ? scheme.primary.withValues(alpha: 0.15) : null,
                      ),
                      onPressed: () => setState(() {
                        _showFee = !_showFee;
                        _panel = _showFee ? _Field.fee : null;
                      }),
                      child: Text(tr('Комісія')),
                    ),
                  )
                : null,
            child: amountText(_Field.amount, _amountCur ?? (acc == null ? '' : cur)),
          );
          // MM «Порядок введення»: «Від суми» puts the amount first.
          final rows = store.prefs.amountFirst ? [amountRow, accRow, catRow] : [accRow, catRow, amountRow];
          if (_parts != null) rows.add(_splitBlock(store, scheme, accent));
          return rows;
        })(),
        if (cross)
          _FormRow(
            label: tr('Зараховано'),
            accent: accent,
            active: _panel == _Field.toAmount,
            onTap: () => _open(_Field.toAmount),
            child: amountText(_Field.toAmount, to!.currency),
          ),
        if (_type == TxType.transfer && _showFee)
          _FormRow(label: tr('Комісія'), accent: accent, active: _panel == _Field.fee, onTap: () => _open(_Field.fee), child: amountText(_Field.fee, cur)),
        _FormRow(
          label: tr('Нотатка'),
          accent: accent,
          active: _noteFocus.hasFocus,
          trailing: _note.text.isNotEmpty && _noteFocus.hasFocus
              ? IconButton(
                  tooltip: tr('Очистити'),
                  icon: Icon(Icons.cancel_rounded, size: 20, color: scheme.onSurfaceVariant),
                  onPressed: () => setState(() => _note.clear()),
                )
              : null,
          // MM: as you type, earlier notes drop down above the field with
          // the typed letters in red; tap one to take it.
          child: NoteSuggestField(
            controller: _note,
            focusNode: _noteFocus,
            accent: accent,
            style: _valueStyle,
            suggest: (q) => _type == TxType.transfer
                ? store.noteSuggestions(null, q, transfer: true)
                : store.noteSuggestions(_parts != null ? null : (_subId ?? _categoryId), q),
            onChanged: () => setState(() {}),
            onSubmitted: () => _save(),
          ),
        ),
        const SizedBox(height: 10),
        Divider(height: 22, color: hairline(context, 0.08)),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final t in tags) InputChip(label: Text('#$t'), onDeleted: () => _removeTag(t), visualDensity: VisualDensity.compact),
            ActionChip(
              avatar: const Icon(Icons.add_rounded, size: 18),
              label: Text(tr('Тег'), style: TextStyle(fontSize: 13)),
              shape: const StadiumBorder(),
              side: BorderSide.none,
              backgroundColor: Colors.black.withValues(alpha: Theme.of(context).brightness == Brightness.dark ? 0.22 : 0.06),
              visualDensity: VisualDensity.compact,
              onPressed: _addTag,
            ),
          ],
        ),
        const SizedBox(height: 6),
        // MM «Опис» (under the tags): longer details, shown after the note when «Показати деталі» is on.
        _FormRow(
          label: tr('Опис'),
          accent: accent,
          active: _memoFocus.hasFocus,
          // MM: the camera adds a photo (a receipt, the thing bought).
          trailing: locked || _isRule
              ? null
              : IconButton(
                  tooltip: tr('Додати фото'),
                  icon: Icon(Icons.photo_camera_outlined, size: 22, color: scheme.onSurfaceVariant),
                  onPressed: _addPhoto,
                ),
          child: TextField(
            controller: _memo,
            focusNode: _memoFocus,
            style: _valueStyle,
            minLines: 1,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(
              isDense: true,
              filled: false,
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              contentPadding: EdgeInsets.symmetric(vertical: 6),
            ),
          ),
        ),
        // MM: a photo just added has its cross at once; on a saved one it
        // comes after a long press, so a tap only opens the picture.
        for (final id in _photos)
          if (store.hasPhoto(id))
            PhotoThumb(
              key: ValueKey(id),
              id: id,
              all: _photos.where(store.hasPhoto).toList(),
              onRemove: locked || !(_photoCrosses || _newPhotos.contains(id)) ? null : () => _removePhoto(id),
              onLongPress: locked || _photoCrosses
                  ? null
                  : () {
                      doneFeedback();
                      setState(() => _photoCrosses = true);
                    },
            ),
        AnimatedSize(
          duration: const Duration(milliseconds: 200),
          child: _error == null
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: Text(
                    _error!,
                    style: TextStyle(color: scheme.error, fontWeight: FontWeight.w600),
                  ),
                ),
        ),
        if (_savedInSeries > 0)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(tr('Збережено записів: {0}', [_savedInSeries]), style: TextStyle(color: scheme.onSurfaceVariant)),
          ),
        const SizedBox(height: 18),
        if (locked)
          Text(
            store.readOnly ? tr('Лише перегляд: змінювати записи не можна.') : tr('Цей запис може змінити лише власник даних: у ньому є рахунок, до якого в тебе немає доступу.'),
            style: TextStyle(color: scheme.onSurfaceVariant),
          )
        else
        Row(
          children: [
            if (!_isNew) ...[
              IconButton.outlined(
                tooltip: tr('Видалити'),
                icon: const Icon(Icons.delete_outline_rounded),
                onPressed: () async {
                  if (!await confirmDeleteRecord(context, repeat: _isRule)) return;
                  if (_isRule) {
                    await store.deleteRepeat(widget.repeat!);
                  } else {
                    await store.deleteTxn(widget.existing!);
                  }
                  if (context.mounted) Navigator.pop(context);
                },
              ),
              const SizedBox(width: 8),
              if (store.prefs.copyPaste && !_isRule) ...[
                IconButton.outlined(tooltip: tr('Копіювати'), icon: const Icon(Icons.copy_rounded), onPressed: () => _save(copy: true)),
                const SizedBox(width: 8),
              ],
            ],
            // MM: a wide "Зберегти" and a narrow "Далі", both 47pt high
            Expanded(
              flex: 11,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: _type == TxType.transfer ? scheme.primary : accent,
                  foregroundColor: Colors.white,
                  minimumSize: const Size.fromHeight(46),
                  shape: const StadiumBorder(),
                ),
                onPressed: _parts != null && _remainder(store) != 0 ? null : () => _save(),
                child: Text(tr('Зберегти'), style: TextStyle(fontSize: 15, fontWeight: FontWeight.w400)),
              ),
            ),
            if (_isNew) ...[
              const SizedBox(width: 8),
              Expanded(
                flex: 4,
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(46),
                    foregroundColor: scheme.onSurface,
                    side: BorderSide(color: scheme.onSurfaceVariant.withValues(alpha: 0.6)),
                    shape: const StadiumBorder(),
                  ),
                  onPressed: _next,
                  child: Text(tr('Далі'), style: TextStyle(fontSize: 15)),
                ),
              ),
            ],
          ],
        ),
      ],
    );

    return Scaffold(
      appBar: AppBar(
        title: AnimatedSwitcher(
          duration: const Duration(milliseconds: 200),
          child: Text(title, key: ValueKey(title)),
        ),
        centerTitle: true,
        actions: [
          if (widget.existing != null && !_isRule && store.txns.any((x) => x.id == widget.existing!.id))
            IconButton(
              tooltip: tr('Історія змін'),
              icon: const Icon(Icons.history_rounded),
              onPressed: () async {
                final cur = store.txns.where((x) => x.id == widget.existing!.id).firstOrNull ?? widget.existing!;
                final reverted = await showTxnHistory(context, cur, canRevert: !locked);
                if (reverted && context.mounted) {
                  final messenger = ScaffoldMessenger.of(context);
                  Navigator.pop(context);
                  messenger.showSnackBar(SnackBar(content: Text(tr('Попередню версію повернуто'))));
                }
              },
            ),
          if (!locked && store.canEditSetup) IconButton(tooltip: tr('Шаблони'), icon: const Icon(Icons.star_outline_rounded), onPressed: _templates),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            Expanded(child: locked ? _LockedForm(child: form) : form),
            AnimatedSize(
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOutCubic,
              alignment: Alignment.topCenter,
              child: _panel == null ? const SizedBox(width: double.infinity) : _buildPanel(store, accent),
            ),
          ],
        ),
      ),
    );
  }

  static const _valueStyle = TextStyle(fontSize: 15, fontWeight: FontWeight.w400);

  /// «Розділити»: one receipt over several categories.
  Widget _splitPill(ColorScheme scheme) {
    final on = _parts != null;
    return Padding(
      padding: const EdgeInsets.only(left: 8),
      child: OutlinedButton(
        style: OutlinedButton.styleFrom(
          visualDensity: VisualDensity.compact,
          shape: const StadiumBorder(),
          foregroundColor: on ? scheme.primary : scheme.onSurfaceVariant,
          backgroundColor: on ? scheme.primary.withValues(alpha: 0.15) : null,
          side: BorderSide(color: on ? Colors.transparent : hairline(context, 0.2)),
        ),
        onPressed: _toggleSplit,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(tr('Розділити'), style: const TextStyle(fontSize: 13.5)),
            if (on) ...[const SizedBox(width: 4), const Icon(Icons.check_rounded, size: 16)],
          ],
        ),
      ),
    );
  }

  /// The parts of a split receipt: category, amount, own note; what is left.
  Widget _splitBlock(AppStore store, ColorScheme scheme, Color accent) {
    final cur = _partCur(store);
    final rest = _remainder(store);
    final line = hairline(context, 0.08);
    return Container(
      margin: const EdgeInsets.only(top: 8, bottom: 4),
      decoration: BoxDecoration(color: hairline(context, 0.05), borderRadius: BorderRadius.circular(14)),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < _parts!.length; i++) ...[
            if (i > 0) Divider(height: 1, color: line),
            (() {
              final part = _parts![i];
              final c = store.category(part.categoryId);
              final top = store.topCategory(part.categoryId);
              final name = c == null ? '' : (c.parentId != null ? '${top?.name ?? ''} · ${c.name}' : c.name);
              final catOn = _partIdx == i && _panel == _Field.category;
              final sumOn = _partIdx == i && _panel == _Field.part;
              return Padding(
                padding: const EdgeInsets.fromLTRB(14, 6, 4, 4),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          InkWell(
                            onTap: () => _openPart(i, _Field.category),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 3),
                              child: Text(
                                name.isEmpty ? tr('Обери категорію') : name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 15,
                                  color: catOn ? accent : (name.isEmpty ? scheme.onSurfaceVariant : null),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                          NoteSuggestField(
                            key: ObjectKey(part),
                            controller: part.note,
                            focusNode: part.focus,
                            accent: accent,
                            style: const TextStyle(fontSize: 13),
                            padding: const EdgeInsets.symmetric(vertical: 2),
                            suggest: (q) => store.partNoteSuggestions(part.categoryId, q),
                            onTap: () => setState(() {
                              _panel = null;
                              _partIdx = null;
                            }),
                          ),
                        ],
                      ),
                    ),
                    InkWell(
                      borderRadius: BorderRadius.circular(8),
                      onTap: () => _openPart(i, _Field.part),
                      child: Container(
                        constraints: const BoxConstraints(minWidth: 64),
                        alignment: Alignment.centerRight,
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
                        decoration: BoxDecoration(
                          border: Border(bottom: BorderSide(color: sumOn ? accent : Colors.transparent, width: 2)),
                        ),
                        child: Text(
                          part.expr.isEmpty
                              ? formatPlainMoney(0, cur)
                              : RegExp(r'[+−×÷]').hasMatch(part.expr)
                              ? part.expr
                              : formatPlainMoney(_minorOf(part.expr, cur) ?? 0, cur),
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500, color: part.expr.isEmpty ? scheme.onSurfaceVariant : accent),
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: tr('Прибрати частину'),
                      visualDensity: VisualDensity.compact,
                      icon: Icon(Icons.cancel_rounded, size: 20, color: scheme.onSurfaceVariant),
                      onPressed: () => _removePart(i),
                    ),
                  ],
                ),
              );
            })(),
          ],
          Divider(height: 1, color: line),
          InkWell(
            onTap: _addPart,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
              child: Text('+ ${tr('Додати частину')}', style: TextStyle(fontSize: 14.5, color: scheme.primary)),
            ),
          ),
          Divider(height: 1, color: line),
          InkWell(
            onTap: () => _giveRemainder(store),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
              child: Row(
                children: [
                  Expanded(
                    child: Text(tr('Залишок для розподілу'), style: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant)),
                  ),
                  Text(
                    formatPlainMoney(rest, cur),
                    style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500, color: rest == 0 ? scheme.onSurface : scheme.error),
                  ),
                  if (rest == 0) ...[const SizedBox(width: 4), Icon(Icons.check_rounded, size: 16, color: scheme.onSurfaceVariant)],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  static String _dateLabel(DateTime d) {
    final w = weekdayShort(d);
    return '${w[0].toUpperCase()}${w.substring(1)} ${d.day.toString().padLeft(2, '0')}.${d.month.toString().padLeft(2, '0')}.${d.year}';
  }

  Widget _repeatButton(ColorScheme scheme) => InkWell(
    borderRadius: BorderRadius.circular(10),
    onTap: () async {
      _open(null);
      final v = await chooseOption<String>(context, tr('Повторювати'), {
        'none': tr('Не повторювати'),
        for (final r in RepeatEvery.values) r.name: repeatLabel(r),
      }, _repeat?.name ?? 'none');
      if (v != null && mounted) setState(() => _repeat = RepeatEvery.values.asNameMap()[v]);
    },
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.repeat_rounded, color: _repeat == null ? scheme.onSurfaceVariant : scheme.primary),
          Text(
            _repeat == null ? tr('Повтор') : repeatShort(_repeat!),
            style: TextStyle(fontSize: 10, color: _repeat == null ? scheme.onSurfaceVariant : scheme.primary, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    ),
  );

  String _exprOf(_Field f) => f == _Field.part ? _parts![_partIdx!].expr : _expr[f]!;

  void _setExpr(_Field f, String v) {
    if (f == _Field.part) {
      _parts![_partIdx!].expr = v;
    } else {
      _expr[f] = v;
    }
  }

  Widget _buildPanel(AppStore store, Color accent) {
    final f = _panel!;
    final scheme = Theme.of(context).colorScheme;
    final (String title, VoidCallback? edit, Widget body) = switch (f) {
      _Field.date => (tr('Дата'), null, _calendar(store, scheme)),
      _Field.time => (tr('Час'), null, _timeWheels(scheme, accent)),
      _Field.account || _Field.toAccount => (tr('Рахунок'), () => _pushPage(accountsSettingsPage()), _accountGrid(store, accent, f)),
      _Field.category => (tr('Категорія'), () => _pushPage(CategoriesPage(type: _type)), _categoryGrid(store, accent)),
      _ => (
        switch (f) {
          _Field.toAmount => tr('Зараховано'),
          _Field.fee => tr('Комісія'),
          _Field.part => tr('Частина {0}', [(_partIdx ?? 0) + 1]),
          _ => tr('Сума'),
        },
        null,
        Column(
          children: [
            if (f == _Field.amount) _currencyRow(store, scheme),
            CalcPad(
              accent: _type == TxType.transfer ? scheme.primary : accent,
              onKey: (k) => setState(() => _setExpr(f, CalcPad.apply(_exprOf(f), k))),
              onDone: () {
                // MM shows the finished amount with its decimals («€ 85,00»).
                final v = evalExpression(_exprOf(f));
                if (f == _Field.part) {
                  final d = decimalsOf(_partCur(store));
                  setState(() {
                    _setExpr(f, v == null ? '' : v.toStringAsFixed(d).replaceAll('.', ','));
                    _panel = null;
                    _partIdx = null;
                  });
                  return;
                }
                final cur = switch (f) {
                  _Field.toAmount => store.account(_toAccountId)?.currency,
                  _ => _amountCur ?? store.account(_accountId)?.currency,
                };
                final d = decimalsOf(cur ?? store.baseCurrency);
                setState(() => _expr[f] = v == null ? '' : v.toStringAsFixed(d).replaceAll('.', ','));
                _advance(f);
              },
            ),
          ],
        ),
      ),
    };
    return Container(
      decoration: BoxDecoration(
        color: scheme.surface.withValues(alpha: 0.92),
        border: Border(top: BorderSide(color: hairline(context, 0.10))),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            height: 42,
            padding: const EdgeInsets.only(left: 16),
            color: hairline(context, 0.06),
            child: Row(
              children: [
                Expanded(
                  child: Text(title, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: scheme.onSurfaceVariant)),
                ),
                if (f == _Field.account || f == _Field.toAccount)
                  IconButton(
                    tooltip: store.prefs.accountGroupsInPicker ? tr('Усі рахунки') : tr('За групами'),
                    icon: Icon(store.prefs.accountGroupsInPicker ? Icons.filter_none_rounded : Icons.select_all_rounded),
                    onPressed: () {
                      _expanded = null;
                      store.updatePrefs((p) => p.accountGroupsInPicker = !p.accountGroupsInPicker);
                    },
                  ),
                if (f == _Field.time)
                  TextButton(
                    onPressed: () async {
                      final n = DateTime.now();
                      tapFeedback();
                      _wheelsJumping = true; // one tick for the button, not one per hour passed
                      await Future.wait([
                        _hourWheel.animateToItem(n.hour, duration: const Duration(milliseconds: 250), curve: Curves.easeOut),
                        _minuteWheel.animateToItem(n.minute, duration: const Duration(milliseconds: 250), curve: Curves.easeOut),
                      ]);
                      _wheelsJumping = false;
                    },
                    style: TextButton.styleFrom(foregroundColor: scheme.onSurfaceVariant),
                    child: Text(tr('Зараз'), style: TextStyle(fontSize: 16)),
                  ),
                if (f == _Field.date)
                  TextButton(
                    onPressed: () => _setDay(DateTime.now()),
                    style: TextButton.styleFrom(foregroundColor: scheme.onSurfaceVariant),
                    child: Text(tr('Сьогодні'), style: TextStyle(fontSize: 16)),
                  ),
                if (f == _Field.amount)
                  IconButton(tooltip: tr('Інша валюта'), icon: const Icon(Icons.language_rounded), onPressed: () => _otherCurrency(store)),
                if (edit != null) IconButton(tooltip: tr('Редагувати'), icon: const Icon(Icons.edit_outlined), onPressed: edit),
                IconButton(tooltip: tr('Закрити'), icon: const Icon(Icons.close_rounded), onPressed: () => _open(null)),
              ],
            ),
          ),
          // MM: every panel takes the same place as the amount keypad
          // (currency row + 5 key rows), so the form above never jumps when
          // moving account → category → amount. Shorter grids leave space below.
          if (f == _Field.date)
            ConstrainedBox(
              constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.5),
              child: SingleChildScrollView(child: body),
            )
          else
            SizedBox(
              height: _panelBody,
              child: SingleChildScrollView(child: body),
            ),
        ],
      ),
    );
  }

  /// Height of a panel below its header: the currency row (48) and the
  /// keypad (5 × 56).
  static const double _panelBody = 48 + 5 * 56;

  /// MM: the currencies in use above the keypad; the chosen one is lit.
  Widget _currencyRow(AppStore store, ColorScheme scheme) {
    final accCur = store.account(_accountId)?.currency ?? store.baseCurrency;
    final list = <String>{accCur, store.baseCurrency, ...store.prefs.rates.keys, ?_amountCur}.toList();
    if (list.length < 2) return const SizedBox(height: 48);
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: PillTabs<String>(
        value: _amountCur ?? accCur,
        items: {for (final c in list) c: currencySymbol(c)},
        height: 32,
        onChanged: (c) => setState(() => _amountCur = c == accCur ? null : c),
      ),
    );
  }

  /// MM's globe: enter the amount in any other currency.
  Future<void> _otherCurrency(AppStore store) async {
    final messenger = ScaffoldMessenger.of(context);
    final accCur = store.account(_accountId)?.currency ?? store.baseCurrency;
    final c = await chooseOption<String>(context, tr('Валюта суми'), {
      for (final c in currencies) c: '$c — ${currencyNames[c] ?? c} (${currencySymbol(c)})',
    }, _amountCur ?? accCur);
    if (c == null || !mounted) return;
    setState(() => _amountCur = c == accCur ? null : c);
    if (!store.hasRate(c)) {
      await store.refreshRates(force: true, extra: [c]);
      if (!store.hasRate(c)) messenger.showSnackBar(SnackBar(content: Text(tr('Немає курсу {0}. Задай його в «Більше → Додаткові валюти».', [c]))));
    }
  }

  void _pushPage(Widget page) => Navigator.push(context, AppRoute<void>(builder: (_) => AuroraBackground(child: page)));

  /// Accounts in the order of the Accounts tab (by group). MM can also show
  /// just the groups; a tap opens the group's accounts below it.
  Widget _accountGrid(AppStore store, Color accent, _Field f) {
    final groups = <String, List<Account>>{};
    for (final a in store.activeAccounts.where((a) => f == _Field.account || a.id != _accountId)) {
      groups.putIfAbsent(groupOf(a), () => []).add(a);
    }
    final chosen = f == _Field.account ? _accountId : _toAccountId;
    _Cell cell(Account a) => _Cell(
      a.name,
      selected: a.id == chosen,
      onTap: () {
        setState(() {
          _expanded = null;
          if (f == _Field.account) {
            // the amount is typed in the new account's currency again
            if (_accountId != a.id) _amountCur = null;
            _accountId = a.id;
            if (_toAccountId == a.id) _toAccountId = null;
          } else {
            _toAccountId = a.id;
          }
        });
        _advance(f);
      },
    );
    final add = _Cell(tr('Додати'), muted: true, onTap: () => editAccount(context));
    if (!store.prefs.accountGroupsInPicker) {
      return _Grid(accent: accent, cells: [for (final l in groups.values) ...l.map(cell), add]);
    }
    final cells = [
      for (final g in groups.keys)
        _Cell(
          g,
          id: 'grp:$g',
          selected: _expanded == 'grp:$g' || groups[g]!.any((a) => a.id == chosen),
          chevron: _expanded == 'grp:$g' ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded,
          onTap: () => setState(() => _expanded = _expanded == 'grp:$g' ? null : 'grp:$g'),
        ),
    ];
    final rows = <Widget>[];
    for (var i = 0; i < cells.length; i += 3) {
      final row = cells.sublist(i, (i + 3).clamp(0, cells.length));
      rows.add(_Grid(accent: accent, cells: row));
      final open = row.where((c) => c.id == _expanded).firstOrNull;
      if (open != null) {
        rows.add(_Grid(accent: accent, tinted: true, cells: groups[open.label]!.map(cell).toList()));
      }
    }
    return Column(children: rows);
  }

  Widget _categoryGrid(AppStore store, Color accent) {
    final (_, selSub) = _selected();
    final useSubs = store.prefs.subcategories;
    final cells = <_Cell>[
      for (final c in store.categoriesOf(_type)) _categoryCell(store, c, useSubs ? store.subcategoriesOf(c.id) : const <Category>[]),
      _Cell(tr('Додати'), muted: true, onTap: () => editCategory(context, type: _type)),
    ];
    final rows = <Widget>[];
    for (var i = 0; i < cells.length; i += 3) {
      final row = cells.sublist(i, (i + 3).clamp(0, cells.length));
      rows.add(_Grid(accent: accent, cells: row));
      final open = row.where((c) => c.id != null && c.id == _expanded).firstOrNull;
      if (open != null) {
        rows.add(
          _Grid(
            accent: accent,
            tinted: true,
            cells: [
              for (final s in store.subcategoriesOf(open.id!)) _Cell(s.name, selected: selSub == s.id, onTap: () => _choose(open.id!, s.id)),
              _Cell(
                tr('Додати'),
                muted: true,
                onTap: () => editCategory(context, type: _type, parent: store.category(open.id)),
              ),
            ],
          ),
        );
      }
    }
    return Column(children: rows);
  }

  _Cell _categoryCell(AppStore store, Category c, List<Category> subs) => _Cell(
    c.name,
    emoji: hasIcon(c.emoji) ? c.emoji : null,
    id: c.id,
    selected: _selected().$1 == c.id || _expanded == c.id,
    chevron: subs.isEmpty ? null : (_expanded == c.id ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded),
    onTap: () {
      if (subs.isNotEmpty && _expanded != c.id) {
        setState(() => _expanded = c.id);
        return;
      }
      // Tapping an open category again picks it without a subcategory.
      _choose(c.id, null);
    },
  );
}

class _TypeTabs extends StatelessWidget {
  const _TypeTabs({required this.value, required this.colors, required this.onChanged});
  final TxType value;
  final Map<TxType, Color> colors;
  final ValueChanged<TxType> onChanged;

  @override
  Widget build(BuildContext context) => PillTabs<TxType>(
    value: value,
    items: {TxType.income: tr('Дохід'), TxType.expense: tr('Витрата'), TxType.transfer: tr('Переказ')},
    pillColors: colors,
    onChanged: onChanged,
  );
}

/// One labelled line of the form: grey label on the left, value on an
/// underline that takes the type colour while its picker is open.
class _FormRow extends StatelessWidget {
  const _FormRow({required this.label, required this.child, required this.accent, this.active = false, this.onTap, this.trailing});
  final String label;
  final Widget child;
  final Color accent;
  final bool active;
  final VoidCallback? onTap;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onTap,
      child: SizedBox(
        height: 48,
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
                    child: Text(label, maxLines: 1, style: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant)),
                  ),
                ),
              ),
            ),
            Expanded(
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(color: active ? accent : hairline(context, 0.12), width: active ? 2 : 1),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Align(alignment: Alignment.centerLeft, child: child),
                    ),
                    ?trailing,
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Cell {
  const _Cell(this.label, {required this.onTap, this.emoji, this.selected = false, this.muted = false, this.chevron, this.id});
  final String label;
  final String? emoji;
  final VoidCallback onTap;
  final bool selected;
  final bool muted;
  final IconData? chevron;
  final String? id;
}

/// Money Manager–style 3-column picker grid.
class _Grid extends StatelessWidget {
  const _Grid({required this.cells, required this.accent, this.tinted = false});
  final List<_Cell> cells;
  final Color accent;
  final bool tinted;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final line = hairline(context, 0.07);
    final rows = <List<_Cell?>>[];
    for (var i = 0; i < cells.length; i += 3) {
      final r = <_Cell?>[...cells.sublist(i, (i + 3).clamp(0, cells.length))];
      while (r.length < 3) {
        r.add(null);
      }
      rows.add(r);
    }
    return Column(
      children: [
        for (final r in rows)
          Row(
            children: [
              for (final c in r)
                Expanded(
                  child: Container(
                    height: 54,
                    decoration: BoxDecoration(
                      color: tinted ? accent.withValues(alpha: 0.10) : ((c?.selected ?? false) ? hairline(context, 0.06) : null),
                      border: Border(
                        right: BorderSide(color: line),
                        bottom: BorderSide(color: line),
                      ),
                    ),
                    child: c == null
                        ? null
                        : InkWell(
                            onTap: () {
                              tapFeedback();
                              c.onTap();
                            },
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 6),
                                  child: Text(
                                    c.emoji == null ? c.label : '${c.emoji} ${c.label}',
                                    textAlign: TextAlign.center,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 14,
                                      fontWeight: c.selected ? FontWeight.w500 : FontWeight.w400,
                                      color: c.selected ? accent : (c.muted ? scheme.onSurfaceVariant : null),
                                    ),
                                  ),
                                ),
                                if (c.chevron != null) Positioned(bottom: 2, child: Icon(c.chevron, size: 16, color: scheme.onSurfaceVariant)),
                              ],
                            ),
                          ),
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

/// Amount keypad with a built-in calculator (+ − × ÷).
class CalcPad extends StatelessWidget {
  const CalcPad({super.key, required this.accent, required this.onKey, this.onDone});
  final Color accent;
  final ValueChanged<String> onKey;

  /// Null leaves the bottom-right key empty (MM's amount page).
  final VoidCallback? onDone;

  static const _ops = '+−×÷';

  static String apply(String e, String k) {
    if (k == '⌫') return e.isEmpty ? e : e.substring(0, e.length - 1);
    if (k == '=') {
      final v = evalExpression(e);
      return v == null ? e : fmt(v);
    }
    final last = e.isEmpty ? '' : e[e.length - 1];
    if (_ops.contains(k)) {
      if (e.isEmpty) return e;
      if (_ops.contains(last)) return e.substring(0, e.length - 1) + k;
      return e + k;
    }
    if (k == '00' || k == '000') {
      var r = e;
      for (var i = 0; i < k.length; i++) {
        r = apply(r, '0');
      }
      return r;
    }
    final current = RegExp(r'[0-9,]*$').firstMatch(e)!.group(0)!; // number being typed
    if (current == '0' && k != ',') return e.substring(0, e.length - 1) + k; // no leading zeros
    if (k == ',') {
      if (current.contains(',')) return e;
      return current.isEmpty ? '${e}0,' : '$e,';
    }
    // At most two decimals per number.
    final dec = current.indexOf(',');
    if (dec >= 0 && current.length - dec - 1 >= 2) return e;
    return e + k;
  }

  static String fmt(double v) {
    var s = ((v * 100).roundToDouble() / 100).toStringAsFixed(2);
    if (s.endsWith('.00')) s = s.substring(0, s.length - 3);
    return s.replaceAll('.', ',');
  }

  @override
  Widget build(BuildContext context) {
    final line = hairline(context, 0.07);
    Widget key(String k, {int flex = 1, Color? bg, Color? fg, VoidCallback? onTap}) => Expanded(
      flex: flex,
      child: Container(
        height: 56,
        decoration: BoxDecoration(
          color: bg,
          border: Border(
            right: BorderSide(color: line),
            bottom: BorderSide(color: line),
          ),
        ),
        child: InkWell(
          onTap: () {
            tapFeedback();
            (onTap ?? () => onKey(k))();
          },
          child: Center(
            child: k == '⌫'
                ? const Icon(Icons.backspace_outlined, size: 22)
                : Text(
                    k,
                    style: TextStyle(fontSize: 19, fontWeight: FontWeight.w400, color: fg),
                  ),
          ),
        ),
      ),
    );
    final opBg = Colors.black.withValues(alpha: 0.22);
    // MM layout: operators on top; "=", "," and ⌫ in the right column;
    // 00 / 0 / 000 and OK at the bottom.
    return Column(
      children: [
        Row(
          children: [
            for (final k in ['+', '−', '×', '÷']) key(k, bg: opBg),
          ],
        ),
        Row(children: [key('7'), key('8'), key('9'), key('=')]),
        Row(children: [key('4'), key('5'), key('6'), key(',')]),
        Row(children: [key('1'), key('2'), key('3'), key('⌫')]),
        Row(
          children: [
            key('00'),
            key('0'),
            key('000'),
            if (onDone != null) key('OK', bg: accent, fg: Colors.white, onTap: onDone) else key('', onTap: () {}),
          ],
        ),
      ],
    );
  }
}

/// MM: a full page to type one amount on the calculator keypad, with
/// «Зберегти» under it (budget amounts). Returns the amount in minor units.
Future<int?> pickAmount(BuildContext context, {required String title, required String back, required int initial, required String currency}) =>
    Navigator.push<int>(
      context,
      AppRoute(
        builder: (_) => AuroraBackground(
          child: _AmountPage(title: title, back: back, initial: initial, currency: currency),
        ),
      ),
    );

class _AmountPage extends StatefulWidget {
  const _AmountPage({required this.title, required this.back, required this.initial, required this.currency});
  final String title, back, currency;
  final int initial;

  @override
  State<_AmountPage> createState() => _AmountPageState();
}

class _AmountPageState extends State<_AmountPage> {
  late String _e = widget.initial == 0 ? '' : minorToInput(widget.initial, widget.currency).replaceAll('.', ',');

  // Like a selected field: the first digit replaces the old amount.
  bool _fresh = true;

  void _key(String k) => setState(() {
    if (_fresh && !'+−×÷='.contains(k)) _e = k == '⌫' ? '' : CalcPad.apply('', k);
    if (!_fresh || '+−×÷='.contains(k)) _e = CalcPad.apply(_e, k);
    _fresh = false;
  });

  int _minor() {
    final v = evalExpression(_e);
    return v == null || v < 0 ? 0 : parseMoney(CalcPad.fmt(v), widget.currency) ?? 0;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final hasOp = RegExp(r'[+−×÷]').hasMatch(_e);
    final sym = currencySymbol(widget.currency);
    return Scaffold(
      appBar: AppBar(
        leadingWidth: 140,
        leading: TextButton.icon(
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.chevron_left_rounded, size: 28),
          label: Text(widget.back, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16)),
          style: TextButton.styleFrom(foregroundColor: scheme.onSurface, alignment: Alignment.centerLeft),
        ),
        title: Text(widget.title),
        centerTitle: true,
      ),
      body: Column(
        children: [
          const SizedBox(height: 24),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(
              children: [
                Text(hasOp ? '$sym $_e' : money(_minor(), widget.currency), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16)),
                if (hasOp) Text('= ${money(_minor(), widget.currency)}', style: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant)),
                const SizedBox(height: 12),
                Divider(height: 1, color: hairline(context, 0.12)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
            // Same red «Зберегти» pill as the other full-page editors.
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: AppPalette.of(context).expense,
                foregroundColor: Colors.white,
                minimumSize: const Size.fromHeight(46),
                shape: const StadiumBorder(),
              ),
              onPressed: () => Navigator.pop(context, _minor()),
              child: Text(tr('Зберегти'), style: TextStyle(fontSize: 15, fontWeight: FontWeight.w400)),
            ),
          ),
          const Spacer(),
          Container(
            width: double.infinity,
            color: panelColor(context),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Text(tr('Сума'), style: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant)),
          ),
          SafeArea(
            top: false,
            child: CalcPad(accent: scheme.primary, onKey: _key),
          ),
        ],
      ),
    );
  }
}

/// Evaluates "12,5+3×2" (× and ÷ before + and −). A trailing operator is
/// ignored ("12+" → 12). Null if there is no number.
double? evalExpression(String s) {
  if (s.isEmpty) return null;
  final tokens = RegExp(r'[0-9]+(?:,[0-9]*)?|[+−×÷]').allMatches(s).map((m) => m.group(0)!).toList();
  if (tokens.join() != s) return null;
  final nums = <double>[];
  final ops = <String>[];
  var expectNumber = true;
  for (final t in tokens) {
    if (expectNumber) {
      final v = double.tryParse(t.replaceAll(',', '.'));
      if (v == null) return null;
      nums.add(v);
      expectNumber = false;
      if (ops.isNotEmpty && (ops.last == '×' || ops.last == '÷')) {
        final b = nums.removeLast(), a = nums.removeLast(), op = ops.removeLast();
        if (op == '÷' && b == 0) return null;
        nums.add(op == '×' ? a * b : a / b);
      }
    } else {
      ops.add(t);
      expectNumber = true;
    }
  }
  if (nums.isEmpty) return null;
  if (expectNumber) ops.removeLast();
  var r = nums.first;
  for (var i = 0; i < ops.length; i++) {
    r = ops[i] == '+' ? r + nums[i + 1] : r - nums[i + 1];
  }
  return r;
}

String repeatLabel(RepeatEvery r) => switch (r) {
  RepeatEvery.day => tr('Щодня'),
  RepeatEvery.weekdays => tr('Будні дні'),
  RepeatEvery.weekends => tr('Вихідні'),
  RepeatEvery.week => tr('Щотижня'),
  RepeatEvery.twoWeeks => tr('Кожні 2 тижні'),
  RepeatEvery.fourWeeks => tr('Кожні 4 тижні'),
  RepeatEvery.month => tr('Щомісяця'),
  RepeatEvery.monthEnd => tr('Вкінці місяця'),
  RepeatEvery.twoMonths => tr('Кожні 2 місяці'),
  RepeatEvery.quarter => tr('Кожні 3 місяці'),
  RepeatEvery.fourMonths => tr('Кожні 4 місяці'),
  RepeatEvery.halfYear => tr('Кожні 6 місяців'),
  RepeatEvery.year => tr('Раз на рік'),
};

String repeatShort(RepeatEvery r) => switch (r) {
  RepeatEvery.day => tr('день'),
  RepeatEvery.weekdays => tr('будні'),
  RepeatEvery.weekends => tr('вихідні'),
  RepeatEvery.week => tr('тиждень'),
  RepeatEvery.twoWeeks => tr('2 тижні'),
  RepeatEvery.fourWeeks => tr('4 тижні'),
  RepeatEvery.month => tr('місяць'),
  RepeatEvery.monthEnd => tr('кін. міс.'),
  RepeatEvery.twoMonths => tr('2 міс.'),
  RepeatEvery.quarter => tr('3 міс.'),
  RepeatEvery.fourMonths => tr('4 міс.'),
  RepeatEvery.halfYear => tr('6 міс.'),
  RepeatEvery.year => tr('рік'),
};

/// MM asks before deleting a record (bottom panel, like every dialog).
Future<bool> confirmDeleteRecord(BuildContext context, {bool repeat = false}) async {
  final ok = await showSheetDialog<bool>(
    context: context,
    builder: (context) {
      final scheme = Theme.of(context).colorScheme;
      return AlertDialog(
        title: Text(repeat ? tr('Видалити повтор?') : tr('Видалити запис?')),
        content: Text(repeat ? tr('Нові записи більше не створюватимуться. Уже створені залишаться.') : tr('Запис буде видалено.')),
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
      );
    },
  );
  return ok == true;
}

/// A note field with MM autocomplete: as you type, earlier notes containing
/// the typed letters drop down above the field (letters in [accent]); tap
/// one to take it.
class NoteSuggestField extends StatefulWidget {
  const NoteSuggestField({
    super.key,
    required this.controller,
    required this.focusNode,
    required this.suggest,
    required this.accent,
    required this.style,
    this.hint,
    this.hintStyle,
    this.padding = const EdgeInsets.symmetric(vertical: 6),
    this.onChanged,
    this.onSubmitted,
    this.onTap,
  });
  final TextEditingController controller;
  final FocusNode focusNode;
  final List<String> Function(String query) suggest;
  final Color accent;
  final TextStyle style;
  final String? hint;
  final TextStyle? hintStyle;
  final EdgeInsets padding;
  final VoidCallback? onChanged, onSubmitted, onTap;

  @override
  State<NoteSuggestField> createState() => _NoteSuggestFieldState();
}

class _NoteSuggestFieldState extends State<NoteSuggestField> {
  final _link = LayerLink();
  final _overlay = OverlayPortalController();
  final _fieldKey = GlobalKey();
  double _width = 240;

  @override
  void initState() {
    super.initState();
    widget.focusNode.addListener(_refresh);
    widget.controller.addListener(_refresh);
  }

  /// The matches to list under the field (none when it is not focused).
  List<String> _matches() {
    final c = widget.controller;
    final q = c.text.trim();
    return widget.focusNode.hasFocus && q.isNotEmpty ? widget.suggest(q).where((s) => s != c.text).toList() : const <String>[];
  }

  @override
  void dispose() {
    widget.focusNode.removeListener(_refresh);
    widget.controller.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (!mounted) return;
    // The list is on screen only while there are matches: an empty overlay
    // still covers the whole screen, and on iPhone it took the tap meant
    // for the field under it, so the keyboard did not open.
    final show = _matches().isNotEmpty;
    if (show != _overlay.isShowing) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _toggle(show));
    }
    setState(() {});
  }

  void _toggle(bool show) {
    if (!mounted || show != _matches().isNotEmpty) return;
    show ? _overlay.show() : _overlay.hide();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    return OverlayPortal(
      controller: _overlay,
      overlayChildBuilder: (context) {
        final q = c.text.trim();
        final list = _matches();
        if (list.isEmpty) return const SizedBox.shrink();
        // Above the field like MM; below it when there is more room there
        // (a field high up on a phone with the keyboard open). The list is
        // never taller than the room it has, so no row is pushed off screen.
        final mq = MediaQuery.of(context);
        final box = _fieldKey.currentContext?.findRenderObject() as RenderBox?;
        final top = box != null && box.hasSize ? box.localToGlobal(Offset.zero).dy : mq.size.height / 2;
        final bottom = box != null && box.hasSize ? top + box.size.height : top;
        final roomAbove = top - mq.padding.top - 12;
        final roomBelow = mq.size.height - mq.viewInsets.bottom - mq.padding.bottom - bottom - 12;
        final want = math.min(224.0, list.length * 37.0 + 12);
        final above = roomAbove >= want || roomAbove >= roomBelow;
        final maxH = math.max(60.0, math.min(224.0, above ? roomAbove : roomBelow));
        final dark = Theme.of(context).brightness == Brightness.dark;
        return CompositedTransformFollower(
          link: _link,
          targetAnchor: above ? Alignment.topLeft : Alignment.bottomLeft,
          followerAnchor: above ? Alignment.bottomLeft : Alignment.topLeft,
          offset: Offset(-16, above ? -4 : 4),
          child: Align(
            alignment: above ? Alignment.bottomLeft : Alignment.topLeft,
            // a tap here must not count as "outside" the field
            child: TextFieldTapRegion(
              child: SizedBox(
                width: _width + 16,
                child: Material(
                  // the app's own panel colours, light or dark
                  color: dark ? const Color(0xFF2A2D35) : Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8), side: BorderSide(color: hairline(context, 0.14))),
                  elevation: 6,
                  clipBehavior: Clip.antiAlias,
                  // every match; a long list scrolls (about six rows visible)
                  child: ConstrainedBox(
                    constraints: BoxConstraints(maxHeight: maxH),
                    child: ListView(
                      shrinkWrap: true,
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      children: [
                        for (final s in list)
                          InkWell(
                            onTap: () {
                              c.text = s;
                              c.selection = TextSelection.collapsed(offset: s.length);
                              widget.onChanged?.call();
                            },
                            child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7), child: _highlight(s, q, widget.accent)),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
      child: CompositedTransformTarget(
        link: _link,
        child: LayoutBuilder(
          builder: (context, box) {
            _width = box.maxWidth;
            return TextField(
              key: _fieldKey,
              controller: c,
              focusNode: widget.focusNode,
              style: widget.style,
              textCapitalization: TextCapitalization.sentences,
              onTap: widget.onTap,
              decoration: InputDecoration(
                isDense: true,
                filled: false,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                contentPadding: widget.padding,
                hintText: widget.hint,
                hintStyle: widget.hintStyle,
              ),
              onChanged: (_) => widget.onChanged?.call(),
              onSubmitted: (_) => widget.onSubmitted?.call(),
            );
          },
        ),
      ),
    );
  }
}

/// [text] with the first match of [query] in [color] (MM autocomplete).
Widget _highlight(String text, String query, Color color) {
  final i = text.toLowerCase().indexOf(query.toLowerCase());
  const base = TextStyle(fontSize: 15);
  if (i < 0 || query.isEmpty) return Text(text, style: base, maxLines: 1, overflow: TextOverflow.ellipsis);
  return Text.rich(
    TextSpan(
      style: base,
      children: [
        TextSpan(text: text.substring(0, i)),
        TextSpan(
          text: text.substring(i, i + query.length),
          style: TextStyle(color: color),
        ),
        TextSpan(text: text.substring(i + query.length)),
      ],
    ),
    maxLines: 1,
    overflow: TextOverflow.ellipsis,
  );
}

/// The editor of a record that cannot be changed: it scrolls, but its
/// fields do not react.
class _LockedForm extends StatelessWidget {
  const _LockedForm({required this.child});
  final ListView child;

  @override
  Widget build(BuildContext context) => ListView(
    controller: child.controller,
    padding: child.padding,
    children: [
      for (final w in (child.childrenDelegate as SliverChildListDelegate).children)
        if (w is Text) w else IgnorePointer(child: w),
    ],
  );
}

/// «Історія змін» of a record: who changed it and when, what changed in each
/// version, and «Повернути» to bring an earlier version back. Returns true
/// when a version was brought back.
Future<bool> showTxnHistory(BuildContext context, Txn t, {bool canRevert = true}) async {
  final store = StoreScope.read(context);
  final time = DateFormat('d MMM y, HH:mm', locale);
  String cur(Map<String, Object?> c) => store.account(c['accountId'] as String?)?.currency ?? store.baseCurrency;
  String typeName(Object? v) => switch (v) {
    'income' => tr('Дохід'),
    'transfer' => tr('Переказ'),
    _ => tr('Витрата'),
  };
  String show(String k, Map<String, Object?> c) {
    final v = c[k];
    return switch (k) {
      'type' => typeName(v),
      'amount' => formatPlainMoney((v as num?)?.toInt() ?? 0, cur(c)),
      'toAmount' => v == null ? '—' : formatPlainMoney((v as num).toInt(), store.account(c['toAccountId'] as String?)?.currency ?? store.baseCurrency),
      'accountId' || 'toAccountId' => store.account(v as String?)?.name ?? '—',
      'categoryId' => store.category(v as String?)?.name ?? '—',
      'date' => v is int ? time.format(DateTime.fromMillisecondsSinceEpoch(v)) : '—',
      'enteredAmount' => v == null ? '—' : formatPlainMoney((v as num).toInt(), (c['enteredCur'] as String?) ?? cur(c)),
      _ => (v == null || '$v'.isEmpty) ? '—' : '$v',
    };
  }

  final labels = {
    'type': tr('Тип'),
    'amount': tr('Сума'),
    'enteredAmount': tr('Сума у валюті'),
    'accountId': tr('Рахунок'),
    'toAccountId': tr('Куди'),
    'toAmount': tr('Сума зарахування'),
    'categoryId': tr('Категорія'),
    'date': tr('Дата'),
    'note': tr('Нотатка'),
    'partNote': tr('Нотатка частини'),
    'memo': tr('Опис'),
  };
  // newest first: the record now, then its earlier versions
  final versions = [(at: t.updatedAt, by: t.by, c: t.content, rev: null as TxnRev?), for (final h in t.history.reversed) (at: h.at, by: h.by, c: h.content, rev: h)];
  final revert = await showModalBottomSheet<TxnRev>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    constraints: const BoxConstraints(maxWidth: 520, maxHeight: 640),
    builder: (context) {
      final scheme = Theme.of(context).colorScheme;
      final muted = TextStyle(color: scheme.onSurfaceVariant, fontSize: 13);
      return ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          Text(tr('Історія змін'), style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 4),
          if (t.history.isEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(tr('Запис ще не змінювали.'), style: muted)),
          for (var i = 0; i < versions.length; i++) ...[
            Divider(height: 24, color: hairline(context, 0.10)),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(i == 0 ? tr('Зараз') : time.format(versions[i].at), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                      Text(
                        [if (i == 0) tr('змінено {0}', [time.format(versions[i].at)]), if (versions[i].by.isNotEmpty) versions[i].by].join(' · '),
                        style: muted,
                      ),
                    ],
                  ),
                ),
                if (i > 0 && canRevert)
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(shape: const StadiumBorder(), visualDensity: VisualDensity.compact),
                    onPressed: () => Navigator.pop(context, versions[i].rev),
                    child: Text(tr('Відновити')),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            // what this version had that the next newer one changed
            ...() {
              final c = versions[i].c;
              final newer = i == 0 ? null : versions[i - 1].c;
              final keys = newer == null
                  ? ['type', 'amount', 'accountId', if (c['type'] == 'transfer') 'toAccountId' else 'categoryId', 'date', 'note']
                  : labels.keys.where((k) => !TxnRev.same(c[k], newer[k])).toList();
              return [
                for (final k in keys)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 1.5),
                    child: Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(text: '${labels[k]}: ', style: muted),
                          TextSpan(text: show(k, c)),
                          if (newer != null) TextSpan(text: '  →  ${show(k, newer)}', style: muted),
                        ],
                      ),
                    ),
                  ),
              ];
            }(),
          ],
        ],
      );
    },
  );
  if (revert == null) return false;
  await store.revertTxn(t, revert);
  return true;
}
