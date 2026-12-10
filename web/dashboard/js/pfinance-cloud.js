"use strict";
// PFinance → dashboard: reads the records of the PFinance app from its
// Supabase project (read only) and turns them into the same rows an Excel
// import of PFinance's «Excel для PF» gives (mapExcelRow from data.js).
// The sign-in tokens stay in this browser (localStorage pf_cloud_session).
(function () {
    const URL_ = 'https://oxfozrvkyscuhmhtqaka.supabase.co';
    const KEY = 'sb_publishable_7AdGD_DrhsIjU4yyGBrVmg_TDXJ0UtB';
    const SESSION_KEY = 'pf_cloud_session';
    const SIG_KEY = 'pf_cloud_sig';

    function readSession() {
        try {
            const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
            return s && s.access && s.refresh ? s : null;
        } catch (_) { return null; }
    }
    function writeSession(s) {
        try {
            if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
            else { localStorage.removeItem(SESSION_KEY); localStorage.removeItem(SIG_KEY); localStorage.removeItem('pf_cloud_plan'); }
        } catch (_) { }
    }
    function claims(jwt) {
        try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); }
        catch (_) { return {}; }
    }
    function fromTokens(j) {
        if (!j || !j.access_token || !j.refresh_token) return null;
        const c = claims(j.access_token);
        return {
            access: j.access_token,
            refresh: j.refresh_token,
            expires: j.expires_at ? j.expires_at * 1000 : Date.now() + (Number(j.expires_in) || 3600) * 1000,
            email: (j.user && j.user.email) || c.email || '',
        };
    }

    class CloudError extends Error {
        constructor(status, code, message) { super(message || code); this.status = status; this.code = code; }
    }

    async function call(method, path, { body, token, query } = {}) {
        const u = new URL(URL_ + path);
        if (query) for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v);
        let res;
        try {
            res = await fetch(u, {
                method,
                headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
                body: body ? JSON.stringify(body) : undefined,
                cache: 'no-store',
            });
        } catch (e) {
            throw new CloudError(0, 'network', String(e && e.message || e));
        }
        const text = await res.text();
        let json = null;
        try { json = text ? JSON.parse(text) : null; } catch (_) { }
        if (!res.ok) {
            const m = json || {};
            throw new CloudError(res.status, String(m.error_code || m.code || m.error || res.status), String(m.msg || m.message || m.error_description || ''));
        }
        return json;
    }

    async function signIn(email, password) {
        const s = fromTokens(await call('POST', '/auth/v1/token', { query: { grant_type: 'password' }, body: { email: String(email).trim(), password } }));
        if (!s) throw new CloudError(500, 'bad_answer', 'No session');
        writeSession(s);
        return s;
    }

    async function signOut() {
        const s = readSession();
        writeSession(null);
        if (s) { try { await call('POST', '/auth/v1/logout', { token: s.access }); } catch (_) { } }
    }

    async function freshToken() {
        const s = readSession();
        if (!s) throw new CloudError(401, 'signed_out', '');
        if (Date.now() < s.expires - 60000) return s.access;
        try {
            const n = fromTokens(await call('POST', '/auth/v1/token', { query: { grant_type: 'refresh_token' }, body: { refresh_token: s.refresh } }));
            if (!n) throw new CloudError(401, 'bad_answer', '');
            writeSession({ ...n, email: n.email || s.email });
            return n.access;
        } catch (e) {
            if (e.status >= 400 && e.status < 500) writeSession(null); // the sign-in has ended
            throw e;
        }
    }

    /** Every row of the account (only the user's own rows are visible). */
    async function fetchItems() {
        const token = await freshToken();
        const out = [];
        for (let offset = 0; ; offset += 1000) {
            const rows = await call('GET', '/rest/v1/items', {
                token,
                query: { select: 'kind,id,data,deleted,server_at', order: 'kind.asc,id.asc', offset: String(offset), limit: '1000' },
            });
            out.push(...rows);
            if (rows.length < 1000) return out;
        }
    }

    /**
     * PFinance records → rows in the layout of «Excel для PF» (as
     * lib/ui/export_pf.dart writes them), then through mapExcelRow.
     * Transfers become a Transfer-Out / Transfer-In pair, the other account
     * in Category; EUR is the record's own-day value when PFinance knows it.
     */
    function toRows(items, mapRow) {
        const accounts = new Map(), categories = new Map(), txns = [];
        let prefs = {};
        let newest = '';
        for (const it of items) {
            if (it.server_at && it.server_at > newest) newest = it.server_at;
            const d = it.data || {};
            if (it.kind === 'account' && d.id) accounts.set(d.id, d);
            else if (it.kind === 'category' && d.id) categories.set(d.id, d);
            else if (it.kind === 'txn' && d.id && !it.deleted && d.deleted !== true) txns.push(d);
            else if (it.kind === 'setting' && it.id === 'prefs' && d.v && typeof d.v === 'object') prefs = d.v;
        }
        const base = prefs.baseCurrency || 'EUR';
        const rates = prefs.rates || {};
        const eur = (minor, cur, t) => {
            if (cur === 'EUR') return minor / 100;
            if (t && t.atBase != null && t.atBaseCur === 'EUR') return t.atBase / 100;
            if (base === 'EUR' && rates[cur] != null) return Math.round(minor * Number(rates[cur])) / 100;
            return '';
        };
        const rows = [];
        const add = (date, acc, cat, sub, note, type, minor, cur, t) => rows.push({
            Period: new Date(date), Accounts: acc, Category: cat, Subcategory: sub, Note: note,
            EUR: eur(minor, cur, t), 'Income/Expense': type, Amount: minor / 100, Currency: cur,
        });
        txns.sort((a, b) => (a.date || 0) - (b.date || 0));
        if (window.PF_PUBLIC) {
            // Public build: the accounts' starting balances, so balances match PFinance. A transfer
            // in (or out) the day before the first record keeps them out of income and expenses.
            const first = txns.length ? new Date(txns[0].date) : new Date();
            const day0 = new Date(first.getFullYear(), first.getMonth(), first.getDate() - 1, 12).getTime();
            for (const a of accounts.values()) {
                const v = Number(a.initialBalance) || 0;
                if (!v || a.deleted) continue;
                add(day0, a.name, '', '', '', v > 0 ? 'Transfer-In' : 'Transfer-Out', Math.abs(v), a.currency || base, null);
            }
        }
        for (const t of txns) {
            const acc = accounts.get(t.accountId);
            const cur = (acc && acc.currency) || base;
            if (t.type === 'transfer') {
                const dst = accounts.get(t.toAccountId);
                add(t.date, acc ? acc.name : '', dst ? dst.name : '', '', t.note || '', 'Transfer-Out', t.amount, cur, t);
                add(t.date, dst ? dst.name : '', acc ? acc.name : '', '', t.note || '', 'Transfer-In', t.toAmount != null ? t.toAmount : t.amount, (dst && dst.currency) || cur, null);
            } else {
                const c = categories.get(t.categoryId);
                const top = c && c.parentId ? categories.get(c.parentId) : c;
                const sub = c && top && c.id !== top.id ? c.name : '';
                add(t.date, acc ? acc.name : '', top ? top.name : '', sub, [t.note, t.partNote].filter(Boolean).join(' · '),
                    t.type === 'income' ? 'Income' : 'Exp.', t.amount, cur, t);
            }
        }
        const mapped = rows.map(mapRow).filter(r => r.date && r.account && r.type && /^[A-Z]{3}$/.test(r.currency) && Number.isFinite(r.amountRaw));
        return { rows: mapped, records: txns.length, signature: `${items.length}|${newest}` };
    }

    /**
     * PFinance budgets and savings goals for the dashboard, in € at the
     * current rates: budgets = { top expense category name: € per month }
     * (this month's amount), goals = the dashboard's goal shape plus
     * pf: true, current (saved now), pace (avg growth of the last 3 months)
     * and history (month ends), all as PFinance counts them.
     */
    function toPlan(items, now) {
        const today = now ? new Date(now) : new Date();
        const accounts = new Map(), categories = new Map(), txns = [], budgets = [];
        let prefs = {}, goals = [];
        for (const it of items) {
            const d = it.data || {};
            const gone = it.deleted || d.deleted === true;
            if (it.kind === 'account' && d.id && !gone) accounts.set(d.id, d);
            else if (it.kind === 'category' && d.id && !gone) categories.set(d.id, d);
            else if (it.kind === 'txn' && d.id && !gone) txns.push(d);
            else if (it.kind === 'budget' && d.id && !gone) budgets.push(d);
            else if (it.kind === 'setting' && it.id === 'prefs' && d.v && typeof d.v === 'object') prefs = d.v;
            else if (it.kind === 'setting' && it.id === 'goals' && Array.isArray(d.v)) goals = d.v;
        }
        const base = prefs.baseCurrency || 'EUR';
        const rates = prefs.rates || {};
        // minor units of [cur] → € with the current rates (PFinance convertNow)
        const eurNow = (minor, cur) => {
            const rf = cur === base ? 1 : Number(rates[cur]);
            const re = base === 'EUR' ? 1 : Number(rates.EUR);
            if (!(rf > 0) || !(re > 0)) return NaN;
            return minor * rf / re / 100;
        };
        // Budgets as PFinance's Budget tab shows them (stats_page.dart
        // _budgetRows): base-currency budgets at this month's amount; a top
        // expense category without its own budget gets its subcategories'
        // sum; «Усі витрати» (no category) is the month's total when set.
        const plan = { budgets: {}, goals: [], total: 0 };
        const key = today.getFullYear() * 100 + today.getMonth() + 1;
        const atMonth = (b) => {
            let amount = Number(b.amount) || 0, best = null;
            for (const [k, v] of Object.entries(b.months || {})) {
                const m = Number(k);
                if (m <= key && (best == null || m > best)) { best = m; amount = Number(v) || 0; }
            }
            return amount;
        };
        const mine = budgets.filter(b => (b.currency || base) === base).map(b => ({ cat: b.categoryId, amount: atMonth(b) }));
        const toEur = (minor) => eurNow(minor, base);
        const tops = [...categories.values()].filter(c => !c.parentId && (c.type || 'expense') === 'expense');
        for (const c of tops) {
            const own = mine.find(b => b.cat === c.id && b.amount > 0);
            let amount = own ? own.amount : 0;
            if (!own) {
                const subs = new Set([...categories.values()].filter(x => x.parentId === c.id).map(x => x.id));
                amount = mine.filter(b => subs.has(b.cat)).reduce((s, b) => s + b.amount, 0);
            }
            const v = toEur(amount);
            if (Number.isFinite(v) && v > 0) plan.budgets[c.name] = Math.round(((plan.budgets[c.name] || 0) + v) * 100) / 100;
        }
        const overall = mine.find(b => b.cat == null && b.amount > 0);
        if (overall) { const v = toEur(overall.amount); if (Number.isFinite(v)) plan.total = Math.round(v * 100) / 100; }
        const balanceAt = (a, end) => { // end: ms, exclusive
            let v = Number(a.initialBalance) || 0;
            for (const t of txns) {
                if (end != null && !((t.date || 0) < end)) continue;
                if (t.accountId === a.id) v += t.type === 'income' ? t.amount : -t.amount;
                if (t.type === 'transfer' && t.toAccountId === a.id) v += t.toAmount != null ? t.toAmount : t.amount;
            }
            return v;
        };
        const iso = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
        const first = txns.reduce((m, t) => Math.min(m, t.date || Infinity), Infinity);
        for (const g of goals) {
            if (!g || !g.id) continue;
            const cur = g.currency || base;
            const accs = (g.accountIds || []).map(id => accounts.get(id)).filter(Boolean);
            const saved = (end) => accs.reduce((s, a) => s + eurNow(balanceAt(a, end), a.currency || base), eurNow(Number(g.manual) || 0, cur));
            const current = saved(null);
            const back = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate() + 1).getTime(); // the end of that day, as PFinance
            const history = [];
            for (let i = 24; i >= 1; i--) {
                const end = new Date(today.getFullYear(), today.getMonth() - i + 1, 1).getTime(); // the start of the next month
                if (end <= first) continue;
                history.push({ t: end - 1000, assets: saved(end) });
            }
            plan.goals.push({
                id: 'pf-' + g.id, pf: true,
                name: `${g.emoji ? g.emoji + ' ' : ''}${g.name || ''}`.trim(),
                amount: Math.max(0, eurNow(Number(g.amount) || 0, cur)),
                date: g.deadline ? iso(g.deadline) : '',
                base: 'pf',
                current,
                pace: accs.length ? (current - saved(back)) / 3 : null,
                history,
                achieved: !!g.achieved,
            });
        }
        plan.goals.sort((a, b) => (a.achieved ? 1 : 0) - (b.achieved ? 1 : 0));
        plan.accounts = [...accounts.values()].sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
            .map(a => ({ id: a.id, name: a.name || '', kind: a.kind || 'other', currency: a.currency || base, archived: !!a.archived, includeInTotal: a.includeInTotal !== false }));
        plan.base = base;
        return plan;
    }

    function message(e, lang) {
        const L = {
            uk: { net: 'Немає звʼязку з сервером PFinance. Перевір інтернет.', cred: 'Невірний email або пароль.', confirm: 'Спершу підтверди email у PFinance (посилання з листа).', again: 'Увійди знову.', many: 'Забагато спроб. Спробуй за кілька хвилин.' },
            de: { net: 'Keine Verbindung zum PFinance-Server. Prüfe das Internet.', cred: 'Falsche E-Mail oder falsches Passwort.', confirm: 'Bestätige zuerst deine E-Mail in PFinance (Link aus der E-Mail).', again: 'Melde dich erneut an.', many: 'Zu viele Versuche. Versuche es in ein paar Minuten.' },
            en: { net: 'No connection to the PFinance server. Check the internet.', cred: 'Wrong email or password.', confirm: 'Confirm your email in PFinance first (link from the email).', again: 'Sign in again.', many: 'Too many attempts. Try again in a few minutes.' },
        }[lang] || null;
        const l = L || { net: 'No connection.', cred: 'Wrong email or password.', confirm: 'Confirm your email first.', again: 'Sign in again.', many: 'Too many attempts.' };
        if (!(e instanceof CloudError)) return String(e && e.message || e);
        if (e.status === 0) return l.net;
        if (e.code === 'invalid_credentials' || e.code === 'invalid_grant') return l.cred;
        if (e.code === 'email_not_confirmed') return l.confirm;
        if (e.code.startsWith('over_')) return l.many;
        if (e.status === 401 || e.code === 'refresh_token_not_found' || e.code === 'signed_out') return l.again;
        return e.message || e.code;
    }

    window.PFinanceCloud = Object.freeze({
        session: readSession,
        signIn, signOut, fetchItems, toRows, toPlan, message,
        lastSignature: () => { try { return localStorage.getItem(SIG_KEY) || ''; } catch (_) { return ''; } },
        setSignature: (s) => { try { localStorage.setItem(SIG_KEY, s); } catch (_) { } },
    });

    // ---- Dialog -------------------------------------------------------------------
    const CSS = `
    .pfc-back{position:fixed;inset:0;z-index:90;background:rgba(5,6,10,.55);display:flex;align-items:flex-start;justify-content:center;padding:72px 16px 16px}
    :root[data-theme="light"] .pfc-back{background:rgba(240,244,250,.6)}
    .pfc{width:min(420px,100%);background:var(--panel-2,#16181f);color:var(--text,#f4f4f5);border:1px solid var(--border,#2a2d36);border-radius:16px;padding:18px 18px 14px;font-family:var(--font-sans,inherit);box-shadow:0 18px 50px rgba(0,0,0,.35)}
    .pfc h2{margin:0 0 6px;font-size:17px;font-weight:700;display:flex;align-items:center;gap:8px}
    .pfc p{margin:6px 0;font-size:13px;line-height:1.45;color:var(--muted,#a1a1aa)}
    .pfc label{display:block;font-size:12px;color:var(--muted,#a1a1aa);margin:10px 0 4px}
    .pfc input{box-sizing:border-box;width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--border,#2a2d36);background:transparent;color:inherit;font:inherit;font-size:14px}
    .pfc input:focus{outline:2px solid var(--accent);outline-offset:0;border-color:transparent}
    .pfc-row{display:flex;justify-content:space-between;gap:12px;font-size:13px;padding:7px 0;border-bottom:1px solid var(--border,#2a2d36)}
    .pfc-row span:last-child{color:var(--accent);text-align:right;overflow-wrap:anywhere}
    .pfc-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;justify-content:flex-end}
    .pfc-btn{border-radius:999px;padding:8px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;border:1px solid var(--accent);background:transparent;color:var(--accent)}
    .pfc-btn.is-main{background:var(--accent);color:#0b0c10}
    .pfc-btn:disabled{opacity:.5;cursor:default}
    .pfc-err{color:var(--danger,#f87171)!important}
    .pfc-ok{color:var(--accent)!important}
    .ctrl-icon-btn.pfc-toggle-btn:hover{transform:scale(1.1)}
    .ctrl-icon-btn.pfc-toggle-btn:active{transform:scale(.92)}
    .ctrl-icon-btn.pfc-toggle-btn.is-on .ci-glyph{filter:drop-shadow(0 0 9px color-mix(in oklab, var(--accent) 60%, transparent))}`;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const TXT = {
        uk: { title: 'Дані з PFinance', intro: 'Дашборд читатиме записи з застосунку PFinance замість імпорту Excel. Увійди тим самим акаунтом, що в PFinance (Більше → Синхронізація). Дашборд нічого не змінює в PFinance.', email: 'Email', pass: 'Пароль', connect: 'Підключити', account: 'Акаунт', loaded: 'Завантажено', records: 'Записів у PFinance', never: 'ще ні', refresh: 'Оновити зараз', disconnect: 'Відключити', close: 'Закрити', auto: 'Записи, бюджети й цілі оновлюються самі під час кожного відкриття дашборда. Перед кожною заміною попередній набір зберігається, як і при імпорті Excel. Імпорт Excel працює й далі.', loading: 'Завантажую…', done: (n) => `Готово: ${n} записів.`, same: 'Нових змін немає.' },
        de: { title: 'Daten aus PFinance', intro: 'Das Dashboard liest die Einträge aus der App PFinance statt eines Excel-Imports. Melde dich mit demselben Konto wie in PFinance an (Mehr → Synchronisierung). Das Dashboard ändert nichts in PFinance.', email: 'E-Mail', pass: 'Passwort', connect: 'Verbinden', account: 'Konto', loaded: 'Geladen', records: 'Einträge in PFinance', never: 'noch nicht', refresh: 'Jetzt aktualisieren', disconnect: 'Trennen', close: 'Schließen', auto: 'Einträge, Budgets und Ziele werden bei jedem Öffnen des Dashboards selbst aktualisiert. Vor jedem Ersetzen wird der vorherige Datensatz gesichert, wie beim Excel-Import. Der Excel-Import funktioniert weiterhin.', loading: 'Lade…', done: (n) => `Fertig: ${n} Einträge.`, same: 'Keine neuen Änderungen.' },
        en: { title: 'Data from PFinance', intro: 'The dashboard will read the records from the PFinance app instead of an Excel import. Sign in with the same account as in PFinance (More → Sync). The dashboard changes nothing in PFinance.', email: 'Email', pass: 'Password', connect: 'Connect', account: 'Account', loaded: 'Loaded', records: 'Records in PFinance', never: 'not yet', refresh: 'Refresh now', disconnect: 'Disconnect', close: 'Close', auto: 'Records, budgets and goals refresh by themselves each time the dashboard opens. Before each replacement the previous dataset is kept, as with an Excel import. The Excel import still works.', loading: 'Loading…', done: (n) => `Done: ${n} records.`, same: 'No new changes.' },
    };

    /** The dialog. onLoad(force) loads the records and returns {records} or throws. */
    function PFinanceCloudDialog({ isVisible, onClose, onSignOut, lang, locale, onLoad, loadedAt, records }) {
        const T = TXT[lang] || TXT.en;
        const [email, setEmail] = React.useState('');
        const [pass, setPass] = React.useState('');
        const [busy, setBusy] = React.useState(false);
        const [msg, setMsg] = React.useState(null); // {text, error}
        const [, force] = React.useState(0);
        React.useEffect(() => { if (isVisible) setMsg(null); }, [isVisible]);
        if (!isVisible) return null;
        const s = readSession();
        const run = async (fn) => {
            setBusy(true); setMsg(null);
            try { const m = await fn(); if (m) setMsg({ text: m }); }
            catch (e) { setMsg({ text: message(e, lang), error: true }); }
            setBusy(false); force(x => x + 1);
        };
        const h = React.createElement;
        const fmt = (ms) => ms ? new Date(ms).toLocaleString(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : T.never;
        const body = s
            ? [
                h('div', { key: 'a', className: 'pfc-row' }, h('span', null, T.account), h('span', null, s.email)),
                h('div', { key: 'b', className: 'pfc-row' }, h('span', null, T.loaded), h('span', null, busy ? T.loading : fmt(loadedAt))),
                records != null && h('div', { key: 'c', className: 'pfc-row' }, h('span', null, T.records), h('span', null, String(records))),
                h('p', { key: 'd' }, T.auto),
            ]
            : [
                h('p', { key: 'i' }, T.intro),
                h('form', { key: 'f', onSubmit: (e) => { e.preventDefault(); run(async () => { await signIn(email, pass); setPass(''); const r = await onLoad(true); return T.done(r.records); }); } },
                    h('label', { htmlFor: 'pfc-email' }, T.email),
                    h('input', { id: 'pfc-email', type: 'email', autoComplete: 'email', value: email, onChange: e => setEmail(e.target.value), required: true }),
                    h('label', { htmlFor: 'pfc-pass' }, T.pass),
                    h('input', { id: 'pfc-pass', type: 'password', autoComplete: 'current-password', value: pass, onChange: e => setPass(e.target.value), required: true }),
                    h('button', { type: 'submit', hidden: true })),
            ];
        const buttons = s
            ? [
                h('button', { key: 'x', type: 'button', className: 'pfc-btn', disabled: busy, onClick: () => run(async () => { await signOut(); if (onSignOut) onSignOut(); return null; }) }, T.disconnect),
                h('button', { key: 'r', type: 'button', className: 'pfc-btn is-main', disabled: busy, onClick: () => run(async () => { const r = await onLoad(false); return r.skipped ? T.same : T.done(r.records); }) }, T.refresh),
            ]
            : [
                h('button', { key: 'c', type: 'button', className: 'pfc-btn', onClick: onClose }, T.close),
                h('button', { key: 'k', type: 'button', className: 'pfc-btn is-main', disabled: busy || !email || !pass, onClick: () => run(async () => { await signIn(email, pass); setPass(''); const r = await onLoad(true); return T.done(r.records); }) }, busy ? T.loading : T.connect),
            ];
        return h('div', { className: 'pfc-back', onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); } },
            h('div', { className: 'pfc', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.title },
                h('h2', null, T.title),
                ...body,
                msg && h('p', { className: msg.error ? 'pfc-err' : 'pfc-ok' }, msg.text),
                h('div', { className: 'pfc-btns' }, ...buttons, s && h('button', { key: 'cl', type: 'button', className: 'pfc-btn', onClick: onClose }, T.close))));
    }
    window.PFinanceCloudDialog = PFinanceCloudDialog;

})();
