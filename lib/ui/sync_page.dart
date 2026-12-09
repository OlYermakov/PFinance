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
      body: ListView(
        padding: const EdgeInsets.only(bottom: 40),
        children: sync.signedIn ? _signedIn(context, store) : _signedOut(context, store),
      ),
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
                      _info = tr('Ми надіслали лист на {0}. Відкрий посилання в ньому на цьому пристрої, і PFinance увійде сам.', [_email.text.trim()]);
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
                    _info = tr('Якщо такий акаунт є, на {0} прийде лист із посиланням для нового пароля.', [_email.text.trim()]);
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
          _Item(null, tr('Email'), value: sync.session!.email),
          _Item(
            null,
            tr('Остання синхронізація'),
            value: sync.busy ? tr('Синхронізую…') : last,
            subtitle: sync.lastError,
          ),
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
      _Band(tr('Інше')),
      _Group(
        children: [
          _Item(
            null,
            tr('Вийти'),
            subtitle: tr('Дані залишаться на цьому пристрої'),
            onTap: _working ? null : () => _run(() => sync.signOut()),
          ),
          _Item(
            null,
            tr('Видалити акаунт'),
            subtitle: tr('Разом з усіма даними на сервері'),
            danger: true,
            onTap: _working
                ? null
                : () async {
                    if (await _confirm(
                      context,
                      tr('Видалити акаунт?'),
                      tr('Акаунт і всі дані на сервері буде видалено без можливості відновлення. На цьому пристрої дані залишаться, а інші пристрої більше не синхронізуватимуться.'),
                    )) {
                      await _run(() => sync.deleteAccount());
                    }
                  },
          ),
        ],
      ),
      _note(context, tr('Дані зберігаються на сервері Supabase в ЄС (Франкфурт). Доступ до них має лише твій акаунт.'), color: scheme.onSurfaceVariant),
    ];
  }

  List<Widget> _newPassword(BuildContext context, AppStore store) => [
    _Band(tr('Новий пароль')),
    Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
      child: TextField(
        controller: _password,
        obscureText: _hide,
        autofocus: true,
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
