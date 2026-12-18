// Core data model.
//
// Every entity carries `id`, `updatedAt` and `deleted` so that a future sync
// layer can merge changes between devices (last-writer-wins per record,
// deletions kept as tombstones). Amounts are stored as integers in minor
// units (cents/kopiyky) to avoid floating-point errors.

import 'package:uuid/uuid.dart';

const _uuid = Uuid();
String newId() => _uuid.v7();

enum TxType { expense, income, transfer }

enum AccountKind { cash, card, bank, savings, credit, investment, other }

abstract class Entity {
  String get id;
  DateTime get updatedAt;
  bool get deleted;
  Map<String, Object?> toJson();
}

DateTime _date(Object? v) => v is int ? DateTime.fromMillisecondsSinceEpoch(v) : DateTime.now();

class Account implements Entity {
  @override
  final String id;
  final String name;
  final AccountKind kind;
  final String currency; // ISO 4217
  final int initialBalance; // minor units
  final int color; // ARGB
  final int sort;
  final bool archived;
  final bool includeInTotal;
  @override
  final DateTime updatedAt;
  @override
  final bool deleted;

  Account({
    String? id,
    required this.name,
    this.kind = AccountKind.card,
    required this.currency,
    this.initialBalance = 0,
    this.color = 0xFF4F7CFF,
    this.sort = 0,
    this.archived = false,
    this.includeInTotal = true,
    this.group,
    this.settleDay,
    this.payDay,
    this.payFrom,
    this.note = '',
    DateTime? updatedAt,
    this.deleted = false,
    this.placeholder = false,
  }) : id = id ?? newId(),
       updatedAt = updatedAt ?? DateTime.now();

  /// Stands for an account that is not shared with this member (the other
  /// side of a transfer): shown as «Інший рахунок», never saved or listed.
  final bool placeholder;

  /// User-named account group ("Банк", "Гаманець"…); null = by kind.
  final String? group;

  /// Card billing cycle (MM "Card"): the day the statement closes, the day it
  /// is paid, and the account it is paid from. Null for non-card accounts.
  final int? settleDay;
  final int? payDay;
  final String? payFrom;
  bool get isCard => settleDay != null;

  /// MM "Деталі": free text about the account.
  final String note;

  Account copyWith({
    String? group,
    String? name,
    AccountKind? kind,
    String? currency,
    int? initialBalance,
    int? color,
    int? sort,
    bool? archived,
    bool? includeInTotal,
    bool? deleted,
    String? note,
    (int?, int?, String?)? card, // (settleDay, payDay, payFrom); (null,null,null) clears
  }) => Account(
    id: id,
    name: name ?? this.name,
    kind: kind ?? this.kind,
    currency: currency ?? this.currency,
    initialBalance: initialBalance ?? this.initialBalance,
    color: color ?? this.color,
    sort: sort ?? this.sort,
    archived: archived ?? this.archived,
    includeInTotal: includeInTotal ?? this.includeInTotal,
    group: group ?? this.group,
    settleDay: card != null ? card.$1 : settleDay,
    payDay: card != null ? card.$2 : payDay,
    payFrom: card != null ? card.$3 : payFrom,
    note: note ?? this.note,
    deleted: deleted ?? this.deleted,
  );

  @override
  Map<String, Object?> toJson() => {
    'id': id,
    'name': name,
    'kind': kind.name,
    'currency': currency,
    'initialBalance': initialBalance,
    'color': color,
    'sort': sort,
    'archived': archived,
    'includeInTotal': includeInTotal,
    'group': group,
    if (settleDay != null) 'settleDay': settleDay,
    if (payDay != null) 'payDay': payDay,
    if (payFrom != null) 'payFrom': payFrom,
    if (note.isNotEmpty) 'note': note,
    'updatedAt': updatedAt.millisecondsSinceEpoch,
    'deleted': deleted,
  };

