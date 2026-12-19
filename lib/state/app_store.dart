import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';

import '../data/cloud_folder.dart';
import '../data/fx_rates.dart';
import '../data/local_backups.dart';
import '../data/mm_import.dart';
import '../data/models.dart';
import '../data/photos.dart';
import '../data/reminder.dart';
import '../data/repository.dart';
import '../data/sync_api.dart' show Access;
import '../l10n/l10n.dart' as l10n;
import '../ui/format.dart' as fmt;
import 'seed.dart';
import 'sync.dart';

enum StartPage { day, calendar, month, summary, stats, accounts }

/// User preferences (the "Більше → Налаштування" screen).
class Prefs {
  String themeId = 'aurora';
  ThemeMode themeMode = ThemeMode.system;
  String baseCurrency = 'EUR';
  int monthStartDay = 1; // 1..31, e.g. salary day; clamped to short months
  int monthStartShift = 0; // start on a weekend: 0 no change, 1 previous Friday, 2 next Monday
  int weekStart = DateTime.monday; // DateTime.monday..DateTime.sunday
  bool get weekStartsMonday => weekStart == DateTime.monday;
  StartPage startPage = StartPage.day;
  String incomeColor = 'accent'; // income: 'green', 'blue' or 'accent' (theme accent); expenses are always red
  bool showDecimals = true;
  bool subcategories = true;
  bool accountGroupsInPicker = false; // MM: the account picker shows groups first
  bool noteSuggestions = true;
  bool continueAfterSave = false;
  bool carryOver = false; // add the balance of earlier periods to "Разом"
  bool copyToToday = true; // a copied record gets today's date (else the original date)
  String? pin; // 4 digits; local convenience lock, not encryption
  // MM "Transaction Settings"
  int timeMode = 1; // 0: no time, 1: input only, 2: input and show in lists
  bool timeAsc = false; // records of a day: oldest first (MM «Зрост.») instead of newest first
  String swipe = 'tabs'; // 'tabs' (switch view tabs), 'period' (change period), 'delete', 'off'
  bool showNote = true; // MM «Показати деталі»: show the description after the note
  bool amountFirst = false; // MM «Порядок введення»: start from the amount
  bool weeklyPeriod = false; // MM «Налаштування періоду»: Тижні instead of Місяці
  bool copyPaste = true; // copy button for records
  // MM "Main currency": symbol in front ("€ 1,00") or behind ("1,00 €")
  bool currencyFront = false;
  // MM "Repeat Setting → Timing of reflection": on the date or whole period in advance
  bool repeatInAdvance = false;
  // MM "Transfer-Expense": transfers into these accounts count as expenses
  List<String> transferExpense = [];
  List<String> savedTags = [];
  int appIcon = 0;
  // MM "Card expense display": 'moment' (A) or 'balance' (B, payable/outstanding)
  String cardDisplay = 'moment';
  Map<String, double> rates = {}; // 1 unit of currency = rate × base
  bool autoRates = true; // refresh [rates] from the internet once a day
  int ratesUpdated = 0; // when [rates] were last fetched (ms)
  int lastBackup = 0; // when a backup file was last shared or saved (ms)
  bool autoBackup = true; // one automatic copy a day when records changed
  int lastAutoBackupDay = 0; // yyyymmdd of the last automatic copy
  bool installHintHidden = false; // «Додати на головний екран» dismissed
  bool biometrics = false; // Face ID / Touch ID instead of typing the PIN
  int lockAfter = 0; // seconds in the background before the PIN is asked again (iPhone app)
  bool reminder = false; // the daily «enter your records» notification (iPhone app)
  int reminderMinutes = 21 * 60; // its time, minutes past midnight
  bool reminderOnlyEmpty = true; // not on a day that already has records
  String statsChart = 'rose'; // main Statistics chart (StatsChart name)
  bool statsAverage = true; // average card above the Statistics chart
  String language = ''; // interface language (l10n.languages key); '' until chosen

  Map<String, Object?> toJson() => {
    'themeId': themeId,
    'themeMode': themeMode.name,
    'baseCurrency': baseCurrency,
    'monthStartDay': monthStartDay,
    'monthStartShift': monthStartShift,
    'weekStart': weekStart,
    'startPage': startPage.name,
    'incomeColor': incomeColor,
    'showDecimals': showDecimals,
    'subcategories': subcategories,
    'accountGroupsInPicker': accountGroupsInPicker,
    'noteSuggestions': noteSuggestions,
    'swipeTabsV1': true,
    'continueAfterSave': continueAfterSave,
    'carryOver': carryOver,
    'copyToToday': copyToToday,
    'pin': pin,
    'rates': rates,
    'autoRates': autoRates,
    'ratesUpdated': ratesUpdated,
    'lastBackup': lastBackup,
    'autoBackup': autoBackup,
    'lastAutoBackupDay': lastAutoBackupDay,
    'installHintHidden': installHintHidden,
    'biometrics': biometrics,
    'lockAfter': lockAfter,
    'reminder': reminder,
    'reminderMinutes': reminderMinutes,
    'reminderOnlyEmpty': reminderOnlyEmpty,
    'statsChart': statsChart,
    'statsAverage': statsAverage,
    'language': language,
    'timeMode': timeMode,
    'timeAsc': timeAsc,
    'swipe': swipe,
    'showNote': showNote,
    'amountFirst': amountFirst,
    'weeklyPeriod': weeklyPeriod,
    'copyPaste': copyPaste,
    'currencyFront': currencyFront,
    'repeatInAdvance': repeatInAdvance,
    'transferExpense': transferExpense,
    'savedTags': savedTags,
    'appIcon': appIcon,
    'cardDisplay': cardDisplay,
  };

