/* PF dashboard: Excel import, transaction helpers, IndexedDB storage, FX rates, account card data.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    function excelSerialToDate(n) { const epoch = Date.UTC(1899, 11, 30); const d = new Date(epoch + n * 86400000); return Number.isNaN(d.getTime()) ? null : d; }
    function excelSerialToYMD(n) { const epoch = Date.UTC(1899, 11, 30); const d = new Date(epoch + n * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, day: d.getUTCDate() }; }
    function parseDate(p) {
        if (p == null)
            return null;
        if (p instanceof Date && !Number.isNaN(p.getTime()))
            return p;
        if (typeof p === "number" && Number.isFinite(p))
            return excelSerialToDate(p);
        const s = String(p).trim();
        if (!s)
            return null;
        const [dpartRaw, tpartRaw] = s.split(",");
        const m = dpartRaw?.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) {
            const dd = Number(m[1]);
            const mm = Number(m[2]);
            const yyyy = Number(m[3]);
            let HH = 0, MM = 0, SS = 0;
            if (tpartRaw) {
                const t = tpartRaw.trim().includes(":") ? tpartRaw.trim().split(":") : tpartRaw.trim().split("/");
                HH = Number(t[0] || 0);
                MM = Number(t[1] || 0);
                SS = Number(t[2] || 0);
            }
            const d = new Date(yyyy, (mm || 1) - 1, dd || 1, HH || 0, MM || 0, SS || 0);
            if (!Number.isNaN(d.getTime()) && d.getFullYear() === yyyy && d.getMonth() === mm - 1 && d.getDate() === dd)
                return d;
            return null;
        }
        const tryD = new Date(s);
        return Number.isNaN(tryD.getTime()) ? null : tryD;
    }
    function extractMonthKeyRaw(p) {
        const s = String(p ?? '').trim();
        const d = s.split(',')[0]?.trim();
        const m = d && d.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) {
            const mm = String(m[2]).padStart(2, '0');
            const yyyy = m[3];
            return `${yyyy}-${mm}`;
        }
        return null;
    }
    const normType = (t) => String((t && (t.type || t["Income/Expense"])) ?? t ?? '').trim().toLowerCase();
    const hasBalance = (t) => /\bbalance\b/.test(normType(t));
    const isTransfer = (t) => /\btransfer\b/.test(normType(t));
    const isTransferIn = (t) => /\btransfer[- ]?in\b/.test(normType(t));
    const isTransferOut = (t) => /\btransfer[- ]?out\b/.test(normType(t));
    const isIncome = (t) => !hasBalance(t) && /^(inc|income)\.?$/.test(normType(t));
    const isExpense = (t) => !hasBalance(t) && /^(exp\.?|expense)$/.test(normType(t));
    const sum = (arr) => (arr || []).reduce((a, b) => {
        const n = Number(b);
        return a + (Number.isFinite(n) ? n : 0);
    }, 0);
    const accEq = (rowAcc, target) => String(rowAcc || '').trim().toLowerCase() === String(target || '').trim().toLowerCase();
    const isDkbA = (rowAcc) => { const a = String(rowAcc || '').trim().toLowerCase(); return a === 'dkb (a)' || a === 'dkb (а)'; };
    function isMonobankAccountName(acc) {
        const s = String(acc || '').trim().toLowerCase();
        return /\bmono\s*bank\b/.test(s) || s.includes('monobank') || s.includes('монобанк');
    }
    /** Джерело — банківська картка (monobank, DKB) */
    function isBankCardSourceAccount(acc) {
        if (isMonobankAccountName(acc))
            return true;
        return String(acc || '').trim().toLowerCase().includes('dkb');
    }
    /** Відповідник ключа pf_assets_avail_inc / рядка «Доступно» в Активах */
    function accountNameToAvailIncKey(name) {
        const raw = String(name || '').trim();
        if (!raw)
            return null;
        // Налаштування → Активи: рядок, до якого віднесено рахунок (якщо Активи вже налаштовані)
        if (window.__pfSettings && Array.isArray(window.__pfSettings.assets) && typeof pfAssetRowForAccount === 'function') {
            const row = pfAssetRowForAccount(raw);
            if (row)
                return pfAssetAvailKey(row);
            if (isMonobankAccountName(raw))
                return 'mono';
            if (accEq(raw, 'DKB (Л)') || accEq(raw, 'DKB (Л.)'))
                return 'dkbL';
            if (isDkbA(raw))
                return 'dkbA';
            return null;
        }
        if (accEq(raw, 'Готівка'))
            return 'cash';
        if (accEq(raw, 'Euro') || accEq(raw, 'Євро'))
            return 'euro';
        if (accEq(raw, 'Dollar') || accEq(raw, 'Долар'))
            return 'dollar';
        if (accEq(raw, 'Депозит') || String(raw).toLowerCase().includes('депозит'))
            return 'deposit';
        if (accEq(raw, 'Binance') || /binance/i.test(raw))
            return 'crypto';
        if (accEq(raw, 'Метали'))
            return 'metals';
        if (accEq(raw, 'Trading'))
            return 'trading';
        if (isMonobankAccountName(raw))
            return 'mono';
        if (accEq(raw, 'DKB (Л)') || accEq(raw, 'DKB (Л.)'))
            return 'dkbL';
        if (isDkbA(raw))
            return 'dkbA';
        return null;
    }
    const TRANSFER_DEST_BANK_CARD_KEYS = new Set(['mono', 'dkbL', 'dkbA']);
    /** Куди йде Transfer-Out: за повною назвою в кат./підкат. або за згадкою в тексті */
    function inferTransferOutDestinationAvailIncKey(row) {
        for (const f of [row.category, row.subcategory]) {
            const t = String(f || '').trim();
            if (!t)
                continue;
            const k = accountNameToAvailIncKey(t);
            if (k)
                return k;
        }
        const h = (`${row.category || ''} ${row.subcategory || ''} ${row.note || ''}`).toLowerCase();
        const pairs = [
            ['dkb (л.)', 'dkbL'], ['dkb (л)', 'dkbL'], ['dkb(l)', 'dkbL'],
            ['dkb (а)', 'dkbA'], ['dkb (a)', 'dkbA'], ['dkb(a)', 'dkbA'],
            ['monobank', 'mono'], ['монобанк', 'mono'], ['mono bank', 'mono'],
            ['готівка', 'cash'],
            ['євро', 'euro'], ['euro', 'euro'],
            ['долар', 'dollar'], ['dollar', 'dollar'],
            ['депозит', 'deposit'],
            ['binance', 'crypto'],
            ['метали', 'metals'],
            ['trading', 'trading']
        ];
        for (const [needle, key] of pairs) {
            if (h.includes(needle))
                return key;
        }
        return null;
    }
    /** Сума транзакції в центах для зіставлення пар Transfer-Out / Transfer-In у календарі */
    function calendarTxAmountCents(r) {
        const eurRaw = Number.isFinite(r?.eurCol) ? r.eurCol
            : (Number.isFinite(r?.amountEur) ? r.amountEur
                : (Number.isFinite(r?.amountRaw) ? r.amountRaw : NaN));
        return Number.isFinite(eurRaw) ? Math.round(Math.abs(eurRaw) * 100) : null;
    }
    /** Transfer-Out: account → category; Transfer-In: category → account */
    function accountsCrossMatchTransfer(outRow, inRow) {
        const outAcc = String(outRow?.account || '').trim().toLowerCase();
        const inAcc = String(inRow?.account || '').trim().toLowerCase();
        const outCat = String(outRow?.category || '').trim().toLowerCase();
        const inCat = String(inRow?.category || '').trim().toLowerCase();
        return outAcc === inCat && inAcc === outCat;
    }
    /** Один запис на внутрішній переказ; без службових Balance-рядків */
    function dedupeCalendarTransferRows(list) {
        const visible = (list || []).filter(r => !hasBalance(r));
        const outs = [], ins = [], rest = [];
        for (const r of visible) {
            if (isTransferOut(r))
                outs.push(r);
            else if (isTransferIn(r))
                ins.push(r);
            else
                rest.push(r);
        }
        const usedIn = new Set();
        const result = rest.slice();
        for (const out of outs) {
            const amt = calendarTxAmountCents(out);
            const tOut = out.date ? out.date.getTime() : 0;
            let matchIdx = -1;
            for (let i = 0; i < ins.length; i++) {
                if (usedIn.has(i))
                    continue;
                const inn = ins[i];
                if (calendarTxAmountCents(inn) !== amt)
                    continue;
                const tIn = inn.date ? inn.date.getTime() : 0;
                if (tOut !== tIn)
                    continue;
                if (!accountsCrossMatchTransfer(out, inn))
                    continue;
                matchIdx = i;
                break;
            }
            if (matchIdx >= 0) {
                usedIn.add(matchIdx);
                const inn = ins[matchIdx];
                result.push({
                    ...out,
                    _calMergedTransfer: true,
                    _calTransferFrom: String(out.account || '').trim(),
                    _calTransferTo: String(out.category || '').trim() || String(inn.account || '').trim(),
                });
            }
            else {
                result.push(out);
            }
        }
        for (let i = 0; i < ins.length; i++) {
            if (!usedIn.has(i))
                result.push(ins[i]);
        }
        return result;
    }
    /** Optional numeric parser: blanks stay null; localized decimal/group separators are supported. */
    function parseOptionalNumber(value) {
        if (value == null)
            return null;
        if (typeof value === 'number')
            return Number.isFinite(value) ? value : null;
        const raw = String(value).trim();
        if (!raw)
            return null;
        let s = raw.replace(/[\u00a0\u2006\u2009\u202f\s'’]/g, '').replace(/[€$£₴¥]/g, '');
        s = s.replace(/^[A-Za-z]{3}/, '').replace(/[A-Za-z]{3}$/, '');
        let negative = false;
        if (/^\(.*\)$/.test(s)) {
            negative = true;
            s = s.slice(1, -1);
        }
        if (!/^[+-]?[0-9.,]+$/.test(s))
            return null;
        const sign = s.startsWith('-') ? -1 : 1;
        s = s.replace(/^[+-]/, '');
        const comma = s.lastIndexOf(','), dot = s.lastIndexOf('.');
        if (comma >= 0 && dot >= 0) {
            const decimal = comma > dot ? ',' : '.';
            const group = decimal === ',' ? '.' : ',';
            s = s.split(group).join('');
            s = s.replace(decimal, '.');
        }
        else if (comma >= 0 || dot >= 0) {
            const sep = comma >= 0 ? ',' : '.';
            const parts = s.split(sep);
            const tail = parts[parts.length - 1] || '';
            const looksGrouped = tail.length === 3 && parts.length >= 2 && parts.slice(1).every(p => p.length === 3);
            if (looksGrouped)
                s = parts.join('');
            else {
                const head = parts.slice(0, -1).join('');
                s = `${head}.${tail}`;
            }
        }
        const n = Number(s) * sign * (negative ? -1 : 1);
        return Number.isFinite(n) ? n : null;
    }
    const toNum = (v) => { const n = parseOptionalNumber(v); return n == null ? NaN : n; };
    const typeDelta = (r, amount) => { if (!Number.isFinite(amount))
        return 0; if (isIncome(r) || isTransferIn(r))
        return amount; if (isExpense(r) || isTransferOut(r))
        return -amount; return 0; };
    const netEUR = (rows, predicate) => { let s = 0; for (const r of rows) {
        if (!predicate(r))
            continue;
        const eur = toNum(r.eurCol);
        const cur = String(r.currency || '').toUpperCase();
        const amt = Number.isFinite(eur) ? eur : (cur === 'EUR' ? toNum(r.amountRaw) : NaN);
        s += typeDelta(r, amt);
    } return s; };
    const netUSD = (rows, predicate) => { let s = 0; for (const r of rows) {
        if (!predicate(r))
            continue;
        const cur = String(r.currency || '').toUpperCase();
        if (cur !== 'USD')
            continue;
        s += typeDelta(r, toNum(r.amountRaw));
    } return s; };
    const netUAH = (rows, predicate) => { let s = 0; for (const r of rows) {
        if (!predicate(r))
            continue;
        const cur = String(r.currency || '').toUpperCase();
        if (cur !== 'UAH')
            continue;
        s += typeDelta(r, toNum(r.amountRaw));
    } return s; };
    /**
     * Numeric value from the duplicated Accounts* source column.
     *
     * Older datasets stored it as `accLast`; schema v2 and the safer importer
     * preserve the same value as `amountDuplicateRaw`.  Asset calculations from
     * the reference dashboard must understand both shapes so an existing local
     * dataset starts working immediately, without another Excel import.
     */
    function accountAmountValue(row) {
        const legacy = parseOptionalNumber(row && row.accLast);
        if (legacy != null)
            return legacy;
        return parseOptionalNumber(row && row.amountDuplicateRaw);
    }
    const netACC = (rows, predicate) => { let s = 0; for (const r of rows) {
        if (!predicate(r))
            continue;
        const v = accountAmountValue(r);
        if (v == null)
            continue;
        s += typeDelta(r, v);
    } return s; };
    /** Latest explicit balance for an account/currency, otherwise transaction net in the original currency. */
    function accountBalanceOriginal(rows, predicate, currency) {
        const ccy = String(currency || '').toUpperCase();
        let latest = null;
        let net = 0, found = false;
        for (const r of rows || []) {
            if (!predicate(r) || String(r.currency || '').toUpperCase() !== ccy)
                continue;
            const amount = toNum(r.amountRaw);
            if (!Number.isFinite(amount))
                continue;
            if (hasBalance(r)) {
                const ts = r.date instanceof Date ? r.date.getTime() : -Infinity;
                if (!latest || ts >= latest.ts)
                    latest = { ts, value: amount };
                continue;
            }
            const delta = typeDelta(r, amount);
            if (delta !== 0) {
                net += delta;
                found = true;
            }
        }
        return latest ? latest.value : (found ? net : 0);
    }
    function computeLatestBalances(allRows, amountInBase) {
        const last = new Map();
        for (const r of allRows || []) {
            if (!hasBalance(r))
                continue;
            const accKey = String(r.account || r.Accounts || '—').trim().toLowerCase();
            const date = r.date ? new Date(r.date) : (r.Period ? new Date(r.Period) : null);
            const value = amountInBase(r);
            if (!Number.isFinite(value))
                continue;
            const ts = date && !Number.isNaN(date.getTime()) ? date.getTime() : -Infinity;
            const prev = last.get(accKey);
            if (!prev || ts >= prev.ts)
                last.set(accKey, { ts, value });
        }
        return last;
    }
    function computeNetByAccount(allRows, amountInBase) {
        const map = new Map();
        for (const r of allRows || []) {
            if (hasBalance(r))
                continue;
            const accKey = String(r.account || r.Accounts || '—').trim().toLowerCase();
            const value = Number(amountInBase(r));
            if (!Number.isFinite(value))
                continue;
            const delta = typeDelta(r, value);
            if (delta !== 0)
                map.set(accKey, (map.get(accKey) || 0) + delta);
        }
        return map;
    }
    function dayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
    function monthKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
    function yearKey(d) { return String(d.getFullYear()); }
    /** Вісь трендів: YYYY-MM → MM-YY (наприклад 2025-06 → 06-25) */
    function formatTrendAxisMonth(mk) {
        const s = String(mk ?? '');
        const m = s.match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
        if (!m)
            return s;
        return `${m[2]}-${m[1].slice(-2)}`;
    }
    /** YYYY-MM + add months → YYYY-MM */
    function addMonthsToMk(mk, add) {
        const m = String(mk).match(/^(\d{4})-(\d{2})/);
        if (!m)
            return mk;
        let y = +m[1], mo = +m[2] - 1 + add;
        y += Math.floor(mo / 12);
        mo = ((mo % 12) + 12) % 12;
        return `${y}-${String(mo + 1).padStart(2, '0')}`;
    }
    /** Least squares y = slope*x + intercept for paired arrays xs, ys (same length). */
    function fitLinear(xs, ys) {
        const n = Math.min(xs.length, ys.length);
        if (n < 2) {
            const y0 = Number(ys[0]) || 0;
            return { slope: 0, intercept: y0 };
        }
        let sx = 0, sy = 0, sxy = 0, sxx = 0;
        for (let i = 0; i < n; i++) {
            const x = xs[i], y = Number(ys[i]) || 0;
            sx += x;
            sy += y;
            sxy += x * y;
            sxx += x * x;
        }
        const den = n * sxx - sx * sx;
        if (Math.abs(den) < 1e-12)
            return { slope: 0, intercept: sy / n };
        const slope = (n * sxy - sx * sy) / den;
        const intercept = (sy - slope * sx) / n;
        return { slope, intercept };
    }
    /** Міні-графіки KPI по роках: вузька ширина — показуємо 2 цифри року, щоб підписи не накладались */
    function formatKpiYearTick(v) {
        const s = String(v ?? '');
        return /^\d{4}$/.test(s) ? s.slice(-2) : s;
    }
    // Назви колонок Excel: англійські та українські варіанти (порівнюються без регістру і пробілів)
    const H_DATE = ['Period', 'Date', 'Періоди', 'Період', 'Дата', 'Период', 'Периоды', 'Zeitraum', 'Datum'];
    const H_ACCOUNT = ['Accounts', 'Account', 'AccountName', 'Рахунки', 'Рахунок', 'Активы', 'Счета', 'Счет', 'Счёт', 'Konten', 'Konto'];
    const H_CATEGORY = ['Category', 'Категорія', 'Категорії', 'Категория', 'Kategorie'];
    const H_SUBCATEGORY = ['Subcategory', 'Sub-category', 'Підкатегорія', 'Підкатегорії', 'Подкатегория', 'Unterkategorie'];
    const H_NOTE = ['Note', 'Notes', 'Примітка', 'Примітки', 'Заметки', 'Заметка', 'Примечание', 'Notiz', 'Notizen'];
    const H_TYPE = ['Income/Expense', 'Type', 'Тип', 'Дохід/Витрата', 'Доходи/Витрати', 'Доход/Расход', 'Доходы/Расходы', 'Einnahmen/Ausgaben', 'Typ'];
    const H_CURRENCY = ['Currency', 'Валюта', 'Währung'];
    const H_AMOUNT = ['Amount', 'Сума', 'Сумма', 'Betrag'];
    const H_EUR = ['EUR'];
    /** Тип операції з Excel → канонічний англійський (Income / Exp. / Transfer-In / Transfer-Out / Balance) */
    function canonicalTxType(value) {
        const raw = String(value ?? '').trim();
        const t = raw.toLowerCase().replace(/\s+/g, ' ');
        if (/^(дохід|доходи|дох\.?|прибуток|надходження|доход|доходы|ein\.?|einnahme|einnahmen)$/.test(t))
            return 'Income';
        if (/^(витр\.?|витрата|витрати|видаток|видатки|расход|расходы|расх\.?|ausg\.?|ausgabe|ausgaben)$/.test(t))
            return 'Exp.';
        if (t === 'перечисление' || t === 'eingehender transfer' || t === 'transfer ein' || /^(переказ|трансфер|перевод)[- ]?(вх\.?|вхідний|входящий|in)$/.test(t))
            return 'Transfer-In';
        if (t === 'снятие' || t === 'ausgehender transfer' || t === 'transfer aus' || /^(переказ|трансфер|перевод)[- ]?(вих\.?|вихідний|исх\.?|исходящий|out)$/.test(t))
            return 'Transfer-Out';
        // Німецькі коригування залишку (Saldo): напрямок за словами ein/erhöh/zunahme
        if (/\bsaldo\b/.test(t) && t !== 'saldo')
            return /(ein|erhöh|zunahme|zugang)/.test(t) ? 'Income Balance' : 'Exp. Balance';
        if (/^(баланс|залишок|остаток|saldo)$/.test(t))
            return 'Balance';
        // Коригування залишку (Money Manager): як і рядки Balance, у підсумках не враховуються
        if (/^(рост|увеличение|збільшення|зріст) (остатка|залишку)$/.test(t))
            return 'Income Balance';
        if (/^(снижение|уменьшение|зменшення|зниження) (остатка|залишку)$/.test(t))
            return 'Exp. Balance';
        return raw;
    }
    // Латинські літери-двійники в кириличних назвах (напр. «Bалюта» з латинською B) → кирилиця
    const LATIN_LOOKALIKES = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у', i: 'і' };
    function normalizeHeaderName(value) {
        const base = String(value ?? '').replace(/^\uFEFF/, '').trim().toLowerCase();
        const fixed = /[а-яіїєґё]/.test(base) ? base.replace(/[abcehkmoptxyi]/g, ch => LATIN_LOOKALIKES[ch]) : base;
        return fixed.replace(/\s+/g, '').replace(/[_-]\d+$/, '');
    }
    function entriesForAliases(row, aliases) {
        const wanted = new Set((aliases || []).map(normalizeHeaderName));
        return Object.entries(row || {}).filter(([key]) => wanted.has(normalizeHeaderName(key)));
    }
    function firstField(row, aliases) {
        const found = entriesForAliases(row, aliases).find(([, value]) => String(value ?? '').trim() !== '');
        return found ? found[1] : '';
    }
    function toEUR(row) {
        const eur = parseOptionalNumber(firstField(row, H_EUR));
        if (eur != null)
            return eur;
        const currency = String(firstField(row, H_CURRENCY) || '').trim().toUpperCase();
        return currency === 'EUR' ? parseOptionalNumber(firstField(row, H_AMOUNT)) : null;
    }
    function mapExcelRow(r) {
        const rawDate = firstField(r, H_DATE);
        const date = parseDate(rawDate);
        const accountEntries = entriesForAliases(r, H_ACCOUNT);
        const accountEntry = accountEntries.find(([, value]) => String(value ?? '').trim() !== '' && parseOptionalNumber(value) == null)
            || accountEntries.find(([, value]) => String(value ?? '').trim() !== '') || null;
        const account = accountEntry ? String(accountEntry[1]).trim() : '';
        const category = String(firstField(r, H_CATEGORY) || '').trim();
        const subcategory = String(firstField(r, H_SUBCATEGORY) || '').trim();
        const note = String(firstField(r, H_NOTE) || '').trim();
        const type = canonicalTxType(firstField(r, H_TYPE));
        const currency = String(firstField(r, H_CURRENCY) || '').trim().toUpperCase();
        const amountRaw = parseOptionalNumber(firstField(r, H_AMOUNT));
        const eurCol = parseOptionalNumber(firstField(r, H_EUR));
        // A duplicated Accounts column in the source is a copy of Amount, never a running balance.
        const duplicateAmounts = accountEntries
            .filter(entry => !accountEntry || entry[0] !== accountEntry[0])
            .map(([, value]) => parseOptionalNumber(value)).filter(v => v != null);
        const amountDuplicateRaw = duplicateAmounts.length ? duplicateAmounts[duplicateAmounts.length - 1] : null;
        const duplicateAmountMismatch = amountRaw != null && amountDuplicateRaw != null
            && Math.abs(amountRaw - amountDuplicateRaw) > Math.max(0.01, Math.abs(amountRaw) * 1e-6);
        const amountEur = eurCol != null ? eurCol : (currency === 'EUR' ? amountRaw : null);
        const day = date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : null;
        let mkRaw = extractMonthKeyRaw(rawDate);
        let mk = null, yk = null;
        if (typeof rawDate === 'number' && Number.isFinite(rawDate)) {
            const ymd = excelSerialToYMD(rawDate);
            mk = `${ymd.y}-${String(ymd.m).padStart(2, '0')}`;
            yk = String(ymd.y);
        }
        else {
            mk = mkRaw || (date ? monthKey(date) : null);
            yk = date ? yearKey(date) : (mkRaw ? String(mkRaw).slice(0, 4) : null);
        }
        return { date, day, mk, mkRaw, yk, account, category, subcategory, note, type, currency, amountRaw, eurCol, amountEur, amountDuplicateRaw, duplicateAmountMismatch };
    }
    function readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = () => reject(reader.error || new Error(pfT(({ uk: 'Не вдалося прочитати файл.', de: 'Die Datei konnte nicht gelesen werden.', en: 'Could not read the file.', pl: 'Nie udało się odczytać pliku.', es: 'No se pudo leer el archivo.', fr: 'Impossible de lire le fichier.', it: 'Impossibile leggere il file.' }))));
            reader.readAsArrayBuffer(file);
        });
    }
    const TX_REQUIRED_HEADERS = [
        { key: 'date', aliases: H_DATE },
        { key: 'account', aliases: H_ACCOUNT },
        { key: 'type', aliases: H_TYPE },
        { key: 'currency', aliases: H_CURRENCY },
        { key: 'amount', aliases: H_AMOUNT },
    ];
    function inspectHeaderRow(cells) {
        const set = new Set((cells || []).map(normalizeHeaderName).filter(Boolean));
        const present = TX_REQUIRED_HEADERS.filter(g => g.aliases.some(a => set.has(normalizeHeaderName(a))));
        return { score: present.length, missing: TX_REQUIRED_HEADERS.filter(g => !present.includes(g)).map(g => g.key) };
    }
    async function parseTransactionWorkbook(file) {
        if (!file)
            throw new Error(pfT(({ uk: 'Файл не вибрано.', de: 'Keine Datei ausgewählt.', en: 'No file selected.', pl: 'Nie wybrano pliku.', es: 'No se ha seleccionado ningún archivo.', fr: 'Aucun fichier sélectionné.', it: 'Nessun file selezionato.' })));
        const bytes = await readFileAsArrayBuffer(file);
        const wb = XLSX.read(bytes, { type: 'array', cellDates: true });
        if (!wb || !Array.isArray(wb.SheetNames) || !wb.SheetNames.length)
            throw new Error(pfT(({ uk: 'Excel-файл не містить аркушів.', de: 'Die Excel-Datei enthält keine Tabellenblätter.', en: 'The Excel file contains no sheets.', pl: 'Plik Excel nie zawiera arkuszy.', es: 'El archivo de Excel no contiene hojas.', fr: 'Le fichier Excel ne contient aucune feuille.', it: 'Il file Excel non contiene fogli.' })));
        const report = {
            rows: [], sheetNames: [], skippedSheets: [], totalRows: 0, rejectedRows: 0,
            rejectedReasons: {}, unknownTypes: new Set(), duplicateAmountMismatches: 0,
            nonEurWithoutEur: 0, headers: {}
        };
        for (const sheetName of wb.SheetNames) {
            const ws = wb.Sheets[sheetName];
            if (!ws)
                continue;
            const preview = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true, blankrows: true });
            let best = null;
            for (let i = 0; i < Math.min(preview.length, 15); i++) {
                const inspection = inspectHeaderRow(preview[i]);
                if (!best || inspection.score > best.score)
                    best = { ...inspection, index: i, cells: preview[i] };
            }
            if (!best || best.score < TX_REQUIRED_HEADERS.length) {
                report.skippedSheets.push({ name: sheetName, missing: best?.missing || TX_REQUIRED_HEADERS.map(x => x.key) });
                continue;
            }
            const json = XLSX.utils.sheet_to_json(ws, { range: best.index, defval: '', raw: true });
            report.sheetNames.push(sheetName);
            report.headers[sheetName] = (best.cells || []).map(x => String(x ?? '').trim()).filter(Boolean);
            report.totalRows += json.length;
            for (const sourceRow of json) {
                const row = mapExcelRow(sourceRow);
                const issues = [];
                if (!row.date)
                    issues.push('invalidDate');
                if (!row.account)
                    issues.push('missingAccount');
                if (!row.type)
                    issues.push('missingType');
                else if (!(isIncome(row) || isExpense(row) || isTransfer(row) || hasBalance(row))) {
                    issues.push('unknownType');
                    report.unknownTypes.add(row.type);
                }
                if (!/^[A-Z]{3}$/.test(row.currency))
                    issues.push('invalidCurrency');
                if (!Number.isFinite(row.amountRaw))
                    issues.push('invalidAmount');
                if (issues.length) {
                    report.rejectedRows++;
                    for (const issue of issues)
                        report.rejectedReasons[issue] = (report.rejectedReasons[issue] || 0) + 1;
                    continue;
                }
                if (row.duplicateAmountMismatch)
                    report.duplicateAmountMismatches++;
                if (row.currency !== 'EUR' && !Number.isFinite(row.eurCol))
                    report.nonEurWithoutEur++;
                report.rows.push(row);
            }
        }
        report.unknownTypes = Array.from(report.unknownTypes);
        if (!report.sheetNames.length)
            throw new Error(pfT(({ uk: 'Не знайдено аркуша з обов’язковими колонками: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', de: 'Kein Tabellenblatt mit den Pflichtspalten gefunden: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', en: 'No sheet with the required columns was found: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', pl: 'Nie znaleziono arkusza z wymaganymi kolumnami: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', es: 'No se encontró ninguna hoja con las columnas obligatorias: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', fr: 'Aucune feuille avec les colonnes obligatoires n’a été trouvée : Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.', it: 'Nessun foglio con le colonne obbligatorie trovato: Period/Date, Accounts/Account, Income/Expense/Type, Currency, Amount.' })));
        if (!report.rows.length)
            throw new Error(pfT(({ uk: 'Імпорт зупинено: у файлі немає жодного валідного рядка транзакції. Попередні дані не змінено.', de: 'Import abgebrochen: Die Datei enthält keine gültige Transaktionszeile. Die bisherigen Daten wurden nicht geändert.', en: 'Import stopped: the file has no valid transaction row. Previous data was not changed.', pl: 'Import zatrzymany: plik nie zawiera żadnego poprawnego wiersza transakcji. Poprzednie dane nie zostały zmienione.', es: 'Importación detenida: el archivo no tiene ninguna fila de transacción válida. Los datos anteriores no se modificaron.', fr: 'Import interrompu : le fichier ne contient aucune ligne de transaction valide. Les données précédentes n’ont pas été modifiées.', it: 'Importazione interrotta: il file non contiene alcuna riga di transazione valida. I dati precedenti non sono stati modificati.' })));
        return report;
    }
    // ===== Persistent local transaction dataset (IndexedDB) =====
    // Excel remains only an import source. Normalized rows are stored locally in the browser
    // and restored automatically on the next launch.
    const PF_DATA_DB_NAME = 'pf_personal_finance';
    const PF_DATA_DB_VERSION = 1;
    const PF_DATA_STORE = 'datasets';
    const PF_TX_DATASET_ID = 'main-transactions';
    const PF_TX_BACKUP_ID = 'previous-transactions';
    const PF_TX_SCHEMA_VERSION = 2;
    function openPFDataDB() {
        return new Promise((resolve, reject) => {
            try {
                if (!('indexedDB' in window)) {
                    reject(new Error('IndexedDB unavailable'));
                    return;
                }
                const req = indexedDB.open(PF_DATA_DB_NAME, PF_DATA_DB_VERSION);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(PF_DATA_STORE)) {
                        db.createObjectStore(PF_DATA_STORE, { keyPath: 'id' });
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
                req.onblocked = () => reject(new Error('IndexedDB open blocked'));
            }
            catch (err) {
                reject(err);
            }
        });
    }
    function reviveStoredTransactionRow(row, schemaVersion = PF_TX_SCHEMA_VERSION) {
        if (!row || typeof row !== 'object')
            return row;
        const reviveDate = (v) => {
            if (!v)
                return null;
            if (v instanceof Date)
                return Number.isNaN(v.getTime()) ? null : v;
            const d = new Date(v);
            return Number.isNaN(d.getTime()) ? null : d;
        };
        const date = reviveDate(row.date);
        let day = reviveDate(row.day);
        if (!day && date)
            day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const migrated = { ...row, date, day };
        if (Number(schemaVersion) < 2) {
            const amountRaw = parseOptionalNumber(row.amountRaw);
            let eurCol = parseOptionalNumber(row.eurCol);
            // Schema v1 turned blank Excel cells into zero. A non-zero original amount proves
            // that such a zero cannot be a useful conversion value.
            if (amountRaw != null && amountRaw !== 0 && eurCol === 0)
                eurCol = null;
            migrated.amountRaw = amountRaw;
            migrated.eurCol = eurCol;
            migrated.amountEur = eurCol != null ? eurCol : (String(row.currency || '').toUpperCase() === 'EUR' ? amountRaw : null);
            migrated.amountDuplicateRaw = parseOptionalNumber(row.amountDuplicateRaw ?? row.accLast);
            migrated.duplicateAmountMismatch = migrated.amountRaw != null && migrated.amountDuplicateRaw != null
                && Math.abs(migrated.amountRaw - migrated.amountDuplicateRaw) > Math.max(0.01, Math.abs(migrated.amountRaw) * 1e-6);
            delete migrated.accLast;
        }
        return migrated;
    }
    async function loadPersistentDatasetById(datasetId) {
        const db = await openPFDataDB();
        try {
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(PF_DATA_STORE, 'readonly');
                const store = tx.objectStore(PF_DATA_STORE);
                const req = store.get(datasetId);
                req.onsuccess = () => {
                    const rec = req.result || null;
                    if (!rec) {
                        resolve(null);
                        return;
                    }
                    const schemaVersion = Number(rec.schemaVersion) || 1;
                    if (schemaVersion > PF_TX_SCHEMA_VERSION) {
                        reject(new Error(pfT(({ uk: `Непідтримувана версія локальних даних: ${schemaVersion}.`, de: `Nicht unterstützte Version der lokalen Daten: ${schemaVersion}.`, en: `Unsupported local data version: ${schemaVersion}.`, pl: `Nieobsługiwana wersja danych lokalnych: ${schemaVersion}.`, es: `Versión de datos locales no compatible: ${schemaVersion}.`, fr: `Version des données locales non prise en charge : ${schemaVersion}.`, it: `Versione dei dati locali non supportata: ${schemaVersion}.` }))));
                        return;
                    }
                    const rows = Array.isArray(rec.rows) ? rec.rows.map(r => reviveStoredTransactionRow(r, schemaVersion)).filter(r => r && r.date) : [];
                    const lastTxDate = rec.lastTxDate ? new Date(rec.lastTxDate) : null;
                    resolve({
                        ...rec,
                        rows,
                        schemaVersion: PF_TX_SCHEMA_VERSION,
                        needsMigration: schemaVersion < PF_TX_SCHEMA_VERSION,
                        lastTxDate: lastTxDate && !Number.isNaN(lastTxDate.getTime()) ? lastTxDate : null,
                    });
                };
                req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
                tx.onabort = () => reject(tx.error || new Error('IndexedDB read aborted'));
            });
        }
        finally {
            try {
                db.close();
            }
            catch (_) { }
        }
    }
    function loadPersistentTransactionDataset() {
        return loadPersistentDatasetById(PF_TX_DATASET_ID);
    }
    function loadPersistentTransactionBackup() {
        return loadPersistentDatasetById(PF_TX_BACKUP_ID);
    }
    function makePersistentTransactionRecord(rows, meta = {}, id = PF_TX_DATASET_ID) {
        const safeRows = Array.isArray(rows) ? rows : [];
        const now = Date.now();
        return {
            id,
            schemaVersion: PF_TX_SCHEMA_VERSION,
            rows: safeRows,
            sourceName: String(meta.sourceName || ''),
            importedAt: Number(meta.importedAt) || now,
            lastTxDate: meta.lastTxDate instanceof Date
                ? meta.lastTxDate
                : (meta.lastTxDate ? new Date(meta.lastTxDate) : null),
            rowCount: safeRows.length,
            importReport: meta.importReport && typeof meta.importReport === 'object' ? meta.importReport : null,
        };
    }
    async function savePersistentTransactionDataset(rows, meta = {}) {
        const record = makePersistentTransactionRecord(rows, meta);
        const db = await openPFDataDB();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(PF_DATA_STORE, 'readwrite');
                tx.objectStore(PF_DATA_STORE).put(record);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
                tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
            });
        }
        finally {
            try {
                db.close();
            }
            catch (_) { }
        }
        return record;
    }
    /** Atomically preserves the current dataset before installing a confirmed import. */
    async function replacePersistentTransactionDataset(rows, meta = {}) {
        const record = makePersistentTransactionRecord(rows, meta);
        const db = await openPFDataDB();
        let hadPrevious = false;
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(PF_DATA_STORE, 'readwrite');
                const store = tx.objectStore(PF_DATA_STORE);
                const req = store.get(PF_TX_DATASET_ID);
                req.onsuccess = () => {
                    const previous = req.result || null;
                    hadPrevious = !!previous;
                    if (previous)
                        store.put({ ...previous, id: PF_TX_BACKUP_ID, backupCreatedAt: Date.now() });
                    store.put(record);
                };
                req.onerror = () => reject(req.error || new Error('IndexedDB backup read failed'));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IndexedDB replace failed'));
                tx.onabort = () => reject(tx.error || new Error('IndexedDB replace aborted'));
            });
        }
        finally {
            try { db.close(); }
            catch (_) { }
        }
        return { ...record, hadPrevious };
    }
    async function restorePersistentTransactionBackup() {
        const db = await openPFDataDB();
        let restored = null;
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(PF_DATA_STORE, 'readwrite');
                const store = tx.objectStore(PF_DATA_STORE);
                const backupReq = store.get(PF_TX_BACKUP_ID);
                backupReq.onsuccess = () => {
                    const backup = backupReq.result || null;
                    if (!backup) {
                        try { tx.abort(); }
                        catch (_) { }
                        reject(new Error(pfT(({ uk: 'Резервну копію попереднього імпорту не знайдено.', de: 'Keine Sicherung des vorherigen Imports gefunden.', en: 'No backup of the previous import was found.', pl: 'Nie znaleziono kopii zapasowej poprzedniego importu.', es: 'No se encontró la copia de seguridad de la importación anterior.', fr: 'Aucune sauvegarde de l’import précédent n’a été trouvée.', it: 'Nessun backup dell’importazione precedente trovato.' }))));
                        return;
                    }
                    restored = { ...backup, id: PF_TX_DATASET_ID, restoredAt: Date.now() };
                    store.put(restored);
                    store.delete(PF_TX_BACKUP_ID);
                };
                backupReq.onerror = () => reject(backupReq.error || new Error('IndexedDB backup read failed'));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IndexedDB restore failed'));
                tx.onabort = () => reject(tx.error || new Error('IndexedDB restore aborted'));
            });
        }
        finally {
            try { db.close(); }
            catch (_) { }
        }
        if (!restored)
            throw new Error(pfT(({ uk: 'Резервну копію не відновлено.', de: 'Die Sicherung wurde nicht wiederhergestellt.', en: 'The backup was not restored.', pl: 'Kopia zapasowa nie została przywrócona.', es: 'No se restauró la copia de seguridad.', fr: 'La sauvegarde n’a pas été restaurée.', it: 'Il backup non è stato ripristinato.' })));
        return {
            ...restored,
            rows: Array.isArray(restored.rows) ? restored.rows.map(r => reviveStoredTransactionRow(r, restored.schemaVersion)).filter(r => r && r.date) : [],
            lastTxDate: restored.lastTxDate ? new Date(restored.lastTxDate) : null,
        };
    }
    async function deletePersistentTransactionDataset() {
        const db = await openPFDataDB();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(PF_DATA_STORE, 'readwrite');
                const store = tx.objectStore(PF_DATA_STORE);
                store.delete(PF_TX_DATASET_ID);
                store.delete(PF_TX_BACKUP_ID);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('IndexedDB delete failed'));
                tx.onabort = () => reject(tx.error || new Error('IndexedDB delete aborted'));
            });
        }
        finally {
            try {
                db.close();
            }
            catch (_) { }
        }
    }
    function groupBy(arr, key) { const map = new Map(); for (const it of arr) {
        const k = key(it);
        if (!k)
            continue;
        const list = map.get(k) || [];
        list.push(it);
        map.set(k, list);
    } return map; }
    // cleaned: removed unused groupBy2
    function monthlyStats(rows) { const g = groupBy(rows, r => r.mk); return Array.from(g, ([mk, list]) => ({ mk, income: sum(list.filter(isIncome).map(r => r.amountEur)), expense: sum(list.filter(isExpense).map(r => r.amountEur)), })).sort((a, b) => a.mk.localeCompare(b.mk)); }
    function monthlySalaryStats(rows) {
        const g = groupBy(rows, r => r.mk);
        return Array.from(g, ([mk, list]) => ({
            mk,
            salaryA: sum(list.filter(r => isIncome(r) && String(r.category || '').trim().toLowerCase() === 'зарплата' && (String(r.account || '').trim().toLowerCase() === 'dkb (а)' || String(r.account || '').trim().toLowerCase() === 'dkb (a)')).map(r => r.amountEur)),
            salaryL: sum(list.filter(r => isIncome(r) && String(r.category || '').trim().toLowerCase() === 'зарплата' && String(r.account || '').trim().toLowerCase() === 'dkb (л)').map(r => r.amountEur)),
            socialBenefits: sum(list.filter(r => isIncome(r) && (String(r.category || '').trim().toLowerCase().includes('соц') || String(r.category || '').trim().toLowerCase().includes('social'))).map(r => r.amountEur))
        })).sort((a, b) => a.mk.localeCompare(b.mk));
    }
    function rollingAvg(series, key, window = 3) { const out = []; let acc = 0; for (let i = 0; i < series.length; i++) {
        acc += series[i][key];
        if (i >= window)
            acc -= series[i - window][key];
        const denom = Math.min(i + 1, window);
        out.push({ x: series[i].mk, value: acc / denom });
    } return out; }
    function aggregateBy(arr, keyFn) { const map = new Map(); for (const it of arr) {
        const k = keyFn(it) || "—";
        map.set(k, (map.get(k) || 0) + (Number(it.amountEur) || 0));
    } return Array.from(map, ([name, value]) => ({ name, value })); }
    function useNumberFormatter(locale) {
        const loc = String(locale || window.__pf_locale || document.documentElement.lang || 'en-US');
        // Налаштування «Відображення сум» (js/settings.js): знаки після коми і скорочення великих сум
        const o = (window.__pfSettings && window.__pfSettings.num) || {};
        const dec = (o.decimals === 1 || o.decimals === 2) ? o.decimals : 0;
        const compact = o.compact === true && typeof pfCompactNumber === 'function';
        let nf;
        try {
            nf = new Intl.NumberFormat(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec });
        }
        catch (_) {
            nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
        }
        return (n) => {
            const v = Number(n || 0);
            if (compact && Math.abs(v) >= 10000)
                return pfCompactNumber(v, loc);
            return nf.format(dec ? v : Math.round(v));
        };
    }
    const CURRENCY_SYMBOL = (code) => ({ EUR: '€', USD: '$', UAH: '₴', PLN: 'zł', GBP: '£', CHF: 'CHF', CZK: 'Kč', JPY: '¥', TRY: '₺' }[code] || code);
    function convertFx(amount, from, to, fx) {
        const n = Number(amount);
        if (!Number.isFinite(n))
            return NaN;
        from = (from || to || 'EUR').toUpperCase();
        to = (to || 'EUR').toUpperCase();
        if (from === to || n === 0)
            return n;
        const rates = fx?.rates || {};
        const fromRate = Number(rates[from]);
        const toRate = Number(rates[to]);
        if (Number.isFinite(fromRate) && fromRate > 0 && Number.isFinite(toRate) && toRate > 0) {
            const result = (n / fromRate) * toRate;
            return Number.isFinite(result) ? result : NaN;
        }
        // Відсутній курс — це невідоме значення, а не нуль.
        return NaN;
    }
    const PF_USD_EUR_LS = 'pf_usdToEurFresh';
    const PF_USD_EUR_TS_LS = 'pf_usdToEurFreshTs';
    const PF_MONO_EUR_SELL_LS = 'pf_monoEurSellFresh';
    const PF_MONO_EUR_BUY_LS = 'pf_monoEurBuyFresh';
    const PF_MONO_EUR_TS_LS = 'pf_monoEurFreshTs';
    const FX_STALE_MS = 24 * 60 * 60 * 1000;
    /**
     * USD→EUR для «Долар» / крипти. Жодних приблизних курсів: тільки останній
     * успішно отриманий курс або валідний курс із загального FX-кеша.
     * Якщо курсу немає, повертаємо null — компонент не повинен тихо рахуватись як 0.
     */
    function convertUsdToEur(amount, usdToEurFresh, fx) {
        const n = Number(amount);
        if (!Number.isFinite(n))
            return null;
        if (n === 0)
            return 0;
        const fresh = Number(usdToEurFresh);
        if (Number.isFinite(fresh) && fresh > 0)
            return n * fresh;
        try {
            const w = Number(window.__usdToEurFresh);
            if (Number.isFinite(w) && w > 0)
                return n * w;
        }
        catch (_) { }
        try {
            const ls = Number(localStorage.getItem(PF_USD_EUR_LS));
            if (Number.isFinite(ls) && ls > 0)
                return n * ls;
        }
        catch (_) { }
        const converted = convertFx(n, 'USD', 'EUR', fx);
        return Number.isFinite(converted) && converted > 0 ? converted : null;
    }
    /** Скільки USD за 1 EUR. Спочатку jsdelivr/pages.dev (CORS * — працює з file://), потім офіційний Frankfurter. */
    async function fetchUsdPerEurFromApis() {
        const parseFrankfurterLike = (j) => {
            const v = Number(j?.rates?.USD);
            return Number.isFinite(v) && v > 0 ? v : 0;
        };
        const parseFawazEurJson = (j) => {
            const v = Number(j?.eur?.usd);
            return Number.isFinite(v) && v > 0 ? v : 0;
        };
        const notFile = typeof window === 'undefined' || window.location?.protocol !== 'file:';
        const attempts = [
            async () => {
                const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json');
                if (!res.ok)
                    return 0;
                return parseFawazEurJson(await res.json());
            },
            async () => {
                const res = await fetch('https://latest.currency-api.pages.dev/v1/currencies/eur.json');
                if (!res.ok)
                    return 0;
                return parseFawazEurJson(await res.json());
            }
        ];
        if (notFile) {
            attempts.push(async () => {
                const res = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD');
                if (!res.ok)
                    return 0;
                return parseFrankfurterLike(await res.json());
            });
        }
        for (const fn of attempts) {
            try {
                const v = await fn();
                if (v > 0)
                    return v;
            }
            catch (_) { }
        }
        return 0;
    }
    /** Повний набір курсів для base (EUR/USD/UAH) — jsdelivr, без CORS-проблем на file:// */
    async function fetchJsdelivrCurrencyApi(base) {
        const b = String(base || 'EUR').trim().toLowerCase();
        try {
            const res = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(b)}.json`);
            if (!res.ok)
                return null;
            const j = await res.json();
            const root = j[b];
            if (!root || typeof root !== 'object')
                return null;
            const rates = { [b.toUpperCase()]: 1 };
            for (const [k, v] of Object.entries(root)) {
                const num = Number(v);
                if (Number.isFinite(num))
                    rates[k.toUpperCase()] = num;
            }
            return { base: b.toUpperCase(), rates };
        }
        catch (_) {
            return null;
        }
    }
    /** Стабильная ссылка для фильтров по месяцам (01–12), чтобы deps в useMemo не менялись каждый рендер */
    const PF_MONTHS_LIST = Object.freeze(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    /** Підсумок по рахунках для банківських карток; стабільна функція-хук поза компонентом */
    function useAccountCardData(moneyFX, fmt, symbol, selectedMonthKey, baseCcyArg, filterYears, filterMonths, years, monthsList, dataMonthRange = null) {
        return React.useMemo(() => {
            const singleMonthKey = selectedMonthKey || (function () {
                const uniq = new Set((moneyFX || []).map(r => r.mk).filter(Boolean));
                return uniq.size === 1 ? Array.from(uniq)[0] : null;
            })();
            const byAcc = new Map();
            for (const r of moneyFX) {
                const aRaw = r.account || '—';
                const aTrim = String(aRaw).trim();
                const aKey = aTrim.toLowerCase();
                const v = (String(baseCcyArg || 'EUR').toUpperCase() === 'EUR' && Number.isFinite(r.eurCol)) ? Number(r.eurCol) : (Number(r.amountEur) || 0);
                const acc = byAcc.get(aKey) || { account: aTrim, key: aKey, income: 0, expense: 0, byMonth: new Map() };
                if (isIncome(r) || isTransferIn(r))
                    acc.income += v;
                if (isExpense(r) || isTransferOut(r))
                    acc.expense += v;
                if (r.mk) {
                    const m = acc.byMonth.get(r.mk) || { income: 0, expense: 0 };
                    if (isIncome(r) || isTransferIn(r))
                        m.income += v;
                    if (isExpense(r) || isTransferOut(r))
                        m.expense += v;
                    acc.byMonth.set(r.mk, m);
                }
                byAcc.set(aKey, acc);
            }
            const cards = [];
            for (const acc of byAcc.values()) {
                const months = Array.from(acc.byMonth.entries()).sort((a, b) => a[0].localeCompare(b[0]));
                const seriesIncome = months.map(([mk, m]) => ({ x: mk, y: m.income }));
                const seriesExpense = months.map(([mk, m]) => ({ x: mk, y: m.expense }));
                let perMonthValue = 0;
                let totalExpenseForDays = 0;
                let selectedMonths = new Set();
                if (singleMonthKey) {
                    selectedMonths.add(singleMonthKey);
                    let sumStrict = 0;
                    for (const r of moneyFX) {
                        const aRaw = r.account || '—';
                        const aKey = String(aRaw).trim().toLowerCase();
                        if (aKey !== acc.key)
                            continue;
                        const inSelectedMonth = (r.mkRaw && r.mkRaw === singleMonthKey) || (!r.mkRaw && r.mk === singleMonthKey);
                        if (!inSelectedMonth)
                            continue;
                        if (!isExpense(r))
                            continue;
                        const vv = (String(baseCcyArg || 'EUR').toUpperCase() === 'EUR' && Number.isFinite(r.eurCol)) ? Number(r.eurCol) : (Number(r.amountEur) || 0);
                        sumStrict += Number(vv) || 0;
                    }
                    perMonthValue = sumStrict;
                    totalExpenseForDays = sumStrict;
                }
                else {
                    for (const year of filterYears.length > 0 ? filterYears : years) {
                        for (const month of filterMonths.length > 0 ? filterMonths : monthsList) {
                            const mk = `${year}-${month}`;
                            // Лише місяці між першою та останньою транзакцією: без майбутніх і без місяців до початку даних.
                            if (dataMonthRange && (mk < dataMonthRange.min || mk > dataMonthRange.max))
                                continue;
                            selectedMonths.add(mk);
                        }
                    }
                    const monthlyExpenses = [];
                    for (const monthKey of selectedMonths) {
                        let monthExpense = 0;
                        for (const r of moneyFX) {
                            const aRaw = r.account || '—';
                            const aKey = String(aRaw).trim().toLowerCase();
                            if (aKey !== acc.key)
                                continue;
                            const rMonthKey = r.mkRaw || r.mk;
                            if (rMonthKey !== monthKey)
                                continue;
                            if (!isExpense(r))
                                continue;
                            const vv = (String(baseCcyArg || 'EUR').toUpperCase() === 'EUR' && Number.isFinite(r.eurCol)) ? Number(r.eurCol) : (Number(r.amountEur) || 0);
                            monthExpense += Number(vv) || 0;
                        }
                        monthlyExpenses.push(monthExpense);
                    }
                    perMonthValue = monthlyExpenses.length > 0 ? (monthlyExpenses.reduce((a, b) => (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0), 0) / monthlyExpenses.length) : 0;
                    totalExpenseForDays = monthlyExpenses.reduce((a, b) => (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0), 0);
                }
                let totalDays = 0;
                if (singleMonthKey) {
                    const [year, month] = singleMonthKey.split('-').map(Number);
                    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
                        totalDays = new Date(year, month, 0).getDate();
                    }
                }
                else {
                    for (const monthKey of selectedMonths) {
                        const [year, month] = monthKey.split('-').map(Number);
                        if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
                            totalDays += new Date(year, month, 0).getDate();
                        }
                    }
                }
                cards.push({
                    account: acc.account,
                    balance: acc.income - acc.expense,
                    avgPerMonth: perMonthValue,
                    avgPerDay: totalDays > 0 ? ((singleMonthKey ? perMonthValue : totalExpenseForDays) / totalDays) : 0,
                    seriesIncome, seriesExpense,
                    pct: Number.isFinite(acc.income) && acc.income > 0 ? ((acc.income - acc.expense) / acc.income) * 100 : 0,
                    fmt, symbol,
                });
            }
            cards.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
            const isCash = (n) => String(n || '').trim().toLowerCase() === 'готівка';
            const isMono = (n) => {
                const s = String(n || '').trim().toLowerCase();
                return /\bmono\s*bank\b/.test(s) || s.includes('monobank') || s.includes('монобанк');
            };
            const monoIdx = cards.findIndex(c => isMono(c.account));
            const monoCard = monoIdx >= 0 ? cards[monoIdx] : null;
            const others = cards.filter((c, i) => i !== monoIdx && !isCash(c.account));
            const result = [];
            if (monoCard)
                result.push(monoCard);
            for (const c of others) {
                result.push(c);
            }
            return result;
        }, [moneyFX, fmt, symbol, selectedMonthKey, baseCcyArg, filterYears, filterMonths, years, monthsList, dataMonthRange]);
    }