  factory Account.fromJson(Map<String, Object?> j) => Account(
    id: j['id'] as String,
    name: j['name'] as String? ?? '',
    kind: AccountKind.values.asNameMap()[j['kind']] ?? AccountKind.other,
    currency: j['currency'] as String? ?? 'USD',
    initialBalance: (j['initialBalance'] as num?)?.toInt() ?? 0,
    color: (j['color'] as num?)?.toInt() ?? 0xFF4F7CFF,
    sort: (j['sort'] as num?)?.toInt() ?? 0,
    archived: j['archived'] as bool? ?? false,
    includeInTotal: j['includeInTotal'] as bool? ?? true,
    group: j['group'] as String?,
    settleDay: (j['settleDay'] as num?)?.toInt(),
    payDay: (j['payDay'] as num?)?.toInt(),
    payFrom: j['payFrom'] as String?,
    note: j['note'] as String? ?? '',
    updatedAt: _date(j['updatedAt']),
    deleted: j['deleted'] as bool? ?? false,
  );
}

class Category implements Entity {
  @override
  final String id;
  final String name;
  final TxType type; // expense or income
  final String? parentId; // sub-categories
  final String emoji;
  final int color;
  final int sort;
  @override
  final DateTime updatedAt;
  @override
  final bool deleted;

  Category({
    String? id,
    required this.name,
    required this.type,
    this.parentId,
    this.emoji = '',
    this.color = 0xFF8E8E93,
    this.sort = 0,
    DateTime? updatedAt,
    this.deleted = false,
  }) : id = id ?? newId(),
       updatedAt = updatedAt ?? DateTime.now();

  Category copyWith({String? name, String? emoji, int? color, int? sort, bool? deleted}) => Category(
    id: id,
    name: name ?? this.name,
    type: type,
    parentId: parentId,
    emoji: emoji ?? this.emoji,
    color: color ?? this.color,
    sort: sort ?? this.sort,
    deleted: deleted ?? this.deleted,
  );

  @override
  Map<String, Object?> toJson() => {
    'id': id,
    'name': name,
    'type': type.name,
    'parentId': parentId,
    'emoji': emoji,
    'color': color,
    'sort': sort,
    'updatedAt': updatedAt.millisecondsSinceEpoch,
    'deleted': deleted,
  };

  factory Category.fromJson(Map<String, Object?> j) => Category(
    id: j['id'] as String,
    name: j['name'] as String? ?? '',
    type: TxType.values.asNameMap()[j['type']] ?? TxType.expense,
    parentId: j['parentId'] as String?,
    emoji: j['emoji'] as String? ?? '',
    color: (j['color'] as num?)?.toInt() ?? 0xFF8E8E93,
    sort: (j['sort'] as num?)?.toInt() ?? 0,
    updatedAt: _date(j['updatedAt']),
    deleted: j['deleted'] as bool? ?? false,
  );
}

class Txn implements Entity {
  @override
  final String id;
  final TxType type;
  final int amount; // minor units, always positive
  final String accountId;
  final String? toAccountId; // transfers only
  final int? toAmount; // transfers between currencies
  final String? categoryId; // null for transfers
  final DateTime date;
  final String note;

  /// MM «Опис»: longer details under the short [note].
  final String memo;

  /// Value in the base currency at the rate of the record's day ([atBaseCur]
  /// names that base). Null until the rate is known; then current rates apply.
  final int? atBase;
  final String? atBaseCur;

  /// What was typed when the amount was entered in another currency than
  /// the account's (MM shows the record in that currency). [amount] is
  /// always in the account currency.
  final int? enteredAmount;
  final String? enteredCur;

  /// A split receipt: every part is its own record (own category and
  /// amount) sharing this id, the date, the account, the note and the memo.
  final String? splitId;

  /// A split part's own note («мийні засоби»), shown with the shared [note].
  final String partNote;

  /// Ids of the photos attached to this record (lib/data/photos.dart). The
  /// pictures live only on the device that took them.
  final List<String> photos;

  /// Who saved this version (email in sync, empty on a device without sync).
  final String by;

  /// Earlier versions of this record, oldest first (at most [TxnRev.keep]).
  final List<TxnRev> history;
  @override
  final DateTime updatedAt;
  @override
  final bool deleted;

