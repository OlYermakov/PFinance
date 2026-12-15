part of 'more_page.dart';

// ---- Дашборд на компʼютері ------------------------------------------------------
// Like Money Manager's «ПК Менеджер»: the phone shows the site's address and a
// one-time code; typed into the dashboard on a computer, the code connects
// that browser to the same data (supabase/004_devices.sql). Unlike MM it
// works over the internet, so the code is always needed.

/// «Більше → Дашборд» on a phone.
class DashboardLinkPage extends StatefulWidget {
  const DashboardLinkPage({super.key});

  @override
  State<DashboardLinkPage> createState() => _DashboardLinkPageState();
}

class _DashboardLinkPageState extends State<DashboardLinkPage> {
  static const _life = Duration(minutes: 10);

  String? _code;
  DateTime? _until;
  String? _error;
  String? _info;
  bool _working = false;
  Timer? _tick;
  Set<String> _known = {};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final sync = StoreScope.of(context).sync;
      await sync.refreshLedger();
      _known = {for (final d in sync.ledger?.devices ?? const <LedgerMember>[]) d.id};
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() f) async {
    setState(() {
      _working = true;
      _error = null;
      _info = null;
    });
    try {
      await f();
    } catch (e) {
      _error = Syncer.message(e);
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  /// A new code; the previous one stops working.
  Future<void> _start(AppStore store) => _run(() async {
    final code = await store.sync.createDeviceCode();
    _code = code;
    _until = DateTime.now().add(_life);
    _known = {for (final d in store.sync.ledger?.devices ?? const <LedgerMember>[]) d.id};
    _tick?.cancel();
    var n = 0;
    // The countdown, and every few seconds a look whether a computer has connected.
    _tick = Timer.periodic(const Duration(seconds: 1), (_) async {
      if (!mounted) return;
      if (_until != null && DateTime.now().isAfter(_until!)) {
        _tick?.cancel();
        setState(() {
          _code = null;
          _until = null;
          _info = tr('Код більше не діє. Натисни «Старт», щоб отримати новий.');
        });
        return;
      }
      setState(() {});
      if (++n % 4 != 0) return;
      await store.sync.refreshLedger();
      final now = {for (final d in store.sync.ledger?.devices ?? const <LedgerMember>[]) d.id};
      if (mounted && now.difference(_known).isNotEmpty) {
        _tick?.cancel();
        setState(() {
          _known = now;
          _code = null;
          _until = null;
          _info = tr('Компʼютер підключено. Дашборд уже показує твої дані.');
        });
      }
    });
  });

  Future<void> _stop(AppStore store) => _run(() async {
    _tick?.cancel();
    await store.sync.cancelDeviceCode();
    _code = null;
    _until = null;
  });

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final sync = store.sync;
    final scheme = Theme.of(context).colorScheme;
    final muted = scheme.onSurfaceVariant;
    final me = sync.session?.userId;
    final devices = [
      for (final d in sync.ledger?.devices ?? const <LedgerMember>[])
        if (!sync.isMember || d.addedBy == me) d,
    ];
    final left = _until?.difference(DateTime.now());
    String two(int v) => v.toString().padLeft(2, '0');
    final pill = FilledButton.styleFrom(minimumSize: const Size.fromHeight(46), shape: const StadiumBorder());

    return Scaffold(
      appBar: AppBar(title: Text(tr('Дашборд'))),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 40),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 4),
            child: Text(tr('Відкрий PFinance на компʼютері'), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
            child: Text(
              tr(
                'Введи в браузері компʼютера вказану адресу, а потім код з цього екрана. Дашборд покаже ті самі записи, рахунки, бюджети й цілі. Компʼютер може бути в будь-якій мережі: дані йдуть через синхронізацію.',
              ),
              style: TextStyle(color: muted, fontSize: 14.5),
            ),
          ),
          if (!sync.signedIn) ...[
            _Group(
              children: [
                _Item(
                  Icons.cloud_sync_outlined,
                  tr('Синхронізація'),
                  subtitle: tr('Спершу увімкни синхронізацію: через неї дані потрапляють на компʼютер'),
                  value: tr('Вимк.'),
                  onTap: () => Navigator.push(context, AppRoute(builder: (_) => const AuroraBackground(child: SyncPage()))),
                ),
              ],
            ),
          ] else if (sync.device) ...[
            _Group(children: [_Item(null, tr('Цей компʼютер підключено кодом з телефона'))]),
          ] else ...[
            _Group(
              children: [
                // The whole address on its own line: it must be typed exactly.
                InkWell(
                  onTap: () {
                    Clipboard.setData(ClipboardData(text: 'https://$siteAddress'));
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('Скопійовано'))));
                  },
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 16, 12),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(tr('Адреса'), style: TextStyle(fontSize: 13, color: muted)),
                              const SizedBox(height: 4),
                              Text(siteAddress, style: TextStyle(fontSize: 16, color: scheme.primary, fontWeight: FontWeight.w600)),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Icon(Icons.copy_rounded, size: 18, color: muted),
                      ],
                    ),
                  ),
                ),
                if (_code != null)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 14, 12, 14),
                    child: Row(
                      children: [
                        Text(tr('Код'), style: const TextStyle(fontSize: 15)),
                        const Spacer(),
                        SelectableText(
                          _code!,
                          style: TextStyle(fontSize: 30, fontWeight: FontWeight.w700, letterSpacing: 4, color: scheme.primary, fontFeatures: const [FontFeature.tabularFigures()]),
                        ),
                        const SizedBox(width: 4),
                        IconButton(tooltip: tr('Новий код'), icon: const Icon(Icons.refresh_rounded), onPressed: _working ? null : () => _start(store)),
                      ],
                    ),
                  ),
              ],
            ),
            if (_code != null && left != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
                child: Text(
                  tr('Код діє ще {0} і працює один раз. Компʼютер отримає ті самі права, що й ти.', ['${left.inMinutes}:${two(left.inSeconds % 60)}']),
                  style: TextStyle(color: muted, fontSize: 13),
                ),
              ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                child: Text(_error!, style: TextStyle(color: scheme.error, fontSize: 13)),
              ),
            if (_info != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                child: Text(_info!, style: TextStyle(color: scheme.primary, fontSize: 13)),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
              child: _code == null
                  ? FilledButton(style: pill, onPressed: _working ? null : () => _start(store), child: Text(tr('Старт'), style: const TextStyle(fontSize: 16)))
                  : FilledButton(
                      style: pill.copyWith(backgroundColor: WidgetStatePropertyAll(scheme.error), foregroundColor: WidgetStatePropertyAll(scheme.onError)),
                      onPressed: _working ? null : () => _stop(store),
                      child: Text(tr('Стоп'), style: const TextStyle(fontSize: 16)),
                    ),
            ),
            // Safety, short: the network is safe, a stranger's computer is the risk.
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.shield_outlined, size: 20, color: muted),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      tr(
                        'Публічний Wi‑Fi не страшний: усе йде зашифровано. Код працює лише раз. На чужому чи спільному компʼютері відкривай дашборд у приватному вікні, а після роботи натисни тут «Відключити»: доти компʼютер бачить і може змінювати твої дані.',
                      ),
                      style: TextStyle(color: muted, fontSize: 13),
                    ),
                  ),
                ],
              ),
            ),
            if (devices.isNotEmpty) ...[
              _Band(tr('Підключені компʼютери')),
              _Group(
                children: [
                  for (final d in devices)
                    _Item(
                      Icons.computer_rounded,
                      tr('Компʼютер'),
                      subtitle: d.joined == null ? null : tr('Підключено {0}', [DateFormat('d MMM y, HH:mm', locale).format(d.joined!)]),
                      trailing: Text(tr('Відключити'), style: TextStyle(color: scheme.error, fontSize: 14)),
                      onTap: _working
                          ? null
                          : () async {
                              if (await _confirm(
                                context,
                                tr('Відключити компʼютер?'),
                                tr('Він більше не бачитиме твоїх даних, а те, що він уже показав, зникне з нього під час наступної синхронізації.'),
                              )) {
                                await _run(() => sync.removeDevice(d.id));
                              }
                            },
                    ),
                ],
              ),
            ],
          ],
        ],
      ),
    );
  }
}