  void apply(Map<String, Object?> j) {
    themeId = j['themeId'] as String? ?? themeId;
    themeMode = ThemeMode.values.asNameMap()[j['themeMode']] ?? themeMode;
    baseCurrency = j['baseCurrency'] as String? ?? baseCurrency;
    monthStartDay = (j['monthStartDay'] as num?)?.toInt() ?? monthStartDay;
    monthStartShift = (j['monthStartShift'] as num?)?.toInt() ?? monthStartShift;
    weekStart = (j['weekStart'] as num?)?.toInt() ?? (j['weekStartsMonday'] == false ? DateTime.sunday : weekStart);
    startPage = StartPage.values.asNameMap()[j['startPage']] ?? startPage;
    incomeColor = j['incomeColor'] as String? ?? (j['incomeBlue'] == true ? 'blue' : incomeColor);
    showDecimals = j['showDecimals'] as bool? ?? showDecimals;
    subcategories = j['subcategories'] as bool? ?? subcategories;
    accountGroupsInPicker = j['accountGroupsInPicker'] as bool? ?? accountGroupsInPicker;
    noteSuggestions = j['noteSuggestions'] as bool? ?? noteSuggestions;
    continueAfterSave = j['continueAfterSave'] as bool? ?? continueAfterSave;
    carryOver = j['carryOver'] as bool? ?? carryOver;
    copyToToday = j['copyToToday'] as bool? ?? copyToToday;
    pin = j['pin'] as String?;
    timeMode = (j['timeMode'] as num?)?.toInt() ?? timeMode;
    timeAsc = j['timeAsc'] as bool? ?? timeAsc;
    swipe = j['swipe'] as String? ?? swipe;
    showNote = j['showNote'] as bool? ?? showNote;
    amountFirst = j['amountFirst'] as bool? ?? amountFirst;
    weeklyPeriod = j['weeklyPeriod'] as bool? ?? weeklyPeriod;
    // Alex: a swipe must switch the view tabs, never delete records.
    if (j['swipeTabsV1'] != true) swipe = 'tabs';
    copyPaste = j['copyPaste'] as bool? ?? copyPaste;
    currencyFront = j['currencyFront'] as bool? ?? currencyFront;
    repeatInAdvance = j['repeatInAdvance'] as bool? ?? repeatInAdvance;
    if (j['cardDisplay'] is String) cardDisplay = j['cardDisplay'] as String;
    final te = j['transferExpense'];
    if (te is List) transferExpense = [for (final x in te) x as String];
    final st = j['savedTags'];
    if (st is List) savedTags = [for (final x in st) x as String];
    appIcon = (j['appIcon'] as num?)?.toInt() ?? appIcon;
    autoRates = j['autoRates'] as bool? ?? autoRates;
    ratesUpdated = (j['ratesUpdated'] as num?)?.toInt() ?? ratesUpdated;
    lastBackup = (j['lastBackup'] as num?)?.toInt() ?? lastBackup;
    autoBackup = j['autoBackup'] as bool? ?? autoBackup;
    lastAutoBackupDay = (j['lastAutoBackupDay'] as num?)?.toInt() ?? lastAutoBackupDay;
    installHintHidden = j['installHintHidden'] as bool? ?? installHintHidden;
    biometrics = j['biometrics'] as bool? ?? biometrics;
    lockAfter = (j['lockAfter'] as num?)?.toInt() ?? lockAfter;
    reminder = j['reminder'] as bool? ?? reminder;
    reminderMinutes = (j['reminderMinutes'] as num?)?.toInt() ?? reminderMinutes;
    reminderOnlyEmpty = j['reminderOnlyEmpty'] as bool? ?? reminderOnlyEmpty;
    statsChart = j['statsChart'] as String? ?? statsChart;
    statsAverage = j['statsAverage'] as bool? ?? statsAverage;
    language = j['language'] as String? ?? language;
    final r = j['rates'];
    if (r is Map) {
      rates = {for (final e in r.entries) e.key as String: (e.value as num).toDouble()};
    }
  }
}

/// Single source of truth for the UI. Keeps everything in memory (a personal
/// finance dataset is small) and writes every change through to [Repository].
class AppStore extends ChangeNotifier {
  /// The interface language the device asks for (see [l10n.languageFor]);
  /// set by main() before [load]. Null in tests, which then run in Ukrainian.
  static String? deviceLanguage;

  AppStore(this.repo);

  final Repository repo;

  List<Account> _accounts = [];
  List<Category> _categories = [];
  List<Txn> _txns = [];
  List<Budget> _budgets = [];
  List<RepeatRule> _repeats = [];
  List<Goal> _goals = [];
  List<Txn> _templates = [];

  final prefs = Prefs();
  bool unlocked = false;

  String get themeId => prefs.themeId;
  ThemeMode get themeMode => prefs.themeMode;
  String get baseCurrency => prefs.baseCurrency;

  // ---- Loading -----------------------------------------------------------

  /// Older MM imports wrote a foreign amount into the note ("Магазин (12.95
  /// UAH)"). Move it to the record's entered amount so notes stay clean.
  Future<void> _moveMmCurrencyNotes() async {
    final re = RegExp(r'^(.*?)\s*\((\d+(?:\.\d+)?) ([A-Z]{3})\)$');
    for (var i = 0; i < _txns.length; i++) {
      final t = _txns[i];
      final m = re.firstMatch(t.note);
      if (m == null || t.enteredCur != null) continue;
      final cur = m[3]!;
      if (cur == account(t.accountId)?.currency) continue;
      final v = double.parse(m[2]!);
      var k = 1;
      for (var d = 0; d < fmt.decimalsOf(cur); d++) {
        k *= 10;
      }
      final j = t.toJson()
        ..['note'] = m[1]!.trim()
        ..['enteredAmount'] = (v * k).round()
        ..['enteredCur'] = cur;
      _txns[i] = Txn.fromJson(j);
      await repo.put(_txns[i]);
    }
  }

  Future<void> load() async {
    access = Access.fromJson(await repo.getMeta('access'));
    _accounts = await repo.loadAccounts();
    _categories = await repo.loadCategories();
    _txns = await repo.loadTxns();
    _addPlaceholders();
    await _moveMmCurrencyNotes();
    _budgets = await repo.loadBudgets();
    final p = await repo.getSetting('prefs');
    if (p is Map) prefs.apply(Map<String, Object?>.from(p));
    // A new install speaks the device's language; one from before languages
    // existed stays Ukrainian. Set before seeding so the starter accounts
    // get names in that language.
    if (!l10n.languages.containsKey(prefs.language)) prefs.language = p is Map ? 'uk' : (deviceLanguage ?? 'uk');
    l10n.lang = prefs.language;
    if (await repo.getSetting('seeded') != true) {
      await _seed();
    }
    await _loadLists();
    final fx = await repo.getSetting('fxDays');
    _fxDays = {
      if (fx is Map)
        for (final e in fx.entries) e.key as String: {for (final r in (e.value as Map).entries) r.key as String: (r.value as num).toDouble()},
    };
    await runRepeats();
    unlocked = prefs.pin == null;
    fmt.showDecimals = prefs.showDecimals;
    fmt.currencyFront = prefs.currencyFront;
    _sortTxns();
    await _loadPhotos();
    notifyListeners();
    unawaited(fillDayRates());
    unawaited(refreshRates());
  }

  // ---- Photos --------------------------------------------------------------

  /// Ids of the photos kept on this device.
  Set<String> _photoIds = {};

  /// The photos of [t] that are on this device (a record synced from another
  /// device carries ids of pictures that are not here).
  List<String> photosOf(Txn t) => [
    for (final p in t.photos)
      if (_photoIds.contains(p)) p,
  ];

  bool hasPhoto(String id) => _photoIds.contains(id);

  Future<void> _loadPhotos() async {
    try {
      _photoIds = (await listPhotos()).toSet();
      // Records that left the trash (deleted over 30 days ago) let their
      // photos go.
      final since = DateTime.now().subtract(const Duration(days: 30));
      final kept = {
        for (final t in _txns)
          if (!t.deleted || t.updatedAt.isAfter(since)) ...t.photos,
      };
      for (final t in _txns) {
        if (!t.deleted || t.updatedAt.isAfter(since)) continue;
        for (final p in t.photos) {
          if (_photoIds.contains(p) && !kept.contains(p)) await dropPhoto(p);
        }
      }
    } catch (_) {
      // No storage for photos here (tests without a device folder).
    }
  }

  /// Keeps a picture on this device; its id goes into [Txn.photos].
  Future<String> addPhoto(Uint8List bytes) async {
    final id = newId();
    await savePhoto(id, bytes);
    _photoIds.add(id);
    return id;
  }