  Txn({
    String? id,
    required this.type,
    required this.amount,
    required this.accountId,
    this.toAccountId,
    this.toAmount,
    this.categoryId,
    required this.date,
    this.note = '',
    this.memo = '',
    this.atBase,
    this.atBaseCur,
    this.enteredAmount,
    this.enteredCur,
    this.splitId,
    this.partNote = '',
    this.photos = const [],
    this.by = '',
    this.history = const [],
    DateTime? updatedAt,
    this.deleted = false,
  }) : id = id ?? newId(),
       updatedAt = updatedAt ?? DateTime.now();

  /// The fields a person edits (what history compares and keeps).
  Map<String, Object?> get content => {
    'type': type.name,
    'amount': amount,
    'accountId': accountId,
    'toAccountId': toAccountId,
    'toAmount': toAmount,
    'categoryId': categoryId,
    'date': date.millisecondsSinceEpoch,
    'note': note,
    'memo': memo,
    'enteredAmount': enteredAmount,
    'enteredCur': enteredCur,
    'partNote': partNote,
  };

  /// This record with an earlier version's [content] (rate looked up again).
  Txn withContent(Map<String, Object?> c) => Txn.fromJson({
    ...toJson(),
    ...c,
    'atBase': null,
    'atBaseCur': null,
    'updatedAt': DateTime.now().millisecondsSinceEpoch,
  });

  Txn withMeta({required String by, required List<TxnRev> history}) => Txn(
    id: id,
    type: type,
    amount: amount,
    accountId: accountId,
    toAccountId: toAccountId,
    toAmount: toAmount,
    categoryId: categoryId,
    date: date,
    note: note,
    memo: memo,
    atBase: atBase,
    atBaseCur: atBaseCur,
    enteredAmount: enteredAmount,
    enteredCur: enteredCur,
    splitId: splitId,
    partNote: partNote,
    photos: photos,
    by: by,
    history: history,
    updatedAt: updatedAt,
    deleted: deleted,
  );

  Txn withBase(int? value, String? currency) => Txn(
    id: id,
    type: type,
    amount: amount,
    accountId: accountId,
    toAccountId: toAccountId,
    toAmount: toAmount,
    categoryId: categoryId,
    date: date,
    note: note,
    memo: memo,
    atBase: value,
    atBaseCur: currency,
    enteredAmount: enteredAmount,
    enteredCur: enteredCur,
    splitId: splitId,
    partNote: partNote,
    photos: photos,
    by: by,
    history: history,
    deleted: deleted,
  );

  Txn copyWith({bool? deleted, List<String>? photos}) => Txn(
    id: id,
    type: type,
    amount: amount,
    accountId: accountId,
    toAccountId: toAccountId,
    toAmount: toAmount,
    categoryId: categoryId,
    date: date,
    note: note,
    memo: memo,
    atBase: atBase,
    atBaseCur: atBaseCur,
    enteredAmount: enteredAmount,
    enteredCur: enteredCur,
    splitId: splitId,
    partNote: partNote,
    photos: photos ?? this.photos,
    by: by,
    history: history,
    deleted: deleted ?? this.deleted,
  );

  @override
  Map<String, Object?> toJson() => {
    'id': id,
    'type': type.name,
    'amount': amount,
    'accountId': accountId,
    'toAccountId': toAccountId,
    'toAmount': toAmount,
    'categoryId': categoryId,
    'date': date.millisecondsSinceEpoch,
    'note': note,
    if (memo.isNotEmpty) 'memo': memo,
    if (atBase != null) 'atBase': atBase,
    if (atBaseCur != null) 'atBaseCur': atBaseCur,
    if (enteredAmount != null) 'enteredAmount': enteredAmount,
    if (enteredCur != null) 'enteredCur': enteredCur,
    if (splitId != null) 'splitId': splitId,
    if (partNote.isNotEmpty) 'partNote': partNote,
    if (photos.isNotEmpty) 'photos': photos,
    if (by.isNotEmpty) 'by': by,
    if (history.isNotEmpty) 'history': [for (final h in history) h.toJson()],
    'updatedAt': updatedAt.millisecondsSinceEpoch,
    'deleted': deleted,
  };

