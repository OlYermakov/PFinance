part of 'more_page.dart';

// ---- Синхронізація ------------------------------------------------------------------

/// «Більше → Синхронізація»: sign in to keep the data in step between
/// devices (phone, PC browser) and feed the PF dashboard. Optional: without
/// an account everything stays on this device as before.
class SyncPage extends StatefulWidget {
  const SyncPage({super.key});

  @override
  State<SyncPage> createState() => _SyncPageState();
}

class _SyncPageState extends State<SyncPage> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _working = false;
  bool _hide = true;
  String? _error;
  String? _info;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _working = true;
      _error = null;
      _info = null;
    });
    try {
      await action();
    } catch (e) {
      _error = Syncer.message(e);
    }
    if (mounted) setState(() => _working = false);
  }

  bool _check({bool password = true}) {
    final email = _email.text.trim();
    String? err;
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      err = tr('Перевір email.');
    } else if (password && _password.text.length < 6) {
      err = tr('Пароль надто простий: щонайменше 6 символів.');
    }
    setState(() {
      _error = err;
      _info = null;
    });
    return err == null;
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final sync = store.sync;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Синхронізація'))),
      body: ListView(padding: const EdgeInsets.only(bottom: 40), children: sync.signedIn ? _signedIn(context, store) : _signedOut(context, store)),
    );
  }

  Widget _note(BuildContext context, String text, {Color? color}) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 12, 20, 4),
    child: Text(text, style: Theme.of(context).textTheme.bodySmall?.copyWith(color: color)),
  );

  List<Widget> _messages(BuildContext context) => [
    if (_error != null) _note(context, _error!, color: Theme.of(context).colorScheme.error),
    if (_info != null) _note(context, _info!, color: Theme.of(context).colorScheme.primary),
  ];

  List<Widget> _signedOut(BuildContext context, AppStore store) {
    final sync = store.sync;
    return [
      _note(
        context,
        tr(
          'Увійди, щоб записи, рахунки, категорії й налаштування були однакові на телефоні й компʼютері, а дашборд PF міг їх читати. Без акаунта все залишається лише на цьому пристрої.',
        ),
      ),
      if (sync.lastError != null && _error == null) _note(context, sync.lastError!, color: Theme.of(context).colorScheme.error),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        child: AutofillGroup(
          child: Column(
            children: [
              TextField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.email],
                autocorrect: false,
                decoration: InputDecoration(labelText: tr('Email')),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _password,
                obscureText: _hide,
                autofillHints: const [AutofillHints.password],
                decoration: InputDecoration(
                  labelText: tr('Пароль'),
                  suffixIcon: IconButton(
                    tooltip: _hide ? tr('Показати пароль') : tr('Сховати пароль'),
                    icon: Icon(_hide ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                    onPressed: () => setState(() => _hide = !_hide),
                  ),
                ),
                onSubmitted: (_) => _signIn(store),
              ),
            ],
          ),
        ),
      ),
      ..._messages(context),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        child: FilledButton(
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(46)),
          onPressed: _working ? null : () => _signIn(store),
          child: _working ? const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2)) : Text(tr('Увійти')),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
        child: OutlinedButton(
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46)),
          onPressed: _working
              ? null
              : () {
                  if (!_check()) return;
                  _run(() async {
                    final inside = await store.sync.signUp(_email.text, _password.text);
                    if (!inside) {
                      _info = isApp
                          // The link in the letter opens the website, not this app.
                          ? tr('Ми надіслали лист на {0}. Відкрий посилання в ньому, щоб підтвердити адресу, а потім увійди тут з email і паролем.', [_email.text.trim()])
                          : tr('Ми надіслали лист на {0}. Відкрий посилання в ньому на цьому пристрої, і PFinance увійде сам.', [_email.text.trim()]);
                    }
                  });
                },
          child: Text(tr('Створити акаунт')),
        ),
      ),
      Center(
        child: TextButton(
          onPressed: _working
              ? null
              : () {
                  if (!_check(password: false)) return;
                  _run(() async {
                    await store.sync.recover(_email.text);
                    _info = isApp
                        ? tr('Якщо такий акаунт є, на {0} прийде лист із посиланням. Задай новий пароль на сторінці, яка відкриється, а потім увійди тут.', [_email.text.trim()])
                        : tr('Якщо такий акаунт є, на {0} прийде лист із посиланням для нового пароля.', [_email.text.trim()]);
                  });
                },
          child: Text(tr('Забув пароль?')),
        ),
      ),
    ];
  }

  void _signIn(AppStore store) {
    if (!_check()) return;
    _run(() => store.sync.signIn(_email.text, _password.text));
  }

  List<Widget> _signedIn(BuildContext context, AppStore store) {
    final sync = store.sync;
    final scheme = Theme.of(context).colorScheme;
    final last = sync.lastSync == null ? tr('Ще не було') : DateFormat('d MMM y, HH:mm', locale).format(sync.lastSync!);
    return [
      if (sync.needsNewPassword) ..._newPassword(context, store),
      _Band(tr('Акаунт')),
      _Group(
        children: [
          if (sync.device) _Item(null, tr('Цей компʼютер підключено кодом з телефона')) else _Item(null, tr('Email'), value: sync.session!.email),
          _Item(null, tr('Остання синхронізація'), value: sync.busy ? tr('Синхронізую…') : last, subtitle: sync.lastError),
          _Item(
            null,
            tr('Синхронізувати зараз'),
            trailing: sync.busy ? const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2)) : null,
            onTap: sync.busy ? null : () => sync.syncNow(),
          ),
        ],
      ),
      _note(
        context,
        tr(
          'Зміни надсилаються самі за кілька секунд, а з інших пристроїв приходять під час відкриття застосунку й кожні кілька хвилин. Без інтернету все працює як завжди і синхронізується пізніше. Якщо запис змінили на двох пристроях, залишається пізніша зміна.',
        ),
      ),
      if (!sync.needsNewPassword) ..._messages(context),
      if (!sync.device) ..._shared(context, store),
      _Band(tr('Інше')),
      _Group(
        children: [
          if (sync.device)
            _Item(
              null,
              tr('Відключити цей компʼютер'),
              subtitle: tr('Дані зникнуть з цього компʼютера'),
              onTap: _working ? null : () => _run(() => sync.signOut()),
            )
          else
            _Item(null, tr('Вийти'), subtitle: tr('Дані залишаться на цьому пристрої'), onTap: _working ? null : () => _run(() => sync.signOut())),
          if (!sync.device)
            _Item(
              null,
              tr('Видалити акаунт'),
              subtitle: tr('Разом з усіма даними на сервері'),
              danger: true,
              onTap: _working
                  ? null
                  : () async {
                      final shared = !sync.isMember && (sync.ledger?.people.isNotEmpty ?? false);
                      if (await _confirm(
                        context,
                        tr('Видалити акаунт?'),
                        tr(
                              'Акаунт і всі дані на сервері буде видалено без можливості відновлення. На цьому пристрої дані залишаться, а інші пристрої більше не синхронізуватимуться.',
                            ) +
                            (shared ? '\n\n${tr('Спільні дані теж буде видалено: ті, хто приєднався, повернуться до своїх власних даних.')}' : ''),
                      )) {
                        await _run(() => sync.deleteAccount());
                      }
                    },
            ),
        ],
      ),
      _note(
        context,
        tr('Дані зберігаються на сервері Supabase в ЄС (Франкфурт). Доступ до них маєш лише ти і ті, кого ти запросив у спільний облік.'),
        color: scheme.onSurfaceVariant,
      ),
    ];
  }

  /// «Спільний облік»: invite others into this data, or join someone's.
  List<Widget> _shared(BuildContext context, AppStore store) {
    final sync = store.sync;
    final l = sync.ledger;
    if (l == null) return const [];
    final me = sync.session!.userId;
    final others = [
      for (final m in l.people)
        if (m.id != me) m,
    ];
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    if (sync.isMember) {
      return [
        _Band(tr('Спільний облік')),
        _Group(
          children: [
            _Item(null, tr('Власник даних'), value: l.ownerEmail),
            if (l.hasRights) _Item(null, tr('Твої права'), subtitle: accessLabel(store, store.access)),
            for (final m in others) _Item(null, tr('Також веде облік'), value: m.email),
            _Item(
              null,
              tr('Вийти зі спільного обліку'),
              subtitle: tr('Повернуться твої власні дані'),
              danger: true,
              onTap: _working
                  ? null
                  : () async {
                      if (await _confirm(
                        context,
                        tr('Вийти зі спільного обліку?'),
                        tr(
                          'На цьому пристрої замість спільних даних знову будуть твої власні, такі, як були до приєднання. Спільні дані залишаться в їхнього власника.',
                        ),
                      )) {
                        await _run(() async {
                          await sync.leaveLedger();
                          _info = tr('Готово: це знову твої власні дані.');
                        });
                      }
                    },
            ),
          ],
        ),
        _note(
          context,
          store.access.full
              ? tr('Усі учасники бачать і змінюють ті самі рахунки, записи, бюджети й цілі.')
              : tr('Що ти бачиш і можеш змінювати, визначає власник даних.'),
          color: muted,
        ),
      ];
    }
    return [
      _Band(tr('Спільний облік')),
      _Group(
        children: [
          for (final m in others)
            _Item(
              null,
              m.email,
              subtitle: l.hasRights ? accessLabel(store, m.access) : tr('Веде облік разом з тобою'),
              trailing: l.hasRights
                  ? Icon(Icons.chevron_right_rounded, color: muted)
                  : Text(tr('Прибрати'), style: TextStyle(color: Theme.of(context).colorScheme.error, fontSize: 14)),
              onTap: _working
                  ? null
                  : () async {
                      // With access rights a tap opens the member's rights,
                      // where they can also be removed.
                      var remove = !l.hasRights;
                      if (l.hasRights) {
                        final r = await pickAccess(context, store, title: m.email, initial: m.access, action: tr('Зберегти'), canRemove: true);
                        if (r == null || !context.mounted) return;
                        if (!r.remove) {
                          if (r.access != m.access) await _run(() => sync.setMemberAccess(m.id, r.access!));
                          return;
                        }
                        remove = true;
                      }
                      if (remove &&
                          await _confirm(
                            context,
                            tr('Прибрати {0}?', [m.email]),
                            tr('Ця людина більше не бачитиме спільних даних, а на її пристроях повернуться її власні дані.'),
                          )) {
                        await _run(() => sync.removeMember(m.id));
                      }
                    },
            ),
          _Item(
            null,
            tr('Запросити людину'),
            subtitle: tr('Партнер чи родина вестимуть облік разом з тобою'),
            onTap: _working ? null : () => _invite(context, store),
          ),
          if (others.isEmpty)
            _Item(null, tr('Приєднатися за кодом'), subtitle: tr('Вести облік у чужих даних'), onTap: _working ? null : () => _join(context, store)),
        ],
      ),
      _note(
        context,
        tr(
          'Спільний облік: кілька людей, кожен зі своїм акаунтом, ведуть одні й ті самі рахунки, записи, бюджети й цілі. Запрошений вводить код у себе в PFinance.',
        ),
        color: muted,
      ),
    ];
  }

  Future<void> _invite(BuildContext context, AppStore store) async {
    // What the invited person may do (when the server has access rights).
    Access? access;
    if (store.sync.ledger?.hasRights ?? false) {
      final r = await pickAccess(context, store, title: tr('Запросити людину'), initial: const Access('edit'), action: tr('Створити код'));
      if (r == null || !context.mounted) return;
      access = r.access;
    }
    String? code;
    await _run(() async => code = await store.sync.createInvite(access: access));
    if (code == null || !context.mounted) return;
    await showSheetDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Код запрошення')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: SelectableText(
                code!,
                style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w700, letterSpacing: 4, fontFeatures: [FontFeature.tabularFigures()]),
              ),
            ),
            const SizedBox(height: 14),
            if (access != null) ...[
              Text(tr('Права: {0}', [accessLabel(store, access)]), style: const TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
            ],
            Text(
              tr(
                'Людина, яку запрошуєш, входить у PFinance зі своїм акаунтом і вводить цей код: Більше → Синхронізація → Приєднатися за кодом. Код діє добу й працює один раз.',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Clipboard.setData(ClipboardData(text: code!));
              Navigator.pop(context);
            },
            child: Text(tr('Скопіювати')),
          ),
          FilledButton(onPressed: () => Navigator.pop(context), child: Text(tr('Готово'))),
        ],
      ),
    );
  }

  Future<void> _join(BuildContext context, AppStore store) async {
    final ctrl = TextEditingController();
    final code = await showSheetDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Приєднатися за кодом')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              tr(
                'Після приєднання на цьому пристрої будуть спільні дані замість твоїх. Твої власні дані збережуться на сервері й повернуться, якщо вийдеш зі спільного обліку.',
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              autofocus: autoFocusText,
              autocorrect: false,
              textCapitalization: TextCapitalization.characters,
              decoration: InputDecoration(labelText: tr('Код запрошення')),
              onSubmitted: (v) => Navigator.pop(context, v.trim()),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати'))),
          FilledButton(onPressed: () => Navigator.pop(context, ctrl.text.trim()), child: Text(tr('Приєднатися'))),
        ],
      ),
    );
    if (code == null || code.isEmpty) return;
    await _run(() async {
      await store.sync.joinLedger(code);
      _info = tr('Готово: тепер ти ведеш облік разом з {0}.', [store.sync.ledger?.ownerEmail ?? '']);
    });
  }

  List<Widget> _newPassword(BuildContext context, AppStore store) => [
    _Band(tr('Новий пароль')),
    Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
      child: TextField(
        controller: _password,
        obscureText: _hide,
        autofocus: autoFocusText,
        autofillHints: const [AutofillHints.newPassword],
        decoration: InputDecoration(labelText: tr('Новий пароль')),
      ),
    ),
    Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: FilledButton(
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(46)),
        onPressed: _working
            ? null
            : () {
                if (_password.text.length < 6) {
                  setState(() => _error = tr('Пароль надто простий: щонайменше 6 символів.'));
                  return;
                }
                _run(() async {
                  await store.sync.setPassword(_password.text);
                  _password.clear();
                  _info = tr('Пароль змінено.');
                });
              },
        child: Text(tr('Зберегти')),
      ),
    ),
    ..._messages(context),
  ];
}