  Future<void> dropPhoto(String id) async {
    _photoIds.remove(id);
    await deletePhoto(id);
  }

  Future<void> _loadLists() async {
    final r = await repo.getSetting('repeats');
    _repeats = [
      if (r is List)
        for (final e in r) RepeatRule.fromJson(Map<String, Object?>.from(e as Map)),
    ];
    final gs = await repo.getSetting('goals');
    _goals = [
      if (gs is List)
        for (final e in gs) Goal.fromJson(Map<String, Object?>.from(e as Map)),
    ];
    final tp = await repo.getSetting('templates');
    _templates = [
      if (tp is List)
        for (final e in tp) Txn.fromJson(Map<String, Object?>.from(e as Map)),
    ];
  }

  // ---- Sync ----------------------------------------------------------------

  /// Cloud sync (off until signed in). Started by main() after [load].
  late final Syncer sync = Syncer(this);

  /// What this user may do in the data (a member of shared accounting can
  /// have limited rights; see supabase/003_permissions.sql).
  Access access = Access.owner;

  void setAccess(Access a) {
    if (a == access) return;
    access = a;
    notifyListeners();
  }

  /// «Лише перегляд»: nothing can be added or changed.
  bool get readOnly => access.readOnly;

  /// May change accounts, categories, budgets, goals, recurring records,
  /// templates and the shared settings (the owner and full members).
  bool get canEditSetup => access.full;

  /// May add records at all.
  bool get canAddTxn => !access.readOnly && (access.role != 'edit' || access.accounts == null || access.accounts!.isNotEmpty);

  /// May change or delete [t].
  bool canWriteTxn(Txn t) => access.canWriteTxn(t.accountId, t.toAccountId);

  /// A member with chosen accounts sees transfers to accounts that are not
  /// shared with them: those get a stand-in «Інший рахунок».
  void _addPlaceholders() {
    if (!access.limited) return;
    final known = {for (final a in _accounts) a.id};
    for (final t in _txns) {
      for (final id in [t.accountId, t.toAccountId]) {
        if (id == null || id.isEmpty || known.contains(id)) continue;
        known.add(id);
        final other = account(id == t.accountId ? t.toAccountId : t.accountId);
        _accounts.add(
          Account(
            id: id,
            name: l10n.tr('Інший рахунок'),
            kind: AccountKind.other,
            currency: t.toAmount == null ? (other?.currency ?? baseCurrency) : baseCurrency,
            archived: true,
            includeInTotal: false,
            sort: 1 << 30,
            placeholder: true,
          ),
        );
      }
    }
  }

  /// The sync state changed (signed in or out, an exchange started or ended).
  void syncChanged() => notifyListeners();

  /// Re-reads the data after the sync brought changes from other devices.
  /// Unlike [load] it keeps the PIN lock state and does not seed.
  Future<void> reloadData() async {
    _accounts = await repo.loadAccounts();
    _categories = await repo.loadCategories();
    _txns = await repo.loadTxns();
    _addPlaceholders();
    _budgets = await repo.loadBudgets();
    final p = await repo.getSetting('prefs');
    if (p is Map) prefs.apply(Map<String, Object?>.from(p));
    if (!l10n.languages.containsKey(prefs.language)) prefs.language = 'uk';
    l10n.lang = prefs.language;
    fmt.showDecimals = prefs.showDecimals;
    fmt.currencyFront = prefs.currencyFront;
    await _loadLists();
    _sortTxns();
    notifyListeners();
    unawaited(fillDayRates());
  }

  /// Today's rates for the extra currencies. With [force] false it runs only
  /// when «Оновлювати щодня» is on and the rates are older than today.
  /// Returns how many rates were updated, or null when offline.
  Future<int?> refreshRates({bool force = false, Iterable<String> extra = const []}) async {
    final now = DateTime.now();
    final last = DateTime.fromMillisecondsSinceEpoch(prefs.ratesUpdated);
    if (!force && (!prefs.autoRates || (last.year == now.year && last.month == now.month && last.day == now.day))) return 0;
    final codes = {...currenciesInUse, ...prefs.rates.keys, ...extra}.where((c) => c != baseCurrency);
    if (codes.isEmpty) return 0;
    final got = await fetchRatesNow(baseCurrency);
    if (got == null) return null;
    var n = 0;
    await updatePrefs((p) {
      final next = {...p.rates};
      for (final c in codes) {
        final r = got[c];
        if (r != null) {
          next[c] = r;
          n++;
        }
      }
      p.rates = next;
      p.ratesUpdated = now.millisecondsSinceEpoch;
    });
    return n;
  }

  String _reminderPlan = '';

  /// Plans the daily reminder again when something it depends on changed:
  /// the settings, the day, the language or whether today has records.
  Future<void> syncReminder({DateTime? now}) async {
    if (!reminderSupported) return;
    now ??= DateTime.now();
    final p = prefs;
    final today = _txns.any((t) => !t.deleted && t.date.year == now!.year && t.date.month == now.month && t.date.day == now.day);
    final plan = '${p.reminder} ${p.reminderMinutes} ${p.reminderOnlyEmpty} ${now.year}-${now.month}-${now.day} $today ${l10n.lang}';
    if (plan == _reminderPlan) return;
    _reminderPlan = plan;
    if (!p.reminder) return planReminders();
    final title = l10n.tr('Час внести записи'), body = l10n.tr('Не забудь додати сьогоднішні витрати й доходи.');
    if (!p.reminderOnlyEmpty) return planReminders(minutes: p.reminderMinutes, title: title, body: body);
    return planReminders(times: reminderTimes(now, p.reminderMinutes, skipToday: today), title: title, body: body);
  }

  bool _autoBackupRunning = false;

  /// The automatic copy (MM: «AUTO» files): once a day, when records changed
  /// since the last copy. It goes to the chosen folder (iCloud Drive) when
  /// there is one, otherwise into the app itself; only the newest
  /// [autoBackupsKept] automatic copies are kept. True when a copy was made.
  ///
  /// [leaving]: the person is leaving the app; today's copy is written again
  /// when anything changed since it, so it always holds the latest records.
  Future<bool> autoBackup({DateTime? now, bool leaving = false}) async {
    now ??= DateTime.now();
    final day = now.year * 10000 + now.month * 100 + now.day;
    if (!prefs.autoBackup || _autoBackupRunning || (prefs.lastAutoBackupDay == day && !leaving)) return false;
    final last = DateTime.fromMillisecondsSinceEpoch(prefs.lastBackup);
    if (!_txns.any((t) => t.updatedAt.isAfter(last))) return false;
    _autoBackupRunning = true;
    try {
      final bytes = Uint8List.fromList(utf8.encode(await exportJson()));
      final name = autoBackupName(now);
      var place = BackupPlace.device;
      try {
        if (cloudFolderSupported && await cloudFolderName() != null) {
          await BackupPlace.cloudFolder.save(name, bytes, now);
          place = BackupPlace.cloudFolder;
        }
      } catch (_) {
        // The folder is out of reach (no iCloud, folder deleted).
      }
      if (!place.cloud) await place.save(name, bytes, now);
      final old = (await place.list()).where((b) => isAutoBackup(b.name)).skip(autoBackupsKept);
      for (final b in old) {
        await place.delete(b.name);
      }
      final at = now.millisecondsSinceEpoch;
      await updatePrefs((p) {
        p.lastBackup = at;
        p.lastAutoBackupDay = day;
      });
      return true;
    } catch (_) {
      return false;
    } finally {
      _autoBackupRunning = false;
    }
  }