  factory Txn.fromJson(Map<String, Object?> j) => Txn(
    id: j['id'] as String,
    type: TxType.values.asNameMap()[j['type']] ?? TxType.expense,
    amount: (j['amount'] as num?)?.toInt() ?? 0,
    accountId: j['accountId'] as String? ?? '',
    toAccountId: j['toAccountId'] as String?,
    toAmount: (j['toAmount'] as num?)?.toInt(),
    categoryId: j['categoryId'] as String?,
    date: _date(j['date']),
    note: j['note'] as String? ?? '',
    memo: j['memo'] as String? ?? '',
    atBase: (j['atBase'] as num?)?.toInt(),
    atBaseCur: j['atBaseCur'] as String?,
    enteredAmount: (j['enteredAmount'] as num?)?.toInt(),
    enteredCur: j['enteredCur'] as String?,
    splitId: j['splitId'] as String?,
    partNote: j['partNote'] as String? ?? '',
    photos: [for (final p in (j['photos'] as List?) ?? const []) '$p'],
    by: j['by'] as String? ?? '',
    history: [
      for (final h in (j['history'] as List?) ?? const [])
        if (h is Map) TxnRev.fromJson(h.cast<String, Object?>()),
    ],
    updatedAt: _date(j['updatedAt']),
    deleted: j['deleted'] as bool? ?? false,
  );
}

/// An earlier version of a record: when it was saved, by whom, and its
/// editable fields ([Txn.content]).
class TxnRev {
  const TxnRev({required this.at, required this.by, required this.content});
  static const keep = 20;

  /// Field values match; an empty text counts as no value.
  static bool same(Object? a, Object? b) => (a == '' ? null : a) == (b == '' ? null : b);

  final DateTime at;
  final String by;
  final Map<String, Object?> content;

  Map<String, Object?> toJson() => {'at': at.millisecondsSinceEpoch, if (by.isNotEmpty) 'by': by, 'c': content};

  factory TxnRev.fromJson(Map<String, Object?> j) => TxnRev(
    at: _date(j['at']),
    by: j['by'] as String? ?? '',
    content: ((j['c'] as Map?) ?? const {}).cast<String, Object?>(),
  );
}

/// Monthly spending limit for a category (or overall when categoryId is null).
/// Like MM it can differ by month: [months] holds changes by month (yyyymm →
/// amount), each in force from that month until the next change; before the
/// first change [amount] applies.
class Budget implements Entity {
  @override
  final String id;
  final String? categoryId;
  final int amount; // minor units per month
  final String currency;
  final Map<int, int> months;
  @override
  final DateTime updatedAt;
  @override
  final bool deleted;

  Budget({String? id, this.categoryId, required this.amount, required this.currency, this.months = const {}, DateTime? updatedAt, this.deleted = false})
    : id = id ?? newId(),
      updatedAt = updatedAt ?? DateTime.now();

  static int keyOf(DateTime month) => month.year * 100 + month.month;

  /// The budget of the accounting month [month].
  int amountAt(DateTime month) {
    final k = keyOf(month);
    int? best;
    for (final m in months.keys) {
      if (m <= k && (best == null || m > best)) best = m;
    }
    return best == null ? amount : months[best]!;
  }

  /// This budget as it stands in [month] (for totals and charts).
  Budget atMonth(DateTime month) => Budget(id: id, categoryId: categoryId, amount: amountAt(month), currency: currency, deleted: deleted);

  /// MM «Бюджет за замовчуванням»: [v] from [from] on; earlier months keep theirs.
  Budget withDefault(int v, DateTime from) {
    final k = keyOf(from);
    final m = {
      for (final e in months.entries)
        if (e.key < k) e.key: e.value,
    };
    if (m.isEmpty) return copyWith(amount: v, months: const {});
    m[k] = v;
    return copyWith(months: m);
  }

  /// One month only: the months after it keep what they had.
  Budget withMonth(DateTime month, int v) {
    final k = keyOf(month);
    final next = DateTime(month.year, month.month + 1);
    final m = {...months};
    if (!m.containsKey(keyOf(next))) m[keyOf(next)] = amountAt(next);
    m[k] = v;
    return copyWith(months: m);
  }

  Budget copyWith({int? amount, Map<int, int>? months, bool? deleted}) => Budget(
    id: id,
    categoryId: categoryId,
    amount: amount ?? this.amount,
    currency: currency,
    months: months ?? this.months,
    deleted: deleted ?? this.deleted,
  );