/// A member's rights in words: «Повне редагування · усі рахунки».
String accessLabel(AppStore store, Access a) {
  final role = a.readOnly ? tr('Лише перегляд') : tr('Повне редагування');
  if (a.accounts == null) return '$role · ${tr('усі рахунки')}';
  final names = [for (final id in a.accounts!) store.account(id)?.name ?? '?'];
  return '$role · ${tr('рахунки: {0}', [names.isEmpty ? '—' : names.join(', ')])}';
}

/// Chooses a member's rights: «Повне редагування» or «Лише перегляд», all
/// accounts or the chosen ones. With [canRemove] it also offers to remove
/// the member (then `remove` is true).
Future<({Access? access, bool remove})?> pickAccess(
  BuildContext context,
  AppStore store, {
  required String title,
  required Access initial,
  required String action,
  bool canRemove = false,
}) {
  var role = initial.readOnly ? 'view' : 'edit';
  var all = initial.accounts == null;
  final chosen = {...?initial.accounts};
  final accounts = store.accounts.where((a) => !a.archived || chosen.contains(a.id)).toList();
  return showSheetDialog<({Access? access, bool remove})>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setState) {
        final scheme = Theme.of(context).colorScheme;
        final ok = all || chosen.isNotEmpty;
        return AlertDialog(
          title: Text(title),
          content: SizedBox(
            width: double.maxFinite,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  PillTabs<String>(
                    value: role,
                    items: {'edit': tr('Повне редагування'), 'view': tr('Лише перегляд')},
                    onChanged: (v) => setState(() => role = v),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    role == 'view'
                        ? tr('Бачить дані, але нічого не додає й не змінює.')
                        : all
                        ? tr('Додає й змінює все: записи, рахунки, категорії, бюджети й цілі.')
                        : tr('Додає й змінює записи вибраних рахунків. Категорії, рахунки й налаштування змінює лише власник.'),
                    style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant),
                  ),
                  const SizedBox(height: 6),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(tr('Усі рахунки')),
                    subtitle: Text(all ? tr('Бачить усі рахунки, бюджети й цілі') : tr('Бачить лише вибрані рахунки та їхні записи')),
                    value: all,
                    onChanged: (v) => setState(() => all = v),
                  ),
                  if (!all)
                    for (final a in accounts)
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        controlAffinity: ListTileControlAffinity.leading,
                        title: Text(a.name),
                        value: chosen.contains(a.id),
                        onChanged: (v) => setState(() => v == true ? chosen.add(a.id) : chosen.remove(a.id)),
                      ),
                ],
              ),
            ),
          ),
          actions: [
            if (canRemove)
              TextButton(
                style: TextButton.styleFrom(foregroundColor: scheme.error),
                onPressed: () => Navigator.pop(context, (access: null, remove: true)),
                child: Text(tr('Прибрати')),
              ),
            TextButton(onPressed: () => Navigator.pop(context), child: Text(tr('Скасувати'))),
            FilledButton(
              onPressed: ok
                  ? () => Navigator.pop(context, (
                      access: Access(
                        role,
                        all
                            ? null
                            : [
                                for (final a in accounts)
                                  if (chosen.contains(a.id)) a.id,
                              ],
                      ),
                      remove: false,
                    ))
                  : null,
              child: Text(action),
            ),
          ],
        );
      },
    ),
  );
}