  /// Remember that the data was just backed up.
  Future<void> markBackedUp() => updatePrefs((p) => p.lastBackup = DateTime.now().millisecondsSinceEpoch);

  /// Replaceable in tests.
  Future<Map<String, double>?> Function(String base) fetchRatesNow = fetchLatestRates;

  Future<void> _seed() async {
    // No starter categories: the user creates their own.
    for (final a in defaultAccounts()) {
      _accounts.add(a);
      await repo.put(a);
    }
    prefs.rates = {'UAH': 0.022, 'USD': 0.92};
    await repo.setSetting('prefs', prefs.toJson());
    await repo.setSetting('seeded', true);
  }

  void _sortTxns() => _txns.sort((a, b) {
    final c = b.date.compareTo(a.date);
    return c != 0 ? c : b.updatedAt.compareTo(a.updatedAt);
  });

  // ---- Periods -----------------------------------------------------------

  /// First day of the accounting month [year]/[month]: "month starts on day N"
  /// (clamped to the month's length), moved off a weekend if so chosen.
  DateTime periodStart(int year, int month) {
    final last = DateTime(year, month + 1, 0).day;
    final d = DateTime(year, month, math.min(prefs.monthStartDay, last));
    return switch ((prefs.monthStartShift, d.weekday)) {
      (1, DateTime.saturday) => DateTime(d.year, d.month, d.day - 1),
      (1, DateTime.sunday) => DateTime(d.year, d.month, d.day - 2),
      (2, DateTime.saturday) => DateTime(d.year, d.month, d.day + 2),
      (2, DateTime.sunday) => DateTime(d.year, d.month, d.day + 1),
      _ => d,
    };
  }

  /// The accounting month that contains [d] (respects "month starts on day N").
  DateTime periodOf(DateTime d) {
    var m = DateTime(d.year, d.month);
    if (d.isBefore(periodStart(m.year, m.month))) m = DateTime(m.year, m.month - 1);
    if (!d.isBefore(periodStart(m.year, m.month + 1))) m = DateTime(m.year, m.month + 1);
    return m;
  }

  DateTime get currentPeriod => periodOf(DateTime.now());

  /// First day of the week holding [d] («Початок тижня»).
  DateTime weekOf(DateTime d) => DateTime(d.year, d.month, d.day - (d.weekday - prefs.weekStart) % 7);

  ({DateTime start, DateTime end}) weekRange(DateTime week) {
    final s = weekOf(week);
    return (start: s, end: DateTime(s.year, s.month, s.day + 7));
  }

  ({DateTime start, DateTime end}) periodRange(DateTime month) => (start: periodStart(month.year, month.month), end: periodStart(month.year, month.month + 1));

  /// The accounting year: from the start of its January to the next one's.
  ({DateTime start, DateTime end}) yearRange(int year) => (start: periodStart(year, 1), end: periodStart(year + 1, 1));

  // ---- Views -------------------------------------------------------------

  List<Account> get accounts => _accounts.where((a) => !a.deleted && !a.placeholder).toList()..sort((a, b) => a.sort.compareTo(b.sort));
  List<Account> get deletedAccounts => _accounts.where((a) => a.deleted).toList();
  List<Account> get activeAccounts => accounts.where((a) => !a.archived).toList();

  /// Top-level categories of a type.
  List<Category> categoriesOf(TxType type) =>
      _categories.where((c) => !c.deleted && c.type == type && c.parentId == null).toList()..sort((a, b) => a.sort.compareTo(b.sort));

  List<Category> subcategoriesOf(String parentId) =>
      _categories.where((c) => !c.deleted && c.parentId == parentId).toList()..sort((a, b) => a.sort.compareTo(b.sort));

  List<Txn> get txns => _txns.where((t) => !t.deleted).toList();
  List<Budget> get budgets => _budgets.where((b) => !b.deleted).toList();

  Account? account(String? id) => _accounts.where((a) => a.id == id).firstOrNull;
  Category? category(String? id) => _categories.where((c) => c.id == id).firstOrNull;

  /// Top-level category of a transaction (a sub-category resolves to its parent).
  Category? topCategory(String? id) {
    final c = category(id);
    if (c?.parentId != null) return category(c!.parentId);
    return c;
  }

  String currencyOf(Txn t) => account(t.accountId)?.currency ?? baseCurrency;

  List<Txn> txnsInPeriod(DateTime month) {
    final r = periodRange(month);
    return txns.where((t) => !t.date.isBefore(r.start) && t.date.isBefore(r.end)).toList();
  }

  // Kept for older call sites/tests.
  List<Txn> txnsInMonth(DateTime month) => txnsInPeriod(month);

  List<Txn> txnsOnDay(DateTime d) => txns.where((t) => t.date.year == d.year && t.date.month == d.month && t.date.day == d.day).toList();

  /// Converts minor units of [currency] to minor units of the base currency
  /// using the manual rates in settings.
  int toBase(int minor, String currency) {
    if (currency == baseCurrency) return minor;
    final rate = prefs.rates[currency];
    if (rate == null) return 0;
    final from = fmt.decimalsOf(currency), to = fmt.decimalsOf(baseCurrency);
    var v = minor * rate;
    for (var i = from; i < to; i++) {
      v *= 10;
    }
    for (var i = to; i < from; i++) {
      v /= 10;
    }
    return v.round();
  }

  /// Whether [t] has a value in the base currency: the base currency itself,
  /// its day value, or a rate in «Додаткові валюти». Without one it counts as 0.
  bool hasBaseValue(Txn t) {
    final cur = currencyOf(t);
    return cur == baseCurrency || (t.atBase != null && t.atBaseCur == baseCurrency) || prefs.rates.containsKey(cur);
  }

  bool hasRate(String currency) => currency == baseCurrency || prefs.rates.containsKey(currency);

  /// Value in the base currency at the rate of the record's day when known
  /// (stamped by [fillDayRates]), otherwise at the current manual rate.
  /// Converts between any two currencies at the current manual rates; null
  /// when a rate is missing.
  int? convertNow(int minor, String from, String to) {
    if (from == to) return minor;
    final rf = from == baseCurrency ? 1.0 : prefs.rates[from];
    final rt = to == baseCurrency ? 1.0 : prefs.rates[to];
    if (rf == null || rt == null || rt == 0) return null;
    return _convert(minor, from, to, rf / rt);
  }

  /// The amount as the user typed it (a foreign currency if so), for display.
  int shownAmount(Txn t) => t.enteredAmount ?? t.amount;
  String shownCurrency(Txn t) => t.enteredCur ?? currencyOf(t);

  /// A repeat template in the base currency, from the amount as entered
  /// (US\$ 2,99 stays US\$ 2,99 whatever the card's currency).
  int repeatBase(Txn t) => t.enteredAmount != null && t.enteredCur != null ? toBase(t.enteredAmount!, t.enteredCur!) : baseAmount(t);

