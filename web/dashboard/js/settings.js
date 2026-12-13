/* PF dashboard: settings panel (gear button, 2026-11-10).
   Cards & accounts, number display, privacy mode and a backup of all pf_* settings.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    const PF_SETTINGS_KEY = 'pf_settings_v1';
    // As many cards as there are accounts (Alex, 2026-12-11): the free-account list is the only limit
    const PF_CARDS_MAX = Infinity;
    const PF_ASSETS_MAX = 16;

    /* ---------- Assets card rows (stage 2, 2026-11-10) ---------- */
    // Type decides how a row's amount is computed:
    //  cash/bank/metals/invest — the account balance in base (PFinance rates); currency/deposit — net in the row currency,
    //  converted to EUR; crypto — only the built-in row (BTC quantity × BTC/USDT, settings on the row).
    //  stage 3 (2026-11-11): manual — no PFinance account, value from dated valuations (− depreciation %/yr);
    //  debt — negative row: remaining by payment plan, or principal − money paid into linked PFinance accounts.
    //  Metals can be valued at market (grams × price per gram), deposits can accrue interest.
    const PF_ASSET_TYPES = ['cash', 'bank', 'currency', 'deposit', 'crypto', 'metals', 'invest', 'manual', 'debt'];
    const PF_DAY_MS = 864e5;
    function pfParseDay(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '').trim());
        if (!m)
            return null;
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return isNaN(d.getTime()) ? null : d;
    }
    function pfNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    /** Manual asset: latest valuation on or before today (or the earliest one if all are in the future), minus yearly depreciation since it */
    function pfManualValue(a, today) {
        const now = today || new Date();
        const vals = (Array.isArray(a.vals) ? a.vals : []).map(x => ({ d: pfParseDay(x && x.d), v: Number(x && x.v) })).filter(x => x.d && Number.isFinite(x.v)).sort((x, y) => x.d - y.d);
        if (!vals.length)
            return { value: 0, date: null, stale: false };
        const past = vals.filter(x => x.d <= now);
        const base = past.length ? past[past.length - 1] : vals[0];
        const years = Math.max(0, (now - base.d) / PF_DAY_MS / 365.25);
        const dep = Math.min(100, Math.max(0, pfNum(a.depr)));
        const value = base.v * Math.pow(1 - dep / 100, years);
        return { value, date: base.d, stale: (now - base.d) / PF_DAY_MS > 183 };
    }
    /** Full months between two dates (payments made), never negative */
    function pfMonthsPassed(from, to) {
        if (!from || !to || to < from)
            return 0;
        let n = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
        if (to.getDate() < from.getDate())
            n -= 1;
        return Math.max(0, n);
    }
    /** Debt still owed (positive number, in the row currency) */
    function pfDebtRemaining(a, today, paidIntoAccounts) {
        const P = Math.max(0, pfNum(a.principal));
        if (a.debtMode === 'account')
            return Math.max(0, P - pfNum(paidIntoAccounts));
        const n = pfMonthsPassed(pfParseDay(a.start), today || new Date());
        const pay = Math.max(0, pfNum(a.payment));
        const i = Math.max(0, pfNum(a.rate)) / 100 / 12;
        const left = i > 0 ? P * Math.pow(1 + i, n) - pay * (Math.pow(1 + i, n) - 1) / i : P - pay * n;
        return Math.max(0, left);
    }
    /** Deposit interest after tax: accrued until today (or the end date), the amount at the end and days left */
    function pfDepositAccrual(dep, principal, today) {
        const now = today || new Date();
        const s = pfParseDay(dep && dep.start), e = pfParseDay(dep && dep.end);
        const r = Math.max(0, pfNum(dep && dep.rate)) / 100;
        const keep = 1 - Math.min(100, Math.max(0, pfNum(dep && dep.tax))) / 100;
        const P = Math.max(0, pfNum(principal));
        if (!s || !(r > 0) || !(P > 0) || (e && e <= s))
            return { accrued: 0, endAmount: P, daysLeft: e ? Math.ceil((e - now) / PF_DAY_MS) : null, ended: !!(e && now >= e), active: false };
        const factor = (days) => {
            const dd = Math.max(0, days);
            return dep.cap === 'monthly' ? Math.pow(1 + r / 12, dd * 12 / 365) - 1 : r * dd / 365;
        };
        const until = e && e < now ? e : now;
        const accrued = P * factor((until - s) / PF_DAY_MS) * keep;
        const endAmount = e ? P + P * factor((e - s) / PF_DAY_MS) * keep : null;
        return { accrued, endAmount, daysLeft: e ? Math.ceil((e - now) / PF_DAY_MS) : null, ended: !!(e && now >= e), active: true };
    }
    const PF_ASSET_ICONS = ["cash", "wallet", "coins", "euro", "dollar", "uah", "bank", "vault", "card", "btc", "metal", "trading", "invest", "home", "car", "piggy", "loan", "business"];
    /** Default Assets rows: one per PFinance account */
    function pfDefaultAssets() {
        {
            // One row per PFinance account (as its Accounts tab), type from the account kind and currency
            const icon = { cash: 'cash', card: 'card', bank: 'bank', savings: 'piggy', credit: 'loan', investment: 'invest', other: 'wallet' };
            return pfCloudAccounts().slice(0, PF_ASSETS_MAX).map(a => {
                const ccy = String(a.currency || 'EUR').toUpperCase();
                const type = ccy !== 'EUR' ? 'currency' : a.kind === 'investment' ? 'invest' : a.kind === 'cash' ? 'cash' : 'bank';
                return { id: 'pf-' + a.id, label: a.name, icon: icon[a.kind] || 'wallet', type, ccy, accounts: [a.name], url: '', show: true };
            });
        }
    }
    function pfAssetRowsConfig(settings) {
        const st = settings || window.__pfSettings || {};
        return Array.isArray(st.assets) ? st.assets : pfDefaultAssets();
    }
    /** Toggle key used by «Доступно» for an asset row (built-in rows keep their old keys) */
    function pfAssetAvailKey(a) {
        return a && a.builtin ? a.builtin : ('row:' + (a && a.id));
    }
    /** No account is counted through a bank card instead of an Assets row in the public build */
    function pfIsCoreCardAccount() {
        return false;
    }
    /** Row of the Assets card an account belongs to (only shown rows), or null */
    function pfAssetRowForAccount(name, settings) {
        const k = pfAccKey(name);
        return pfAssetRowsConfig(settings).find(a => a.show !== false && (a.accounts || []).some(x => pfAccKey(x) === k)) || null;
    }
    function pfSettingsDefaults() {
        return { v: 1, num: { decimals: 0, compact: false }, privacyOnStart: false, cards: null, assets: null, assetsHideZero: false, savingsShow: false, savingsTerms: '', savings: null };
    }
    function pfNormalizeSettings(raw) {
        const d = pfSettingsDefaults();
        const s = raw && typeof raw === 'object' ? raw : {};
        const num = s.num && typeof s.num === 'object' ? s.num : {};
        const dec = Number(num.decimals);
        return {
            v: 1,
            num: { decimals: (dec === 1 || dec === 2) ? dec : 0, compact: num.compact === true },
            privacyOnStart: s.privacyOnStart === true,
            cards: Array.isArray(s.cards) ? s.cards.filter(c => c && typeof c === 'object' && String(c.account || '').trim()).slice(0, PF_CARDS_MAX) : d.cards,
            assets: Array.isArray(s.assets) ? s.assets.filter(a => a && typeof a === 'object' && a.id).slice(0, PF_ASSETS_MAX) : d.assets,
            assetsHideZero: s.assetsHideZero === true,
            // «Savings» card: hidden by default; counts records whose note or memo has one of these words or #tags
            savingsShow: s.savingsShow === true,
            savingsTerms: typeof s.savingsTerms === 'string' ? s.savingsTerms.slice(0, 200) : d.savingsTerms,
            // Savings accounts of the card (names); null = PFinance savings and investment accounts
            savings: Array.isArray(s.savings) ? s.savings.filter(x => typeof x === 'string' && x.trim()) : d.savings
        };
    }
    function pfReadSettings() {
        try {
            return pfNormalizeSettings(JSON.parse(localStorage.getItem(PF_SETTINGS_KEY) || 'null'));
        }
        catch (e) {
            return pfSettingsDefaults();
        }
    }
    window.__pfSettings = pfReadSettings();
    const __pfSettingsSubs = new Set();
    function pfSetSettings(update) {
        const prev = window.__pfSettings;
        const next = pfNormalizeSettings(typeof update === 'function' ? update(prev) : { ...prev, ...update });
        window.__pfSettings = next;
        try { localStorage.setItem(PF_SETTINGS_KEY, JSON.stringify(next)); } catch (e) { }
        __pfSettingsSubs.forEach(fn => { try { fn(next); } catch (e) { } });
    }
    function usePfSettings() {
        const [s, setS] = useState(window.__pfSettings);
        useEffect(() => { __pfSettingsSubs.add(setS); return () => { __pfSettingsSubs.delete(setS); }; }, []);
        return s;
    }

    /* ---------- Numbers: compact form for big amounts (12,3 тис.) ---------- */
    function pfCompactNumber(v, loc) {
        const l = String(loc || '').slice(0, 2).toLowerCase();
        const U = ({ uk: [' тис.', ' млн'], de: [' Tsd.', ' Mio.'], en: ['k', 'M'], pl: [' tys.', ' mln'], es: [' mil', ' M'], fr: [' k', ' M'], it: [' mila', ' Mln'] })[l] || ['k', 'M'];
        const a = Math.abs(v);
        let nf;
        try { nf = new Intl.NumberFormat(loc, { maximumFractionDigits: a >= 1e6 ? 2 : 1 }); }
        catch (e) { nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }); }
        return a >= 1e6 ? nf.format(v / 1e6) + U[1] : nf.format(v / 1e3) + U[0];
    }

    /* ---------- Privacy mode: blur every amount on screen ---------- */
    let __pfPrivate = false;
    const __pfPrivSubs = new Set();
    const PF_AMT_RE = /\d[\d\s   .,]*\s?(?:€|\$|₴|zł|£|CHF|Kč|¥|₺|тис\.|млн|Tsd\.|Mio\.)|(?:€|\$|₴|£|¥|₺)\s?[−\-–+]?\s?\d/;
    const PF_DIGIT_RE = /\d/;
    function pfMarkAmounts(root) {
        if (!root)
            return;
        const start = root.nodeType === 3 ? root.parentNode : root;
        if (!start || !start.ownerDocument)
            return;
        const visit = (tn) => {
            const txt = tn.nodeValue;
            if (!txt || !PF_DIGIT_RE.test(txt))
                return;
            let el = tn.parentNode;
            if (!el || el.nodeType !== 1 || el.closest('.pf-settings-dashboard, .pf-privacy-pill, script, style'))
                return;
            // SVG: filters work on <text>, not on <tspan>
            const target = el.closest('text') || el;
            let probe = el, hit = false;
            for (let i = 0; i < 3 && probe && probe.nodeType === 1; i++, probe = probe.parentNode) {
                const tc = probe.textContent || '';
                if (tc.length > 90)
                    break;
                if (PF_AMT_RE.test(tc)) { hit = true; break; }
            }
            if (hit)
                target.classList.add('pf-amt');
        };
        if (start.nodeType === 3) {
            visit(start);
            return;
        }
        if (root.nodeType === 3) {
            visit(root);
            return;
        }
        const w = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode()))
            visit(n);
    }
    let __pfPrivMo = null, __pfPrivQueue = [], __pfPrivRaf = 0;
    function pfFlushPrivacyQueue() {
        __pfPrivRaf = 0;
        const q = __pfPrivQueue;
        __pfPrivQueue = [];
        for (const n of q)
            pfMarkAmounts(n);
    }
    function pfSetPrivacy(on) {
        on = !!on;
        if (on === __pfPrivate)
            return;
        __pfPrivate = on;
        const html = document.documentElement;
        if (on) {
            pfMarkAmounts(document.body);
            html.classList.add('pf-private');
            if (!__pfPrivMo && typeof MutationObserver === 'function') {
                __pfPrivMo = new MutationObserver((muts) => {
                    for (const m of muts) {
                        if (m.type === 'characterData')
                            __pfPrivQueue.push(m.target);
                        else
                            m.addedNodes.forEach(n => __pfPrivQueue.push(n));
                    }
                    if (!__pfPrivRaf)
                        __pfPrivRaf = requestAnimationFrame(pfFlushPrivacyQueue);
                });
                __pfPrivMo.observe(document.body, { childList: true, subtree: true, characterData: true });
            }
        }
        else {
            html.classList.remove('pf-private');
            if (__pfPrivMo) { __pfPrivMo.disconnect(); __pfPrivMo = null; }
            __pfPrivQueue = [];
            document.querySelectorAll('.pf-amt').forEach(el => el.classList.remove('pf-amt'));
        }
        __pfPrivSubs.forEach(fn => { try { fn(on); } catch (e) { } });
    }
    function usePfPrivacy() {
        const [on, setOn] = useState(__pfPrivate);
        useEffect(() => { __pfPrivSubs.add(setOn); setOn(__pfPrivate); return () => { __pfPrivSubs.delete(setOn); }; }, []);
        return on;
    }
    // Hotkey P (any keyboard layout: physical key), not while typing in a field
    window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyP' || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
            return;
        const t = e.target;
        const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable))
            return;
        e.preventDefault();
        pfSetPrivacy(!__pfPrivate);
    });
    if (window.__pfSettings.privacyOnStart)
        setTimeout(() => pfSetPrivacy(true), 0);

    /* ---------- Bank cards: designs and helpers ---------- */
    const PF_CARD_DESIGNS = [
        { id: 'silver', n: { uk: 'Срібна', de: 'Silber', en: 'Silver', pl: 'Srebrna', es: 'Plateada', fr: 'Argent', it: 'Argento' }, c1: '#eaedf0', c2: '#dfe5ea', text: '#0b1320', line1: '#60a5fa', line2: '#f87171' },
        { id: 'blue', n: { uk: 'Синя', de: 'Blau', en: 'Blue', pl: 'Niebieska', es: 'Azul', fr: 'Bleue', it: 'Blu' }, c1: '#0072ff', c2: '#00c6ff', text: '#eef5ff', line1: '#eef5ff', line2: '#ffd2d2' },
        { id: 'green', n: { uk: 'Зелена', de: 'Grün', en: 'Green', pl: 'Zielona', es: 'Verde', fr: 'Verte', it: 'Verde' }, c1: '#56ab2f', c2: '#a8e063', text: '#f5fff2', line1: '#f5fff2', line2: '#ffe7b2' },
        { id: 'black', n: { uk: 'Чорна', de: 'Schwarz', en: 'Black', pl: 'Czarna', es: 'Negra', fr: 'Noire', it: 'Nera' }, c1: '#16181d', c2: '#3a3f4b', text: '#f4f5f7', line1: '#8ab4ff', line2: '#ff8a8a' },
        { id: 'violet', n: { uk: 'Фіолетова', de: 'Violett', en: 'Violet', pl: 'Fioletowa', es: 'Violeta', fr: 'Violette', it: 'Viola' }, c1: '#5b2bd8', c2: '#b06ab3', text: '#fbf6ff', line1: '#fbf6ff', line2: '#ffd2e6' },
        { id: 'gold', n: { uk: 'Золота', de: 'Gold', en: 'Gold', pl: 'Złota', es: 'Dorada', fr: 'Or', it: 'Oro' }, c1: '#b8862b', c2: '#f3d27a', text: '#2a1d05', line1: '#5a3d00', line2: '#9b1c1c' },
        { id: 'sunset', n: { uk: 'Захід сонця', de: 'Sonnenuntergang', en: 'Sunset', pl: 'Zachód słońca', es: 'Atardecer', fr: 'Coucher de soleil', it: 'Tramonto' }, c1: '#ff5f6d', c2: '#ffc371', text: '#fff8f2', line1: '#fff8f2', line2: '#5a1010' },
        { id: 'teal', n: { uk: 'Бірюзова', de: 'Türkis', en: 'Teal', pl: 'Turkusowa', es: 'Turquesa', fr: 'Turquoise', it: 'Turchese' }, c1: '#0f766e', c2: '#2dd4bf', text: '#effffb', line1: '#effffb', line2: '#ffd2d2' }
    ];
    function pfHexLum(hex) {
        const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
        if (!m)
            return 0.5;
        const n = parseInt(m[1], 16);
        const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    /** Theme object for BankCard ({bg,text,line1,line2}) from a card config */
    function pfCardTheme(cfg) {
        if (!cfg)
            return null;
        if (cfg.design === 'custom') {
            const c1 = /^#[0-9a-f]{6}$/i.test(cfg.c1 || '') ? cfg.c1 : '#334155';
            const c2 = /^#[0-9a-f]{6}$/i.test(cfg.c2 || '') ? cfg.c2 : '#64748b';
            const light = (pfHexLum(c1) + pfHexLum(c2)) / 2 > 0.45;
            return light
                ? { bg: `linear-gradient(135deg,${c1},${c2})`, text: '#0b1320', line1: '#1d4ed8', line2: '#b91c1c' }
                : { bg: `linear-gradient(135deg,${c1},${c2})`, text: '#f6f8fb', line1: '#f6f8fb', line2: '#ffd2d2' };
        }
        const d = PF_CARD_DESIGNS.find(x => x.id === cfg.design);
        return d ? { bg: `linear-gradient(135deg,${d.c1},${d.c2})`, text: d.text, line1: d.line1, line2: d.line2 } : null;
    }
    function pfAccKey(name) {
        return String(name || '').trim().toLowerCase();
    }
    /** Net movement of an account in its original currency (Balance rows ignored, as everywhere) */
    function pfNetInCcy(rows, account, ccy) {
        const key = pfAccKey(account);
        const cur = String(ccy || '').toUpperCase();
        let s = 0;
        for (const r of rows || []) {
            if (pfAccKey(r.account) !== key || String(r.currency || '').toUpperCase() !== cur)
                continue;
            s += typeDelta(r, toNum(r.amountRaw));
        }
        return s;
    }
    /** Default bank cards: PFinance card and bank accounts */
    function pfDefaultCards() {
        {
            // Every card, bank and credit account of PFinance, in PFinance order, in its own currency
            const designs = ['blue', 'green', 'silver', 'violet', 'teal', 'gold', 'sunset', 'black'];
            return pfCloudAccounts().filter(a => a.kind === 'card' || a.kind === 'bank' || a.kind === 'credit')
                .map((a, i) => ({ id: 'c-pf-' + a.id, account: a.name, title: a.name, subtitle: '', ccy: String(a.currency || '').toUpperCase(), design: designs[i % designs.length], show: true }));
        }
    }
    const PF_CARD_CCYS = PF_CURRENCIES;
    /** A card's currency: always its PFinance account's currency */
    function pfCardCcy(c) {
        const a = pfCloudAccounts().find(x => pfAccKey(x.name) === pfAccKey(c.account));
        return a ? String(a.currency || '').toUpperCase() : String(c.ccy || '').toUpperCase();
    }

    /* ---------- UI ---------- */
    const PF_SET_TEXT = {
        uk: {
            title: 'Налаштування', sub: 'Картки, рахунки, відображення сум, приватність', close: 'Закрити', toc: 'Розділи',
            sCards: 'Картки й рахунки', sSavings: 'Заощадження', savingsHint: 'Що рахує картка «Заощадження»: перекази на обрані рахунки мінус перекази з них, а також записи з вашим словом або тегом у нотатці чи описі (позначені витрата чи переказ додаються, дохід віднімається).', savingsAccounts: 'Рахунки заощаджень (за замовчуванням типу «Заощадження» та «Інвестиції»):', savingsReset: 'Повернути стандартні', savingsNone: 'Немає рахунків PFinance.', savingsShow: 'Показувати картку', savingsTerms: 'Слово або тег (необов’язково)', savingsTermsPh: 'напр. відклав, #заощадження', savingsNoTerms: 'Оберіть рахунок або вкажіть слово чи тег, інакше картка не з’явиться.', sAssets: 'Рахунки', sNum: 'Відображення сум', sPriv: 'Режим приватності', sBackup: 'Резервна копія налаштувань',
            cardsHint: 'Які рахунки показувати банківськими картками праворуч, у якому порядку і як вони виглядають. Баланс картки рахується з рухів рахунку в PFinance.',
            account: 'Рахунок', name: 'Назва на картці', subtitle: 'Підпис (банк)', ccy: 'Валюта рахунку', ccyBase: 'Як у дашборді', design: 'Дизайн', custom: 'Свої кольори',
            show: 'Показувати', hide: 'Приховати', up: 'Вище', down: 'Нижче', edit: 'Змінити', del: 'Видалити картку', done: 'Готово',
            add: 'Додати картку', addPick: 'Оберіть рахунок…', maxCards: `Не більше ${PF_CARDS_MAX} карток.`, noAccounts: 'Немає інших рахунків у даних.',
            resetCards: 'Повернути стандартні картки', ccyHint: 'Валюта картки завжди та сама, що в рахунку PFinance. Якщо вона інша, ніж у дашборді, великою цифрою показується баланс у валюті рахунку, а під ним — у валюті дашборду.',
            decimals: 'Знаків після коми', compact: 'Скорочувати великі суми', compactHint: 'Від 10 000: 12,3 тис., 1,25 млн', example: 'Приклад',
            privNow: 'Розмити всі суми зараз', privStart: 'Вмикати при відкритті дашборду', privHint: 'Гаряча клавіша P вмикає і вимикає режим. Зручно, коли показуєте екран іншим.',
            exp: 'Експортувати налаштування', expHint: 'Зберігає в один файл .json налаштування дашборду (фільтри, картки, рахунки, тема тощо). Записи, цілі й бюджети у файл не входять: вони в PFinance.',
            imp: 'Імпортувати з файлу', impConfirm: (n) => `Застосувати ${n} налаштувань з файлу? Поточні значення з тими самими назвами буде замінено, сторінка перезавантажиться.`,
            impBad: 'Файл не схожий на експорт налаштувань дашборду.', resetAll: 'Скинути налаштування цієї панелі', resetConfirm: 'Повернути картки, відображення сум і приватність до стандартних?'
        },
        de: {
            title: 'Einstellungen', sub: 'Karten, Konten, Betragsanzeige, Privatsphäre', close: 'Schließen', toc: 'Bereiche',
            sCards: 'Karten & Konten', sSavings: 'Ersparnisse', savingsHint: 'Was die Karte «Ersparnisse» zählt: Überweisungen auf die gewählten Konten minus Überweisungen von ihnen, dazu Buchungen mit Ihrem Wort oder Tag in Notiz oder Beschreibung (markierte Ausgaben oder Überweisungen werden addiert, Einnahmen abgezogen).', savingsAccounts: 'Sparkonten (Standard: Typ «Sparen» und «Investitionen»):', savingsReset: 'Standard wiederherstellen', savingsNone: 'Keine PFinance-Konten.', savingsShow: 'Karte anzeigen', savingsTerms: 'Wort oder Tag (optional)', savingsTermsPh: 'z. B. gespart, #sparen', savingsNoTerms: 'Wählen Sie ein Konto oder geben Sie ein Wort oder einen Tag an, sonst erscheint die Karte nicht.', sAssets: 'Konten', sNum: 'Betragsanzeige', sPriv: 'Privatsphäre-Modus', sBackup: 'Sicherung der Einstellungen',
            cardsHint: 'Welche Konten rechts als Bankkarten erscheinen, in welcher Reihenfolge und wie sie aussehen. Der Kartensaldo ergibt sich aus den Kontobewegungen in PFinance.',
            account: 'Konto', name: 'Name auf der Karte', subtitle: 'Untertitel (Bank)', ccy: 'Kontowährung', ccyBase: 'Wie im Dashboard', design: 'Design', custom: 'Eigene Farben',
            show: 'Anzeigen', hide: 'Ausblenden', up: 'Nach oben', down: 'Nach unten', edit: 'Bearbeiten', del: 'Karte löschen', done: 'Fertig',
            add: 'Karte hinzufügen', addPick: 'Konto wählen…', maxCards: `Höchstens ${PF_CARDS_MAX} Karten.`, noAccounts: 'Keine weiteren Konten in den Daten.',
            resetCards: 'Standardkarten wiederherstellen', ccyHint: 'Die Kartenwährung ist immer die des PFinance-Kontos. Weicht sie vom Dashboard ab, zeigt die große Zahl den Saldo in Kontowährung, darunter in Dashboard-Währung.',
            decimals: 'Nachkommastellen', compact: 'Große Beträge abkürzen', compactHint: 'Ab 10 000: 12,3 Tsd., 1,25 Mio.', example: 'Beispiel',
            privNow: 'Alle Beträge jetzt verwischen', privStart: 'Beim Öffnen einschalten', privHint: 'Taste P schaltet den Modus ein und aus. Praktisch, wenn Sie den Bildschirm zeigen.',
            exp: 'Einstellungen exportieren', expHint: 'Speichert die Dashboard-Einstellungen (Filter, Karten, Konten, Design usw.) in einer .json-Datei. Einträge, Ziele und Budgets sind nicht enthalten: Sie liegen in PFinance.',
            imp: 'Aus Datei importieren', impConfirm: (n) => `${n} Einstellungen aus der Datei übernehmen? Gleichnamige Werte werden ersetzt, die Seite lädt neu.`,
            impBad: 'Die Datei ist kein Export der Dashboard-Einstellungen.', resetAll: 'Einstellungen dieses Fensters zurücksetzen', resetConfirm: 'Karten, Betragsanzeige und Privatsphäre auf Standard zurücksetzen?'
        },
        en: {
            title: 'Settings', sub: 'Cards, accounts, amount display, privacy', close: 'Close', toc: 'Sections',
            sCards: 'Cards & accounts', sSavings: 'Savings', savingsHint: 'What the «Savings» card counts: transfers to the chosen accounts minus transfers from them, plus records with your word or tag in the note or description (a marked expense or transfer is added, an income subtracted).', savingsAccounts: 'Savings accounts (by default of type «Savings» and «Investments»):', savingsReset: 'Restore default', savingsNone: 'No PFinance accounts.', savingsShow: 'Show the card', savingsTerms: 'Word or tag (optional)', savingsTermsPh: 'e.g. saved, #savings', savingsNoTerms: 'Choose an account or enter a word or tag, otherwise the card won’t appear.', sAssets: 'Accounts', sNum: 'Amount display', sPriv: 'Privacy mode', sBackup: 'Settings backup',
            cardsHint: 'Which accounts appear as bank cards on the right, in what order and how they look. A card balance is computed from the account movements in PFinance.',
            account: 'Account', name: 'Name on card', subtitle: 'Subtitle (bank)', ccy: 'Account currency', ccyBase: 'Same as dashboard', design: 'Design', custom: 'Custom colors',
            show: 'Show', hide: 'Hide', up: 'Move up', down: 'Move down', edit: 'Edit', del: 'Delete card', done: 'Done',
            add: 'Add card', addPick: 'Choose an account…', maxCards: `At most ${PF_CARDS_MAX} cards.`, noAccounts: 'No other accounts in the data.',
            resetCards: 'Restore default cards', ccyHint: 'The card currency is always the PFinance account’s currency. If it differs from the dashboard, the big number shows the balance in the account currency and the dashboard currency below it.',
            decimals: 'Decimal places', compact: 'Shorten large amounts', compactHint: 'From 10,000: 12.3k, 1.25M', example: 'Example',
            privNow: 'Blur all amounts now', privStart: 'Turn on when the dashboard opens', privHint: 'Press P to turn it on and off. Handy when you show your screen to someone.',
            exp: 'Export settings', expHint: 'Saves the dashboard settings (filters, cards, accounts, theme, etc.) to one .json file. Records, goals and budgets are not included: they live in PFinance.',
            imp: 'Import from file', impConfirm: (n) => `Apply ${n} settings from the file? Values with the same names will be replaced and the page will reload.`,
            impBad: 'This file is not a dashboard settings export.', resetAll: 'Reset this panel\'s settings', resetConfirm: 'Restore cards, amount display and privacy to defaults?'
        },
        pl: {
            title: 'Ustawienia', sub: 'Karty, konta, wyświetlanie kwot, prywatność', close: 'Zamknij', toc: 'Sekcje',
            sCards: 'Karty i konta', sSavings: 'Oszczędności', savingsHint: 'Co liczy karta «Oszczędności»: przelewy na wybrane konta minus przelewy z nich oraz zapisy z Twoim słowem lub tagiem w notatce lub opisie (oznaczony wydatek lub przelew jest dodawany, przychód odejmowany).', savingsAccounts: 'Konta oszczędnościowe (domyślnie typu «Oszczędności» i «Inwestycje»):', savingsReset: 'Przywróć domyślne', savingsNone: 'Brak kont PFinance.', savingsShow: 'Pokaż kartę', savingsTerms: 'Słowo lub tag (opcjonalnie)', savingsTermsPh: 'np. odłożone, #oszczędności', savingsNoTerms: 'Wybierz konto lub podaj słowo albo tag, inaczej karta się nie pojawi.', sAssets: 'Konta', sNum: 'Wyświetlanie kwot', sPriv: 'Tryb prywatności', sBackup: 'Kopia ustawień',
            cardsHint: 'Które konta pojawiają się jako karty bankowe po prawej, w jakiej kolejności i jak wyglądają. Saldo karty liczone jest z ruchów na koncie w PFinance.',
            account: 'Konto', name: 'Nazwa na karcie', subtitle: 'Podpis (bank)', ccy: 'Waluta konta', ccyBase: 'Jak w dashboardzie', design: 'Wygląd', custom: 'Własne kolory',
            show: 'Pokaż', hide: 'Ukryj', up: 'Przenieś wyżej', down: 'Przenieś niżej', edit: 'Edytuj', del: 'Usuń kartę', done: 'Gotowe',
            add: 'Dodaj kartę', addPick: 'Wybierz konto…', maxCards: `Najwyżej ${PF_CARDS_MAX} kart.`, noAccounts: 'Brak innych kont w danych.',
            resetCards: 'Przywróć domyślne karty', ccyHint: 'Waluta karty jest zawsze walutą konta w PFinance. Jeśli różni się od waluty dashboardu, duża liczba pokazuje saldo w walucie konta, a poniżej w walucie dashboardu.',
            decimals: 'Miejsca po przecinku', compact: 'Skracaj duże kwoty', compactHint: 'Od 10 000: 12,3 tys., 1,25 mln', example: 'Przykład',
            privNow: 'Rozmyj teraz wszystkie kwoty', privStart: 'Włączaj przy otwarciu dashboardu', privHint: 'Naciśnij P, aby włączyć lub wyłączyć. Przydatne, gdy pokazujesz komuś ekran.',
            exp: 'Eksportuj ustawienia', expHint: 'Zapisuje ustawienia dashboardu (filtry, karty, konta, motyw itd.) do jednego pliku .json. Wpisy, cele i budżety nie są dołączane: są w PFinance.',
            imp: 'Importuj z pliku', impConfirm: (n) => `Zastosować ${n} ustawień z pliku? Wartości o tych samych nazwach zostaną zastąpione, a strona się przeładuje.`,
            impBad: 'To nie jest plik eksportu ustawień dashboardu.', resetAll: 'Zresetuj ustawienia tego panelu', resetConfirm: 'Przywrócić domyślne karty, wyświetlanie kwot i prywatność?'
        },
        es: {
            title: 'Ajustes', sub: 'Tarjetas, cuentas, formato de importes, privacidad', close: 'Cerrar', toc: 'Secciones',
            sCards: 'Tarjetas y cuentas', sSavings: 'Ahorros', savingsHint: 'Qué cuenta la tarjeta «Ahorros»: transferencias a las cuentas elegidas menos transferencias desde ellas, más los registros con tu palabra o etiqueta en la nota o descripción (un gasto o transferencia marcado se suma, un ingreso se resta).', savingsAccounts: 'Cuentas de ahorro (por defecto de tipo «Ahorros» e «Inversiones»):', savingsReset: 'Restablecer', savingsNone: 'No hay cuentas de PFinance.', savingsShow: 'Mostrar la tarjeta', savingsTerms: 'Palabra o etiqueta (opcional)', savingsTermsPh: 'p. ej. ahorrado, #ahorro', savingsNoTerms: 'Elige una cuenta o indica una palabra o etiqueta; si no, la tarjeta no aparecerá.', sAssets: 'Cuentas', sNum: 'Formato de importes', sPriv: 'Modo privado', sBackup: 'Copia de los ajustes',
            cardsHint: 'Qué cuentas aparecen como tarjetas bancarias a la derecha, en qué orden y con qué aspecto. El saldo de la tarjeta se calcula a partir de los movimientos de la cuenta en PFinance.',
            account: 'Cuenta', name: 'Nombre en la tarjeta', subtitle: 'Subtítulo (banco)', ccy: 'Moneda de la cuenta', ccyBase: 'Igual que el panel', design: 'Diseño', custom: 'Colores personalizados',
            show: 'Mostrar', hide: 'Ocultar', up: 'Subir', down: 'Bajar', edit: 'Editar', del: 'Eliminar tarjeta', done: 'Listo',
            add: 'Añadir tarjeta', addPick: 'Elige una cuenta…', maxCards: `Como máximo ${PF_CARDS_MAX} tarjetas.`, noAccounts: 'No hay otras cuentas en los datos.',
            resetCards: 'Restaurar tarjetas predeterminadas', ccyHint: 'La moneda de la tarjeta es siempre la de la cuenta de PFinance. Si difiere de la del panel, la cifra grande muestra el saldo en la moneda de la cuenta y debajo en la moneda del panel.',
            decimals: 'Decimales', compact: 'Abreviar importes grandes', compactHint: 'Desde 10 000: 12,3 mil, 1,25 M', example: 'Ejemplo',
            privNow: 'Difuminar ahora todos los importes', privStart: 'Activar al abrir el panel', privHint: 'Pulsa P para activarlo y desactivarlo. Útil cuando enseñas la pantalla a alguien.',
            exp: 'Exportar ajustes', expHint: 'Guarda los ajustes del panel (filtros, tarjetas, cuentas, tema, etc.) en un único archivo .json. Los registros, objetivos y presupuestos no se incluyen: están en PFinance.',
            imp: 'Importar desde archivo', impConfirm: (n) => `¿Aplicar ${n} ajustes del archivo? Los valores con el mismo nombre se reemplazarán y la página se recargará.`,
            impBad: 'Este archivo no es una exportación de ajustes del panel.', resetAll: 'Restablecer los ajustes de este panel', resetConfirm: '¿Restaurar las tarjetas, el formato de importes y la privacidad a los valores predeterminados?'
        },
        fr: {
            title: 'Paramètres', sub: 'Cartes, comptes, affichage des montants, confidentialité', close: 'Fermer', toc: 'Sections',
            sCards: 'Cartes et comptes', sSavings: 'Épargne', savingsHint: 'Ce que compte la carte « Épargne » : virements vers les comptes choisis moins virements depuis eux, plus les opérations avec votre mot ou tag dans la note ou la description (une dépense ou un virement marqué est ajouté, un revenu soustrait).', savingsAccounts: 'Comptes d’épargne (par défaut de type « Épargne » et « Investissements ») :', savingsReset: 'Rétablir par défaut', savingsNone: 'Aucun compte PFinance.', savingsShow: 'Afficher la carte', savingsTerms: 'Mot ou tag (facultatif)', savingsTermsPh: 'p. ex. épargné, #épargne', savingsNoTerms: 'Choisissez un compte ou indiquez un mot ou un tag, sinon la carte n’apparaîtra pas.', sAssets: 'Comptes', sNum: 'Affichage des montants', sPriv: 'Mode confidentialité', sBackup: 'Sauvegarde des paramètres',
            cardsHint: 'Quels comptes apparaissent comme cartes bancaires à droite, dans quel ordre et avec quel aspect. Le solde d’une carte est calculé à partir des mouvements du compte dans PFinance.',
            account: 'Compte', name: 'Nom sur la carte', subtitle: 'Sous-titre (banque)', ccy: 'Devise du compte', ccyBase: 'Comme le tableau de bord', design: 'Design', custom: 'Couleurs personnalisées',
            show: 'Afficher', hide: 'Masquer', up: 'Monter', down: 'Descendre', edit: 'Modifier', del: 'Supprimer la carte', done: 'Terminé',
            add: 'Ajouter une carte', addPick: 'Choisissez un compte…', maxCards: `Au maximum ${PF_CARDS_MAX} cartes.`, noAccounts: 'Aucun autre compte dans les données.',
            resetCards: 'Rétablir les cartes par défaut', ccyHint: 'La devise de la carte est toujours celle du compte PFinance. Si elle diffère de celle du tableau de bord, le grand chiffre affiche le solde dans la devise du compte et, en dessous, dans la devise du tableau de bord.',
            decimals: 'Décimales', compact: 'Abréger les grands montants', compactHint: 'À partir de 10 000 : 12,3 k, 1,25 M', example: 'Exemple',
            privNow: 'Flouter tous les montants maintenant', privStart: 'Activer à l’ouverture du tableau de bord', privHint: 'Appuyez sur P pour l’activer ou le désactiver. Pratique quand vous montrez votre écran à quelqu’un.',
            exp: 'Exporter les paramètres', expHint: 'Enregistre les paramètres du tableau de bord (filtres, cartes, comptes, thème, etc.) dans un seul fichier .json. Les opérations, objectifs et budgets ne sont pas inclus : ils sont dans PFinance.',
            imp: 'Importer depuis un fichier', impConfirm: (n) => `Appliquer ${n} paramètres du fichier ? Les valeurs de même nom seront remplacées et la page sera rechargée.`,
            impBad: 'Ce fichier n’est pas un export de paramètres du tableau de bord.', resetAll: 'Réinitialiser les paramètres de ce panneau', resetConfirm: 'Rétablir les valeurs par défaut des cartes, de l’affichage des montants et de la confidentialité ?'
        },
        it: {
            title: 'Impostazioni', sub: 'Carte, conti, visualizzazione importi, privacy', close: 'Chiudi', toc: 'Sezioni',
            sCards: 'Carte e conti', sSavings: 'Risparmi', savingsHint: 'Cosa conta la scheda «Risparmi»: trasferimenti verso i conti scelti meno trasferimenti da essi, più i movimenti con la tua parola o tag nella nota o descrizione (una spesa o un trasferimento marcato viene sommato, un’entrata sottratta).', savingsAccounts: 'Conti di risparmio (per impostazione predefinita di tipo «Risparmi» e «Investimenti»):', savingsReset: 'Ripristina predefiniti', savingsNone: 'Nessun conto PFinance.', savingsShow: 'Mostra la scheda', savingsTerms: 'Parola o tag (facoltativo)', savingsTermsPh: 'es. risparmiato, #risparmio', savingsNoTerms: 'Scegli un conto o inserisci una parola o un tag, altrimenti la scheda non appare.', sAssets: 'Conti', sNum: 'Visualizzazione importi', sPriv: 'Modalità privacy', sBackup: 'Backup delle impostazioni',
            cardsHint: 'Quali conti compaiono come carte bancarie a destra, in che ordine e con che aspetto. Il saldo della carta è calcolato dai movimenti del conto in PFinance.',
            account: 'Conto', name: 'Nome sulla carta', subtitle: 'Sottotitolo (banca)', ccy: 'Valuta del conto', ccyBase: 'Come la dashboard', design: 'Design', custom: 'Colori personalizzati',
            show: 'Mostra', hide: 'Nascondi', up: 'Sposta su', down: 'Sposta giù', edit: 'Modifica', del: 'Elimina carta', done: 'Fatto',
            add: 'Aggiungi carta', addPick: 'Scegli un conto…', maxCards: `Al massimo ${PF_CARDS_MAX} carte.`, noAccounts: 'Nessun altro conto nei dati.',
            resetCards: 'Ripristina le carte predefinite', ccyHint: 'La valuta della carta è sempre quella del conto PFinance. Se è diversa da quella della dashboard, il numero grande mostra il saldo nella valuta del conto e sotto nella valuta della dashboard.',
            decimals: 'Decimali', compact: 'Abbrevia gli importi grandi', compactHint: 'Da 10.000: 12,3 mila, 1,25 Mln', example: 'Esempio',
            privNow: 'Sfoca ora tutti gli importi', privStart: 'Attiva all’apertura della dashboard', privHint: 'Premi P per attivarla e disattivarla. Utile quando mostri lo schermo a qualcuno.',
            exp: 'Esporta impostazioni', expHint: 'Salva le impostazioni della dashboard (filtri, carte, conti, tema, ecc.) in un unico file .json. Movimenti, obiettivi e budget non sono inclusi: sono in PFinance.',
            imp: 'Importa da file', impConfirm: (n) => `Applicare ${n} impostazioni dal file? I valori con lo stesso nome verranno sostituiti e la pagina verrà ricaricata.`,
            impBad: 'Questo file non è un’esportazione delle impostazioni della dashboard.', resetAll: 'Ripristina le impostazioni di questo pannello', resetConfirm: 'Ripristinare i valori predefiniti di carte, visualizzazione importi e privacy?'
        }
    };
    // Caches, live rates and what comes from PFinance (goals, budgets, language) are not dashboard settings
    const PF_EXPORT_SKIP = /^pf_(fx_|mono_|monoEur|usdToEur|fuelPrices|tk_|cloud_|app_sig|lang$|goals|goalActive|catBudgets|expenseTarget)/;
    function pfExportSettings() {
        const out = {};
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('pf_') && !PF_EXPORT_SKIP.test(k))
                out[k] = localStorage.getItem(k);
        }
        const blob = new Blob([JSON.stringify({ app: 'pf-dashboard', kind: 'settings', v: 1, exportedAt: new Date().toISOString(), data: out }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        const d = new Date();
        a.href = URL.createObjectURL(blob);
        a.download = `pf-settings-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
    function PfSwitch({ checked, onChange, label }) {
        return React.createElement("label", { className: "pfs-switch" },
            React.createElement("input", { type: "checkbox", checked: !!checked, onChange: e => onChange(e.target.checked) }),
            React.createElement("span", { className: "pfs-switch-track", "aria-hidden": "true" }),
            React.createElement("span", { className: "pfs-switch-label" }, label));
    }
    const PfIcon = ({ d, sw = 2 }) => React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, React.createElement("path", { d }));
    const PF_SET_ICONS = {
        cards: 'M3 6h18v12H3zM3 10h18M7 15h4',
        assets: 'M3 7h18v12H3zM3 7l2-3h14l2 3M16 13h2',
        num: 'M4 9h16M4 15h16M10 3L8 21M16 3l-2 18',
        priv: 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.2 6.2C3.6 8 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.8-2.2',
        backup: 'M12 3v12M7 10l5 5 5-5M5 21h14',
        savings: 'M19 7h-1.5A6 6 0 0 0 12 4H9a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3h3v-2h4v2h3v-3a5 5 0 0 0 1.5-2H19zM16 10h.01',
        region: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
    };
    const PF_GEAR_PATH = 'M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4'; // sliders-horizontal (Lucide)

    function PfCardMini({ cfg }) {
        const th = pfCardTheme(cfg) || {};
        return React.createElement("div", { className: "pfs-card-mini", style: { background: th.bg, color: th.text } },
            React.createElement("span", { className: "pfs-card-mini-t" }, cfg.title || cfg.account),
            React.createElement("span", { className: "pfs-card-mini-s" }, cfg.subtitle || ''));
    }

    function SettingsDashboard({ isVisible, onClose, lang, locale, accounts = [], baseCcy = 'EUR' }) {
        const T = PF_SET_TEXT[lang] || PF_SET_TEXT.uk;
        const s = usePfSettings();
        const priv = usePfPrivacy();
        const [editId, setEditId] = useState(null);
        const [addPick, setAddPick] = useState('');
        const [msg, setMsg] = useState('');
        const bodyRef = useRef(null);
        const fileRef = useRef(null);
        useEffect(() => {
            if (!isVisible)
                return;
            const onKey = (e) => { if (e.key === 'Escape' && onClose && !document.querySelector('.dashboard-select-menu') && !(e.target && e.target.closest && e.target.closest('.dashboard-select, .dashboard-select-menu')))
                onClose(); };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, [isVisible, onClose]);
        useEffect(() => { if (!isVisible) { setEditId(null); setMsg(''); } }, [isVisible]);
        const cards = Array.isArray(s.cards) ? s.cards : pfDefaultCards();
        const setCards = (fn) => pfSetSettings(prev => ({ ...prev, cards: fn(Array.isArray(prev.cards) ? prev.cards : pfDefaultCards()) }));
        const patchCard = (id, patch) => setCards(list => list.map(c => c.id === id ? { ...c, ...patch } : c));
        const moveCard = (id, dir) => setCards(list => {
            const i = list.findIndex(c => c.id === id), j = i + dir;
            if (i < 0 || j < 0 || j >= list.length)
                return list;
            const out = list.slice();
            [out[i], out[j]] = [out[j], out[i]];
            return out;
        });
        const usedKeys = new Set(cards.map(c => pfAccKey(c.account)));
        const freeAccounts = accounts.filter(a => !usedKeys.has(pfAccKey(a)));
        const addCard = (acc) => {
            if (!acc || cards.length >= PF_CARDS_MAX)
                return;
            const usedDesigns = new Set(cards.map(c => c.design));
            const design = (PF_CARD_DESIGNS.find(d => !usedDesigns.has(d.id)) || PF_CARD_DESIGNS[0]).id;
            const id = 'c-' + Date.now().toString(36);
            setCards(list => list.concat([{ id, account: acc, title: acc, subtitle: '', ccy: '', design, show: true }]));
            setEditId(id);
            setAddPick('');
        };
        const goTo = (k) => {
            const el = bodyRef.current && bodyRef.current.querySelector(`[data-sk="${k}"]`);
            if (el)
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        const sample = (() => {
            const o = s.num;
            const loc = locale || 'uk-UA';
            const v = 12345.678;
            let txt;
            if (o.compact)
                txt = pfCompactNumber(v, loc);
            else {
                try { txt = new Intl.NumberFormat(loc, { minimumFractionDigits: o.decimals, maximumFractionDigits: o.decimals }).format(o.decimals ? v : Math.round(v)); }
                catch (e) { txt = String(v); }
            }
            return `${txt} ${CURRENCY_SYMBOL(baseCcy)}`;
        })();
        const onImport = (file) => {
            if (!file)
                return;
            const fr = new FileReader();
            fr.onload = () => {
                try {
                    const j = JSON.parse(String(fr.result || ''));
                    const data = j && j.app === 'pf-dashboard' && j.data && typeof j.data === 'object' ? j.data : null;
                    const keys = data ? Object.keys(data).filter(k => k.startsWith('pf_') && !PF_EXPORT_SKIP.test(k) && typeof data[k] === 'string') : [];
                    if (!keys.length) {
                        setMsg(T.impBad);
                        return;
                    }
                    if (!window.confirm(T.impConfirm(keys.length)))
                        return;
                    keys.forEach(k => { try { localStorage.setItem(k, data[k]); } catch (e) { } });
                    location.reload();
                }
                catch (e) {
                    setMsg(T.impBad);
                }
            };
            fr.readAsText(file);
        };
        const sections = [{ k: 'cards', t: T.sCards }, { k: 'assets', t: T.sAssets }, { k: 'savings', t: T.sSavings }, { k: 'num', t: T.sNum }, { k: 'priv', t: T.sPriv }, { k: 'backup', t: T.sBackup }];
        const head = (k, t) => React.createElement("h3", { className: "guide-h" },
            React.createElement("span", { className: "guide-h-icon" }, React.createElement(PfIcon, { d: PF_SET_ICONS[k] })), t);
        const designName = (d) => (d.n[lang] || d.n.uk);
        const cardRow = (c, i) => {
            const open = editId === c.id;
            const off = c.show === false;
            return React.createElement("li", { key: c.id, className: `pfs-card-row${off ? ' is-off' : ''}${open ? ' is-open' : ''}` },
                React.createElement("div", { className: "pfs-card-line" },
                    React.createElement(PfCardMini, { cfg: c }),
                    React.createElement("button", { type: "button", className: "pfs-card-meta", onClick: () => setEditId(open ? null : c.id), title: T.edit },
                        React.createElement("div", { className: "pfs-card-name" }, c.title || c.account),
                        React.createElement("div", { className: "pfs-card-acc" }, `${T.account}: ${c.account}`),
                        React.createElement("div", { className: "pfs-card-acc" }, `${T.ccy}: ${pfCardCcy(c) || T.ccyBase.toLowerCase()}`)),
                    React.createElement("div", { className: "pfs-card-btns" },
                        React.createElement("button", { type: "button", className: "pfs-ibtn", onClick: () => patchCard(c.id, { show: off }), title: off ? T.show : T.hide, "aria-label": off ? T.show : T.hide, "aria-pressed": !off },
                            React.createElement(PfIcon, { d: off ? PF_SET_ICONS.priv : 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' })),
                        React.createElement("button", { type: "button", className: "pfs-ibtn", disabled: i === 0, onClick: () => moveCard(c.id, -1), title: T.up, "aria-label": T.up }, React.createElement(PfIcon, { d: 'M12 19V5M5 12l7-7 7 7' })),
                        React.createElement("button", { type: "button", className: "pfs-ibtn", disabled: i === cards.length - 1, onClick: () => moveCard(c.id, 1), title: T.down, "aria-label": T.down }, React.createElement(PfIcon, { d: 'M12 5v14M5 12l7 7 7-7' })),
                        React.createElement("button", { type: "button", className: `pfs-ibtn${open ? ' is-active' : ''}`, onClick: () => setEditId(open ? null : c.id), title: T.edit, "aria-label": T.edit, "aria-expanded": open }, React.createElement(PfIcon, { d: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' })))),
                open && React.createElement("div", { className: "pfs-card-edit" },
                    React.createElement("div", { className: "pfs-grid" },
                        React.createElement("label", { className: "pfs-field" },
                            React.createElement("span", null, T.account),
                            React.createElement(DashboardSelect, { className: "pfs-select", value: c.account, onChange: e => patchCard(c.id, { account: e.target.value, title: (c.title === c.account || !c.title) ? e.target.value : c.title }) },
                                [c.account].concat(freeAccounts).map(a => React.createElement("option", { key: a, value: a }, a)))),
                        React.createElement("label", { className: "pfs-field" },
                            React.createElement("span", null, T.name),
                            React.createElement("input", { className: "pfs-input", type: "text", maxLength: 24, value: c.title || '', placeholder: c.account, onChange: e => patchCard(c.id, { title: e.target.value }) })),
                        React.createElement("label", { className: "pfs-field" },
                            React.createElement("span", null, T.subtitle),
                            React.createElement("input", { className: "pfs-input", type: "text", maxLength: 32, value: c.subtitle || '', onChange: e => patchCard(c.id, { subtitle: e.target.value }) }))),
                    React.createElement("p", { className: "pfs-hint" }, T.ccyHint),
                    !pfIsCoreCardAccount(c.account) && (() => {
                        const AT = PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk;
                        const inRow = pfAssetRowForAccount(c.account, s);
                        return inRow
                            ? React.createElement("p", { className: "pfs-hint" }, AT.cardInRow(pfAssetLabel(inRow, lang)))
                            : React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: c.inAssets === true, onChange: v => patchCard(c.id, { inAssets: v }), label: AT.cardInAssets }));
                    })(),
                    React.createElement("div", { className: "pfs-field" },
                        React.createElement("span", null, T.design),
                        React.createElement("div", { className: "pfs-swatches", role: "radiogroup", "aria-label": T.design },
                            PF_CARD_DESIGNS.map(d => React.createElement("button", { key: d.id, type: "button", role: "radio", "aria-checked": c.design === d.id, className: `pfs-swatch${c.design === d.id ? ' is-on' : ''}`, style: { background: `linear-gradient(135deg,${d.c1},${d.c2})` }, title: designName(d), "aria-label": designName(d), onClick: () => patchCard(c.id, { design: d.id }) })),
                            React.createElement("button", { type: "button", role: "radio", "aria-checked": c.design === 'custom', className: `pfs-swatch pfs-swatch-custom${c.design === 'custom' ? ' is-on' : ''}`, title: T.custom, "aria-label": T.custom, onClick: () => patchCard(c.id, { design: 'custom', c1: c.c1 || '#334155', c2: c.c2 || '#64748b' }) }, '+')),
                        c.design === 'custom' && React.createElement("div", { className: "pfs-colors" },
                            React.createElement("input", { type: "color", value: c.c1 || '#334155', onChange: e => patchCard(c.id, { c1: e.target.value }), "aria-label": T.custom + ' 1' }),
                            React.createElement("input", { type: "color", value: c.c2 || '#64748b', onChange: e => patchCard(c.id, { c2: e.target.value }), "aria-label": T.custom + ' 2' }))),
                    React.createElement("div", { className: "pfs-actions" },
                        React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-danger", onClick: () => { setCards(list => list.filter(x => x.id !== c.id)); setEditId(null); } }, T.del),
                        React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-primary", onClick: () => setEditId(null) }, T.done))));
        };
        return React.createElement("div", { className: `cal-overlay guide-overlay pf-settings-overlay${isVisible ? ' is-visible' : ''}`, "aria-hidden": !isVisible, onClick: (e) => { if (e.target === e.currentTarget && onClose)
                onClose(); } },
            isVisible && React.createElement("div", { className: "guide-dashboard pf-settings-dashboard", role: "dialog", "aria-modal": "true", "aria-label": T.title },
                React.createElement("div", { className: "car-head guide-head" },
                    React.createElement("div", { className: "car-head-title" },
                        React.createElement("span", { className: "car-head-icon guide-head-icon pfs-head-icon" }, React.createElement(PfIcon, { d: PF_GEAR_PATH })),
                        React.createElement("div", { className: "cal-head-title" },
                            React.createElement("div", { className: "car-head-name" }, T.title),
                            React.createElement("div", { className: "cal-head-sub" }, T.sub))),
                    React.createElement("button", { type: "button", className: "car-close", onClick: onClose, "aria-label": T.close, title: T.close },
                        React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.4", strokeLinecap: "round", "aria-hidden": "true" },
                            React.createElement("path", { d: "M6 6l12 12M18 6L6 18" })))),
                React.createElement("div", { className: "guide-layout" },
                    React.createElement("nav", { className: "guide-toc", "aria-label": T.toc },
                        React.createElement("div", { className: "guide-toc-title" }, T.toc),
                        sections.map(x => React.createElement("button", { key: x.k, type: "button", className: "guide-toc-btn", onClick: () => goTo(x.k) },
                            React.createElement(PfIcon, { d: PF_SET_ICONS[x.k] }),
                            React.createElement("span", null, x.t)))),
                    React.createElement("div", { className: "guide-body", ref: bodyRef },
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "cards" },
                            head('cards', T.sCards),
                            React.createElement("p", { className: "pfs-hint" }, T.cardsHint),
                            React.createElement("ul", { className: "pfs-card-list" }, cards.map(cardRow)),
                            React.createElement("div", { className: "pfs-add" },
                                cards.length >= PF_CARDS_MAX
                                    ? React.createElement("span", { className: "pfs-hint" }, T.maxCards)
                                    : freeAccounts.length === 0
                                        ? React.createElement("span", { className: "pfs-hint" }, T.noAccounts)
                                        : React.createElement(React.Fragment, null,
                                            React.createElement(DashboardSelect, { className: "pfs-select", value: addPick, onChange: e => setAddPick(e.target.value), "aria-label": T.add },
                                                React.createElement("option", { value: "" }, T.addPick),
                                                freeAccounts.map(a => React.createElement("option", { key: a, value: a }, a))),
                                            React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-primary", disabled: !addPick, onClick: () => addCard(addPick) }, '+ ' + T.add)),
                                Array.isArray(s.cards) && React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-link", onClick: () => { pfSetSettings(prev => ({ ...prev, cards: null })); setEditId(null); } }, T.resetCards))),
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "assets" },
                            head('assets', T.sAssets),
                            React.createElement(PfAssetsEditor, { s, lang, accounts })),
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "savings" },
                            head('savings', T.sSavings),
                            React.createElement("p", { className: "pfs-hint" }, T.savingsHint),
                            React.createElement("div", { className: "pfs-row" },
                                React.createElement(PfSwitch, { checked: s.savingsShow === true, onChange: v => pfSetSettings(prev => ({ ...prev, savingsShow: v })), label: T.savingsShow })),
                            React.createElement("p", { className: "pfs-hint" }, T.savingsAccounts),
                            (() => {
                                const accs = pfCloudAccounts();
                                if (!accs.length)
                                    return React.createElement("p", { className: "pfs-hint" }, T.savingsNone);
                                const chosen = new Set(pfSavingsAccountNames(s).map(pfAccKey));
                                const toggle = (name, on) => pfSetSettings(prev => {
                                    const cur = pfSavingsAccountNames(prev).filter(n => accs.some(a => pfAccKey(a.name) === pfAccKey(n)));
                                    const next = on ? cur.concat([name]) : cur.filter(n => pfAccKey(n) !== pfAccKey(name));
                                    return { ...prev, savings: next };
                                });
                                return React.createElement(React.Fragment, null,
                                    accs.map(a => React.createElement("div", { key: a.id || a.name, className: "pfs-row" },
                                        React.createElement(PfSwitch, { checked: chosen.has(pfAccKey(a.name)), onChange: v => toggle(a.name, v), label: a.name }))),
                                    Array.isArray(s.savings) && React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-link", onClick: () => pfSetSettings(prev => ({ ...prev, savings: null })) }, T.savingsReset));
                            })(),
                            React.createElement("label", { className: "pfs-field" },
                                React.createElement("span", null, T.savingsTerms),
                                React.createElement("input", { className: "pfs-input", type: "text", maxLength: 200, value: s.savingsTerms || '', placeholder: T.savingsTermsPh, onChange: e => pfSetSettings(prev => ({ ...prev, savingsTerms: e.target.value })) })),
                            s.savingsShow === true && !pfSavingsOn(s) && React.createElement("p", { className: "pfs-hint" }, T.savingsNoTerms)),
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "num" },
                            head('num', T.sNum),
                            React.createElement("div", { className: "pfs-row" },
                                React.createElement("span", { className: "pfs-row-label" }, T.decimals),
                                React.createElement("div", { className: "pfs-seg", role: "radiogroup", "aria-label": T.decimals }, [0, 1, 2].map(n => React.createElement("button", { key: n, type: "button", role: "radio", "aria-checked": s.num.decimals === n, className: `pfs-seg-btn${s.num.decimals === n ? ' is-on' : ''}`, onClick: () => pfSetSettings(prev => ({ ...prev, num: { ...prev.num, decimals: n } })) }, String(n))))),
                            React.createElement("div", { className: "pfs-row" },
                                React.createElement(PfSwitch, { checked: s.num.compact, onChange: v => pfSetSettings(prev => ({ ...prev, num: { ...prev.num, compact: v } })), label: T.compact }),
                                React.createElement("span", { className: "pfs-hint" }, T.compactHint)),
                            React.createElement("div", { className: "pfs-sample" }, `${T.example}: `, React.createElement("b", null, sample))),
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "priv" },
                            head('priv', T.sPriv),
                            React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: priv, onChange: v => pfSetPrivacy(v), label: T.privNow })),
                            React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: s.privacyOnStart, onChange: v => pfSetSettings(prev => ({ ...prev, privacyOnStart: v })), label: T.privStart })),
                            React.createElement("p", { className: "pfs-hint" }, T.privHint)),
                        React.createElement("section", { className: "guide-card bg-zinc-900 rounded-2xl", "data-sk": "backup" },
                            head('backup', T.sBackup),
                            React.createElement("p", { className: "pfs-hint" }, T.expHint),
                            React.createElement("div", { className: "pfs-actions pfs-actions-left" },
                                React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-primary", onClick: pfExportSettings }, T.exp),
                                React.createElement("button", { type: "button", className: "pfs-btn", onClick: () => fileRef.current && fileRef.current.click() }, T.imp),
                                React.createElement("input", { ref: fileRef, type: "file", accept: ".json,application/json", style: { display: 'none' }, onChange: e => { const f = e.target.files && e.target.files[0]; onImport(f); e.target.value = ''; } })),
                            msg && React.createElement("p", { className: "pfs-msg", role: "alert" }, msg),
                            React.createElement("div", { className: "pfs-actions pfs-actions-left" },
                                React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-link pfs-btn-danger", onClick: () => { if (window.confirm(T.resetConfirm)) { pfSetSettings(pfSettingsDefaults()); pfSetPrivacy(false); setEditId(null); } } }, T.resetAll)))))));
    }

    /** Small pill shown while privacy mode is on: says why amounts are blurred, click turns it off */
    function PfPrivacyPill({ lang }) {
        const on = usePfPrivacy();
        if (!on)
            return null;
        const L = ({ uk: ['Суми приховано', 'Показати суми (P)'], de: ['Beträge verborgen', 'Beträge zeigen (P)'], en: ['Amounts hidden', 'Show amounts (P)'], pl: ['Kwoty ukryte', 'Pokaż kwoty (P)'], es: ['Importes ocultos', 'Mostrar importes (P)'], fr: ['Montants masqués', 'Afficher les montants (P)'], it: ['Importi nascosti', 'Mostra importi (P)'] })[lang] || ['Amounts hidden', 'Show amounts (P)'];
        return React.createElement("button", { type: "button", className: "pf-privacy-pill", onClick: () => pfSetPrivacy(false), title: L[1], "aria-label": L[1] },
            React.createElement(PfIcon, { d: PF_SET_ICONS.priv }),
            React.createElement("span", null, L[0]),
            React.createElement("kbd", null, 'P'));
    }

    /* ---------- Settings → Assets (stage 2) ---------- */
    const PF_ASSET_TEXT = {
        uk: {
            hint: 'Рядки картки «Рахунки»: які рахунки з PFinance входять у кожен рядок, як він рахується і як виглядає. Прихований рядок не входить ні в суму Рахунків, ні в «Доступно».',
            label: 'Назва рядка', type: 'Тип', ccy: 'Валюта рядка', accounts: 'Рахунки з PFinance', url: 'Посилання (клік по рядку)', icon: 'Іконка', none: 'не вибрано',
            types: { cash: 'Готівка', bank: 'Банк', currency: 'Валюта', deposit: 'Депозит', crypto: 'Крипта (BTC)', metals: 'Метали', invest: 'Інвестиції', manual: 'Ручний актив', debt: 'Борг' },
            typeHint: { cash: 'Залишок рахунку в PFinance.', bank: 'Залишок рахунку в PFinance.', metals: 'Залишок рахунку в PFinance (вартість покупки).', invest: 'Залишок рахунку в PFinance.', currency: 'Сума в валюті рядка (рядки PFinance з цією валютою), у загальну суму — за курсом.', deposit: 'Як «Валюта», але від\'ємний залишок показується як 0.', crypto: 'Кількість BTC × курс BTC/USDT. Налаштування біткоїна — кнопкою на самому рядку в Рахунках.', manual: 'Без рахунку в PFinance: сума з останньої оцінки, мінус знецінення. Якщо оцінці більше 6 місяців, рядок попросить її оновити.', debt: 'Показується з мінусом і віднімається від суми Рахунків.' },
            hideZero: 'Ховати рядки з нульовою сумою', add: 'Додати рядок', addPick: 'Рахунок для нового рядка…', noFree: 'Усі рахунки з даних уже розкладені по рядках.',
            reset: 'Повернути стандартні Рахунки', del: 'Видалити рядок', builtinNote: 'Стандартний рядок: його можна сховати, але не видалити.',
            cardInAssets: 'Входить у суму «Рахунків»', cardInRow: (l) => `Цей рахунок уже входить в Рахунки через рядок «${l}».`,
            addManual: 'Ручний актив', addDebt: 'Борг', newManual: 'Новий актив', newDebt: 'Кредит',
            vals: 'Оцінки (дата і сума)', addVal: '+ Оцінка', delVal: 'Видалити оцінку', depr: 'Знецінення, % на рік',
            debtMode: 'Як рахувати залишок', modePlan: 'За графіком платежів', modeAcc: 'За рахунком з PFinance',
            principal: 'Сума боргу', rate: 'Ставка, % річних', payment: 'Щомісячний платіж', start: 'Дата початку', end: 'Дата закінчення',
            accHintDebt: 'Залишок = сума боргу − усе, що надійшло на вибрані рахунки (ваші платежі).',
            mkt: 'Оцінювати за ринком', grams: 'Вага, г', ppg: 'Ціна за грам', mktCcy: 'Валюта ціни',
            mktHint: 'Сума рядка = вага × ціна за грам. Сума з PFinance вважається ціною покупки, різниця показується під сумою.',
            dep: 'Нараховувати відсотки', cap: 'Капіталізація', capM: 'щомісяця', capE: 'в кінці строку', tax: 'Податок на відсотки, %',
            depHint: 'Залишок з PFinance вважається тілом депозиту. У суму Рахунків іде тіло разом із відсотками, нарахованими на сьогодні (після податку). Поповнення посеред строку рахуються так, ніби лежали з дати початку, тож після поповнення краще оновити дату початку.',
            depInExcel: 'Відсотки вже записую в PFinance (не додавати ще раз)', badDates: 'Дата закінчення має бути пізніше за дату початку.',
            ppgDate: 'Дата ціни',
            sub: {
                val: (d) => `оцінка від ${d}`, stale: (d) => `оцінка від ${d} · оновіть`, noVal: 'немає оцінки', priceStale: (d) => `ціна від ${d} · оновіть`,
                pl: 'до ціни покупки', accr: (x) => `+${x} відсотки`, days: (n) => `ще ${n} дн.`, soon: (n) => `закінчується за ${n} дн.`, ended: 'строк завершився',
                debtLeft: (n) => `залишилось ~${n} міс.`, debtDone: 'виплачено'
            },
            gross: 'Майно', debts: 'Борги', goalWithManual: 'Враховувати ручні активи й борги'
        },
        de: {
            hint: 'Zeilen der Karte «Konten»: welche PFinance-Konten in jede Zeile eingehen, wie sie berechnet wird und wie sie aussieht. Eine ausgeblendete Zeile zählt weder zur Summe noch zu «Verfügbar».',
            label: 'Zeilenname', type: 'Typ', ccy: 'Zeilenwährung', accounts: 'PFinance-Konten', url: 'Link (Klick auf die Zeile)', icon: 'Symbol', none: 'nichts gewählt',
            types: { cash: 'Bargeld', bank: 'Bank', currency: 'Währung', deposit: 'Festgeld', crypto: 'Krypto (BTC)', metals: 'Metalle', invest: 'Investments', manual: 'Manueller Wert', debt: 'Schuld' },
            typeHint: { cash: 'Saldo des Kontos in PFinance.', bank: 'Saldo des Kontos in PFinance.', metals: 'Saldo des Kontos in PFinance (Kaufwert).', invest: 'Saldo des Kontos in PFinance.', currency: 'Betrag in der Zeilenwährung (PFinance-Zeilen in dieser Währung), in die Summe zum Kurs.', deposit: 'Wie «Währung», ein negativer Saldo wird als 0 gezeigt.', crypto: 'BTC-Menge × BTC/USDT-Kurs. Bitcoin-Einstellungen über die Taste in der Zeile.', manual: 'Ohne PFinance-Konto: Betrag der letzten Bewertung, minus Wertverlust. Ist sie älter als 6 Monate, erinnert die Zeile daran.', debt: 'Wird mit Minus gezeigt und von der Summe der Konten abgezogen.' },
            hideZero: 'Zeilen mit Betrag 0 ausblenden', add: 'Zeile hinzufügen', addPick: 'Konto für neue Zeile…', noFree: 'Alle Konten aus den Daten sind bereits Zeilen zugeordnet.',
            reset: 'Standard-Konten wiederherstellen', del: 'Zeile löschen', builtinNote: 'Standardzeile: ausblendbar, aber nicht löschbar.',
            cardInAssets: 'Zählt zur Summe «Konten»', cardInRow: (l) => `Dieses Konto zählt bereits über die Zeile «${l}» zu den Konten.`,
            addManual: 'Manueller Wert', addDebt: 'Schuld', newManual: 'Neuer Wert', newDebt: 'Kredit',
            vals: 'Bewertungen (Datum und Betrag)', addVal: '+ Bewertung', delVal: 'Bewertung löschen', depr: 'Wertverlust, % pro Jahr',
            debtMode: 'Restschuld berechnen', modePlan: 'Nach Tilgungsplan', modeAcc: 'Nach PFinance-Konto',
            principal: 'Kreditbetrag', rate: 'Zins, % p. a.', payment: 'Monatliche Rate', start: 'Beginn', end: 'Ende',
            accHintDebt: 'Restschuld = Kreditbetrag − alles, was auf die gewählten Konten eingegangen ist (Ihre Zahlungen).',
            mkt: 'Zum Marktwert bewerten', grams: 'Gewicht, g', ppg: 'Preis pro Gramm', mktCcy: 'Preiswährung',
            mktHint: 'Zeilenbetrag = Gewicht × Preis pro Gramm. Der PFinance-Betrag gilt als Kaufpreis, die Differenz steht unter dem Betrag.',
            dep: 'Zinsen berechnen', cap: 'Zinseszins', capM: 'monatlich', capE: 'am Laufzeitende', tax: 'Steuer auf Zinsen, %',
            depHint: 'Der PFinance-Saldo gilt als Anlagebetrag. In die Summe der Konten gehen Anlage plus bis heute aufgelaufene Zinsen (nach Steuer). Einzahlungen während der Laufzeit werden so verzinst, als lägen sie ab Beginn; danach besser das Beginndatum anpassen.',
            depInExcel: 'Zinsen trage ich schon in PFinance ein (nicht doppelt zählen)', badDates: 'Das Ende muss nach dem Beginn liegen.',
            ppgDate: 'Preisdatum',
            sub: {
                val: (d) => `Bewertung vom ${d}`, stale: (d) => `Bewertung vom ${d} · bitte aktualisieren`, noVal: 'keine Bewertung', priceStale: (d) => `Preis vom ${d} · bitte aktualisieren`,
                pl: 'zum Kaufpreis', accr: (x) => `+${x} Zinsen`, days: (n) => `noch ${n} T.`, soon: (n) => `endet in ${n} T.`, ended: 'Laufzeit beendet',
                debtLeft: (n) => `noch ~${n} Mon.`, debtDone: 'getilgt'
            },
            gross: 'Vermögen', debts: 'Schulden', goalWithManual: 'Manuelle Werte und Schulden einbeziehen'
        },
        en: {
            hint: 'Rows of the Accounts card: which PFinance accounts feed each row, how it is computed and how it looks. A hidden row counts neither in the Accounts total nor in «Available».',
            label: 'Row name', type: 'Type', ccy: 'Row currency', accounts: 'PFinance accounts', url: 'Link (click on the row)', icon: 'Icon', none: 'none selected',
            types: { cash: 'Cash', bank: 'Bank', currency: 'Currency', deposit: 'Deposit', crypto: 'Crypto (BTC)', metals: 'Metals', invest: 'Investments', manual: 'Manual asset', debt: 'Debt' },
            typeHint: { cash: 'Balance of the account in PFinance.', bank: 'Balance of the account in PFinance.', metals: 'Balance of the account in PFinance (purchase value).', invest: 'Balance of the account in PFinance.', currency: 'Amount in the row currency (PFinance rows in that currency), converted for the total.', deposit: 'Like «Currency», a negative balance is shown as 0.', crypto: 'BTC quantity × BTC/USDT. Bitcoin settings are behind the button on the row itself.', manual: 'No PFinance account: amount from the latest valuation, minus depreciation. If it is older than 6 months, the row asks to update it.', debt: 'Shown with a minus and subtracted from the Accounts total.' },
            hideZero: 'Hide rows with a zero amount', add: 'Add row', addPick: 'Account for the new row…', noFree: 'All accounts in the data are already assigned to rows.',
            reset: 'Restore default Accounts', del: 'Delete row', builtinNote: 'Default row: it can be hidden, not deleted.',
            cardInAssets: 'Counts in the Accounts total', cardInRow: (l) => `This account already counts in Accounts through the «${l}» row.`,
            addManual: 'Manual asset', addDebt: 'Debt', newManual: 'New asset', newDebt: 'Loan',
            vals: 'Valuations (date and amount)', addVal: '+ Valuation', delVal: 'Delete valuation', depr: 'Depreciation, % per year',
            debtMode: 'How to compute the balance', modePlan: 'By payment plan', modeAcc: 'By PFinance account',
            principal: 'Loan amount', rate: 'Interest, % per year', payment: 'Monthly payment', start: 'Start date', end: 'End date',
            accHintDebt: 'Balance = loan amount − everything paid into the selected accounts (your payments).',
            mkt: 'Value at market price', grams: 'Weight, g', ppg: 'Price per gram', mktCcy: 'Price currency',
            mktHint: 'Row amount = weight × price per gram. The PFinance amount is treated as the purchase price; the difference is shown below the amount.',
            dep: 'Accrue interest', cap: 'Compounding', capM: 'monthly', capE: 'at maturity', tax: 'Tax on interest, %',
            depHint: 'The PFinance balance is the deposit principal. The Accounts total gets principal plus interest accrued to date (after tax). Top-ups during the term earn interest as if they were there from the start date, so update the start date after a top-up.',
            depInExcel: 'I already record interest in PFinance (do not add it again)', badDates: 'The end date must be after the start date.',
            ppgDate: 'Price date',
            sub: {
                val: (d) => `valued ${d}`, stale: (d) => `valued ${d} · please update`, noVal: 'no valuation', priceStale: (d) => `price from ${d} · please update`,
                pl: 'vs purchase price', accr: (x) => `+${x} interest`, days: (n) => `${n} days left`, soon: (n) => `ends in ${n} days`, ended: 'term ended',
                debtLeft: (n) => `~${n} mo. left`, debtDone: 'paid off'
            },
            gross: 'Property', debts: 'Debts', goalWithManual: 'Include manual assets and debts'
        },
        pl: {
            hint: 'Wiersze karty Konta: które konta z PFinance zasilają każdy wiersz, jak jest liczony i jak wygląda. Ukryty wiersz nie liczy się ani do sumy Kont, ani do «Dostępne».',
            label: 'Nazwa wiersza', type: 'Typ', ccy: 'Waluta wiersza', accounts: 'Konta z PFinance', url: 'Link (kliknięcie w wiersz)', icon: 'Ikona', none: 'nic nie wybrano',
            types: { cash: 'Gotówka', bank: 'Bank', currency: 'Waluta', deposit: 'Lokata', crypto: 'Krypto (BTC)', metals: 'Metale', invest: 'Inwestycje', manual: 'Ręczny składnik majątku', debt: 'Dług' },
            typeHint: { cash: 'Saldo konta w PFinance.', bank: 'Saldo konta w PFinance.', metals: 'Saldo konta w PFinance (wartość zakupu).', invest: 'Saldo konta w PFinance.', currency: 'Kwota w walucie wiersza (wiersze PFinance w tej walucie), przeliczona do sumy.', deposit: 'Jak «Waluta», ujemne saldo pokazywane jest jako 0.', crypto: 'Ilość BTC × BTC/USDT. Ustawienia bitcoina są pod przyciskiem w samym wierszu.', manual: 'Bez konta w PFinance: kwota z ostatniej wyceny minus amortyzacja. Jeśli jest starsza niż 6 miesięcy, wiersz prosi o aktualizację.', debt: 'Pokazywane z minusem i odejmowane od sumy Kont.' },
            hideZero: 'Ukryj wiersze z zerową kwotą', add: 'Dodaj wiersz', addPick: 'Konto dla nowego wiersza…', noFree: 'Wszystkie konta z danych są już przypisane do wierszy.',
            reset: 'Przywróć domyślne Konta', del: 'Usuń wiersz', builtinNote: 'Wiersz domyślny: można go ukryć, nie usunąć.',
            cardInAssets: 'Liczy się do sumy Kont', cardInRow: (l) => `To konto już liczy się do Kont przez wiersz «${l}».`,
            addManual: 'Ręczny składnik majątku', addDebt: 'Dług', newManual: 'Nowy składnik majątku', newDebt: 'Kredyt',
            vals: 'Wyceny (data i kwota)', addVal: '+ Wycena', delVal: 'Usuń wycenę', depr: 'Amortyzacja, % rocznie',
            debtMode: 'Jak liczyć saldo', modePlan: 'Według harmonogramu spłat', modeAcc: 'Według konta w PFinance',
            principal: 'Kwota kredytu', rate: 'Oprocentowanie, % rocznie', payment: 'Rata miesięczna', start: 'Data początkowa', end: 'Data końcowa',
            accHintDebt: 'Saldo = kwota kredytu − wszystko wpłacone na wybrane konta (twoje spłaty).',
            mkt: 'Wartość według ceny rynkowej', grams: 'Waga, g', ppg: 'Cena za gram', mktCcy: 'Waluta ceny',
            mktHint: 'Kwota wiersza = waga × cena za gram. Kwota z PFinance to cena zakupu; różnica jest pokazana pod kwotą.',
            dep: 'Naliczaj odsetki', cap: 'Kapitalizacja', capM: 'miesięczna', capE: 'na koniec okresu', tax: 'Podatek od odsetek, %',
            depHint: 'Saldo z PFinance to kapitał lokaty. Do sumy Kont trafia kapitał plus odsetki naliczone do dziś (po podatku). Dopłaty w trakcie trwania lokaty są oprocentowane tak, jakby były od daty początkowej, więc po dopłacie zaktualizuj datę początkową.',
            depInExcel: 'Odsetki już ujmuję w PFinance (nie doliczaj ich ponownie)', badDates: 'Data końcowa musi być późniejsza niż początkowa.',
            ppgDate: 'Data ceny',
            sub: {
                val: (d) => `wycena ${d}`, stale: (d) => `wycena ${d} · zaktualizuj`, noVal: 'brak wyceny', priceStale: (d) => `cena z ${d} · zaktualizuj`,
                pl: 'vs cena zakupu', accr: (x) => `+${x} odsetek`, days: (n) => `zostało dni: ${n}`, soon: (n) => `koniec za ${n} dni`, ended: 'okres zakończony',
                debtLeft: (n) => `~${n} mies. do końca`, debtDone: 'spłacony'
            },
            gross: 'Majątek', debts: 'Długi', goalWithManual: 'Uwzględniaj ręczne aktywa i długi'
        },
        es: {
            hint: 'Filas de la tarjeta Cuentas: qué cuentas de PFinance alimentan cada fila, cómo se calcula y qué aspecto tiene. Una fila oculta no cuenta ni en el total de Cuentas ni en «Disponible».',
            label: 'Nombre de la fila', type: 'Tipo', ccy: 'Moneda de la fila', accounts: 'Cuentas de PFinance', url: 'Enlace (clic en la fila)', icon: 'Icono', none: 'ninguna seleccionada',
            types: { cash: 'Efectivo', bank: 'Banco', currency: 'Moneda', deposit: 'Depósito', crypto: 'Cripto (BTC)', metals: 'Metales', invest: 'Inversiones', manual: 'Activo manual', debt: 'Deuda' },
            typeHint: { cash: 'Saldo de la cuenta en PFinance.', bank: 'Saldo de la cuenta en PFinance.', metals: 'Saldo de la cuenta en PFinance (valor de compra).', invest: 'Saldo de la cuenta en PFinance.', currency: 'Importe en la moneda de la fila (filas de PFinance en esa moneda), convertido para el total.', deposit: 'Como «Moneda», un saldo negativo se muestra como 0.', crypto: 'Cantidad de BTC × BTC/USDT. Los ajustes de bitcoin están en el botón de la propia fila.', manual: 'Sin cuenta de PFinance: importe de la última valoración menos la depreciación. Si tiene más de 6 meses, la fila pide actualizarla.', debt: 'Se muestra con signo menos y se resta del total de Cuentas.' },
            hideZero: 'Ocultar filas con importe cero', add: 'Añadir fila', addPick: 'Cuenta para la nueva fila…', noFree: 'Todas las cuentas de los datos ya están asignadas a filas.',
            reset: 'Restaurar Cuentas predeterminadas', del: 'Eliminar fila', builtinNote: 'Fila predeterminada: se puede ocultar, no eliminar.',
            cardInAssets: 'Cuenta en el total de Cuentas', cardInRow: (l) => `Esta cuenta ya cuenta en Cuentas a través de la fila «${l}».`,
            addManual: 'Activo manual', addDebt: 'Deuda', newManual: 'Nuevo activo', newDebt: 'Préstamo',
            vals: 'Valoraciones (fecha e importe)', addVal: '+ Valoración', delVal: 'Eliminar valoración', depr: 'Depreciación, % anual',
            debtMode: 'Cómo calcular el saldo', modePlan: 'Según el plan de pagos', modeAcc: 'Según la cuenta de PFinance',
            principal: 'Importe del préstamo', rate: 'Interés, % anual', payment: 'Cuota mensual', start: 'Fecha de inicio', end: 'Fecha de fin',
            accHintDebt: 'Saldo = importe del préstamo − todo lo abonado en las cuentas seleccionadas (tus pagos).',
            mkt: 'Valor a precio de mercado', grams: 'Peso, g', ppg: 'Precio por gramo', mktCcy: 'Moneda del precio',
            mktHint: 'Importe de la fila = peso × precio por gramo. El importe de PFinance se toma como precio de compra; la diferencia se muestra bajo el importe.',
            dep: 'Devengar intereses', cap: 'Capitalización', capM: 'mensual', capE: 'al vencimiento', tax: 'Impuesto sobre intereses, %',
            depHint: 'El saldo de PFinance es el capital del depósito. Al total de Cuentas va el capital más los intereses devengados hasta hoy (después de impuestos). Las aportaciones durante el plazo generan intereses como si estuvieran desde la fecha de inicio, así que actualiza la fecha de inicio tras una aportación.',
            depInExcel: 'Ya registro los intereses en PFinance (no volver a sumarlos)', badDates: 'La fecha de fin debe ser posterior a la de inicio.',
            ppgDate: 'Fecha del precio',
            sub: {
                val: (d) => `valoración ${d}`, stale: (d) => `valoración ${d} · actualízala`, noVal: 'sin valoración', priceStale: (d) => `precio del ${d} · actualízalo`,
                pl: 'vs precio de compra', accr: (x) => `+${x} de intereses`, days: (n) => `quedan ${n} días`, soon: (n) => `termina en ${n} días`, ended: 'plazo finalizado',
                debtLeft: (n) => `~${n} meses restantes`, debtDone: 'liquidado'
            },
            gross: 'Bienes', debts: 'Deudas', goalWithManual: 'Incluir activos y deudas manuales'
        },
        fr: {
            hint: 'Lignes de la carte Comptes : quels comptes PFinance alimentent chaque ligne, comment elle est calculée et son apparence. Une ligne masquée ne compte ni dans le total des Comptes ni dans « Disponible ».',
            label: 'Nom de la ligne', type: 'Type', ccy: 'Devise de la ligne', accounts: 'Comptes PFinance', url: 'Lien (clic sur la ligne)', icon: 'Icône', none: 'aucun sélectionné',
            types: { cash: 'Espèces', bank: 'Banque', currency: 'Devise', deposit: 'Dépôt à terme', crypto: 'Crypto (BTC)', metals: 'Métaux', invest: 'Investissements', manual: 'Actif manuel', debt: 'Dette' },
            typeHint: { cash: 'Solde du compte dans PFinance.', bank: 'Solde du compte dans PFinance.', metals: 'Solde du compte dans PFinance (valeur d’achat).', invest: 'Solde du compte dans PFinance.', currency: 'Montant dans la devise de la ligne (lignes PFinance dans cette devise), converti pour le total.', deposit: 'Comme « Devise », un solde négatif est affiché comme 0.', crypto: 'Quantité de BTC × BTC/USDT. Les réglages bitcoin sont derrière le bouton de la ligne elle-même.', manual: 'Sans compte PFinance : montant de la dernière évaluation, moins l’amortissement. Si elle date de plus de 6 mois, la ligne demande une mise à jour.', debt: 'Affiché avec un signe moins et soustrait du total des Comptes.' },
            hideZero: 'Masquer les lignes à montant nul', add: 'Ajouter une ligne', addPick: 'Compte pour la nouvelle ligne…', noFree: 'Tous les comptes des données sont déjà affectés à des lignes.',
            reset: 'Rétablir les Comptes par défaut', del: 'Supprimer la ligne', builtinNote: 'Ligne par défaut : elle peut être masquée, pas supprimée.',
            cardInAssets: 'Compte dans le total des Comptes', cardInRow: (l) => `Ce compte compte déjà dans les Comptes via la ligne « ${l} ».`,
            addManual: 'Actif manuel', addDebt: 'Dette', newManual: 'Nouvel actif', newDebt: 'Prêt',
            vals: 'Évaluations (date et montant)', addVal: '+ Évaluation', delVal: 'Supprimer l’évaluation', depr: 'Amortissement, % par an',
            debtMode: 'Comment calculer le solde', modePlan: 'Selon l’échéancier', modeAcc: 'Selon le compte PFinance',
            principal: 'Montant du prêt', rate: 'Intérêts, % par an', payment: 'Mensualité', start: 'Date de début', end: 'Date de fin',
            accHintDebt: 'Solde = montant du prêt − tout ce qui a été versé sur les comptes choisis (vos remboursements).',
            mkt: 'Valeur au prix du marché', grams: 'Poids, g', ppg: 'Prix au gramme', mktCcy: 'Devise du prix',
            mktHint: 'Montant de la ligne = poids × prix au gramme. Le montant PFinance est considéré comme le prix d’achat ; l’écart est affiché sous le montant.',
            dep: 'Calculer les intérêts', cap: 'Capitalisation', capM: 'mensuelle', capE: 'à l’échéance', tax: 'Impôt sur les intérêts, %',
            depHint: 'Le solde PFinance est le capital du dépôt. Le total des Comptes reçoit le capital plus les intérêts courus à ce jour (après impôt). Les versements en cours de terme rapportent des intérêts comme s’ils étaient là depuis la date de début ; mettez donc à jour la date de début après un versement.',
            depInExcel: 'J’enregistre déjà les intérêts dans PFinance (ne pas les ajouter à nouveau)', badDates: 'La date de fin doit être postérieure à la date de début.',
            ppgDate: 'Date du prix',
            sub: {
                val: (d) => `évalué le ${d}`, stale: (d) => `évalué le ${d} · à mettre à jour`, noVal: 'pas d’évaluation', priceStale: (d) => `prix du ${d} · à mettre à jour`,
                pl: 'vs prix d’achat', accr: (x) => `+${x} d’intérêts`, days: (n) => `${n} jours restants`, soon: (n) => `se termine dans ${n} jours`, ended: 'terme échu',
                debtLeft: (n) => `~${n} mois restants`, debtDone: 'remboursé'
            },
            gross: 'Biens', debts: 'Dettes', goalWithManual: 'Inclure les actifs et dettes manuels'
        },
        it: {
            hint: 'Righe della scheda Conti: quali conti PFinance alimentano ogni riga, come viene calcolata e che aspetto ha. Una riga nascosta non conta né nel totale dei Conti né in «Disponibile».',
            label: 'Nome della riga', type: 'Tipo', ccy: 'Valuta della riga', accounts: 'Conti PFinance', url: 'Link (clic sulla riga)', icon: 'Icona', none: 'nessuno selezionato',
            types: { cash: 'Contanti', bank: 'Banca', currency: 'Valuta', deposit: 'Deposito', crypto: 'Cripto (BTC)', metals: 'Metalli', invest: 'Investimenti', manual: 'Attività manuale', debt: 'Debito' },
            typeHint: { cash: 'Saldo del conto in PFinance.', bank: 'Saldo del conto in PFinance.', metals: 'Saldo del conto in PFinance (valore di acquisto).', invest: 'Saldo del conto in PFinance.', currency: 'Importo nella valuta della riga (righe PFinance in quella valuta), convertito per il totale.', deposit: 'Come «Valuta», un saldo negativo viene mostrato come 0.', crypto: 'Quantità BTC × BTC/USDT. Le impostazioni bitcoin sono nel pulsante della riga stessa.', manual: 'Senza conto PFinance: importo dell’ultima valutazione meno l’ammortamento. Se ha più di 6 mesi, la riga chiede di aggiornarla.', debt: 'Mostrato con il segno meno e sottratto dal totale dei Conti.' },
            hideZero: 'Nascondi le righe con importo zero', add: 'Aggiungi riga', addPick: 'Conto per la nuova riga…', noFree: 'Tutti i conti dei dati sono già assegnati a righe.',
            reset: 'Ripristina i Conti predefiniti', del: 'Elimina riga', builtinNote: 'Riga predefinita: si può nascondere, non eliminare.',
            cardInAssets: 'Conta nel totale dei Conti', cardInRow: (l) => `Questo conto conta già nei Conti tramite la riga «${l}».`,
            addManual: 'Attività manuale', addDebt: 'Debito', newManual: 'Nuova attività', newDebt: 'Prestito',
            vals: 'Valutazioni (data e importo)', addVal: '+ Valutazione', delVal: 'Elimina valutazione', depr: 'Ammortamento, % annuo',
            debtMode: 'Come calcolare il saldo', modePlan: 'Secondo il piano di rimborso', modeAcc: 'Secondo il conto PFinance',
            principal: 'Importo del prestito', rate: 'Interesse, % annuo', payment: 'Rata mensile', start: 'Data di inizio', end: 'Data di fine',
            accHintDebt: 'Saldo = importo del prestito − tutto ciò che è stato versato sui conti scelti (i tuoi pagamenti).',
            mkt: 'Valore a prezzo di mercato', grams: 'Peso, g', ppg: 'Prezzo al grammo', mktCcy: 'Valuta del prezzo',
            mktHint: 'Importo della riga = peso × prezzo al grammo. L’importo PFinance è considerato il prezzo di acquisto; la differenza è mostrata sotto l’importo.',
            dep: 'Matura interessi', cap: 'Capitalizzazione', capM: 'mensile', capE: 'a scadenza', tax: 'Imposta sugli interessi, %',
            depHint: 'Il saldo PFinance è il capitale del deposito. Nel totale dei Conti entrano capitale e interessi maturati a oggi (al netto delle imposte). I versamenti durante la durata maturano interessi come se fossero presenti dalla data di inizio, quindi aggiorna la data di inizio dopo un versamento.',
            depInExcel: 'Registro già gli interessi in PFinance (non aggiungerli di nuovo)', badDates: 'La data di fine deve essere successiva a quella di inizio.',
            ppgDate: 'Data del prezzo',
            sub: {
                val: (d) => `valutazione ${d}`, stale: (d) => `valutazione ${d} · da aggiornare`, noVal: 'nessuna valutazione', priceStale: (d) => `prezzo del ${d} · da aggiornare`,
                pl: 'vs prezzo di acquisto', accr: (x) => `+${x} di interessi`, days: (n) => `${n} giorni rimanenti`, soon: (n) => `termina tra ${n} giorni`, ended: 'durata conclusa',
                debtLeft: (n) => `~${n} mesi rimanenti`, debtDone: 'estinto'
            },
            gross: 'Beni', debts: 'Debiti', goalWithManual: 'Includi attività e debiti manuali'
        }
    };
    const PF_ASSET_DEFAULT_LABELS = {
        uk: { cash: 'Готівка', euro: 'Євро', dollar: 'Долар', deposit: 'Депозит', crypto: 'Криптовалюта', metals: 'Метали', trading: 'Трейдинг' },
        de: { cash: 'Bargeld', euro: 'Euro', dollar: 'Dollar', deposit: 'Festgeld', crypto: 'Kryptowährung', metals: 'Metalle', trading: 'Trading' },
        en: { cash: 'Cash', euro: 'Euro', dollar: 'Dollar', deposit: 'Deposit', crypto: 'Crypto', metals: 'Metals', trading: 'Trading' },
        pl: { cash: 'Gotówka', euro: 'Euro', dollar: 'Dolar', deposit: 'Lokata', crypto: 'Krypto', metals: 'Metale', trading: 'Trading' },
        es: { cash: 'Efectivo', euro: 'Euro', dollar: 'Dólar', deposit: 'Depósito', crypto: 'Cripto', metals: 'Metales', trading: 'Trading' },
        fr: { cash: 'Espèces', euro: 'Euro', dollar: 'Dollar', deposit: 'Dépôt à terme', crypto: 'Crypto', metals: 'Métaux', trading: 'Trading' },
        it: { cash: 'Contanti', euro: 'Euro', dollar: 'Dollaro', deposit: 'Deposito', crypto: 'Cripto', metals: 'Metalli', trading: 'Trading' }
    };
    function pfAssetLabel(a, lang) {
        const L = PF_ASSET_DEFAULT_LABELS[lang] || PF_ASSET_DEFAULT_LABELS.uk;
        return String(a.label || '').trim() || (a.builtin ? L[a.builtin] : String((a.accounts || [])[0] || '—'));
    }
    // Іконки «Активів»: набір Lucide (ISC, lucide.dev), вбудований у код; ₴ намальована в тому ж стилі;
    // «Картка» — стара власна іконка (viewBox 32). Використовуються і в картці «Активи», і в Налаштуваннях.
    const PF_ASSET_SVG = {
        cash: "<rect width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" /> <path d=\"M6 12h.01M18 12h.01\" />",
        wallet: "<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />",
        coins: "<circle cx=\"8\" cy=\"8\" r=\"6\" /> <path d=\"M18.09 10.37A6 6 0 1 1 10.34 18\" /> <path d=\"M7 6h1v4\" /> <path d=\"m16.71 13.88.7.71-2.82 2.82\" />",
        euro: "<path d=\"M4 10h12\" /> <path d=\"M4 14h9\" /> <path d=\"M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2\" />",
        dollar: "<line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"22\" /> <path d=\"M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6\" />",
        uah: "<path d=\"M7 9.5C7.5 7 9.5 6 12 6s4.5 1.5 4.5 3.5c0 3.5-9 4-9 7.5 0 1.5 1.5 3 4.5 3s4-1 4.5-2.5\"/><path d=\"M5 10.5h14\"/><path d=\"M5 14h14\"/>",
        bank: "<line x1=\"3\" x2=\"21\" y1=\"22\" y2=\"22\" /> <line x1=\"6\" x2=\"6\" y1=\"18\" y2=\"11\" /> <line x1=\"10\" x2=\"10\" y1=\"18\" y2=\"11\" /> <line x1=\"14\" x2=\"14\" y1=\"18\" y2=\"11\" /> <line x1=\"18\" x2=\"18\" y1=\"18\" y2=\"11\" /> <polygon points=\"12 2 20 7 4 7\" />",
        vault: "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" /> <path d=\"m7.9 7.9 2.7 2.7\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" /> <path d=\"m13.4 10.6 2.7-2.7\" /> <circle cx=\"7.5\" cy=\"16.5\" r=\".5\" fill=\"currentColor\" /> <path d=\"m7.9 16.1 2.7-2.7\" /> <circle cx=\"16.5\" cy=\"16.5\" r=\".5\" fill=\"currentColor\" /> <path d=\"m13.4 13.4 2.7 2.7\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" />",
        btc: "<path d=\"M11.767 19.089c4.924.868 6.14-6.025 1.216-6.894m-1.216 6.894L5.86 18.047m5.908 1.042-.347 1.97m1.563-8.864c4.924.869 6.14-6.025 1.215-6.893m-1.215 6.893-3.94-.694m5.155-6.2L8.29 4.26m5.908 1.042.348-1.97M7.48 20.364l3.126-17.727\" />",
        metal: "<path d=\"M6 3h12l4 6-10 13L2 9Z\" /> <path d=\"M11 3 8 9l4 13 4-13-3-6\" /> <path d=\"M2 9h20\" />",
        trading: "<path d=\"M9 5v4\" /> <rect width=\"4\" height=\"6\" x=\"7\" y=\"9\" rx=\"1\" /> <path d=\"M9 15v2\" /> <path d=\"M17 3v2\" /> <rect width=\"4\" height=\"8\" x=\"15\" y=\"5\" rx=\"1\" /> <path d=\"M17 13v3\" /> <path d=\"M3 3v16a2 2 0 0 0 2 2h16\" />",
        invest: "<polyline points=\"22 7 13.5 15.5 8.5 10.5 2 17\" /> <polyline points=\"16 7 22 7 22 13\" />",
        home: "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
        car: "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /> <circle cx=\"7\" cy=\"17\" r=\"2\" /> <path d=\"M9 17h6\" /> <circle cx=\"17\" cy=\"17\" r=\"2\" />",
        piggy: "<path d=\"M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z\" /> <path d=\"M2 9v1c0 1.1.9 2 2 2h1\" /> <path d=\"M16 11h.01\" />",
        loan: "<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\" /> <path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\" /> <path d=\"m2 16 6 6\" /> <circle cx=\"16\" cy=\"9\" r=\"2.9\" /> <circle cx=\"6\" cy=\"5\" r=\"3\" />",
        business: "<path d=\"M12 12h.01\" /> <path d=\"M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2\" /> <path d=\"M22 13a18.15 18.15 0 0 1-20 0\" /> <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />",
    };
    function PfAssetIcon({ id, size }) {
        const sz = size || undefined;
        if (id === 'card')
            return React.createElement("svg", { viewBox: "0 0 32 32", width: sz, height: sz, fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, React.createElement("path", { d: 'M4 8h24v16H4zM4 13h24M8 19h5' }));
        const inner = PF_ASSET_SVG[id] || PF_ASSET_SVG.bank;
        return React.createElement("svg", { viewBox: "0 0 24 24", width: sz, height: sz, fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", dangerouslySetInnerHTML: { __html: inner } });
    }
    function PfAssetsEditor({ s, lang, accounts }) {
        const T = PF_SET_TEXT[lang] || PF_SET_TEXT.uk;
        const AT = PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk;
        const [editId, setEditId] = useState(null);
        const [addPick, setAddPick] = useState('');
        const list = pfAssetRowsConfig(s);
        const setList = (fn) => pfSetSettings(prev => ({ ...prev, assets: fn(pfAssetRowsConfig(prev)) }));
        const patch = (id, p) => setList(l => l.map(a => a.id === id ? { ...a, ...p } : a));
        const move = (id, dir) => setList(l => {
            const i = l.findIndex(a => a.id === id), j = i + dir;
            if (i < 0 || j < 0 || j >= l.length)
                return l;
            const out = l.slice();
            [out[i], out[j]] = [out[j], out[i]];
            return out;
        });
        // Accounts for the rows: all accounts in the data
        const pool = accounts.filter(a => !pfIsCoreCardAccount(a));
        const usedBy = (acc, exceptId) => list.find(a => a.id !== exceptId && (a.accounts || []).some(x => pfAccKey(x) === pfAccKey(acc)));
        const free = pool.filter(a => !usedBy(a, null));
        const addSpecial = (type) => {
            if (list.length >= PF_ASSETS_MAX)
                return;
            const id = 'a-' + Date.now().toString(36);
            const today = new Date().toISOString().slice(0, 10);
            const row = type === 'manual'
                ? { id, label: AT.newManual, icon: 'home', type: 'manual', ccy: 'EUR', accounts: [], vals: [{ d: today, v: 0 }], depr: 0, url: '', show: true }
                : { id, label: AT.newDebt, icon: 'loan', type: 'debt', ccy: 'EUR', accounts: [], debtMode: 'plan', principal: 0, rate: 0, payment: 0, start: today, url: '', show: true };
            setList(l => l.concat([row]));
            setEditId(id);
        };
        const numVal = (v) => (v === '' || v == null || !Number.isFinite(Number(v))) ? '' : v;
        const numField = (label, value, onSet, step) => React.createElement("label", { className: "pfs-field" },
            React.createElement("span", null, label),
            React.createElement("input", { className: "pfs-input", type: "number", step: step || 'any', min: 0, inputMode: "decimal", value: numVal(value), onChange: e => onSet(e.target.value === '' ? '' : Number(e.target.value)) }));
        const dateField = (label, value, onSet) => React.createElement("label", { className: "pfs-field" },
            React.createElement("span", null, label),
            React.createElement("input", { className: "pfs-input", type: "date", value: value || '', onChange: e => onSet(e.target.value) }));
        const ccyField = (label, value, onSet) => React.createElement("div", { className: "pfs-field" },
            React.createElement("span", null, label),
            React.createElement(DashboardSelect, { className: "pfs-select", value: value || 'EUR', onChange: e => onSet(e.target.value), "aria-label": label },
                PF_CARD_CCYS.map(x => React.createElement("option", { key: x, value: x }, x))));
        const segField = (label, value, opts, onSet) => React.createElement("div", { className: "pfs-field" },
            React.createElement("span", null, label),
            React.createElement("div", { className: "pfs-seg", role: "radiogroup", "aria-label": label }, opts.map(([k, l]) => React.createElement("button", { key: k, type: "button", role: "radio", "aria-checked": value === k, className: `pfs-seg-btn pfs-seg-wide${value === k ? ' is-on' : ''}`, onClick: () => onSet(k) }, l))));
        // Додаткові поля за типом рядка (етап 3)
        const extraFields = (a) => {
            const P = (p) => patch(a.id, p);
            if (a.type === 'manual') {
                const vals = Array.isArray(a.vals) ? a.vals : [];
                const setVal = (i, p) => P({ vals: vals.map((x, j) => j === i ? { ...x, ...p } : x) });
                return React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "pfs-field" },
                        React.createElement("span", null, AT.vals),
                        React.createElement("div", { className: "pfs-vals" },
                            vals.map((x, i) => React.createElement("div", { key: i, className: "pfs-val-row" },
                                React.createElement("input", { className: "pfs-input", type: "date", value: x.d || '', "aria-label": AT.start, onChange: e => setVal(i, { d: e.target.value }) }),
                                React.createElement("input", { className: "pfs-input", type: "number", step: "any", min: 0, inputMode: "decimal", value: numVal(x.v), "aria-label": AT.vals, onChange: e => setVal(i, { v: e.target.value === '' ? '' : Number(e.target.value) }) }),
                                React.createElement("button", { type: "button", className: "pfs-ibtn", title: AT.delVal, "aria-label": AT.delVal, disabled: vals.length <= 1, onClick: () => P({ vals: vals.filter((_, j) => j !== i) }) }, React.createElement(PfIcon, { d: 'M18 6 6 18M6 6l12 12' })))),
                            React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-link", onClick: () => P({ vals: vals.concat([{ d: new Date().toISOString().slice(0, 10), v: (vals.length ? vals[vals.length - 1].v : 0) }]) }) }, AT.addVal))),
                    React.createElement("div", { className: "pfs-grid" }, numField(AT.depr, a.depr, v => P({ depr: v }), '0.5')));
            }
            if (a.type === 'debt') {
                const mode = a.debtMode === 'account' ? 'account' : 'plan';
                return React.createElement(React.Fragment, null,
                    segField(AT.debtMode, mode, [['plan', AT.modePlan], ['account', AT.modeAcc]], v => P({ debtMode: v })),
                    React.createElement("div", { className: "pfs-grid" },
                        numField(AT.principal, a.principal, v => P({ principal: v })),
                        mode === 'plan' && numField(AT.rate, a.rate, v => P({ rate: v }), '0.01'),
                        mode === 'plan' && numField(AT.payment, a.payment, v => P({ payment: v })),
                        mode === 'plan' && dateField(AT.start, a.start, v => P({ start: v }))),
                    mode === 'account' && React.createElement("p", { className: "pfs-hint" }, AT.accHintDebt));
            }
            if (a.type === 'metals') {
                const m = a.mkt || {};
                const M = (p) => P({ mkt: { ...m, ...p } });
                return React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: m.on === true, onChange: v => M({ on: v }), label: AT.mkt })),
                    m.on === true && React.createElement("div", { className: "pfs-grid" },
                        numField(AT.grams, m.grams, v => M({ grams: v }), '0.01'),
                        numField(AT.ppg, m.ppg, v => M({ ppg: v, date: new Date().toISOString().slice(0, 10) }), '0.01'),
                        ccyField(AT.mktCcy, m.ccy, v => M({ ccy: v })),
                        dateField(AT.ppgDate, m.date, v => M({ date: v }))),
                    m.on === true && React.createElement("p", { className: "pfs-hint" }, AT.mktHint));
            }
            if (a.type === 'deposit') {
                const d = a.dep || {};
                const D = (p) => P({ dep: { ...d, ...p } });
                return React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: d.on === true, onChange: v => D({ on: v }), label: AT.dep })),
                    d.on === true && React.createElement("div", { className: "pfs-grid" },
                        numField(AT.rate, d.rate, v => D({ rate: v }), '0.01'),
                        numField(AT.tax, d.tax, v => D({ tax: v }), '0.5'),
                        dateField(AT.start, d.start, v => D({ start: v })),
                        dateField(AT.end, d.end, v => D({ end: v }))),
                    d.on === true && pfParseDay(d.start) && pfParseDay(d.end) && pfParseDay(d.end) <= pfParseDay(d.start) && React.createElement("p", { className: "pfs-hint pfs-warn" }, AT.badDates),
                    d.on === true && segField(AT.cap, d.cap === 'monthly' ? 'monthly' : 'end', [['monthly', AT.capM], ['end', AT.capE]], v => D({ cap: v })),
                    d.on === true && React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: d.inExcel === true, onChange: v => D({ inExcel: v }), label: AT.depInExcel })),
                    d.on === true && React.createElement("p", { className: "pfs-hint" }, AT.depHint));
            }
            return null;
        };
        const addRow = (acc) => {
            if (!acc || list.length >= PF_ASSETS_MAX)
                return;
            const id = 'a-' + Date.now().toString(36);
            setList(l => l.concat([{ id, label: acc, icon: 'wallet', type: 'bank', ccy: 'EUR', accounts: [acc], url: '', show: true }]));
            setEditId(id);
            setAddPick('');
        };
        const rowLine = (a, i) => {
            const open = editId === a.id;
            const off = a.show === false;
            const accs = (a.accounts || []);
            const accChoices = [...new Set(accs.concat(pool.filter(x => !usedBy(x, a.id))))];
            return React.createElement("li", { key: a.id, className: `pfs-card-row${off ? ' is-off' : ''}${open ? ' is-open' : ''}` },
                React.createElement("div", { className: "pfs-card-line" },
                    React.createElement("span", { className: "pfs-asset-ico" }, React.createElement(PfAssetIcon, { id: a.icon })),
                    React.createElement("button", { type: "button", className: "pfs-card-meta", onClick: () => setEditId(open ? null : a.id), title: T.edit },
                        React.createElement("div", { className: "pfs-card-name" }, pfAssetLabel(a, lang)),
                        React.createElement("div", { className: "pfs-card-acc" }, `${AT.types[a.type] || a.type}${['currency', 'deposit', 'manual', 'debt'].includes(a.type) ? ' · ' + (a.ccy || 'EUR') : ''}`),
                        (a.type !== 'manual' && !(a.type === 'debt' && a.debtMode !== 'account')) && React.createElement("div", { className: "pfs-card-acc" }, `${AT.accounts}: ${accs.length ? accs.join(', ') : AT.none}`)),
                    React.createElement("div", { className: "pfs-card-btns" },
                        React.createElement("button", { type: "button", className: "pfs-ibtn", onClick: () => patch(a.id, { show: off }), title: off ? T.show : T.hide, "aria-label": off ? T.show : T.hide, "aria-pressed": !off },
                            React.createElement(PfIcon, { d: off ? PF_SET_ICONS.priv : 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' })),
                        React.createElement("button", { type: "button", className: "pfs-ibtn", disabled: i === 0, onClick: () => move(a.id, -1), title: T.up, "aria-label": T.up }, React.createElement(PfIcon, { d: 'M12 19V5M5 12l7-7 7 7' })),
                        React.createElement("button", { type: "button", className: "pfs-ibtn", disabled: i === list.length - 1, onClick: () => move(a.id, 1), title: T.down, "aria-label": T.down }, React.createElement(PfIcon, { d: 'M12 5v14M5 12l7 7 7-7' })),
                        React.createElement("button", { type: "button", className: `pfs-ibtn${open ? ' is-active' : ''}`, onClick: () => setEditId(open ? null : a.id), title: T.edit, "aria-label": T.edit, "aria-expanded": open }, React.createElement(PfIcon, { d: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' })))),
                open && React.createElement("div", { className: "pfs-card-edit" },
                    React.createElement("div", { className: "pfs-grid" },
                        React.createElement("label", { className: "pfs-field" },
                            React.createElement("span", null, AT.label),
                            React.createElement("input", { className: "pfs-input", type: "text", maxLength: 28, value: a.label || '', placeholder: pfAssetLabel({ ...a, label: '' }, lang), onChange: e => patch(a.id, { label: e.target.value }) })),
                        React.createElement("div", { className: "pfs-field" },
                            React.createElement("span", null, AT.type),
                            a.builtin === 'crypto'
                                ? React.createElement("div", { className: "pfs-static" }, AT.types.crypto)
                                : React.createElement(DashboardSelect, { className: "pfs-select", value: a.type, onChange: e => { const nt = e.target.value; patch(a.id, { type: nt, ccy: (nt === 'currency' || nt === 'deposit') ? (a.ccy && a.ccy !== 'EUR' ? a.ccy : (nt === 'deposit' ? 'UAH' : 'USD')) : ((nt === 'manual' || nt === 'debt') ? (a.ccy || 'EUR') : 'EUR'), ...(nt === 'manual' && !Array.isArray(a.vals) ? { vals: [{ d: new Date().toISOString().slice(0, 10), v: 0 }] } : {}) }); }, "aria-label": AT.type },
                                    PF_ASSET_TYPES.filter(x => x !== 'crypto' && !(a.builtin && (x === 'manual' || x === 'debt'))).map(x => React.createElement("option", { key: x, value: x }, AT.types[x])))),
                        (a.type === 'currency' || a.type === 'deposit' || a.type === 'manual' || a.type === 'debt') && React.createElement("div", { className: "pfs-field" },
                            React.createElement("span", null, AT.ccy),
                            React.createElement(DashboardSelect, { className: "pfs-select", value: a.ccy || 'USD', onChange: e => patch(a.id, { ccy: e.target.value }), "aria-label": AT.ccy },
                                PF_CARD_CCYS.map(x => React.createElement("option", { key: x, value: x }, x)))),
                        React.createElement("label", { className: "pfs-field" },
                            React.createElement("span", null, AT.url),
                            React.createElement("input", { className: "pfs-input", type: "text", value: a.url || '', placeholder: 'https://…', onChange: e => patch(a.id, { url: e.target.value }) }))),
                    React.createElement("p", { className: "pfs-hint" }, AT.typeHint[a.type] || ''),
                    extraFields(a),
                    (a.type !== 'manual' && !(a.type === 'debt' && a.debtMode !== 'account')) && React.createElement("div", { className: "pfs-field" },
                        React.createElement("span", null, AT.accounts),
                        React.createElement("div", { className: "pfs-chips" }, accChoices.length ? accChoices.map(x => {
                            const on = accs.some(y => pfAccKey(y) === pfAccKey(x));
                            return React.createElement("button", { key: x, type: "button", className: `pfs-chip${on ? ' is-on' : ''}`, "aria-pressed": on, onClick: () => patch(a.id, { accounts: on ? accs.filter(y => pfAccKey(y) !== pfAccKey(x)) : accs.concat([x]) }) }, x);
                        }) : React.createElement("span", { className: "pfs-hint" }, AT.noFree))),
                    React.createElement("div", { className: "pfs-field" },
                        React.createElement("span", null, AT.icon),
                        React.createElement("div", { className: "pfs-icons", role: "radiogroup", "aria-label": AT.icon }, PF_ASSET_ICONS.map(ic => React.createElement("button", { key: ic, type: "button", role: "radio", "aria-checked": a.icon === ic, className: `pfs-icon-btn${a.icon === ic ? ' is-on' : ''}`, onClick: () => patch(a.id, { icon: ic }) }, React.createElement(PfAssetIcon, { id: ic }))))),
                    a.builtin && React.createElement("p", { className: "pfs-hint" }, AT.builtinNote),
                    React.createElement("div", { className: "pfs-actions" },
                        !a.builtin && React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-danger", onClick: () => { setList(l => l.filter(x => x.id !== a.id)); setEditId(null); } }, AT.del),
                        React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-primary", onClick: () => setEditId(null) }, T.done))));
        };
        return React.createElement(React.Fragment, null,
            React.createElement("p", { className: "pfs-hint" }, AT.hint),
            React.createElement("ul", { className: "pfs-card-list" }, list.map(rowLine)),
            React.createElement("div", { className: "pfs-row" }, React.createElement(PfSwitch, { checked: s.assetsHideZero, onChange: v => pfSetSettings(prev => ({ ...prev, assetsHideZero: v })), label: AT.hideZero })),
            React.createElement("div", { className: "pfs-add" },
                React.createElement("button", { type: "button", className: "pfs-btn", disabled: list.length >= PF_ASSETS_MAX, onClick: () => addSpecial('manual') }, '+ ' + AT.addManual),
                React.createElement("button", { type: "button", className: "pfs-btn", disabled: list.length >= PF_ASSETS_MAX, onClick: () => addSpecial('debt') }, '+ ' + AT.addDebt)),
            React.createElement("div", { className: "pfs-add" },
                free.length === 0
                    ? React.createElement("span", { className: "pfs-hint" }, AT.noFree)
                    : React.createElement(React.Fragment, null,
                        React.createElement(DashboardSelect, { className: "pfs-select", value: addPick, onChange: e => setAddPick(e.target.value), "aria-label": AT.add },
                            React.createElement("option", { value: "" }, AT.addPick),
                            free.map(x => React.createElement("option", { key: x, value: x }, x))),
                        React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-primary", disabled: !addPick, onClick: () => addRow(addPick) }, '+ ' + AT.add)),
                Array.isArray(s.assets) && React.createElement("button", { type: "button", className: "pfs-btn pfs-btn-link", onClick: () => { pfSetSettings(prev => ({ ...prev, assets: null })); setEditId(null); } }, AT.reset)));
    }