  @override
  Map<String, Object?> toJson() => {
    'id': id,
    'categoryId': categoryId,
    'amount': amount,
    'currency': currency,
    if (months.isNotEmpty) 'months': {for (final e in months.entries) '${e.key}': e.value},
    'updatedAt': updatedAt.millisecondsSinceEpoch,
    'deleted': deleted,
  };

  factory Budget.fromJson(Map<String, Object?> j) => Budget(
    id: j['id'] as String,
    categoryId: j['categoryId'] as String?,
    amount: (j['amount'] as num?)?.toInt() ?? 0,
    currency: j['currency'] as String? ?? 'USD',
    months: {
      if (j['months'] is Map)
        for (final e in (j['months'] as Map).entries) int.parse('${e.key}'): (e.value as num).toInt(),
    },
    updatedAt: _date(j['updatedAt']),
    deleted: j['deleted'] as bool? ?? false,
  );
}

enum RepeatEvery { day, weekdays, weekends, week, twoWeeks, fourWeeks, month, monthEnd, twoMonths, quarter, fourMonths, halfYear, year }

/// A repeating record (Money Manager's "Repeat Setting"). Stored in the
/// settings store, so it travels with backups. Due copies are created as
/// ordinary transactions when the app opens.
class RepeatRule {
  RepeatRule({String? id, required this.template, required this.every, required this.start, this.end, this.lastDone}) : id = id ?? newId();

  final String id;
  final Txn template; // date is ignored; the time of day is kept
  final RepeatEvery every;
  final DateTime start;
  final DateTime? end;
  final DateTime? lastDone;

  RepeatRule copyWith({Txn? template, RepeatEvery? every, DateTime? start, DateTime? end, bool clearEnd = false, DateTime? lastDone}) => RepeatRule(
    id: id,
    template: template ?? this.template,
    every: every ?? this.every,
    start: start ?? this.start,
    end: clearEnd ? null : (end ?? this.end),
    lastDone: lastDone ?? this.lastDone,
  );

  /// Occurrence dates from [start] on (at most 5000). Month steps keep the
  /// day of month, clamped to the month's length (31 → 30/28); weekdays and
  /// weekends skip the other days; "end of month" is each month's last day.
  Iterable<DateTime> get occurrences sync* {
    final s = start;
    DateTime clamp(int y, int m) {
      final last = DateTime(y, m + 1, 0).day;
      return DateTime(y, m, s.day > last ? last : s.day, s.hour, s.minute);
    }

    DateTime days(int n) => DateTime(s.year, s.month, s.day + n, s.hour, s.minute);
    var k = 0;
    for (var n = 0; k < 5000 && n < 50000; n++) {
      final d = switch (every) {
        RepeatEvery.day || RepeatEvery.weekdays || RepeatEvery.weekends => days(n),
        RepeatEvery.week => days(7 * n),
        RepeatEvery.twoWeeks => days(14 * n),
        RepeatEvery.fourWeeks => days(28 * n),
        RepeatEvery.month => clamp(s.year, s.month + n),
        RepeatEvery.monthEnd => DateTime(s.year, s.month + n + 1, 0, s.hour, s.minute),
        RepeatEvery.twoMonths => clamp(s.year, s.month + 2 * n),
        RepeatEvery.quarter => clamp(s.year, s.month + 3 * n),
        RepeatEvery.fourMonths => clamp(s.year, s.month + 4 * n),
        RepeatEvery.halfYear => clamp(s.year, s.month + 6 * n),
        RepeatEvery.year => clamp(s.year + n, s.month),
      };
      if (every == RepeatEvery.weekdays && d.weekday >= DateTime.saturday) continue;
      if (every == RepeatEvery.weekends && d.weekday < DateTime.saturday) continue;
      if (every == RepeatEvery.monthEnd && d.isBefore(DateTime(s.year, s.month, s.day))) continue;
      k++;
      yield d;
    }
  }

  /// Occurrences after [lastDone] up to and including [now].
  List<DateTime> dueUntil(DateTime now) {
    final out = <DateTime>[];
    for (final d in occurrences) {
      if (d.isAfter(now) || (end != null && d.isAfter(end!))) break;
      if (lastDone == null || d.isAfter(lastDone!)) out.add(d);
    }
    return out;
  }