  /// The repeat a record came from (MM shows its period on the record): same
  /// type, account, category and note (MM may add "(2,99 \$)" to the note).
  RepeatRule? repeatOf(Txn t) {
    for (final r in _repeats) {
      final x = r.template;
      if (x.type != t.type || x.accountId != t.accountId || x.categoryId != t.categoryId) continue;
      if (x.note.isEmpty ? t.note.isEmpty && x.amount == t.amount : t.note == x.note || t.note.startsWith('${x.note} (')) return r;
    }
    return null;
  }

  int baseAmount(Txn t) {
    final cur = currencyOf(t);
    if (cur == baseCurrency) return t.amount;
    if (t.atBase != null && t.atBaseCur == baseCurrency) return t.atBase!;
    return toBase(t.amount, cur);
  }

  // ---- Rates of the record's day ---------------------------------------------

  /// Daily rates per "BASE:YYYY-MM-DD": currency → value of 1 unit in base.
  /// An empty map means the day has no published rates.
  Map<String, Map<String, double>> _fxDays = {};

  /// Fetches one day's rates for [base] (1 unit of currency = rate × base).
  /// Replaceable in tests.
  Future<Map<String, double>?> Function(DateTime day, String base) fetchDayRates = fetchDailyRates;

  Future<void>? _fillRun;
  bool _fillAgain = false;

  static String _dayKey(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  bool _needsRate(Txn t) => !t.deleted && currencyOf(t) != baseCurrency && (t.atBase == null || t.atBaseCur != baseCurrency);

  /// Stamps every foreign-currency record with its value in the base currency
  /// at the rate of its day. Days are fetched once and cached; future days
  /// wait until they come. Runs in the background.
  Future<void> fillDayRates({DateTime? now, int maxDays = 400}) {
    if (_fillRun != null) {
      _fillAgain = true; // records changed meanwhile: run once more
      return _fillRun!;
    }
    return _fillRun = () async {
      try {
        do {
          _fillAgain = false;
          await _fillOnce(now, maxDays);
        } while (_fillAgain);
      } finally {
        _fillRun = null;
      }
    }();
  }

  Future<void> _fillOnce(DateTime? now, int maxDays) async {
    {
      final today = now ?? DateTime.now();
      final base = baseCurrency;
      final byDay = <String, List<Txn>>{};
      for (final t in _txns) {
        if (!_needsRate(t) || t.date.isAfter(today)) continue;
        (byDay[_dayKey(t.date)] ??= []).add(t);
      }
      if (byDay.isEmpty) return;
      final days = byDay.keys.toList()..sort((a, b) => b.compareTo(a)); // newest first
      var fetched = 0, changed = false;
      for (final day in days) {
        final key = '$base:$day';
        var rates = _fxDays[key];
        if (rates == null) {
          if (fetched >= maxDays) continue;
          fetched++;
          final r = await fetchDayRates(DateTime.parse(day), base);
          if (r == null) continue; // offline: try again next time
          rates = _fxDays[key] = r;
          if (fetched % 20 == 0) await repo.setSetting('fxDays', _fxDays);
        }
        for (final t in byDay[day]!) {
          final rate = rates[currencyOf(t)];
          if (rate == null) continue;
          final i = _txns.indexWhere((x) => x.id == t.id);
          if (i < 0 || !_needsRate(_txns[i])) continue;
          final v = _convert(t.amount, currencyOf(t), base, rate);
          final s = _txns[i].withBase(v, base);
          _txns[i] = s;
          await repo.put(s);
          changed = true;
        }
      }
      await repo.setSetting('fxDays', _fxDays);
      if (changed) notifyListeners();
    }
  }

  /// Value of 1 unit of [cur] in the base currency on [day]: from records of
  /// that day that already carry their day value (MM's own rate), else from
  /// the cached daily rates. Null when that day's rate isn't known yet.
  double? dayRate(DateTime day, String cur) {
    final base = baseCurrency;
    if (cur == base) return 1;
    final key = _dayKey(day);
    for (final t in _txns) {
      if (t.deleted || t.amount == 0 || t.atBase == null || t.atBaseCur != base) continue;
      if (currencyOf(t) != cur || _dayKey(t.date) != key) continue;
      return _major(t.atBase!, base) / _major(t.amount, cur);
    }
    return _fxDays['$base:$key']?[cur];
  }

  /// Loads [day]'s rates when they aren't cached (for [dayRate]).
  Future<void> loadDayRates(DateTime day) async {
    final key = '$baseCurrency:${_dayKey(day)}';
    if (_fxDays.containsKey(key) || day.isAfter(DateTime.now())) return;
    final r = await fetchDayRates(DateTime(day.year, day.month, day.day), baseCurrency);
    if (r == null) return;
    _fxDays[key] = r;
    await repo.setSetting('fxDays', _fxDays);
    notifyListeners();
  }

  /// [minor] of [cur] converted with a rate in major units.
  int convertAt(int minor, String cur, double rate) => _convert(minor, cur, baseCurrency, rate);

  static double _major(int minor, String cur) {
    var v = minor.toDouble();
    for (var i = 0; i < fmt.decimalsOf(cur); i++) {
      v /= 10;
    }
    return v;
  }

  int _convert(int minor, String from, String to, double rate) {
    final f = fmt.decimalsOf(from), d = fmt.decimalsOf(to);
    var v = minor * rate;
    for (var i = f; i < d; i++) {
      v *= 10;
    }
    for (var i = d; i < f; i++) {
      v /= 10;
    }
    return v.round();
  }

  int balanceOf(Account a) {
    var b = a.initialBalance;
    for (final t in txns) {
      if (t.accountId == a.id) {
        b += t.type == TxType.income ? t.amount : -t.amount;
      }
      if (t.type == TxType.transfer && t.toAccountId == a.id) {
        b += t.toAmount ?? t.amount;
      }
    }
    return b;
  }

  /// Balance of [a] at the end of [day] (inclusive).
  int balanceAt(Account a, DateTime day) {
    final end = DateTime(day.year, day.month, day.day + 1);
    var b = a.initialBalance;
    for (final t in txns) {
      if (!t.date.isBefore(end)) continue;
      if (t.accountId == a.id) b += t.type == TxType.income ? t.amount : -t.amount;
      if (t.type == TxType.transfer && t.toAccountId == a.id) b += t.toAmount ?? t.amount;
    }
    return b;
  }

  /// Card cycle (MM "B. As balance"): what the last closed statement still
  /// owes (payable, due on the next pay day) and what the current, still open
  /// cycle has changed the balance (outstanding). Both are negative when owed/spent.
  ({int payable, int outstanding, DateTime settled, DateTime due})? cardCycle(Account a, {DateTime? now}) {
    final sd = a.settleDay;
    if (sd == null) return null;
    final today = now ?? DateTime.now();
    DateTime clampDay(int y, int m, int d) {
      final last = DateTime(y, m + 1, 0).day;
      return DateTime(y, m, d > last ? last : d);
    }

    var settled = clampDay(today.year, today.month, sd);
    if (settled.isAfter(DateTime(today.year, today.month, today.day))) settled = clampDay(today.year, today.month - 1, sd);
    final pd = a.payDay ?? sd;
    var due = clampDay(settled.year, settled.month, pd);
    if (!due.isAfter(settled)) due = clampDay(settled.year, settled.month + 1, pd);
    final atSettle = balanceAt(a, settled);
    final now0 = balanceOf(a);
    return (payable: atSettle < 0 ? atSettle : 0, outstanding: now0 - atSettle, settled: settled, due: due);
  }

  /// Assets, liabilities and net worth in base currency.
  ({int assets, int liabilities, int total}) netWorthBase() {
    var assets = 0, liab = 0;
    for (final a in accounts.where((a) => a.includeInTotal)) {
      final v = toBase(balanceOf(a), a.currency);
      if (v >= 0) {
        assets += v;
      } else {
        liab += v;
      }
    }
    return (assets: assets, liabilities: liab, total: assets + liab);
  }

  /// Net worth per currency over accounts included in totals.
  Map<String, int> netWorth() {
    final m = <String, int>{};
    for (final a in accounts.where((a) => a.includeInTotal)) {
      m[a.currency] = (m[a.currency] ?? 0) + balanceOf(a);
    }
    return m;
  }

  /// How a record counts in income/expense totals. Transfers count too when
  /// one side is a "transfer-expense" account (MM): money going into it is an
  /// expense, money coming back out of it is income.
  TxType? flowOf(Txn t) {
    if (t.type != TxType.transfer) return t.type;
    final te = prefs.transferExpense;
    final into = te.contains(t.toAccountId), outOf = te.contains(t.accountId);
    if (into && !outOf) return TxType.expense;
    if (outOf && !into) return TxType.income;
    return null;
  }

  /// Income / expense sums per currency.
  ({Map<String, int> income, Map<String, int> expense}) totals(Iterable<Txn> list) {
    final inc = <String, int>{}, exp = <String, int>{};
    for (final t in list) {
      final cur = currencyOf(t);
      final f = flowOf(t);
      if (f == TxType.income) inc[cur] = (inc[cur] ?? 0) + t.amount;
      if (f == TxType.expense) exp[cur] = (exp[cur] ?? 0) + t.amount;
    }
    return (income: inc, expense: exp);
  }

  /// Income / expense in base currency.
  ({int income, int expense}) totalsBase(Iterable<Txn> list) {
    var inc = 0, exp = 0;
    for (final t in list) {
      final f = flowOf(t);
      if (f == TxType.income) inc += baseAmount(t);
      if (f == TxType.expense) exp += baseAmount(t);
    }
    return (income: inc, expense: exp);
  }

  List<String> get currenciesInUse => {baseCurrency, ...accounts.map((a) => a.currency)}.toList();

  /// Notes of split-receipt parts (and record notes) containing [prefix]
  /// for a part's own note field; the part's category first. All matches.
  List<String> partNoteSuggestions(String? categoryId, String prefix) => noteSuggestions(categoryId, prefix);

  /// Every earlier note containing [prefix] (record notes and split-part
  /// notes), most used first. Notes of the chosen category (with its
  /// subcategories) come first, then the rest, so a category without
  /// matching notes still gets suggestions. A transfer gets the notes of
  /// other transfers; other records never get transfer notes.
  List<String> noteSuggestions(String? categoryId, String prefix, {bool transfer = false}) {
    if (!prefs.noteSuggestions) return const [];
    final q = prefix.toLowerCase();
    final own = <String>{?categoryId, if (categoryId != null) ...subcategoriesOf(categoryId).map((c) => c.id)};
    final mine = <String, int>{}, other = <String, int>{};
    for (final t in txns) {
      if ((t.type == TxType.transfer) != transfer) continue;
      for (final n in {t.note, t.partNote}) {
        if (n.isEmpty || (q.isNotEmpty && !n.toLowerCase().contains(q))) continue;
        final m = transfer || own.isEmpty || own.contains(t.categoryId) ? mine : other;
        m[n] = (m[n] ?? 0) + 1;
      }
    }
    List<String> ranked(Map<String, int> m) => m.keys.toList()..sort((a, b) => m[b]!.compareTo(m[a]!));
    return {...ranked(mine), ...ranked(other)}.toList();
  }

  // ---- Mutations ---------------------------------------------------------

  Future<void> _save(Entity e) async {
    await repo.put(e);
    notifyListeners();
  }

  void _replace<T extends Entity>(List<T> list, T e) {
    final i = list.indexWhere((x) => x.id == e.id);
    if (i >= 0) {
      list[i] = e;
    } else {
      list.add(e);
    }
  }

  Future<void> saveAccount(Account a) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _replace(_accounts, a);
    await _save(a);
  }

