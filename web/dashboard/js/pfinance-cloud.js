"use strict";
// PFinance → dashboard. The dashboard is the desktop view of the PFinance app on
// the same site, so it reads the app's own data in this browser (the app's
// IndexedDB "money_app.db", written by sembast) and never asks for a sign-in.
// When the app is signed in to sync, the app itself is started in a hidden
// frame: it pulls the changes made on other devices into that same database
// (the app alone holds and refreshes the sign-in), and the dashboard re-reads.
// Read only: the dashboard never writes into the app's data.
(function () {
    const DB_NAME = 'money_app.db';
    const KIND = { accounts: 'account', categories: 'category', transactions: 'txn', budgets: 'budget' };
    const SYNCED_SETTINGS = new Set(['prefs', 'repeats', 'goals', 'templates']);
    // Minor units per currency unit, as PFinance stores amounts (format.dart decimalsOf: JPY and HUF have none)
    const UNIT = (cur) => (cur === 'JPY' || cur === 'HUF') ? 1 : 100;

    /** Opens the app's database read only; null when the app has never run in this browser. */
    function openDb() {
        return new Promise((resolve) => {
            let req;
            try { req = indexedDB.open(DB_NAME); } catch (_) { resolve(null); return; }
            // No database yet: do not create one (the app creates it with its own layout).
            req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (_) { } };
            req.onsuccess = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains('entry')) { db.close(); resolve(null); return; }
                resolve(db);
            };
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
        });
    }

    /**
     * Every record of the app as {kind, id, data, deleted} (the shape of the
     * sync server's rows), whether this browser is signed in to sync, and a
     * signature that changes with every write. null when there is no app data.
     */
    async function readLocal() {
        const db = await openDb();
        if (!db) return null;
        try {
            const entries = await new Promise((resolve, reject) => {
                const tx = db.transaction('entry', 'readonly');
                const req = tx.objectStore('entry').getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
            const items = [];
            let maxId = 0, signedIn = false;
            const keys = await new Promise((resolve) => {
                const tx = db.transaction('entry', 'readonly');
                const req = tx.objectStore('entry').getAllKeys();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => resolve([]);
            });
            for (const k of keys) if (typeof k === 'number' && k > maxId) maxId = k;
            for (const e of entries) {
                if (!e || e.deleted) continue;
                const v = e.value;
                if (e.store === 'sync' && e.key === 'session') { signedIn = !!(v && typeof v === 'object'); continue; }
                const kind = KIND[e.store];
                if (kind && v && typeof v === 'object') items.push({ kind, id: String(e.key), data: v, deleted: v.deleted === true });
                else if (e.store === 'settings' && SYNCED_SETTINGS.has(e.key)) items.push({ kind: 'setting', id: e.key, data: { v } });
            }
            return { items, signedIn, signature: `${entries.length}|${maxId}` };
        } finally {
            db.close();
        }
    }

    /** Calls onChange (debounced) whenever the app writes its data, in any tab or frame. */
    function watchLocal(onChange) {
        let t = null;
        const fire = () => { clearTimeout(t); t = setTimeout(onChange, 400); };
        let ch = null;
        try {
            ch = new BroadcastChannel('sembast_web_storage_revision');
            ch.onmessage = (m) => { const d = m && m.data; if (!Array.isArray(d) || d[0] === DB_NAME) fire(); };
        } catch (_) { }
        return () => { clearTimeout(t); if (ch) ch.close(); };
    }

    /** Starts the app in a hidden frame so it syncs; stops it again with the returned function. */
    function startAppSync() {
        const f = document.createElement('iframe');
        f.src = new URL('../?embed', location.href).href;
        f.title = 'PFinance sync';
        f.setAttribute('aria-hidden', 'true');
        f.tabIndex = -1;
        f.style.cssText = 'position:fixed;width:400px;height:700px;left:-10000px;top:0;border:0;opacity:0;pointer-events:none';
        document.body.appendChild(f);
        return () => f.remove();
    }

    /** Link that opens the PFinance app in this tab. */
    const appUrl = () => new URL('../?app', location.href).href;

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
            if (base === 'EUR' && rates[cur] != null) return Math.round(minor * Number(rates[cur]) * 100 / UNIT(cur)) / 100;
            return '';
        };
        const rows = [];
        const add = (date, acc, cat, sub, note, type, minor, cur, t) => rows.push({
            Period: new Date(date), Accounts: acc, Category: cat, Subcategory: sub, Note: note,
            EUR: eur(minor, cur, t), 'Income/Expense': type, Amount: minor / UNIT(cur), Currency: cur,
            __memo: t && t.memo ? String(t.memo) : '',
        });
        txns.sort((a, b) => (a.date || 0) - (b.date || 0));
        if (window.PF_PUBLIC) {
            // Public build: the accounts' starting balances, so balances match PFinance. A transfer
            // in (or out) keeps them out of income and expenses; it sits at the very start of the
            // first record's day, so it adds no empty month to the averages.
            const first = txns.length ? new Date(txns[0].date) : new Date();
            const day0 = new Date(first.getFullYear(), first.getMonth(), first.getDate(), 0, 0, 1).getTime();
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
                add(t.date, dst ? dst.name : '', acc ? acc.name : '', '', t.note || '', 'Transfer-In', t.toAmount != null ? t.toAmount : t.amount, (dst && dst.currency) || cur, { memo: t.memo });
            } else {
                const c = categories.get(t.categoryId);
                const top = c && c.parentId ? categories.get(c.parentId) : c;
                const sub = c && top && c.id !== top.id ? c.name : '';
                add(t.date, acc ? acc.name : '', top ? top.name : '', sub, [t.note, t.partNote].filter(Boolean).join(' · '),
                    t.type === 'income' ? 'Income' : 'Exp.', t.amount, cur, t);
            }
        }
        // The record's description (memo) rides along: tags (#word) can stand in the note or the description
        const mapped = rows.map(r => { const m = mapRow(r); if (m && typeof m === 'object') m.memo = r.__memo || ''; return m; }).filter(r => r.date && r.account && r.type && /^[A-Z]{3}$/.test(r.currency) && Number.isFinite(r.amountRaw));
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
            return minor * rf / re / UNIT(cur);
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
        // In the order of PFinance's Accounts tab: groups in the order they first appear, accounts by sort inside
        const bySort = [...accounts.values()].sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0));
        const groupOf = (a) => (String(a.group || '').trim() || 'kind:' + (a.kind || 'other'));
        const groupRank = new Map();
        for (const a of bySort) if (!a.archived && !groupRank.has(groupOf(a))) groupRank.set(groupOf(a), groupRank.size);
        plan.accounts = bySort.map((a, i) => ({ a, i })).sort((x, y) => ((groupRank.get(groupOf(x.a)) ?? 999) - (groupRank.get(groupOf(y.a)) ?? 999)) || (x.i - y.i)).map(x => x.a)
            .map(a => ({ id: a.id, name: a.name || '', kind: a.kind || 'other', group: String(a.group || '').trim(), currency: a.currency || base, archived: !!a.archived, includeInTotal: a.includeInTotal !== false }));
        plan.base = base;
        // PFinance's own rates (1 unit = rate × base), so the dashboard converts as the app does.
        plan.rates = {};
        for (const [k, v] of Object.entries(prefs.rates || {})) {
            const n = Number(v);
            if (/^[A-Z]{3}$/.test(k) && Number.isFinite(n) && n > 0) plan.rates[k] = n;
        }
        plan.ratesUpdated = Number(prefs.ratesUpdated) || null;
        return plan;
    }

    window.PFinanceCloud = Object.freeze({ readLocal, watchLocal, startAppSync, toRows, toPlan, appUrl });

    // ---- Notice shown while there is no PFinance data in this browser ----------------
    const CSS = `
    .pfc-back{position:fixed;inset:0;z-index:90;background:rgba(5,6,10,.55);display:flex;align-items:flex-start;justify-content:center;padding:72px 16px 16px}
    :root[data-theme="light"] .pfc-back{background:rgba(240,244,250,.6)}
    .pfc{width:min(420px,100%);background:var(--panel-2,#16181f);color:var(--text,#f4f4f5);border:1px solid var(--border,#2a2d36);border-radius:16px;padding:18px 18px 14px;font-family:var(--font-sans,inherit);box-shadow:0 18px 50px rgba(0,0,0,.35)}
    .pfc h2{margin:0 0 6px;font-size:17px;font-weight:700;display:flex;align-items:center;gap:8px}
    .pfc p{margin:6px 0;font-size:13px;line-height:1.45;color:var(--muted,#a1a1aa)}
    .pfc-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;justify-content:flex-end}
    .pfc-btn{border-radius:999px;padding:8px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;border:1px solid var(--accent);background:transparent;color:var(--accent)}
    .pfc-btn.is-main{background:var(--accent);color:#0b0c10}
    .pfc-btn{text-decoration:none;display:inline-block}`;

    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const TXT = {
        uk: { title: 'Тут будуть дані з PFinance', p1: 'Дашборд показує записи, рахунки, бюджети й цілі застосунку PFinance на цьому сайті. У цьому браузері їх поки немає.', p2: 'Відкрий застосунок і внеси записи. Якщо ведеш облік на телефоні, увійди тим самим акаунтом у «Більше → Синхронізація», і дані з телефона з’являться тут самі.', open: 'Відкрити застосунок', close: 'Закрити' },
        de: { title: 'Hier erscheinen deine Daten aus PFinance', p1: 'Das Dashboard zeigt Buchungen, Konten, Budgets und Ziele der App PFinance auf dieser Seite. In diesem Browser gibt es sie noch nicht.', p2: 'Öffne die App und erfasse Buchungen. Führst du sie auf dem Handy, melde dich mit demselben Konto unter „Mehr → Synchronisierung“ an, dann erscheinen die Daten vom Handy hier von selbst.', open: 'App öffnen', close: 'Schließen' },
        en: { title: 'Your PFinance data will appear here', p1: 'The dashboard shows the records, accounts, budgets and goals of the PFinance app on this site. This browser has none yet.', p2: 'Open the app and add records. If you keep them on your phone, sign in with the same account in “More → Sync” and the data from the phone appears here by itself.', open: 'Open the app', close: 'Close' },
        pl: { title: 'Tu pojawią się dane z PFinance', p1: 'Pulpit pokazuje zapisy, konta, budżety i cele aplikacji PFinance na tej stronie. W tej przeglądarce jeszcze ich nie ma.', p2: 'Otwórz aplikację i dodaj zapisy. Jeśli prowadzisz je na telefonie, zaloguj się tym samym kontem w „Więcej → Synchronizacja”, a dane z telefonu pojawią się tu same.', open: 'Otwórz aplikację', close: 'Zamknij' },
        es: { title: 'Aquí aparecerán tus datos de PFinance', p1: 'El panel muestra los registros, cuentas, presupuestos y objetivos de la app PFinance de este sitio. En este navegador aún no hay ninguno.', p2: 'Abre la app y añade registros. Si los llevas en el móvil, inicia sesión con la misma cuenta en «Más → Sincronización» y los datos del móvil aparecerán aquí solos.', open: 'Abrir la app', close: 'Cerrar' },
        fr: { title: 'Tes données PFinance apparaîtront ici', p1: 'Le tableau de bord affiche les opérations, comptes, budgets et objectifs de l’application PFinance de ce site. Ce navigateur n’en a pas encore.', p2: 'Ouvre l’application et ajoute des opérations. Si tu les tiens sur ton téléphone, connecte-toi avec le même compte dans « Plus → Synchronisation » et les données du téléphone apparaîtront ici toutes seules.', open: 'Ouvrir l’application', close: 'Fermer' },
        it: { title: 'Qui compariranno i tuoi dati di PFinance', p1: 'La dashboard mostra movimenti, conti, budget e obiettivi dell’app PFinance di questo sito. In questo browser non ce ne sono ancora.', p2: 'Apri l’app e aggiungi movimenti. Se li tieni sul telefono, accedi con lo stesso account in «Altro → Sincronizzazione» e i dati del telefono compariranno qui da soli.', open: 'Apri l’app', close: 'Chiudi' },
    };

    function PFinanceCloudDialog({ isVisible, onClose, lang }) {
        if (!isVisible) return null;
        const T = TXT[lang] || TXT.en;
        const h = React.createElement;
        return h('div', { className: 'pfc-back', onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); } },
            h('div', { className: 'pfc', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.title },
                h('h2', null, T.title),
                h('p', null, T.p1),
                h('p', null, T.p2),
                h('div', { className: 'pfc-btns' },
                    h('button', { type: 'button', className: 'pfc-btn', onClick: onClose }, T.close),
                    h('a', { className: 'pfc-btn is-main', href: appUrl() }, T.open))));
    }
    window.PFinanceCloudDialog = PFinanceCloudDialog;

})();
