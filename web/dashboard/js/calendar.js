/* PF dashboard: Calendar.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    // Календар як окремий дашборд-оверлей (як «Автомобіль» і «Зарплатні відомості»).
    /** Велика перша літера (замість CSS capitalize, що дає «Diciembre De 2026»). */
    function pfCap1(s, loc) { return s ? s.charAt(0).toLocaleUpperCase(loc) + s.slice(1) : s; }
    function CalendarDashboard({ isVisible, onClose, lang, locale, rows }) {
        useEffect(() => {
            if (!isVisible)
                return;
            const onKey = (e) => { if (e.key === 'Escape' && onClose)
                onClose(); };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, [isVisible, onClose]);
        const [view, setView] = useState('month');
        const [viewDate, setViewDate] = useState(() => new Date());
        const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
        const [selectedDate, setSelectedDate] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
        // Index rows by YYYY-MM-DD for fast day-cell lookups
        const rowsByDay = useMemo(() => {
            const map = new Map();
            if (!Array.isArray(rows))
                return map;
            for (const r of rows) {
                const d = (r && r.date instanceof Date && !Number.isNaN(r.date.getTime())) ? r.date : null;
                if (!d)
                    continue;
                const key = ymdKey(d);
                let arr = map.get(key);
                if (!arr) {
                    arr = [];
                    map.set(key, arr);
                }
                arr.push(r);
            }
            return map;
        }, [rows]);
        const dayTx = useMemo(() => {
            if (!selectedDate)
                return [];
            const list = dedupeCalendarTransferRows(rowsByDay.get(ymdKey(selectedDate)) || []);
            return list.slice().sort((a, b) => {
                const ta = a.date ? a.date.getTime() : 0;
                const tb = b.date ? b.date.getTime() : 0;
                return tb - ta;
            });
        }, [rowsByDay, selectedDate]);
        const fmtAmount = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), [locale]);
        const fmtSelectedDate = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }), [locale]);
        // Holiday map covers the displayed year plus the previous and next year,
        // because the month grid can spill into adjacent years (e.g. Jan 1st row).
        // Свята основної землі з Налаштувань → «Регіон» (+ до двох додаткових земель, блідіше)
        const pfSet = usePfSettings();
        const region = pfRegion();
        const regionKey = region.land + '|' + region.extra.join(',');
        const holidays = useMemo(() => {
            const y = viewDate.getFullYear();
            const merged = new Map();
            [y - 1, y, y + 1].forEach(yr => {
                const m = pfHolidays(yr, lang, region.land, region.extra);
                m.forEach((v, k) => merged.set(k, v));
            });
            return merged;
        }, [viewDate, lang, regionKey, pfSet]);
        const fmtMonthYear = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }), [locale]);
        const fmtMonthShort = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short' }), [locale]);
        const weekdayLabels = useMemo(() => {
            const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
            const labels = [];
            for (let i = 1; i <= 7; i++) {
                const d = new Date(2024, 0, i); // 2024-01-01 is Monday
                labels.push(fmt.format(d).replace(/\.$/, ''));
            }
            return labels;
        }, [locale]);
        const monthGrid = useMemo(() => {
            const y = viewDate.getFullYear();
            const m = viewDate.getMonth();
            const first = new Date(y, m, 1);
            const firstDow = (first.getDay() + 6) % 7; // Mon = 0
            const start = new Date(y, m, 1 - firstDow);
            const cells = [];
            for (let i = 0; i < 42; i++) {
                const d = new Date(start);
                d.setDate(start.getDate() + i);
                cells.push(d);
            }
            return cells;
        }, [viewDate]);
        const isSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        const isCurMonth = (d) => d.getMonth() === viewDate.getMonth();
        const isWeekend = (d) => { const dow = d.getDay(); return dow === 0 || dow === 6; };
        const goPrev = () => {
            const d = new Date(viewDate);
            if (view === 'month')
                d.setMonth(d.getMonth() - 1);
            else
                d.setFullYear(d.getFullYear() - 1);
            setViewDate(d);
        };
        const goNext = () => {
            const d = new Date(viewDate);
            if (view === 'month')
                d.setMonth(d.getMonth() + 1);
            else
                d.setFullYear(d.getFullYear() + 1);
            setViewDate(d);
        };
        const goToday = () => { setViewDate(new Date()); setView('month'); };
        const lblToday = ({ uk: 'Сьогодні', de: 'Heute', en: 'Today', pl: 'Dziś', es: 'Hoy', fr: 'Aujourd’hui', it: 'Oggi' })[lang] || 'Today';
        const lblPrev = ({ uk: 'Попередній', de: 'Zurück', en: 'Previous', pl: 'Poprzedni', es: 'Anterior', fr: 'Précédent', it: 'Precedente' })[lang] || 'Previous';
        const lblNext = ({ uk: 'Наступний', de: 'Weiter', en: 'Next', pl: 'Następny', es: 'Siguiente', fr: 'Suivant', it: 'Successivo' })[lang] || 'Next';
        const lblNoTx = ({ uk: 'Транзакцій немає', de: 'Keine Transaktionen', en: 'No transactions', pl: 'Brak transakcji', es: 'Sin transacciones', fr: 'Aucune transaction', it: 'Nessuna transazione' })[lang] || 'No transactions';
        const lblWk = ({ uk: 'Тиж', de: 'KW', en: 'Wk', pl: 'Tydz.', es: 'Sem.', fr: 'Sem.', it: 'Sett.' })[lang] || 'Wk';
        const lblWeekTitle = ({ uk: 'Номер тижня', de: 'Kalenderwoche', en: 'Week number', pl: 'Numer tygodnia', es: 'Número de semana', fr: 'Numéro de semaine', it: 'Numero della settimana' })[lang] || 'Week number';
        const weekRows = useMemo(() => {
            const rows = [];
            for (let i = 0; i < 6; i++)
                rows.push(monthGrid.slice(i * 7, i * 7 + 7));
            return rows;
        }, [monthGrid]);
        const handleDayClick = React.useCallback((d) => {
            const norm = new Date(d.getFullYear(), d.getMonth(), d.getDate());
            if (norm.getMonth() !== viewDate.getMonth() || norm.getFullYear() !== viewDate.getFullYear()) {
                setViewDate(norm);
            }
            setSelectedDate(norm);
        }, [viewDate]);
        const lblTitle = ({ uk: 'Календар', de: 'Kalender', en: 'Calendar', pl: 'Kalendarz', es: 'Calendario', fr: 'Calendrier', it: 'Calendario' })[lang] || 'Calendar';
        const landTxt = [region.land].concat(region.extra).map(c => pfLandName(c, lang)).join(', ');
        const lblSub = ({ uk: `Транзакції по днях · свята: ${landTxt}`, de: `Transaktionen nach Tagen · Feiertage: ${landTxt}`, en: `Transactions by day · holidays: ${landTxt}`, pl: `Transakcje według dni · święta: ${landTxt}`, es: `Transacciones por día · festivos: ${landTxt}`, fr: `Transactions par jour · jours fériés : ${landTxt}`, it: `Transazioni per giorno · festività: ${landTxt}` })[lang] || '';
        return (React.createElement("div", { className: `cal-overlay${isVisible ? ' is-visible' : ''}`, "aria-hidden": !isVisible, onClick: (e) => { if (e.target === e.currentTarget && onClose)
                onClose(); } },
          React.createElement("div", { className: "cal-dashboard", role: "dialog", "aria-label": lblTitle },
            React.createElement("div", { className: "car-head" },
                React.createElement("div", { className: "car-head-title" },
                    React.createElement("span", { className: "car-head-icon" },
                        React.createElement("svg", { viewBox: "0 0 24 24", width: 28, height: 28, fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                            React.createElement("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
                            React.createElement("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
                            React.createElement("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
                            React.createElement("line", { x1: "3", y1: "10", x2: "21", y2: "10" }))),
                    React.createElement("div", { className: "cal-head-title" },
                        React.createElement("div", { className: "car-head-name" }, lblTitle),
                        React.createElement("div", { className: "cal-head-sub" }, lblSub)))),
            React.createElement("div", { className: `cal-body${view === 'month' ? '' : ' is-year'}` },
            React.createElement("div", { className: "dashboard-calendar cal-grid-card bg-zinc-900 rounded-2xl" },
                React.createElement("div", { className: "dashboard-calendar-header" },
                    React.createElement("button", { type: "button", className: "dcal-nav", onClick: goPrev, "aria-label": lblPrev },
                        React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                            React.createElement("polyline", { points: "15 18 9 12 15 6" }))),
                    React.createElement("button", { type: "button", className: "dcal-title", onClick: () => setView(v => v === 'month' ? 'year' : 'month') }, view === 'month' ? pfCap1(fmtMonthYear.format(viewDate), locale) : viewDate.getFullYear()),
                    React.createElement("button", { type: "button", className: "dcal-nav", onClick: goNext, "aria-label": lblNext },
                        React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                            React.createElement("polyline", { points: "9 18 15 12 9 6" }))),
                    React.createElement("button", { type: "button", className: "dcal-nav dcal-today-icon", onClick: goToday, "aria-label": lblToday, title: lblToday },
                        React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                            React.createElement("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
                            React.createElement("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
                            React.createElement("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
                            React.createElement("line", { x1: "3", y1: "10", x2: "21", y2: "10" }),
                            React.createElement("circle", { cx: "12", cy: "16", r: "1.6", fill: "currentColor" })))),
                view === 'month' ? (React.createElement("div", { className: "dcal-month-grid" },
                    React.createElement("div", { className: "dcal-wknum dcal-wknum-header", title: lblWeekTitle }, lblWk),
                    weekdayLabels.map((l, i) => {
                        const cls = `dcal-dow${i === 5 ? ' dcal-dow-sat' : ''}${i === 6 ? ' dcal-dow-sun' : ''}`;
                        return React.createElement("div", { key: 'dow' + i, className: cls }, l);
                    }),
                    weekRows.map((row, ri) => {
                        const wn = getISOWeek(row[0]);
                        return (React.createElement(React.Fragment, { key: 'wr' + ri },
                            React.createElement("div", { className: "dcal-wknum", title: `${lblWeekTitle} ${wn}` }, wn),
                            row.map((d, i) => {
                                const hol = holidays.get(ymdKey(d));
                                const holidayName = hol ? hol.title : null;
                                const isSelected = selectedDate && isSameDay(d, selectedDate);
                                const dayRowsList = dedupeCalendarTransferRows(rowsByDay.get(ymdKey(d)) || []);
                                const txCount = dayRowsList.length;
                                const hasIncomeTx = txCount > 0 && dayRowsList.some(r => isIncome(r));
                                const cls = [
                                    'dcal-day',
                                    isCurMonth(d) ? '' : 'is-other',
                                    isWeekend(d) ? 'is-weekend' : '',
                                    hol && hol.kind === 'main' ? 'is-holiday' : '',
                                    hol && hol.kind !== 'main' ? 'is-holiday-soft' : '',
                                    isSameDay(d, today) ? 'is-today' : '',
                                    isSelected ? 'is-selected' : '',
                                    txCount > 0 ? 'has-tx' : '',
                                    txCount > 0 && !hasIncomeTx ? 'has-tx-no-inc' : '',
                                ].filter(Boolean).join(' ');
                                return (React.createElement("div", { key: 'd' + ri + '-' + i, className: cls, title: holidayName || undefined, role: "button", tabIndex: 0, onClick: () => handleDayClick(d), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleDayClick(d);
                                    } } }, d.getDate()));
                            })));
                    }))) : (React.createElement("div", { className: "dcal-year-grid" }, Array.from({ length: 12 }, (_, m) => {
                    const d = new Date(viewDate.getFullYear(), m, 1);
                    const isThisMonth = today.getFullYear() === d.getFullYear() && today.getMonth() === m;
                    return (React.createElement("button", { key: m, type: "button", className: `dcal-month-tile${isThisMonth ? ' is-today' : ''}`, onClick: () => { setViewDate(d); setView('month'); } }, fmtMonthShort.format(d).replace(/\.$/, '')));
                })))),
                view === 'month' && (React.createElement("div", { className: "dashboard-calendar cal-day-card bg-zinc-900 rounded-2xl dcal-tx-panel" },
                    (() => {
                        // Сума витрат і доходів вибраного дня (перекази не входять).
                        let dayExp = 0, dayInc = 0;
                        for (const r of dayTx) {
                            const v = Number.isFinite(r.eurCol) ? r.eurCol : (Number.isFinite(r.amountEur) ? r.amountEur : (Number.isFinite(r.amountRaw) ? r.amountRaw : 0));
                            if (isExpense(r)) dayExp += Math.abs(v);
                            else if (isIncome(r)) dayInc += Math.abs(v);
                        }
                        return (React.createElement("div", { className: "dcal-tx-header" },
                            React.createElement("span", { className: "dcal-tx-head-left", style: { display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                                React.createElement("span", { className: "dcal-tx-date" }, selectedDate ? pfCap1(fmtSelectedDate.format(selectedDate), locale) : ''),
                                React.createElement("span", { className: "dcal-tx-count", "aria-label": ({ uk: 'Кількість транзакцій', de: 'Anzahl Transaktionen', en: 'Number of transactions', pl: 'Liczba transakcji', es: 'Número de transacciones', fr: 'Nombre de transactions', it: 'Numero di transazioni' })[lang] }, dayTx.length)),
                            dayTx.length > 0 && (React.createElement("span", { className: "dcal-tx-totals", style: { display: 'inline-flex', alignItems: 'baseline', gap: 10, marginLeft: 'auto', paddingRight: 14, whiteSpace: 'nowrap' } },
                                dayExp > 0 && React.createElement("span", { className: "dcal-tx-amount is-expense", title: (({ uk: 'Витрати за день', de: 'Ausgaben des Tages', en: 'Day expenses', pl: 'Wydatki dnia', es: 'Gastos del día', fr: 'Dépenses du jour', it: 'Spese del giorno' })[lang]) }, '\u2212', fmtAmount.format(dayExp), '\u2009', '\u20AC'),
                                dayInc > 0 && React.createElement("span", { className: "dcal-tx-amount is-income", title: (({ uk: 'Доходи за день', de: 'Einnahmen des Tages', en: 'Day income', pl: 'Przychody dnia', es: 'Ingresos del día', fr: 'Revenus du jour', it: 'Entrate del giorno' })[lang]) }, '+', fmtAmount.format(dayInc), '\u2009', '\u20AC')))));
                    })(),
                    dayTx.length === 0 ? (React.createElement("div", { className: "dcal-tx-empty" }, lblNoTx)) : (React.createElement("div", { className: "dcal-tx-list" }, dayTx.map((r, i) => {
                        const eurRaw = Number.isFinite(r.eurCol) ? r.eurCol
                            : (Number.isFinite(r.amountEur) ? r.amountEur
                                : (Number.isFinite(r.amountRaw) ? r.amountRaw : 0));
                        const eur = Math.abs(eurRaw);
                        const isExp = isExpense(r);
                        const isInc = isIncome(r);
                        const cls = isExp ? 'is-expense' : (isInc ? 'is-income' : '');
                        const sign = isExp ? '\u2212' : (isInc ? '+' : '');
                        const cat = r._calMergedTransfer
                            ? `${r._calTransferFrom || '—'} \u2192 ${r._calTransferTo || '—'}`
                            : ((r.category || '').trim() || '—');
                        const sub = (r.subcategory || '').trim();
                        const acc = r._calMergedTransfer ? '' : (r.account || '').trim();
                        const note = (r.note || '').trim();
                        const sub2 = [sub, acc].filter(Boolean).join(' \u00B7 ');
                        return (React.createElement("div", { key: i, className: "dcal-tx-row", title: note || undefined },
                            React.createElement("div", { className: "dcal-tx-meta" },
                                React.createElement("div", { className: "dcal-tx-cat" }, cat),
                                (sub2 || note) && (React.createElement("div", { className: "dcal-tx-sub" },
                                    sub2,
                                    sub2 && note ? ' \u00B7 ' : '',
                                    note))),
                            React.createElement("div", { className: `dcal-tx-amount ${cls}` },
                                sign,
                                fmtAmount.format(eur),
                                '\u2009',
                                "\u20AC")));
                    })))))))));
    }