  Future<void> saveCategory(Category c) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _replace(_categories, c);
    await _save(c);
  }

  Future<void> saveTxn(Txn t) async {
    if (!canWriteTxn(t)) return; // limited rights in shared accounting
    final old = _txns.where((x) => x.id == t.id).firstOrNull;
    // A changed amount, day or account needs the rate again.
    if (t.atBase != null && old != null && (old.amount != t.amount || old.accountId != t.accountId || _dayKey(old.date) != _dayKey(t.date))) {
      t = t.withBase(null, null);
    }
    t = _withHistory(t, old);
    _replace(_txns, t);
    _sortTxns();
    await _save(t);
    if (_needsRate(t)) unawaited(fillDayRates());
  }

  /// Who is saving: the sync account's email, empty without sync.
  String get _me => sync.session?.email ?? '';

  /// [t] as saved now: by whom, and the earlier versions (the old one added
  /// when a person changed what the record says; deleting or restoring
  /// keeps the list as it is).
  Txn _withHistory(Txn t, Txn? old) {
    var history = old?.history ?? const <TxnRev>[];
    if (old != null && !old.deleted && !t.deleted && !_sameContent(old.content, t.content)) {
      history = [...history, TxnRev(at: old.updatedAt, by: old.by, content: old.content)];
      if (history.length > TxnRev.keep) history = history.sublist(history.length - TxnRev.keep);
    }
    return t.withMeta(by: _me, history: history);
  }

  static bool _sameContent(Map<String, Object?> a, Map<String, Object?> b) => {...a.keys, ...b.keys}.every((k) => TxnRev.same(a[k], b[k]));

  /// Deleted records of the last [days] days, newest deletion first; one
  /// record per split receipt.
  List<Txn> trash({int days = 30}) {
    final since = DateTime.now().subtract(Duration(days: days));
    final seen = <String>{};
    final out = <Txn>[];
    final list = _txns.where((t) => t.deleted && t.updatedAt.isAfter(since)).toList()
      ..sort((a, b) {
        // Deleted in the same minute (a reset, a receipt): newest record first.
        final c = (b.updatedAt.millisecondsSinceEpoch ~/ 60000).compareTo(a.updatedAt.millisecondsSinceEpoch ~/ 60000);
        return c != 0 ? c : b.date.compareTo(a.date);
      });
    for (final t in list) {
      if (t.splitId != null && !seen.add(t.splitId!)) continue;
      final a = account(t.accountId);
      if (a == null || a.deleted) continue; // its account is gone too
      out.add(t);
    }
    return out;
  }

  /// The deleted parts of the receipt [t] belongs to that went with it.
  List<Txn> deletedWith(Txn t) => t.splitId == null
      ? [t]
      : _txns.where((x) => x.splitId == t.splitId && x.deleted && x.updatedAt.difference(t.updatedAt).inSeconds.abs() < 60).toList();

  /// Puts [t] back to how it was in [rev] (the current version goes to history).
  Future<void> revertTxn(Txn t, TxnRev rev) => saveTxn(t.withContent(rev.content));

  Future<void> deleteTxn(Txn t) async {
    if (t.splitId == null) return saveTxn(t.copyWith(deleted: true));
    // A split receipt is deleted as a whole.
    for (final x in splitParts(t.splitId!)) {
      await saveTxn(x.copyWith(deleted: true));
    }
  }

  /// The parts of a split receipt, biggest first.
  List<Txn> splitParts(String splitId) => _txns.where((t) => !t.deleted && t.splitId == splitId).toList()..sort((a, b) => b.amount.compareTo(a.amount));

  /// The whole receipt a split part belongs to, in the account currency.
  int splitTotal(String splitId) => splitParts(splitId).fold(0, (s, t) => s + t.amount);

  /// Saves a split receipt: [parts] replace the old parts of their group.
  Future<void> saveSplit(List<Txn> parts, {String? oldSplitId}) async {
    final keep = {for (final t in parts) t.id};
    if (oldSplitId != null) {
      for (final x in splitParts(oldSplitId)) {
        if (!keep.contains(x.id)) await saveTxn(x.copyWith(deleted: true));
      }
    }
    for (final t in parts) {
      await saveTxn(t);
    }
  }

  /// Restores a deleted record (and the parts of its split receipt deleted
  /// with it): right after deleting, or later from the trash.
  Future<void> restoreTxn(Txn t) async {
    final cur = _txns.where((x) => x.id == t.id).firstOrNull ?? t;
    for (final x in deletedWith(cur)) {
      await saveTxn(x.copyWith(deleted: false));
    }
  }

  Future<void> saveBudget(Budget b) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _replace(_budgets, b);
    await _save(b);
  }

  // ---- Repeating records ---------------------------------------------------

  List<RepeatRule> get repeats => List.unmodifiable(_repeats);

  // ---- Savings goals ------------------------------------------------------

  List<Goal> get goals => List.unmodifiable(_goals);

  Future<void> saveGoal(Goal g) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    final i = _goals.indexWhere((x) => x.id == g.id);
    if (i >= 0) {
      _goals[i] = g;
    } else {
      _goals.add(g);
    }
    await repo.setSetting('goals', [for (final x in _goals) x.toJson()]);
    notifyListeners();
  }

  Future<void> deleteGoal(Goal g) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _goals.removeWhere((x) => x.id == g.id);
    await repo.setSetting('goals', [for (final x in _goals) x.toJson()]);
    notifyListeners();
  }

  /// What [g] has gathered by the end of [day] (today when null), in the
  /// goal's currency: its accounts' balances plus the amount set by hand.
  int goalSaved(Goal g, [DateTime? day]) {
    var v = g.manual;
    for (final id in g.accountIds) {
      final a = account(id);
      if (a == null) continue;
      final b = day == null ? balanceOf(a) : balanceAt(a, day);
      v += convertNow(b, a.currency, g.currency) ?? 0;
    }
    return v;
  }

  /// Pace of [g] on [now]: what to put aside per month to make the deadline,
  /// how far behind the straight line from creation to deadline it is, and
  /// the average monthly growth of the last three months.
  ({int saved, int left, int monthsLeft, int? perMonth, int behind, int avg3}) goalPace(Goal g, {DateTime? now}) {
    final today = now ?? DateTime.now();
    final saved = goalSaved(g);
    final left = math.max(0, g.amount - saved);
    final d = g.deadline;
    var months = 0;
    int? perMonth;
    var behind = 0;
    if (d != null && left > 0) {
      months = math.max(1, (d.year - today.year) * 12 + d.month - today.month);
      perMonth = (left / months).ceil();
      final total = d.difference(g.created).inMinutes;
      if (total > 0) {
        final part = (today.difference(g.created).inMinutes / total).clamp(0.0, 1.0);
        // The straight line starts from what the goal's current accounts and
        // manual amount held on the day it was set, so editing the accounts
        // later moves the start with them; it never starts above the target.
        final start = math.min(g.amount, goalSaved(g, g.created));
        final expected = start + ((g.amount - start) * part).round();
        behind = math.max(0, expected - saved);
      }
    }
    final back = DateTime(today.year, today.month - 3, today.day);
    final avg3 = g.accountIds.isEmpty ? 0 : ((saved - goalSaved(g, back)) / 3).round();
    return (saved: saved, left: left, monthsLeft: months, perMonth: perMonth, behind: behind, avg3: avg3);
  }

  /// True while the goal's accounts and manual amount hold its whole amount.
  /// It follows the balance: a goal that fell below its amount again is not
  /// reached any more, even if it was once (its `achieved` date is only a note).
  bool goalReached(Goal g) => g.amount > 0 && goalSaved(g) >= g.amount;

  /// Goals that are behind their pace (the Accounts-tab badge).
  int get goalsBehind => _goals.where((g) => !goalReached(g) && goalPace(g).behind > 0).length;

  Future<void> _saveRepeats() => repo.setSetting('repeats', [for (final r in _repeats) r.toJson()]);

  /// Creates the records that have come due since the last run.
  Future<int> runRepeats({DateTime? now}) async {
    // The owner's devices create shared recurring records.
    if (!access.full) return 0;
    final today = now ?? DateTime.now();
    // "In advance": create the whole current period's records at once.
    final at = prefs.repeatInAdvance ? periodRange(periodOf(today)).end.subtract(const Duration(minutes: 1)) : today;
    var made = 0;
    for (var i = 0; i < _repeats.length; i++) {
      final r = _repeats[i];
      final due = r.dueUntil(at);
      if (due.isEmpty) continue;
      for (final d in due) {
        final t = r.template;
        final accCur = currencyOf(t);
        await saveTxn(
          Txn(
            // The same id on every device, so two synced devices that both
            // create this record keep one copy.
            id: 'r-${r.id}-${d.millisecondsSinceEpoch}',
            type: t.type,
            amount: t.enteredAmount != null && t.enteredCur != null ? convertNow(t.enteredAmount!, t.enteredCur!, accCur) ?? t.amount : t.amount,
            accountId: t.accountId,
            toAccountId: t.toAccountId,
            toAmount: t.toAmount,
            categoryId: t.categoryId,
            date: d,
            note: t.note,
            memo: t.memo,
            enteredAmount: t.enteredAmount,
            enteredCur: t.enteredCur,
          ),
        );
        made++;
      }
      _repeats[i] = r.copyWith(lastDone: due.last);
    }
    if (made > 0) {
      await _saveRepeats();
      notifyListeners();
    }
    return made;
  }

  Future<void> saveRepeat(RepeatRule r) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _replaceRule(r);
    await _saveRepeats();
    await runRepeats();
    notifyListeners();
  }

  void _replaceRule(RepeatRule r) {
    final i = _repeats.indexWhere((e) => e.id == r.id);
    if (i >= 0) {
      _repeats[i] = r;
    } else {
      _repeats.add(r);
    }
  }

  Future<void> deleteRepeat(RepeatRule r) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _repeats.removeWhere((e) => e.id == r.id);
    await _saveRepeats();
    notifyListeners();
  }

  // ---- Templates ("зірочка" in the editor, MM bookmarks) --------------------

  List<Txn> get templates => List.unmodifiable(_templates);

  Future<void> saveTemplate(Txn t) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _templates.add(t);
    await repo.setSetting('templates', [for (final x in _templates) x.toJson()]);
    notifyListeners();
  }

  Future<void> deleteTemplate(Txn t) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    _templates.removeWhere((x) => x.id == t.id);
    await repo.setSetting('templates', [for (final x in _templates) x.toJson()]);
    notifyListeners();
  }

  /// Account of the most recent record: the default for a new one.
  String? get lastUsedAccountId {
    final active = activeAccounts.map((a) => a.id).toSet();
    for (final t in txns) {
      if (active.contains(t.accountId)) return t.accountId;
    }
    return activeAccounts.firstOrNull?.id;
  }

  /// Income minus expense (base currency) of everything before [start]:
  /// Money Manager's "carry-over".
  int carryBefore(DateTime start) {
    var v = 0;
    for (final t in txns) {
      if (!t.date.isBefore(start)) continue;
      final f = flowOf(t);
      if (f == TxType.income) v += baseAmount(t);
      if (f == TxType.expense) v -= baseAmount(t);
    }
    return v;
  }

  /// Hashtags used in notes ("#відпустка"), most used first.
  List<({String tag, int count, int sum})> tags() {
    final m = <String, ({int count, int sum})>{};
    final re = RegExp(r'#([\p{L}\p{N}_-]+)', unicode: true);
    for (final t in txns) {
      for (final x in re.allMatches('${t.note} ${t.memo}')) {
        final k = x.group(1)!.toLowerCase();
        final o = m[k] ?? (count: 0, sum: 0);
        final signed = t.type == TxType.income ? baseAmount(t) : (t.type == TxType.expense ? -baseAmount(t) : 0);
        m[k] = (count: o.count + 1, sum: o.sum + signed);
      }
    }
    for (final t in prefs.savedTags) {
      m.putIfAbsent(t.toLowerCase(), () => (count: 0, sum: 0));
    }
    final out = [for (final e in m.entries) (tag: e.key, count: e.value.count, sum: e.value.sum)];
    out.sort((a, b) => b.count.compareTo(a.count));
    return out;
  }

  Future<void> updatePrefs(void Function(Prefs p) change) async {
    change(prefs);
    l10n.lang = prefs.language;
    fmt.showDecimals = prefs.showDecimals;
    fmt.currencyFront = prefs.currencyFront;
    await repo.setSetting('prefs', prefs.toJson());
    notifyListeners();
    unawaited(fillDayRates()); // the base currency may have changed
  }

  Future<void> setTheme(String id) => updatePrefs((p) => p.themeId = id);
  Future<void> setThemeMode(ThemeMode m) => updatePrefs((p) => p.themeMode = m);
  Future<void> setBaseCurrency(String c) => updatePrefs((p) => p.baseCurrency = c);

  void unlock() {
    unlocked = true;
    notifyListeners();
  }

  /// Asks for the PIN again (the iPhone app went to the background).
  void lock() {
    if (prefs.pin == null || !unlocked) return;
    unlocked = false;
    notifyListeners();
  }

  // ---- Backup ------------------------------------------------------------

  /// The whole data as a backup. With [photos] the pictures of the records
  /// go in too (copies made by hand); the daily automatic copy leaves them
  /// out, or ten copies of every picture would pile up.
  Future<String> exportJson({bool photos = false}) async {
    final data = await repo.exportAll();
    if (photos) {
      final used = {for (final t in _txns) ...photosOf(t)};
      final out = <String, String>{};
      for (final id in used) {
        final bytes = await readPhoto(id);
        if (bytes != null) out[id] = base64Encode(bytes);
      }
      if (out.isNotEmpty) data['photos'] = out;
    }
    return const JsonEncoder.withIndent('  ').convert(data);
  }

  Future<void> importJson(String json) async {
    if (!canEditSetup) return; // limited rights in shared accounting
    final data = jsonDecode(json) as Map<String, Object?>;
    await repo.importAll(data);
    // Pictures from the copy come back; those already here stay (a copy
    // without pictures must not take them away).
    final photos = data['photos'];
    if (photos is Map) {
      for (final e in photos.entries) {
        try {
          await savePhoto('${e.key}', base64Decode('${e.value}'));
        } catch (_) {
          // A damaged picture does not stop the restore.
        }
      }
    }
    await load();
  }

  /// Replaces all data with the contents of a Money Manager backup (.mmbak).
  Future<Map<String, int>> importMoneyManagerBackup(Uint8List bytes) async {
    if (!canEditSetup) return const {};
    final current = await repo.exportAll();
    final res = importMoneyManager(bytes, Map<String, Object?>.from(current['settings'] as Map? ?? const {}));
    await repo.importAll(res.backup);
    await load();
    return res.stats;
  }

  /// MM "Reset contents only": drops records, repeats and budgets but keeps
  /// accounts, categories and settings. The records go to the trash. All of
  /// it is saved in one write and the screens rebuild once (record by record
  /// it took minutes with thousands of records).
  Future<void> resetContents() async {
    if (!canEditSetup) return; // limited rights in shared accounting
    final txns = {
      for (final t in _txns)
        if (!t.deleted && canWriteTxn(t)) t.id: _withHistory(t.copyWith(deleted: true), t),
    };
    final budgets = {
      for (final b in _budgets)
        if (!b.deleted) b.id: b.copyWith(deleted: true),
    };
    await repo.putAll([...txns.values, ...budgets.values]);
    _txns = [for (final t in _txns) txns[t.id] ?? t];
    _budgets = [for (final b in _budgets) budgets[b.id] ?? b];
    _sortTxns();
    _repeats = [];
    await _saveRepeats();
    notifyListeners();
  }

  Future<void> resetAll() async {
    if (!canEditSetup) return; // limited rights in shared accounting
    await repo.wipe();
    for (final id in [..._photoIds]) {
      try {
        await dropPhoto(id);
      } catch (_) {}
    }
    _accounts = [];
    _categories = [];
    _txns = [];
    _budgets = [];
    final fresh = Prefs()
      ..themeId = prefs.themeId
      ..themeMode = prefs.themeMode;
    prefs.apply(fresh.toJson());
    await load();
  }
}

/// Makes [AppStore] available to the widget tree and rebuilds dependents on change.
class StoreScope extends InheritedNotifier<AppStore> {
  const StoreScope({super.key, required AppStore store, required super.child}) : super(notifier: store);

  static AppStore of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<StoreScope>()!.notifier!;

  static AppStore read(BuildContext context) => context.getInheritedWidgetOfExactType<StoreScope>()!.notifier!;
}