  DateTime? nextAfter(DateTime now) {
    for (final d in occurrences) {
      if (end != null && d.isAfter(end!)) return null;
      if (d.isAfter(now)) return d;
    }
    return null;
  }

  Map<String, Object?> toJson() => {
    'id': id,
    'template': template.toJson(),
    'every': every.name,
    'start': start.millisecondsSinceEpoch,
    'end': end?.millisecondsSinceEpoch,
    'lastDone': lastDone?.millisecondsSinceEpoch,
  };

  factory RepeatRule.fromJson(Map<String, Object?> j) => RepeatRule(
    id: j['id'] as String,
    template: Txn.fromJson(Map<String, Object?>.from(j['template'] as Map)),
    every: RepeatEvery.values.asNameMap()[j['every']] ?? RepeatEvery.month,
    start: _date(j['start']),
    end: j['end'] == null ? null : _date(j['end']),
    lastDone: j['lastDone'] == null ? null : _date(j['lastDone']),
  );
}

/// A savings goal (PFinance, not in MM): [amount] to reach in [currency],
/// optionally by [deadline]. Progress is the balance of [accountIds] plus
/// what was put aside by hand ([manual]). Kept in the settings store, so it
/// travels with backups.
class Goal {
  Goal({
    String? id,
    required this.name,
    this.emoji = '',
    required this.amount,
    required this.currency,
    this.deadline,
    this.accountIds = const [],
    this.manual = 0,
    this.startSaved = 0,
    DateTime? created,
    this.achieved,
  }) : id = id ?? newId(),
       created = created ?? DateTime.now();
  final String id;
  final String name;
  final String emoji;
  final int amount; // minor units of [currency]
  final String currency;
  final DateTime? deadline; // last day counts
  final List<String> accountIds;
  final int manual; // put aside outside the linked accounts
  /// Progress when the goal was set: the pace runs from here to [amount].
  final int startSaved;
  final DateTime created;
  final DateTime? achieved;

  Goal copyWith({
    String? name,
    String? emoji,
    int? amount,
    String? currency,
    DateTime? Function()? deadline,
    List<String>? accountIds,
    int? manual,
    int? startSaved,
    DateTime? created,
    DateTime? Function()? achieved,
  }) => Goal(
    id: id,
    name: name ?? this.name,
    emoji: emoji ?? this.emoji,
    amount: amount ?? this.amount,
    currency: currency ?? this.currency,
    deadline: deadline != null ? deadline() : this.deadline,
    accountIds: accountIds ?? this.accountIds,
    manual: manual ?? this.manual,
    startSaved: startSaved ?? this.startSaved,
    created: created ?? this.created,
    achieved: achieved != null ? achieved() : this.achieved,
  );

  Map<String, Object?> toJson() => {
    'id': id,
    'name': name,
    if (emoji.isNotEmpty) 'emoji': emoji,
    'amount': amount,
    'currency': currency,
    if (deadline != null) 'deadline': deadline!.millisecondsSinceEpoch,
    'accountIds': accountIds,
    if (manual != 0) 'manual': manual,
    if (startSaved != 0) 'startSaved': startSaved,
    'created': created.millisecondsSinceEpoch,
    if (achieved != null) 'achieved': achieved!.millisecondsSinceEpoch,
  };

  factory Goal.fromJson(Map<String, Object?> j) => Goal(
    id: j['id'] as String?,
    name: j['name'] as String? ?? '',
    emoji: j['emoji'] as String? ?? '',
    amount: (j['amount'] as num?)?.toInt() ?? 0,
    currency: j['currency'] as String? ?? 'EUR',
    deadline: j['deadline'] is int ? DateTime.fromMillisecondsSinceEpoch(j['deadline'] as int) : null,
    accountIds: [for (final e in j['accountIds'] as List? ?? const []) e as String],
    manual: (j['manual'] as num?)?.toInt() ?? 0,
    startSaved: (j['startSaved'] as num?)?.toInt() ?? 0,
    created: _date(j['created']),
    achieved: j['achieved'] is int ? DateTime.fromMillisecondsSinceEpoch(j['achieved'] as int) : null,
  );
}
