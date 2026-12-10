/* PF dashboard: Main dashboard component PFDarkDashboard.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    function PFDarkDashboard() {
        // Инициализация темы из localStorage
        useEffect(() => {
            try {
                const saved = localStorage.getItem('pf_theme');
                const root = document.documentElement;
                if (saved === 'light')
                    root.setAttribute('data-theme', 'light');
            }
            catch (e) { }
        }, []);
        const [rows, setRows] = useState([]);
        const [lastTxDate, setLastTxDate] = useState(null);
        const txImportStartedRef = React.useRef(false);
        const [txStorageState, setTxStorageState] = useState('loading'); // loading | ready | saving | unavailable
        const [txStorageMeta, setTxStorageMeta] = useState(null);
        const [canUndoImport, setCanUndoImport] = useState(false);
        // Restore the normalized transaction database from IndexedDB on startup.
        // This does not touch filters/settings (they remain in localStorage).
        useEffect(() => {
            let cancelled = false;
            (async () => {
                try {
                    const [saved, backup] = await Promise.all([
                        loadPersistentTransactionDataset(),
                        loadPersistentTransactionBackup().catch(() => null)
                    ]);
                    if (cancelled)
                        return;
                    setCanUndoImport(!!backup);
                    // Never let a slow startup read overwrite a file the user has just imported.
                    if (saved && !txImportStartedRef.current) {
                        const restored = Array.isArray(saved.rows) ? saved.rows : [];
                        setRows(restored);
                        let last = saved.lastTxDate || null;
                        if (!last && restored.length) {
                            last = restored.reduce((acc, r) => (!acc || (r.date && r.date > acc) ? r.date : acc), null);
                        }
                        setLastTxDate(last ? new Date(last) : null);
                        setTxStorageMeta({
                            rowCount: restored.length,
                            sourceName: saved.sourceName || '',
                            importedAt: Number(saved.importedAt) || null,
                            importReport: saved.importReport || null,
                        });
                        if (saved.needsMigration) {
                            await savePersistentTransactionDataset(restored, {
                                sourceName: saved.sourceName || '',
                                importedAt: Number(saved.importedAt) || Date.now(),
                                lastTxDate: last,
                                importReport: saved.importReport || null,
                            });
                        }
                    }
                    setTxStorageState('ready');
                }
                catch (err) {
                    console.warn('IndexedDB transaction restore unavailable:', err);
                    if (!cancelled)
                        setTxStorageState('unavailable');
                }
            })();
            return () => { cancelled = true; };
        }, []);
        const [theme, setTheme] = useState(() => { try {
            return localStorage.getItem('pf_theme') || 'dark';
        }
        catch (e) {
            return 'dark';
        } });
        useEffect(() => { try {
            const root = document.documentElement;
            if (theme === 'light') {
                root.setAttribute('data-theme', 'light');
            }
            else {
                root.removeAttribute('data-theme');
            }
            localStorage.setItem('pf_theme', theme);
        }
        catch (e) { } }, [theme]);
        // Language / i18n must be initialized before callbacks that reference it.
        const [lang, setLang] = useState(() => { try {
            const nav = PF_PUBLIC ? String(navigator.language || '').slice(0, 2).toLowerCase() : '';
            const v = localStorage.getItem('pf_lang') || (PF_LANGS.includes(nav) ? nav : '') || document.documentElement.lang || 'uk';
            return PF_LANGS.includes(v) ? v : 'uk';
        }
        catch (e) {
            return 'uk';
        } });
        useEffect(() => { try {
            document.documentElement.setAttribute('lang', lang);
            window.__pf_locale = ({ uk: 'uk-UA', de: 'de-DE', en: 'en-US', pl: 'pl-PL', es: 'es-ES', fr: 'fr-FR', it: 'it-IT' })[lang] || 'en-US';
            localStorage.setItem('pf_lang', lang);
            document.title = 'PF · ' + (({ uk: 'Персональні фінанси', de: 'Persönliche Finanzen', en: 'Personal finance', pl: 'Finanse osobiste', es: 'Finanzas personales', fr: 'Finances personnelles', it: 'Finanze personali' })[lang] || 'Personal finance');
        }
        catch (e) { } }, [lang]);
        // Fullscreen state + toggle (covers both Fullscreen API and browser-native F11)
        const detectFullscreen = React.useCallback(() => {
            try {
                if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)
                    return true;
            }
            catch (e) { }
            try {
                if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches)
                    return true;
            }
            catch (e) { }
            try {
                // Heuristic for F11: window covers the whole screen
                if (screen && screen.height && screen.width) {
                    const dh = Math.abs((window.outerHeight || 0) - screen.height);
                    const dw = Math.abs((window.outerWidth || 0) - screen.width);
                    // Allow a tiny tolerance (taskbar autohide / DPI rounding)
                    if (dh <= 2 && dw <= 2)
                        return true;
                }
            }
            catch (e) { }
            return false;
        }, []);
        const [isFullscreen, setIsFullscreen] = useState(() => { try {
            return detectFullscreen();
        }
        catch (e) {
            return false;
        } });
        // Isolated sub-dashboards. Opening one never mutates the transaction dataset.
        const [showCar, setShowCar] = useState(false);
        const [showSalary, setShowSalary] = useState(false);
        const [showCalendar, setShowCalendar] = useState(false);
        const toggleCar = React.useCallback(() => { setShowSalary(false); setShowCalendar(false); setShowCar(v => !v); }, []);
        const toggleSalary = React.useCallback(() => { setShowCar(false); setShowCalendar(false); setShowSalary(v => !v); }, []);
        const toggleCalendar = React.useCallback(() => { setShowCar(false); setShowSalary(false); setShowCalendar(v => !v); }, []);
        const [showGuide, setShowGuide] = useState(false);
        const openGuide = React.useCallback(() => { setShowCar(false); setShowSalary(false); setShowCalendar(false); setShowGuide(true); }, []);
        const closeGuide = React.useCallback(() => setShowGuide(false), []);
        // Панель «Налаштування» (js/settings.js): картки й рахунки, відображення сум, приватність, резервна копія
        const [showSettings, setShowSettings] = useState(false);
        const openSettings = React.useCallback(() => { setShowCar(false); setShowSalary(false); setShowCalendar(false); setShowGuide(false); setShowSettings(true); }, []);
        const closeSettings = React.useCallback(() => setShowSettings(false), []);
        const pfSettings = usePfSettings();
        const closeCalendar = React.useCallback(() => setShowCalendar(false), []);
        // Телефон (< 640 px): нижня панель вкладок; комп'ютерна розкладка не змінюється
        const [isPhone, setIsPhone] = useState(() => { try {
            return window.matchMedia('(max-width: 639px)').matches;
        }
        catch (e) {
            return false;
        } });
        useEffect(() => {
            let mq;
            try {
                mq = window.matchMedia('(max-width: 639px)');
            }
            catch (e) {
                return;
            }
            const on = () => setIsPhone(mq.matches);
            on();
            if (mq.addEventListener)
                mq.addEventListener('change', on);
            else
                mq.addListener(on);
            return () => { if (mq.removeEventListener)
                mq.removeEventListener('change', on);
            else
                mq.removeListener(on); };
        }, []);
        const [mobileTab, setMobileTabRaw] = useState(() => { try {
            const v = localStorage.getItem('pf_mobileTab');
            return ['overview', 'spend', 'trends', 'assets', 'more'].includes(v) ? v : 'overview';
        }
        catch (e) {
            return 'overview';
        } });
        const setMobileTab = React.useCallback((v) => {
            setMobileTabRaw(v);
            try {
                localStorage.setItem('pf_mobileTab', v);
            }
            catch (e) { }
            try {
                window.scrollTo(0, 0);
            }
            catch (e) { }
        }, []);
        const mSpend = isPhone && mobileTab === 'spend';
        const [ovPeriod, setOvPeriod] = useState('month');
        const [chipFull, setChipFull] = useState('');
        const [ovAnchor, setOvAnchor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
        useEffect(() => {
            let raf = 0;
            const sync = () => { try {
                setIsFullscreen(detectFullscreen());
            }
            catch (e) { } };
            const onChange = () => { if (raf)
                cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); };
            document.addEventListener('fullscreenchange', onChange);
            document.addEventListener('webkitfullscreenchange', onChange);
            document.addEventListener('mozfullscreenchange', onChange);
            document.addEventListener('MSFullscreenChange', onChange);
            window.addEventListener('resize', onChange);
            let mql = null;
            try {
                mql = window.matchMedia && window.matchMedia('(display-mode: fullscreen)');
                if (mql) {
                    if (mql.addEventListener)
                        mql.addEventListener('change', onChange);
                    else if (mql.addListener)
                        mql.addListener(onChange);
                }
            }
            catch (e) { }
            sync();
            return () => {
                document.removeEventListener('fullscreenchange', onChange);
                document.removeEventListener('webkitfullscreenchange', onChange);
                document.removeEventListener('mozfullscreenchange', onChange);
                document.removeEventListener('MSFullscreenChange', onChange);
                window.removeEventListener('resize', onChange);
                try {
                    if (mql) {
                        if (mql.removeEventListener)
                            mql.removeEventListener('change', onChange);
                        else if (mql.removeListener)
                            mql.removeListener(onChange);
                    }
                }
                catch (e) { }
                if (raf)
                    cancelAnimationFrame(raf);
            };
        }, [detectFullscreen]);
        const showFsHint = React.useCallback((message) => {
            try {
                let el = document.getElementById('fs-hint-toast');
                if (!el) {
                    el = document.createElement('div');
                    el.id = 'fs-hint-toast';
                    el.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);padding:10px 16px;border-radius:10px;font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;z-index:99999;box-shadow:0 10px 30px rgba(0,0,0,.4);transition:opacity .25s ease;opacity:0;pointer-events:none;background:rgba(20,22,30,.92);color:#fff;border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(6px);';
                    document.body.appendChild(el);
                }
                el.textContent = message;
                requestAnimationFrame(() => { el.style.opacity = '1'; });
                if (el._t)
                    clearTimeout(el._t);
                el._t = setTimeout(() => { try {
                    el.style.opacity = '0';
                }
                catch (e) { } }, 2500);
            }
            catch (e) { }
        }, []);
        const toggleFullscreen = React.useCallback(() => {
            try {
                const apiFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
                if (apiFs) {
                    const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
                    if (ex)
                        ex.call(document);
                    return;
                }
                // Already fullscreen via browser-native F11 — JS can't exit it
                if (detectFullscreen()) {
                    const msg = (({ uk: 'Натисніть F11 або Esc, щоб вийти з повноекранного режиму', de: 'Drücken Sie F11 oder Esc, um den Vollbildmodus zu beenden', en: 'Press F11 or Esc to exit fullscreen', pl: 'Naciśnij F11 lub Esc, aby wyjść z trybu pełnoekranowego', es: 'Pulsa F11 o Esc para salir de la pantalla completa', fr: 'Appuyez sur F11 ou Échap pour quitter le plein écran', it: 'Premi F11 o Esc per uscire dalla modalità a schermo intero' })[lang]) || 'Press F11 or Esc to exit fullscreen';
                    showFsHint(msg);
                    return;
                }
                const el = document.documentElement;
                const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
                if (req)
                    req.call(el);
            }
            catch (e) { }
        }, [detectFullscreen, showFsHint, lang]);
        const [cardsStacked, setCardsStacked] = useState(() => { try {
            return localStorage.getItem('pf_cards_stacked') === 'true';
        }
        catch (e) {
            return false;
        } });
        const [showNetWorth, setShowNetWorth] = useState(false);
        const [goalCollapsed, setGoalCollapsed] = useState(() => { try {
            return localStorage.getItem('pf_goal_collapsed') === 'true';
        }
        catch (e) {
            return false;
        } });
        React.useEffect(() => { try {
            localStorage.setItem('pf_goal_collapsed', goalCollapsed ? 'true' : 'false');
        }
        catch (e) { } }, [goalCollapsed]);
        const [goalEditing, setGoalEditing] = useState(false);
        const [goalDelArm, setGoalDelArm] = useState('');
        const [assetsCollapsed, setAssetsCollapsed] = useState(() => { try {
            return localStorage.getItem('pf_assets_collapsed') === 'true';
        }
        catch (e) {
            return false;
        } });
        React.useEffect(() => { try {
            localStorage.setItem('pf_assets_collapsed', assetsCollapsed ? 'true' : 'false');
        }
        catch (e) { } }, [assetsCollapsed]);
        const [showProjection, setShowProjection] = useState(false);
        const [showWaterfall, setShowWaterfall] = useState(false);
        const [showExpenseTopBlock, setShowExpenseTopBlock] = useState(false);
        const [showSavingsRateKpi, setShowSavingsRateKpi] = useState(() => { try {
            return localStorage.getItem('pf_kpi_show_savings_rate') === 'true';
        }
        catch (e) {
            return false;
        } });
        const [showRecurringBlock, setShowRecurringBlock] = useState(false);
        useEffect(() => { try {
            localStorage.setItem('pf_cards_stacked', cardsStacked.toString());
        }
        catch (e) { } }, [cardsStacked]);
        // Анімація складання/розкладання банківських карток (FLIP): картки їдуть зі старого місця в нове,
        // висота блоку змінюється плавно, тож картка «Активи» не стрибає.
        const cardsBoxRef = React.useRef(null);
        const cardsFlipRef = React.useRef(null);
        const readCardsState = (box) => {
            const col = box.querySelector(':scope > .flex-col');
            const sx = col ? col.scrollLeft : 0, sy = col ? col.scrollTop : 0;
            return Array.from(box.querySelectorAll(':scope > .flex-col > .bank-card')).map(c => {
                const cs = getComputedStyle(c);
                return { el: c, x: c.offsetLeft - sx, y: c.offsetTop - sy, t: cs.transform === 'none' ? '' : cs.transform, o: cs.opacity };
            });
        };
        const toggleCardsStack = React.useCallback(() => {
            const box = cardsBoxRef.current;
            let reduce = false;
            try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }
            if (box && !reduce && typeof box.animate === 'function') {
                const first = readCardsState(box);
                const h0 = box.getBoundingClientRect().height;
                first.forEach(f => f.el.getAnimations().forEach(an => an.cancel()));
                box.getAnimations().forEach(an => an.cancel());
                cardsFlipRef.current = { first, h0 };
            }
            setCardsStacked(v => !v);
        }, []);
        React.useLayoutEffect(() => {
            const f = cardsFlipRef.current;
            cardsFlipRef.current = null;
            const box = cardsBoxRef.current;
            if (!f || !box)
                return;
            const token = String(Date.now() + Math.random());
            box.dataset.flip = token;
            box.classList.add('cards-flipping');
            const last = readCardsState(box);
            const h1 = box.getBoundingClientRect().height;
            const ease = 'cubic-bezier(.22, 1.12, .36, 1)';
            const anims = [];
            last.forEach((l, i) => {
                const fr = f.first.find(x => x.el === l.el);
                if (!fr)
                    return;
                const dx = fr.x - l.x, dy = fr.y - l.y;
                const from = `translate(${dx}px, ${dy}px) ${fr.t}`.trim();
                const to = l.t || 'none';
                anims.push(l.el.animate([{ transform: from, opacity: fr.o }, { transform: to, opacity: l.o }], { duration: 480, delay: i * 45, easing: ease, fill: 'backwards' }));
            });
            if (Math.abs(h1 - f.h0) > 1)
                anims.push(box.animate([{ height: `${f.h0}px` }, { height: `${h1}px` }], { duration: 480 + Math.max(0, last.length - 1) * 45, easing: 'cubic-bezier(.3, .9, .3, 1)' }));
            Promise.all(anims.map(an => an.finished.catch(() => null))).then(() => {
                if (box.dataset.flip === token)
                    box.classList.remove('cards-flipping');
            });
        }, [cardsStacked]);
        const locale = useMemo(() => ({ uk: 'uk-UA', de: 'de-DE', en: 'en-US', pl: 'pl-PL', es: 'es-ES', fr: 'fr-FR', it: 'it-IT' })[lang] || 'en-US', [lang]);
        // Ensure thin non-breaking spaces as thousands separators, regardless of locale
        const separators = useMemo(() => { try {
            const nf = new Intl.NumberFormat(locale);
            const grouped = nf.format(1000);
            const decimal = nf.format(1.1);
            const groupSep = (grouped.match(/[^0-9]/) || [""])[0];
            const decSep = (decimal.match(/[^0-9]/) || [""])[0];
            return { group: groupSep, decimal: decSep };
        }
        catch (_) {
            return { group: ' ', decimal: '.' };
        } }, [locale]);
        const NBSP_THIN = '\u2006';
        const ensureThinSpaces = React.useCallback((input) => {
            let s = String(input ?? '');
            const g = separators.group;
            if (g && g !== NBSP_THIN) {
                s = s.split(g).join(NBSP_THIN);
            }
            // Normalize common space variants produced by some engines
            s = s.replace(/[\u00A0\u2009\u202F]/g, NBSP_THIN);
            return s;
        }, [separators]);
        const I18N = {
            en: { pfCaption: 'PERSONAL FINANCE', pfTitle: 'PERSONAL FINANCE Dashboard', asOf: 'as of', importExcel: 'Import Excel', oled: 'Dark', light: 'Light', group: 'Group', byMonth: 'by Month', byYear: 'by Year', currency: 'Currency', refreshFx: 'Refresh FX', fx: 'FX:', language: 'Language', filters: 'Filters', resetFilters: 'Reset Filters', month: 'Month', year: 'Year', all: 'All', account: 'Account', category: 'Category', subcategory: 'Subcategory', note: 'Note', noteContains: 'contains...', incomeTotal: 'Income (total)', expenseTotal: 'Expense (total)', balance: 'Balance', savings: 'Savings', kpiAvgTitle: 'Monthly averages', kpiAvgInc: 'Income', kpiAvgExp: 'Expense', fAllData: 'All data', fReset: 'Reset', fThisMonth: 'This month', fLast3: 'Last 3 mo.', fYtd: 'Year to date', fLastYear: 'Last year', fLast3Cross: 'Spans two years — the year/month filter cannot express it in January and February', fClose: 'Close', fMonthsShort: 'mo.', savingsRate: 'Savings Rate', avgMonthlyIncome: 'Avg monthly income', avgMonthlyExpense: 'Avg monthly expense', shareOfIncome: 'Share of income', yoyChange: 'YoY change', availableBalance: 'Available Balance', netWorthTrend: 'Cumulative Cash Flow', netWorth: 'Cumulative Cash Flow', trendsTitle: 'Trends — Income/Expense & Moving Average', salaryTrendsTitle: 'Trends — Salaries & Social Benefits', salaryA: 'Salary A', salaryL: 'Salary L', socialBenefits: 'Social Benefits', maWindow: 'MA window', projectionTitle: 'Projection — linear trend', projectionHorizon: 'Horizon (months)', projectionBasis: 'Trend window (months)', projectionIncomePr: 'Income (projected)', projectionExpensePr: 'Expense (projected)', projectionNetSum: 'Cumulative net (projected)', projectionNote: 'Illustrative only — extends the linear trend from recent months.',
                projectionNeedData: 'Need at least two months in the current filter.', emergencyFund: 'Emergency fund', emergencyFundMo: 'mo. of expenses', emergencyFundHint: 'Available balance (Assets) ÷ avg monthly expense (filtered). Typical target: 3–6 months.', emergencyFundTarget: 'Target: 3–6 mo', emergencyFundNoExpense: '—', topExpensesTitle: 'Largest expenses', expenseAnomaliesTitle: 'Category outliers', topExpensesHint: 'Click a row to filter the transaction list below. Outliers: amount ≥ 3× the category average (categories need 3+ transactions in the current filter).', topExpensesEmpty: 'No expenses in the current filter.', anomaliesEmpty: 'No outliers in the current filter.', topExpensesDate: 'Date', topExpensesAmount: 'Amount', topExpensesClickHint: 'Filter transactions to this entry', anomalyRatio: 'vs cat. avg', recurringTitle: 'Recurring expenses (estimate)', recurringHint: 'Same category, subcategory and amount (to the cent) in at least two different months — indicative of subscriptions, rent, insurance, etc.', recurringColTypical: 'Typical €', recurringColMonths: 'Months', recurringColTotal: 'Total', recurringColAvgMo: '€ / mo', recurringColTx: 'Tx', recurringFixedTotal: 'Recurring total', recurringVariableTotal: 'Other expenses (approx.)', recurringShare: 'Share of expenses', recurringEmpty: 'No recurring pattern for the current filter.', recurringClickHint: 'Filter by category & subcategory', goalTitle: 'Financial goal', goalTargetEUR: 'Target €', goalTargetDate: 'Target date', goalCurrentAssets: 'Current (assets total)', goalRemaining: 'Remaining', goalProgressLabel: 'Progress', goalDaysLeft: 'Days left', goalOverdue: 'Past deadline', goalReached: 'Target reached', goalPaceNeeded: 'Indicative average (€/month) until the deadline', goalBasisHint: 'Uses total assets in € (Conservation total), same as the Assets card.', goalClear: 'Clear', goalEmptySetup: 'Set a target amount (> 0) and optional deadline to track progress.', actualTarget: 'Actual/Target', incTarget: 'Inc. target', expTarget: 'Exp. target', cashFlowWaterfall: 'Cash Flow Waterfall', incomeByCat: 'Income by category & Avg Monthly', expenseByCat: 'Expense by category & Avg Monthly', expenseBySubcat: 'Subcategories', backToCategories: '← Back', monthlyBudgets: 'Monthly budgets', transactions: 'Transactions', cardCashWithdrawn: 'Cash withdrawal', cardCashWithdrawnHint: 'Sum of Transfer-Out from Monobank or DKB (current filter). Destination is read from category / subcategory / note, must map to an Assets line that counts toward Available, and must not be another bank card (Monobank/DKB).', unforeseenUtility: 'Unforeseen & Utility', conservation: 'Assets', availableShort: 'Available', availInAvailable: 'Counts toward Available', availOutAvailable: 'Not counted in Available', availToggleAria: 'Toggle whether this category counts toward Available', cash: 'Cash', cards: 'Cards', euro: 'Euro', dollar: 'Dollar', deposit: 'Deposit', crypto: 'Cryptocurrency', metals: 'Metals', trading: 'Trading', byCategory: 'By category', budgetRealized: 'Budget Realis.', avgDaily: 'Avg Daily', actual: 'Actual', remaining: 'Remaining', totalIncome: 'Total Income', totalExpense: 'Total Expense', avgMonthly: 'Avg Monthly', incomeMA: 'Income MA', expenseMA: 'Expense MA', partialMonth: 'month in progress', txShowAll: 'Show all', txCollapse: 'Collapse' },
            uk: { pfCaption: 'ПЕРСОНАЛЬНІ ФІНАНСИ', pfTitle: 'Панель ПЕРСОНАЛЬНИХ ФІНАНСІВ', asOf: 'станом на', importExcel: 'Імпорт Excel', oled: 'Темна', light: 'Світла', group: 'Групувати', byMonth: 'за місяцями', byYear: 'за роками', currency: 'Валюта', refreshFx: 'Оновити курси', fx: 'Курси:', language: 'Мова', filters: 'Фільтри', resetFilters: 'Скинути фільтри', month: 'Місяць', year: 'Рік', all: 'Усі', account: 'Рахунок', category: 'Категорія', subcategory: 'Підкатегорія', note: 'Примітка', noteContains: 'містить...', incomeTotal: 'Доходи (всього)', expenseTotal: 'Витрати (всього)', balance: 'Баланс', savings: 'Заощадження', kpiAvgTitle: 'Середні за місяць', kpiAvgInc: 'Дохід', kpiAvgExp: 'Витрата', fAllData: 'Усі дані', fReset: 'Скинути', fThisMonth: 'Цей місяць', fLast3: 'Останні 3 міс.', fYtd: 'З початку року', fLastYear: 'Минулий рік', fLast3Cross: 'Охоплює два роки — у січні й лютому фільтр «рік × місяць» не може це показати', fClose: 'Закрити', fMonthsShort: 'міс.', savingsRate: 'Норма заощаджень', avgMonthlyIncome: 'Середній щомісячний дохід', avgMonthlyExpense: 'Середня щомісячна витрата', shareOfIncome: 'Частка від доходу', yoyChange: 'Зміна р/р', availableBalance: 'Доступний баланс', netWorthTrend: 'Накопичений грошовий потік', netWorth: 'Накопичений грошовий потік', trendsTitle: 'Тренди — Доходи/Витрати і Середні', salaryTrendsTitle: 'Тренди — Зарплати та Соц. Виплати', salaryA: 'Зарплата А', salaryL: 'Зарплата Л', socialBenefits: 'Соц. виплати', maWindow: 'Вікно MA', projectionTitle: 'Прогноз — лінійний тренд', projectionHorizon: 'Горизонт (міс.)', projectionBasis: 'Вікно тренду (міс.)', projectionIncomePr: 'Дохід (прогноз)', projectionExpensePr: 'Витрати (прогноз)', projectionNetSum: 'Накопичений чистий результат (прогноз)', projectionNote: 'Орієнтовно — продовження лінійного тренду за останніми місяцями.',
                projectionNeedData: 'Потрібно щонайменше два місяці у поточному фільтрі.', emergencyFund: 'Резерв (подушка)', emergencyFundMo: 'міс. витрат', emergencyFundHint: 'Доступний баланс (Активи) ÷ середня місячна витрата (за фільтром). Зазвичай ціль — 3–6 місяців.', emergencyFundTarget: 'Ціль: 3–6 міс.', emergencyFundNoExpense: '—', topExpensesTitle: 'Найбільші витрати', expenseAnomaliesTitle: 'Аномалії за категорією', topExpensesHint: 'Клік по рядку — фільтр таблиці транзакцій. Аномалії: сума ≥ 3× від середнього в категорії (потрібно ≥3 операцій у категорії за фільтром).', topExpensesEmpty: 'Немає витрат за поточним фільтром.', anomaliesEmpty: 'Аномалій не виявлено.', topExpensesDate: 'Дата', topExpensesAmount: 'Сума', topExpensesClickHint: 'Показати цю операцію у списку', anomalyRatio: 'до сер. у кат.', recurringTitle: 'Рекуррентні витрати (оцінка)', recurringHint: 'Однакові категорія, підкатегорія та сума (до центів) щонайменше в двох різних місяцях — наближено підписки, оренда, страховки тощо.', recurringColTypical: 'Типова €', recurringColMonths: 'Міс.', recurringColTotal: 'Разом', recurringColAvgMo: '€ / міс.', recurringColTx: 'Оп.', recurringFixedTotal: 'Рекуррентні загалом', recurringVariableTotal: 'Інші витрати (орієнт.)', recurringShare: 'Частка витрат', recurringEmpty: 'За поточним фільтром патернів не знайдено.', recurringClickHint: 'Фільтр за категорією та підкатегорією', goalTitle: 'Фінансова ціль', goalTargetEUR: 'Ціль €', goalTargetDate: 'Дата цілі', goalCurrentAssets: 'Зараз (активи загалом)', goalRemaining: 'Залишилось', goalProgressLabel: 'Прогрес', goalDaysLeft: 'Днів лишилось', goalOverdue: 'Термін минув', goalReached: 'Ціль досягнуто', goalPaceNeeded: 'Орієнтир (€/міс.) до дедлайну', goalBasisHint: 'База — сума активів у € (як у картці Активи).', goalClear: 'Скинути', goalEmptySetup: 'Вкажіть суму цілі (> 0) та за бажанням дедлайн.', actualTarget: 'Факт/Ціль', incTarget: 'Ціль доходу', expTarget: 'Ціль витрат', cashFlowWaterfall: 'Грошовий потік (Waterfall)', incomeByCat: 'Доходи за категоріями і Середні', expenseByCat: 'Витрати за категоріями і Середні', expenseBySubcat: 'Підкатегорії', backToCategories: '← Назад', monthlyBudgets: 'Місячні бюджети', transactions: 'Транзакції', cardCashWithdrawn: 'Зняття готівки', cardCashWithdrawnHint: 'Сума Transfer-Out з monobank або DKB за поточним фільтром. Кінцевий рахунок визначається з категорії / підкатегорії / примітки; не враховуються перекази на іншу картку (Monobank/DKB) і перекази на рядок «Активів», вимкнений у «Доступно».', unforeseenUtility: 'Непередб. та Комуналка', conservation: 'Активи', availableShort: 'Доступно', availInAvailable: 'Враховується в «Доступно»', availOutAvailable: 'Не в «Доступно»', availToggleAria: 'Увімкнути або вимкнути категорію для «Доступно»', cash: 'Готівка', cards: 'Картки', euro: 'Євро', dollar: 'Долар', deposit: 'Депозит', crypto: 'Криптовалюта', metals: 'Метали', trading: 'Трейдинг', byCategory: 'За категоріями', budgetRealized: 'Освоєння бюджету', avgDaily: 'Середньодобово', actual: 'Факт', remaining: 'Залишок', totalIncome: 'Дохід (всього)', totalExpense: 'Витрати (всього)', avgMonthly: 'Середньомісячно', incomeMA: 'MA дохід', expenseMA: 'MA витрати', partialMonth: 'неповний місяць', txShowAll: 'Показати всі', txCollapse: 'Згорнути' },
            de: { pfCaption: 'PERSÖNLICHE FINANZEN', pfTitle: 'PERSÖNLICHE FINANZEN Dashboard', asOf: 'Stand vom', importExcel: 'Excel importieren', oled: 'Dunkel', light: 'Hell', group: 'Gruppieren', byMonth: 'nach Monaten', byYear: 'nach Jahren', currency: 'Währung', refreshFx: 'Kurse aktualisieren', fx: 'Kurse:', language: 'Sprache', filters: 'Filter', resetFilters: 'Filter zurücksetzen', month: 'Monat', year: 'Jahr', all: 'Alle', account: 'Konto', category: 'Kategorie', subcategory: 'Unterkategorie', note: 'Notiz', noteContains: 'enthält...', incomeTotal: 'Einnahmen (gesamt)', expenseTotal: 'Ausgaben (gesamt)', balance: 'Saldo', savings: 'Ersparnisse', kpiAvgTitle: 'Monatsdurchschnitt', kpiAvgInc: 'Einnahmen', kpiAvgExp: 'Ausgaben', fAllData: 'Alle Daten', fReset: 'Zurücksetzen', fThisMonth: 'Dieser Monat', fLast3: 'Letzte 3 Mon.', fYtd: 'Seit Jahresbeginn', fLastYear: 'Letztes Jahr', fLast3Cross: 'Umfasst zwei Jahre — im Januar und Februar mit dem Jahr/Monat-Filter nicht darstellbar', fClose: 'Schließen', fMonthsShort: 'Mon.', savingsRate: 'Sparquote', avgMonthlyIncome: 'Durchschn. Monatseinnahmen', avgMonthlyExpense: 'Durchschn. Monatsausgaben', shareOfIncome: 'Anteil am Einkommen', yoyChange: 'Jahresvergleich', availableBalance: 'Verfügbarer Saldo', netWorthTrend: 'Kumulierter Cashflow', netWorth: 'Kumulierter Cashflow', trendsTitle: 'Trends — Einnahmen/Ausgaben & gleitender Mittelwert', salaryTrendsTitle: 'Trends — Gehälter & Sozialleistungen', salaryA: 'Gehalt A', salaryL: 'Gehalt L', socialBenefits: 'Sozialleistungen', maWindow: 'MA-Fenster', projectionTitle: 'Prognose — linearer Trend', projectionHorizon: 'Horizont (Monate)', projectionBasis: 'Trend-Fenster (Monate)', projectionIncomePr: 'Einnahmen (Prognose)', projectionExpensePr: 'Ausgaben (Prognose)', projectionNetSum: 'Kumuliertes Netto (Prognose)', projectionNote: 'Nur zur Orientierung — Fortsetzung des linearen Trends der letzten Monate.',
                projectionNeedData: 'Mindestens zwei Monate im aktuellen Filter nötig.', emergencyFund: 'Notgroschen', emergencyFundMo: 'Monate Ausgaben', emergencyFundHint: 'Verfügbarer Saldo (Vermögen) ÷ durchschn. Monatsausgaben (gefiltert). Üblich: 3–6 Monate.', emergencyFundTarget: 'Ziel: 3–6 Mon.', emergencyFundNoExpense: '—', topExpensesTitle: 'Größte Ausgaben', expenseAnomaliesTitle: 'Auffällige Posten', topExpensesHint: 'Zeile anklicken, um die Transaktionsliste zu filtern. Auffällig: Betrag ≥ 3× Kategoriedurchschnitt (mind. 3 Buchungen pro Kategorie im Filter).', topExpensesEmpty: 'Keine Ausgaben im aktuellen Filter.', anomaliesEmpty: 'Keine Auffälligkeiten.', topExpensesDate: 'Datum', topExpensesAmount: 'Betrag', topExpensesClickHint: 'Transaktionen auf diesen Eintrag filtern', anomalyRatio: 'Ø Kategorie', recurringTitle: 'Wiederkehrende Ausgaben (Schätzung)', recurringHint: 'Gleiche Kategorie, Unterkategorie und Betrag (auf Cent genau) in mindestens zwei verschiedenen Monaten — z. B. Abos, Miete, Versicherung.', recurringColTypical: 'Typisch €', recurringColMonths: 'Mon.', recurringColTotal: 'Summe', recurringColAvgMo: '€ / Mon.', recurringColTx: 'Buch.', recurringFixedTotal: 'Summe wiederkehrend', recurringVariableTotal: 'Übrige Ausgaben (ca.)', recurringShare: 'Anteil der Ausgaben', recurringEmpty: 'Kein wiederkehrendes Muster im aktuellen Filter.', recurringClickHint: 'Nach Kategorie & Unterkategorie filtern', goalTitle: 'Finanzielles Ziel', goalTargetEUR: 'Ziel €', goalTargetDate: 'Zieldatum', goalCurrentAssets: 'Aktuell (Vermögen gesamt)', goalRemaining: 'Verbleibend', goalProgressLabel: 'Fortschritt', goalDaysLeft: 'Tage verbleibend', goalOverdue: 'Frist überschritten', goalReached: 'Ziel erreicht', goalPaceNeeded: 'Richtwert (€/Mon.) bis zur Frist', goalBasisHint: 'Basis: Gesamtvermögen in € (wie Karte Vermögenswerte).', goalClear: 'Zurücksetzen', goalEmptySetup: 'Zielbetrag (> 0) und optional Frist eintragen.', actualTarget: 'Ist/Ziel', incTarget: 'Einnahmenziel', expTarget: 'Ausgabenziel', cashFlowWaterfall: 'Cashflow-Wasserfall', incomeByCat: 'Einnahmen nach Kategorie & Durchschnitt', expenseByCat: 'Ausgaben nach Kategorie & Durchschnitt', expenseBySubcat: 'Unterkategorien', backToCategories: '← Zurück', monthlyBudgets: 'Monatsbudgets', transactions: 'Transaktionen', cardCashWithdrawn: 'Bargeldabhebung', cardCashWithdrawnHint: 'Summe Transfer-Out von Monobank oder DKB (aktueller Filter). Ziel aus Kategorie/Unterkategorie/Notiz; keine Umbuchung auf eine andere Karte (Monobank/DKB) und keine Ziele, deren Vermögenszeile bei „Verfügbar“ ausgeschaltet ist.', unforeseenUtility: 'Unvorherg. & Nebenkosten', conservation: 'Vermögenswerte', availableShort: 'Verfügbar', availInAvailable: 'Zählt zu Verfügbar', availOutAvailable: 'Nicht in Verfügbar', availToggleAria: 'Verfügbar für diese Kategorie umschalten', cash: 'Bargeld', cards: 'Karten', euro: 'Euro', dollar: 'Dollar', deposit: 'Einlage', crypto: 'Kryptowährung', metals: 'Metalle', trading: 'Trading', byCategory: 'Nach Kategorie', budgetRealized: 'Budget-Ausschöpfung', avgDaily: 'Durchschnitt/Tag', actual: 'Ist', remaining: 'Rest', totalIncome: 'Einnahmen gesamt', totalExpense: 'Ausgaben gesamt', avgMonthly: 'Durchschnitt/Monat', incomeMA: 'MA Einnahmen', expenseMA: 'MA Ausgaben', partialMonth: 'laufender Monat', txShowAll: 'Alle anzeigen', txCollapse: 'Einklappen' },
            pl: { pfCaption: 'FINANSE OSOBISTE', pfTitle: 'Panel FINANSÓW OSOBISTYCH', asOf: 'stan na', importExcel: 'Import z Excela', oled: 'Ciemny', light: 'Jasny', group: 'Grupuj', byMonth: 'według miesięcy', byYear: 'według lat', currency: 'Waluta', refreshFx: 'Odśwież kursy', fx: 'Kursy:', language: 'Język', filters: 'Filtry', resetFilters: 'Wyczyść filtry', month: 'Miesiąc', year: 'Rok', all: 'Wszystkie', account: 'Konto', category: 'Kategoria', subcategory: 'Podkategoria', note: 'Notatka', noteContains: 'zawiera...', incomeTotal: 'Przychody (razem)', expenseTotal: 'Wydatki (razem)', balance: 'Saldo', savings: 'Oszczędności', kpiAvgTitle: 'Średnie miesięczne', kpiAvgInc: 'Przychody', kpiAvgExp: 'Wydatki', fAllData: 'Wszystkie dane', fReset: 'Wyczyść', fThisMonth: 'Ten miesiąc', fLast3: 'Ostatnie 3 mies.', fYtd: 'Od początku roku', fLastYear: 'Poprzedni rok', fLast3Cross: 'Obejmuje dwa lata — w styczniu i lutym filtr rok × miesiąc nie może tego pokazać', fClose: 'Zamknij', fMonthsShort: 'mies.', savingsRate: 'Stopa oszczędności', avgMonthlyIncome: 'Śr. miesięczny przychód', avgMonthlyExpense: 'Śr. miesięczny wydatek', shareOfIncome: 'Udział w przychodach', yoyChange: 'Zmiana r/r', availableBalance: 'Dostępne saldo', netWorthTrend: 'Skumulowany przepływ pieniężny', netWorth: 'Skumulowany przepływ pieniężny', trendsTitle: 'Trendy — przychody/wydatki i średnia krocząca', salaryTrendsTitle: 'Trendy — wynagrodzenia i świadczenia socjalne', salaryA: 'Wynagrodzenie A', salaryL: 'Wynagrodzenie L', socialBenefits: 'Świadczenia socjalne', maWindow: 'Okno MA', projectionTitle: 'Prognoza — trend liniowy', projectionHorizon: 'Horyzont (mies.)', projectionBasis: 'Okno trendu (mies.)', projectionIncomePr: 'Przychody (prognoza)', projectionExpensePr: 'Wydatki (prognoza)', projectionNetSum: 'Skumulowany wynik netto (prognoza)', projectionNote: 'Wyłącznie orientacyjnie — przedłużenie trendu liniowego z ostatnich miesięcy.',
                projectionNeedData: 'Potrzeba co najmniej dwóch miesięcy w bieżącym filtrze.', emergencyFund: 'Poduszka finansowa', emergencyFundMo: 'mies. wydatków', emergencyFundHint: 'Dostępne saldo (Aktywa) ÷ śr. miesięczny wydatek (po filtrze). Typowy cel: 3–6 miesięcy.', emergencyFundTarget: 'Cel: 3–6 mies.', emergencyFundNoExpense: '—', topExpensesTitle: 'Największe wydatki', expenseAnomaliesTitle: 'Odstające w kategoriach', topExpensesHint: 'Kliknij wiersz, aby przefiltrować listę transakcji poniżej. Odstające: kwota ≥ 3× średnia kategorii (kategoria potrzebuje 3+ transakcji w bieżącym filtrze).', topExpensesEmpty: 'Brak wydatków w bieżącym filtrze.', anomaliesEmpty: 'Brak wartości odstających w bieżącym filtrze.', topExpensesDate: 'Data', topExpensesAmount: 'Kwota', topExpensesClickHint: 'Filtruj transakcje do tej pozycji', anomalyRatio: 'vs śr. kat.', recurringTitle: 'Wydatki cykliczne (szacunek)', recurringHint: 'Ta sama kategoria, podkategoria i kwota (co do centa) w co najmniej dwóch różnych miesiącach — wskazuje na subskrypcje, czynsz, ubezpieczenia itp.', recurringColTypical: 'Typowo €', recurringColMonths: 'Miesiące', recurringColTotal: 'Razem', recurringColAvgMo: '€ / mies.', recurringColTx: 'Tr.', recurringFixedTotal: 'Suma cyklicznych', recurringVariableTotal: 'Pozostałe wydatki (ok.)', recurringShare: 'Udział w wydatkach', recurringEmpty: 'Brak powtarzających się wzorców w bieżącym filtrze.', recurringClickHint: 'Filtruj według kategorii i podkategorii', goalTitle: 'Cel finansowy', goalTargetEUR: 'Cel €', goalTargetDate: 'Termin', goalCurrentAssets: 'Obecnie (suma aktywów)', goalRemaining: 'Pozostało', goalProgressLabel: 'Postęp', goalDaysLeft: 'Pozostało dni', goalOverdue: 'Termin minął', goalReached: 'Cel osiągnięty', goalPaceNeeded: 'Orientacyjna średnia (€/mies.) do terminu', goalBasisHint: 'Używa sumy aktywów w € (suma Conservation), tak jak karta Aktywa.', goalClear: 'Wyczyść', goalEmptySetup: 'Ustaw kwotę celu (> 0) i opcjonalny termin, aby śledzić postęp.', actualTarget: 'Faktycznie/Cel', incTarget: 'Cel przych.', expTarget: 'Cel wyd.', cashFlowWaterfall: 'Kaskada przepływów pieniężnych', incomeByCat: 'Przychody według kategorii i średnia miesięczna', expenseByCat: 'Wydatki według kategorii i średnia miesięczna', expenseBySubcat: 'Podkategorie', backToCategories: '← Wstecz', monthlyBudgets: 'Budżety miesięczne', transactions: 'Transakcje', cardCashWithdrawn: 'Wypłata gotówki', cardCashWithdrawnHint: 'Suma Transfer-Out z Monobank lub DKB (bieżący filtr). Cel odczytywany jest z kategorii / podkategorii / notatki, musi odpowiadać pozycji Aktywów liczonej do Dostępnego i nie może być inną kartą bankową (Monobank/DKB).', unforeseenUtility: 'Nieprzewidziane i media', conservation: 'Aktywa', availableShort: 'Dostępne', availInAvailable: 'Liczone do Dostępnego', availOutAvailable: 'Nie liczone do Dostępnego', availToggleAria: 'Przełącz, czy ta kategoria liczy się do Dostępnego', cash: 'Gotówka', cards: 'Karty', euro: 'Euro', dollar: 'Dolar', deposit: 'Lokata', crypto: 'Kryptowaluty', metals: 'Metale', trading: 'Trading', byCategory: 'Według kategorii', budgetRealized: 'Realizacja budżetu', avgDaily: 'Śr. dzienna', actual: 'Faktycznie', remaining: 'Pozostało', totalIncome: 'Przychody ogółem', totalExpense: 'Wydatki ogółem', avgMonthly: 'Śr. miesięczna', incomeMA: 'Przychody MA', expenseMA: 'Wydatki MA', partialMonth: 'miesiąc w toku', txShowAll: 'Pokaż wszystko', txCollapse: 'Zwiń' },
            es: { pfCaption: 'FINANZAS PERSONALES', pfTitle: 'Panel de FINANZAS PERSONALES', asOf: 'a fecha de', importExcel: 'Importar Excel', oled: 'Oscuro', light: 'Claro', group: 'Agrupar', byMonth: 'por meses', byYear: 'por años', currency: 'Moneda', refreshFx: 'Actualizar tipos', fx: 'Tipos:', language: 'Idioma', filters: 'Filtros', resetFilters: 'Restablecer filtros', month: 'Mes', year: 'Año', all: 'Todos', account: 'Cuenta', category: 'Categoría', subcategory: 'Subcategoría', note: 'Nota', noteContains: 'contiene...', incomeTotal: 'Ingresos (total)', expenseTotal: 'Gastos (total)', balance: 'Saldo', savings: 'Ahorros', kpiAvgTitle: 'Promedios mensuales', kpiAvgInc: 'Ingresos', kpiAvgExp: 'Gastos', fAllData: 'Todos los datos', fReset: 'Restablecer', fThisMonth: 'Este mes', fLast3: 'Últimos 3 meses', fYtd: 'En lo que va de año', fLastYear: 'Año pasado', fLast3Cross: 'Abarca dos años: en enero y febrero el filtro año/mes no puede representarlo', fClose: 'Cerrar', fMonthsShort: 'meses', savingsRate: 'Tasa de ahorro', avgMonthlyIncome: 'Ingreso mensual medio', avgMonthlyExpense: 'Gasto mensual medio', shareOfIncome: 'Parte de los ingresos', yoyChange: 'Variación interanual', availableBalance: 'Saldo disponible', netWorthTrend: 'Flujo de caja acumulado', netWorth: 'Flujo de caja acumulado', trendsTitle: 'Tendencias — ingresos/gastos y media móvil', salaryTrendsTitle: 'Tendencias — salarios y prestaciones sociales', salaryA: 'Salario A', salaryL: 'Salario L', socialBenefits: 'Prestaciones sociales', maWindow: 'Ventana MA', projectionTitle: 'Proyección — tendencia lineal', projectionHorizon: 'Horizonte (meses)', projectionBasis: 'Ventana de tendencia (meses)', projectionIncomePr: 'Ingresos (proyección)', projectionExpensePr: 'Gastos (proyección)', projectionNetSum: 'Neto acumulado (proyección)', projectionNote: 'Solo orientativo: prolonga la tendencia lineal de los últimos meses.',
                projectionNeedData: 'Se necesitan al menos dos meses en el filtro actual.', emergencyFund: 'Fondo de emergencia', emergencyFundMo: 'meses de gastos', emergencyFundHint: 'Saldo disponible (Activos) ÷ gasto mensual medio (filtrado). Objetivo habitual: 3–6 meses.', emergencyFundTarget: 'Objetivo: 3–6 meses', emergencyFundNoExpense: '—', topExpensesTitle: 'Mayores gastos', expenseAnomaliesTitle: 'Valores atípicos por categoría', topExpensesHint: 'Haz clic en una fila para filtrar la lista de transacciones de abajo. Atípicos: importe ≥ 3× la media de la categoría (la categoría necesita 3+ transacciones en el filtro actual).', topExpensesEmpty: 'No hay gastos en el filtro actual.', anomaliesEmpty: 'No hay valores atípicos en el filtro actual.', topExpensesDate: 'Fecha', topExpensesAmount: 'Importe', topExpensesClickHint: 'Filtrar transacciones por esta entrada', anomalyRatio: 'vs media cat.', recurringTitle: 'Gastos recurrentes (estimación)', recurringHint: 'Misma categoría, subcategoría e importe (al céntimo) en al menos dos meses distintos: indica suscripciones, alquiler, seguros, etc.', recurringColTypical: '€ típico', recurringColMonths: 'Meses', recurringColTotal: 'Total', recurringColAvgMo: '€ / mes', recurringColTx: 'Trans.', recurringFixedTotal: 'Total recurrente', recurringVariableTotal: 'Otros gastos (aprox.)', recurringShare: 'Parte de los gastos', recurringEmpty: 'No hay patrones recurrentes en el filtro actual.', recurringClickHint: 'Filtrar por categoría y subcategoría', goalTitle: 'Objetivo financiero', goalTargetEUR: 'Objetivo €', goalTargetDate: 'Fecha objetivo', goalCurrentAssets: 'Actual (total de activos)', goalRemaining: 'Restante', goalProgressLabel: 'Progreso', goalDaysLeft: 'Días restantes', goalOverdue: 'Plazo vencido', goalReached: 'Objetivo alcanzado', goalPaceNeeded: 'Promedio orientativo (€/mes) hasta la fecha límite', goalBasisHint: 'Usa el total de activos en € (total Conservation), igual que la tarjeta Activos.', goalClear: 'Borrar', goalEmptySetup: 'Indica un importo objetivo (> 0) y una fecha límite opcional para seguir el progreso.', actualTarget: 'Real/Objetivo', incTarget: 'Obj. ingresos', expTarget: 'Obj. gastos', cashFlowWaterfall: 'Cascada del flujo de caja', incomeByCat: 'Ingresos por categoría y promedio mensual', expenseByCat: 'Gastos por categoría y promedio mensual', expenseBySubcat: 'Subcategorías', backToCategories: '← Atrás', monthlyBudgets: 'Presupuestos mensuales', transactions: 'Transacciones', cardCashWithdrawn: 'Retirada de efectivo', cardCashWithdrawnHint: 'Suma de Transfer-Out desde Monobank o DKB (filtro actual). El destino se lee de la categoría / subcategoría / nota, debe corresponder a una línea de Activos que cuente como Disponible y no puede ser otra tarjeta bancaria (Monobank/DKB).', unforeseenUtility: 'Imprevistos y suministros', conservation: 'Activos', availableShort: 'Disponible', availInAvailable: 'Cuenta como Disponible', availOutAvailable: 'No cuenta como Disponible', availToggleAria: 'Alterna si esta categoría cuenta como Disponible', cash: 'Efectivo', cards: 'Tarjetas', euro: 'Euro', dollar: 'Dólar', deposit: 'Depósito', crypto: 'Criptomonedas', metals: 'Metales', trading: 'Trading', byCategory: 'Por categoría', budgetRealized: 'Ejecución del presup.', avgDaily: 'Media diaria', actual: 'Real', remaining: 'Restante', totalIncome: 'Ingresos totales', totalExpense: 'Gastos totales', avgMonthly: 'Media mensual', incomeMA: 'Ingresos MA', expenseMA: 'Gastos MA', partialMonth: 'mes en curso', txShowAll: 'Mostrar todo', txCollapse: 'Contraer' },
            fr: { pfCaption: 'FINANCES PERSONNELLES', pfTitle: 'Tableau de bord FINANCES PERSONNELLES', asOf: 'au', importExcel: 'Importer Excel', oled: 'Sombre', light: 'Clair', group: 'Grouper', byMonth: 'par mois', byYear: 'par année', currency: 'Devise', refreshFx: 'Actualiser les taux', fx: 'Taux :', language: 'Langue', filters: 'Filtres', resetFilters: 'Réinitialiser les filtres', month: 'Mois', year: 'Année', all: 'Tous', account: 'Compte', category: 'Catégorie', subcategory: 'Sous-catégorie', note: 'Note', noteContains: 'contient...', incomeTotal: 'Revenus (total)', expenseTotal: 'Dépenses (total)', balance: 'Solde', savings: 'Épargne', kpiAvgTitle: 'Moyennes mensuelles', kpiAvgInc: 'Revenus', kpiAvgExp: 'Dépenses', fAllData: 'Toutes les données', fReset: 'Réinitialiser', fThisMonth: 'Ce mois-ci', fLast3: '3 derniers mois', fYtd: 'Depuis le début de l’année', fLastYear: 'Année dernière', fLast3Cross: 'Couvre deux années — en janvier et février, le filtre année/mois ne peut pas l’afficher', fClose: 'Fermer', fMonthsShort: 'mois', savingsRate: 'Taux d’épargne', avgMonthlyIncome: 'Revenu mensuel moyen', avgMonthlyExpense: 'Dépense mensuelle moyenne', shareOfIncome: 'Part des revenus', yoyChange: 'Variation sur un an', availableBalance: 'Solde disponible', netWorthTrend: 'Flux de trésorerie cumulé', netWorth: 'Flux de trésorerie cumulé', trendsTitle: 'Tendances — revenus/dépenses et moyenne mobile', salaryTrendsTitle: 'Tendances — salaires et prestations sociales', salaryA: 'Salaire A', salaryL: 'Salaire L', socialBenefits: 'Prestations sociales', maWindow: 'Fenêtre MM', projectionTitle: 'Projection — tendance linéaire', projectionHorizon: 'Horizon (mois)', projectionBasis: 'Fenêtre de tendance (mois)', projectionIncomePr: 'Revenus (projection)', projectionExpensePr: 'Dépenses (projection)', projectionNetSum: 'Net cumulé (projection)', projectionNote: 'À titre indicatif — prolonge la tendance linéaire des derniers mois.',
                projectionNeedData: 'Il faut au moins deux mois dans le filtre actuel.', emergencyFund: 'Épargne de précaution', emergencyFundMo: 'mois de dépenses', emergencyFundHint: 'Solde disponible (Actifs) ÷ dépense mensuelle moyenne (filtrée). Objectif courant : 3 à 6 mois.', emergencyFundTarget: 'Objectif : 3–6 mois', emergencyFundNoExpense: '—', topExpensesTitle: 'Plus grosses dépenses', expenseAnomaliesTitle: 'Valeurs atypiques par catégorie', topExpensesHint: 'Cliquez sur une ligne pour filtrer la liste des transactions ci-dessous. Valeurs atypiques : montant ≥ 3× la moyenne de la catégorie (la catégorie doit avoir 3+ transactions dans le filtre actuel).', topExpensesEmpty: 'Aucune dépense dans le filtre actuel.', anomaliesEmpty: 'Aucune valeur atypique dans le filtre actuel.', topExpensesDate: 'Date', topExpensesAmount: 'Montant', topExpensesClickHint: 'Filtrer les transactions sur cette entrée', anomalyRatio: 'vs moy. cat.', recurringTitle: 'Dépenses récurrentes (estimation)', recurringHint: 'Même catégorie, sous-catégorie et montant (au centime près) sur au moins deux mois différents — signe d’abonnements, loyer, assurances, etc.', recurringColTypical: '€ typique', recurringColMonths: 'Mois', recurringColTotal: 'Total', recurringColAvgMo: '€ / mois', recurringColTx: 'Trans.', recurringFixedTotal: 'Total récurrent', recurringVariableTotal: 'Autres dépenses (env.)', recurringShare: 'Part des dépenses', recurringEmpty: 'Aucun schéma récurrent dans le filtre actuel.', recurringClickHint: 'Filtrer par catégorie et sous-catégorie', goalTitle: 'Objectif financier', goalTargetEUR: 'Objectif €', goalTargetDate: 'Date cible', goalCurrentAssets: 'Actuel (total des actifs)', goalRemaining: 'Restant', goalProgressLabel: 'Progression', goalDaysLeft: 'Jours restants', goalOverdue: 'Échéance dépassée', goalReached: 'Objectif atteint', goalPaceNeeded: 'Moyenne indicative (€/mois) jusqu’à l’échéance', goalBasisHint: 'Utilise le total des actifs en € (total Conservation), comme la carte Actifs.', goalClear: 'Effacer', goalEmptySetup: 'Définissez un montant cible (> 0) et une échéance facultative pour suivre la progression.', actualTarget: 'Réel/Objectif', incTarget: 'Obj. revenus', expTarget: 'Obj. dépenses', cashFlowWaterfall: 'Cascade des flux de trésorerie', incomeByCat: 'Revenus par catégorie et moyenne mensuelle', expenseByCat: 'Dépenses par catégorie et moyenne mensuelle', expenseBySubcat: 'Sous-catégories', backToCategories: '← Retour', monthlyBudgets: 'Budgets mensuels', transactions: 'Transactions', cardCashWithdrawn: 'Retrait d’espèces', cardCashWithdrawnHint: 'Somme des Transfer-Out depuis Monobank ou DKB (filtre actuel). La destination est lue dans la catégorie / sous-catégorie / note, doit correspondre à une ligne d’Actifs comptée dans le Disponible et ne doit pas être une autre carte bancaire (Monobank/DKB).', unforeseenUtility: 'Imprévus et charges', conservation: 'Actifs', availableShort: 'Disponible', availInAvailable: 'Compté dans le Disponible', availOutAvailable: 'Non compté dans le Disponible', availToggleAria: 'Indiquer si cette catégorie compte dans le Disponible', cash: 'Espèces', cards: 'Cartes', euro: 'Euro', dollar: 'Dollar', deposit: 'Dépôt à terme', crypto: 'Cryptomonnaies', metals: 'Métaux', trading: 'Trading', byCategory: 'Par catégorie', budgetRealized: 'Réalisation du budget', avgDaily: 'Moy. quotidienne', actual: 'Réel', remaining: 'Restant', totalIncome: 'Revenus totaux', totalExpense: 'Dépenses totales', avgMonthly: 'Moy. mensuelle', incomeMA: 'Revenus MM', expenseMA: 'Dépenses MM', partialMonth: 'mois en cours', txShowAll: 'Tout afficher', txCollapse: 'Réduire' },
            it: { pfCaption: 'FINANZE PERSONALI', pfTitle: 'Dashboard FINANZE PERSONALI', asOf: 'al', importExcel: 'Importa Excel', oled: 'Scuro', light: 'Chiaro', group: 'Raggruppa', byMonth: 'per mese', byYear: 'per anno', currency: 'Valuta', refreshFx: 'Aggiorna cambi', fx: 'Cambi:', language: 'Lingua', filters: 'Filtri', resetFilters: 'Azzera filtri', month: 'Mese', year: 'Anno', all: 'Tutti', account: 'Conto', category: 'Categoria', subcategory: 'Sottocategoria', note: 'Nota', noteContains: 'contiene...', incomeTotal: 'Entrate (totale)', expenseTotal: 'Uscite (totale)', balance: 'Saldo', savings: 'Risparmi', kpiAvgTitle: 'Medie mensili', kpiAvgInc: 'Entrate', kpiAvgExp: 'Uscite', fAllData: 'Tutti i dati', fReset: 'Azzera', fThisMonth: 'Questo mese', fLast3: 'Ultimi 3 mesi', fYtd: 'Da inizio anno', fLastYear: 'Anno scorso', fLast3Cross: 'Copre due anni: a gennaio e febbraio il filtro anno/mese non può rappresentarlo', fClose: 'Chiudi', fMonthsShort: 'mesi', savingsRate: 'Tasso di risparmio', avgMonthlyIncome: 'Entrata mensile media', avgMonthlyExpense: 'Uscita mensile media', shareOfIncome: 'Quota delle entrate', yoyChange: 'Variazione annua', availableBalance: 'Saldo disponibile', netWorthTrend: 'Flusso di cassa cumulato', netWorth: 'Flusso di cassa cumulato', trendsTitle: 'Tendenze — entrate/uscite e media mobile', salaryTrendsTitle: 'Tendenze — stipendi e prestazioni sociali', salaryA: 'Stipendio A', salaryL: 'Stipendio L', socialBenefits: 'Prestazioni sociali', maWindow: 'Finestra MM', projectionTitle: 'Previsione — tendenza lineare', projectionHorizon: 'Orizzonte (mesi)', projectionBasis: 'Finestra della tendenza (mesi)', projectionIncomePr: 'Entrate (previsione)', projectionExpensePr: 'Uscite (previsione)', projectionNetSum: 'Netto cumulato (previsione)', projectionNote: 'Solo indicativo: prolunga la tendenza lineare degli ultimi mesi.',
                projectionNeedData: 'Servono almeno due mesi nel filtro attuale.', emergencyFund: 'Fondo di emergenza', emergencyFundMo: 'mesi di spese', emergencyFundHint: 'Saldo disponibile (Attività) ÷ uscita mensile media (filtrata). Obiettivo tipico: 3–6 mesi.', emergencyFundTarget: 'Obiettivo: 3–6 mesi', emergencyFundNoExpense: '—', topExpensesTitle: 'Spese maggiori', expenseAnomaliesTitle: 'Anomalie per categoria', topExpensesHint: 'Fai clic su una riga per filtrare l’elenco delle transazioni qui sotto. Anomalie: importo ≥ 3× la media della categoria (la categoria deve avere 3+ transazioni nel filtro attuale).', topExpensesEmpty: 'Nessuna spesa nel filtro attuale.', anomaliesEmpty: 'Nessuna anomalia nel filtro attuale.', topExpensesDate: 'Data', topExpensesAmount: 'Importo', topExpensesClickHint: 'Filtra le transazioni su questa voce', anomalyRatio: 'vs media cat.', recurringTitle: 'Spese ricorrenti (stima)', recurringHint: 'Stessa categoria, sottocategoria e importo (al centesimo) in almeno due mesi diversi: indica abbonamenti, affitto, assicurazioni, ecc.', recurringColTypical: '€ tipico', recurringColMonths: 'Mesi', recurringColTotal: 'Totale', recurringColAvgMo: '€ / mese', recurringColTx: 'Trans.', recurringFixedTotal: 'Totale ricorrente', recurringVariableTotal: 'Altre spese (circa)', recurringShare: 'Quota delle spese', recurringEmpty: 'Nessuno schema ricorrente nel filtro attuale.', recurringClickHint: 'Filtra per categoria e sottocategoria', goalTitle: 'Obiettivo finanziario', goalTargetEUR: 'Obiettivo €', goalTargetDate: 'Data obiettivo', goalCurrentAssets: 'Attuale (totale attività)', goalRemaining: 'Rimanente', goalProgressLabel: 'Avanzamento', goalDaysLeft: 'Giorni rimanenti', goalOverdue: 'Scadenza superata', goalReached: 'Obiettivo raggiunto', goalPaceNeeded: 'Media indicativa (€/mese) fino alla scadenza', goalBasisHint: 'Usa il totale delle attività in € (totale Conservation), come la scheda Attività.', goalClear: 'Cancella', goalEmptySetup: 'Imposta un importo obiettivo (> 0) e una scadenza facoltativa per seguire l’avanzamento.', actualTarget: 'Effettivo/Obiettivo', incTarget: 'Obiett. entrate', expTarget: 'Obiett. uscite', cashFlowWaterfall: 'Cascata del flusso di cassa', incomeByCat: 'Entrate per categoria e media mensile', expenseByCat: 'Uscite per categoria e media mensile', expenseBySubcat: 'Sottocategorie', backToCategories: '← Indietro', monthlyBudgets: 'Budget mensili', transactions: 'Transazioni', cardCashWithdrawn: 'Prelievo di contanti', cardCashWithdrawnHint: 'Somma dei Transfer-Out da Monobank o DKB (filtro attuale). La destinazione viene letta da categoria / sottocategoria / nota, deve corrispondere a una voce delle Attività che conta nel Disponibile e non può essere un’altra carta bancaria (Monobank/DKB).', unforeseenUtility: 'Imprevisti e utenze', conservation: 'Attività', availableShort: 'Disponibile', availInAvailable: 'Conteggiato nel Disponibile', availOutAvailable: 'Non conteggiato nel Disponibile', availToggleAria: 'Attiva/disattiva il conteggio di questa categoria nel Disponibile', cash: 'Contanti', cards: 'Carte', euro: 'Euro', dollar: 'Dollaro', deposit: 'Deposito', crypto: 'Criptovalute', metals: 'Metalli', trading: 'Trading', byCategory: 'Per categoria', budgetRealized: 'Realizzazione budget', avgDaily: 'Media giornaliera', actual: 'Effettivo', remaining: 'Rimanente', totalIncome: 'Entrate totali', totalExpense: 'Uscite totali', avgMonthly: 'Media mensile', incomeMA: 'Entrate MM', expenseMA: 'Uscite MM', partialMonth: 'mese in corso', txShowAll: 'Mostra tutto', txCollapse: 'Comprimi' }
        };
        const t = React.useCallback((key) => (I18N[lang]?.[key] ?? I18N.en[key] ?? key), [lang]);
        const [error, setError] = useState("");
        const [groupByPeriod, setGroupByPeriod] = useState("month");
        const ALL_VALUE = '__ALL__';
        const ALL_LABEL = t('all') || 'All';
        const normalizeAll = (v) => { const s = String(v || '').trim(); return (s === 'All' || s === ALL_LABEL || s === ALL_VALUE || s === '') ? ALL_VALUE : s; };
        const [filterYears, setFilterYears] = useState(() => { try {
            const raw = localStorage.getItem('pf_filterYears');
            if (raw) {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr))
                    return arr;
            }
            const legacy = localStorage.getItem('pf_filterYear');
            if (legacy && legacy !== "All" && legacy !== ALL_LABEL)
                return [legacy];
        }
        catch (e) {
            console.warn('LocalStorage filterYears init error:', e);
        } return []; });
        const [filterMonths, setFilterMonths] = useState(() => { try {
            const raw = localStorage.getItem('pf_filterMonths');
            if (raw) {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr))
                    return arr;
            }
            const legacy = localStorage.getItem('pf_filterMonth');
            if (legacy && legacy !== "All" && legacy !== ALL_LABEL)
                return [legacy];
        }
        catch (e) {
            console.warn('LocalStorage filterMonths init error:', e);
        } return []; });
        const [filterAccount, setFilterAccount] = useState(() => { try {
            return normalizeAll(localStorage.getItem('pf_filterAccount') || ALL_VALUE);
        }
        catch (e) {
            console.warn('LocalStorage filterAccount init error:', e);
            return ALL_VALUE;
        } });
        const [filterCategory, setFilterCategory] = useState(() => { try {
            return normalizeAll(localStorage.getItem('pf_filterCategory') || ALL_VALUE);
        }
        catch (e) {
            console.warn('LocalStorage filterCategory init error:', e);
            return ALL_VALUE;
        } });
        const [filterSubcategory, setFilterSubcategory] = useState(() => { try {
            return normalizeAll(localStorage.getItem('pf_filterSubcategory') || ALL_VALUE);
        }
        catch (e) {
            console.warn('LocalStorage filterSubcategory init error:', e);
            return ALL_VALUE;
        } });
        const [filterNote, setFilterNote] = useState(() => { try {
            return localStorage.getItem('pf_filterNote') || "";
        }
        catch (e) {
            console.warn('LocalStorage filterNote init error:', e);
            return "";
        } });
        // Оптимизация: дебаунсинг для фильтра Note - отдельное состояние для input
        const [filterNoteInput, setFilterNoteInput] = useState(() => { try {
            return localStorage.getItem('pf_filterNote') || "";
        }
        catch (e) {
            return "";
        } });
        const [noteFocused, setNoteFocused] = useState(false);
        // Дебаунсинг обновления filterNote при вводе
        useEffect(() => {
            const timer = setTimeout(() => {
                setFilterNote(filterNoteInput);
            }, 300);
            return () => clearTimeout(timer);
        }, [filterNoteInput]);
        // Ціни на пальне за землею (Налаштування → «Регіон»); у вікні «Автомобіль» можна глянути іншу землю.
        // Кеш окремий для кожної землі: pf_fuelPrices (Гессен, як раніше) або pf_fuelPrices_<код>.
        const pfFuelKey = (land) => (!land || land === 'HE') ? 'pf_fuelPrices' : 'pf_fuelPrices_' + land;
        const pfMainLand = (pfSettings.region && pfSettings.region.land) || 'HE';
        const [fuelLand, setFuelLand] = useState(pfMainLand);
        const fuelLandRef = React.useRef(fuelLand);
        fuelLandRef.current = fuelLand;
        useEffect(() => { setFuelLand(pfMainLand); }, [pfMainLand]);
        const [fuelPrices, setFuelPrices] = useState(() => {
            try {
                const stored = localStorage.getItem(pfFuelKey(pfRegion().land));
                if (stored) {
                    const parsed = JSON.parse(stored);
                    // Проверяем, что данные валидны
                    if (parsed && parsed.isEstimate !== true && parsed.source !== 'estimate' && typeof parsed.diesel === 'number' && typeof parsed.e5 === 'number' && typeof parsed.e10 === 'number') {
                        return {
                            diesel: parsed.diesel,
                            e5: parsed.e5,
                            e10: parsed.e10,
                            updated: Number(parsed.updated) || null,
                            source: String(parsed.source || 'saved'),
                            isEstimate: parsed.isEstimate !== false,
                            land: pfRegion().land
                        };
                    }
                }
            }
            catch (e) {
                console.warn('LocalStorage fuelPrices init error:', e);
            }
            return { diesel: null, e5: null, e10: null, updated: null, source: 'none', isEstimate: false, land: pfRegion().land };
        });
        // Ціни заправок поруч з Tankerkönig (2026-11-21): окремо від середніх по землі, лише якщо задано ключ
        const [tkPrices, setTkPrices] = useState(() => pfTkKey() ? pfTkReadCache(pfNormFuel(window.__pfSettings && window.__pfSettings.fuel)) : null);
        const [tkError, setTkError] = useState('');
        const noteInputRef = React.useRef(null);
        const [noteDropdownPos, setNoteDropdownPos] = useState({ top: 0, left: 0 });
        // Бюджети й цілі з PFinance (лише читання), поки дашборд підключено до PFinance
        const [cloudPlan, setCloudPlan] = useState(() => { try {
            const p = JSON.parse(localStorage.getItem('pf_cloud_plan') || 'null');
            return p && p.budgets && Array.isArray(p.goals) && window.PFinanceCloud && window.PFinanceCloud.session() ? p : null;
        }
        catch (e) {
            return null;
        } });
        // Per-category monthly budgets (in base currency, e.g., EUR)
        const [categoryBudgets, setCategoryBudgets] = useState(() => { try {
            const raw = localStorage.getItem('pf_catBudgets');
            return raw ? JSON.parse(raw) : {};
        }
        catch (e) {
            return {};
        } });
        useEffect(() => { try {
            localStorage.setItem('pf_catBudgets', JSON.stringify(categoryBudgets));
        }
        catch (e) { } }, [categoryBudgets]);
        const updateBudget = (name, value) => {
            const v = Number(value);
            setCategoryBudgets(prev => ({ ...prev, [String(name || '')]: Number.isFinite(v) && v >= 0 ? v : 0 }));
        };
        const [incomeTarget, setIncomeTarget] = useState(() => { try {
            return Number(localStorage.getItem('pf_incomeTarget')) || 6000;
        }
        catch (e) {
            console.warn('LocalStorage incomeTarget init error:', e);
            return 6000;
        } });
        const [expenseTarget, setExpenseTarget] = useState(() => { try {
            return Number(localStorage.getItem('pf_expenseTarget')) || 4000;
        }
        catch (e) {
            console.warn('LocalStorage expenseTarget init error:', e);
            return 4000;
        } });
        // Фінансові цілі: список { id, name, amount (€), date (YYYY-MM-DD), base: 'total' | 'avail' }
        const [goals, setGoals] = useState(() => { try {
            const saved = JSON.parse(localStorage.getItem('pf_goals') || 'null');
            if (Array.isArray(saved))
                return saved.filter(g => g && g.id).map(g => ({ id: String(g.id), name: String(g.name || ''), amount: Math.max(0, Number(g.amount) || 0), date: String(g.date || ''), base: g.base === 'avail' ? 'avail' : 'total' }));
            const n = Number(localStorage.getItem('pf_goalAmount'));
            if (Number.isFinite(n) && n > 0)
                return [{ id: 'g1', name: '', amount: n, date: localStorage.getItem('pf_goalDate') || '', base: 'total' }];
            return [];
        }
        catch (e) {
            return [];
        } });
        const [activeGoalId, setActiveGoalId] = useState(() => { try {
            return localStorage.getItem('pf_goalActive') || '';
        }
        catch (e) {
            return '';
        } });
        useEffect(() => { try {
            localStorage.setItem('pf_goals', JSON.stringify(goals));
        }
        catch (e) { } }, [goals]);
        useEffect(() => { try {
            localStorage.setItem('pf_goalActive', activeGoalId || '');
        }
        catch (e) { } }, [activeGoalId]);
        const budgetsView = cloudPlan ? cloudPlan.budgets : categoryBudgets;
        const goalsView = cloudPlan ? cloudPlan.goals : goals;
        const activeGoal = goalsView.find(g => g.id === activeGoalId) || goalsView[0] || null;
        const updateGoal = React.useCallback((id, patch) => setGoals(list => list.map(g => g.id === id ? { ...g, ...patch } : g)), []);
        const goalAmountEUR = activeGoal ? activeGoal.amount : 0;
        const goalDateISO = activeGoal ? activeGoal.date : '';
        const [cryptoSettings, setCryptoSettings] = useState(() => {
            const defaults = { btcQuantity: null, avgBuyPriceUSD: 0, adjustmentUSD: 0 };
            try {
                const saved = JSON.parse(localStorage.getItem('pf_crypto_settings_v1') || 'null');
                if (!saved || typeof saved !== 'object')
                    return defaults;
                const qty = saved.btcQuantity == null || saved.btcQuantity === '' ? null : Number(saved.btcQuantity);
                const avg = Number(saved.avgBuyPriceUSD);
                const adj = Number(saved.adjustmentUSD);
                return {
                    // Zero is equivalent to an empty field: use the automatic
                    // quantity derived from the imported Binance transactions.
                    btcQuantity: Number.isFinite(qty) && qty > 0 ? qty : null,
                    avgBuyPriceUSD: Number.isFinite(avg) && avg > 0 ? avg : defaults.avgBuyPriceUSD,
                    adjustmentUSD: Number.isFinite(adj) && adj >= 0 ? adj : defaults.adjustmentUSD,
                };
            }
            catch (_) {
                return defaults;
            }
        });
        const [showCryptoSettings, setShowCryptoSettings] = useState(false);
        useEffect(() => { try {
            localStorage.setItem('pf_crypto_settings_v1', JSON.stringify(cryptoSettings));
        }
        catch (_) { } }, [cryptoSettings]);
        const ASSETS_AVAIL_INC_DEFAULT = { cash: true, euro: true, dollar: true, deposit: false, crypto: false, metals: false, trading: false, mono: false, dkbL: true, dkbA: true };
        const [assetsAvailInc, setAssetsAvailInc] = useState(() => {
            try {
                const raw = localStorage.getItem('pf_assets_avail_inc');
                if (!raw)
                    return { ...ASSETS_AVAIL_INC_DEFAULT };
                const o = JSON.parse(raw);
                if (!o || typeof o !== 'object')
                    return { ...ASSETS_AVAIL_INC_DEFAULT };
                return { ...ASSETS_AVAIL_INC_DEFAULT, ...o };
            }
            catch (e) {
                return { ...ASSETS_AVAIL_INC_DEFAULT };
            }
        });
        // Public build: «Available» starts with the everyday accounts (cash, cards, bank), not savings or investments
        useEffect(() => {
            if (!PF_PUBLIC || !cloudPlan)
                return;
            setAssetsAvailInc(prev => {
                let next = null;
                for (const a of pfCloudAccounts()) {
                    const k = 'row:pf-' + a.id;
                    if (k in prev)
                        continue;
                    next = next || { ...prev };
                    next[k] = a.kind === 'cash' || a.kind === 'card' || a.kind === 'bank';
                }
                return next || prev;
            });
        }, [cloudPlan]);
        useEffect(() => { try {
            localStorage.setItem('pf_assets_avail_inc', JSON.stringify(assetsAvailInc));
        }
        catch (e) { } }, [assetsAvailInc]);
        const budgetSum = useMemo(() => cloudPlan && cloudPlan.total > 0 ? cloudPlan.total : Object.values(budgetsView || {}).reduce((a, b) => a + (Number(b) || 0), 0), [budgetsView, cloudPlan]);
        useEffect(() => { setExpenseTarget(budgetSum); }, [budgetSum]);
        const [maWindow, setMaWindow] = useState(3);
        const [projectionHorizon, setProjectionHorizon] = useState(6);
        const [projectionBasisMonths, setProjectionBasisMonths] = useState(6);
        const fmtPct1 = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [locale]);
        // Tooltip state for Actual/Target bullet rows
        const [avtTip, setAvtTip] = useState({ show: false, x: 0, y: 0, text: '' });
        // Live BTC/USDT price from Binance for Conservation card label
        const [btcUsdt, setBtcUsdt] = useState(null);
        // EUR/UAH: зберігаємо останній УСПІШНИЙ курс і час його отримання.
        const [eurUahSellFresh, setEurUahSellFresh] = useState(() => {
            try {
                const v = Number(localStorage.getItem(PF_MONO_EUR_SELL_LS));
                return Number.isFinite(v) && v > 0 ? v : null;
            }
            catch (_) {
                return null;
            }
        });
        const [eurUahBuyFresh, setEurUahBuyFresh] = useState(() => {
            try {
                const v = Number(localStorage.getItem(PF_MONO_EUR_BUY_LS));
                return Number.isFinite(v) && v > 0 ? v : null;
            }
            catch (_) {
                return null;
            }
        });
        const [eurUahUpdated, setEurUahUpdated] = useState(() => {
            try {
                const v = Number(localStorage.getItem(PF_MONO_EUR_TS_LS));
                return Number.isFinite(v) && v > 0 ? v : null;
            }
            catch (_) {
                return null;
            }
        });
        // USD→EUR: також тільки останній успішний курс, без умовних 1.08/1.10 тощо.
        const [usdToEurFresh, setUsdToEurFresh] = useState(() => {
            try {
                const v = Number(localStorage.getItem(PF_USD_EUR_LS));
                if (Number.isFinite(v) && v > 0) {
                    try {
                        window.__usdToEurFresh = v;
                    }
                    catch (_) { }
                    return v;
                }
            }
            catch (_) { }
            return null;
        });
        const [usdToEurUpdated, setUsdToEurUpdated] = useState(() => {
            try {
                const v = Number(localStorage.getItem(PF_USD_EUR_TS_LS));
                return Number.isFinite(v) && v > 0 ? v : null;
            }
            catch (_) {
                return null;
            }
        });
        const needsCryptoPrice = React.useMemo(() => {
            return (Array.isArray(rows) && rows.some(r => accEq(r.account, 'Binance')))
                || (Number.isFinite(cryptoSettings.btcQuantity) && cryptoSettings.btcQuantity > 0);
        }, [rows, cryptoSettings.btcQuantity]);
        useEffect(() => {
            if (!needsCryptoPrice)
                return;
            let alive = true;
            const load = async () => {
                if (document.visibilityState === 'hidden')
                    return;
                try {
                    const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT');
                    if (res.ok) {
                        const j = await res.json();
                        const p = Number(j && j.price);
                        if (alive && Number.isFinite(p))
                            setBtcUsdt(p);
                    }
                }
                catch (e) { /* silent */ }
            };
            load();
            const id = setInterval(load, 5 * 60 * 1000);
            document.addEventListener('visibilitychange', load);
            return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', load); };
        }, [needsCryptoPrice]);
        // Fetch EUR/UAH from monobank. При помилці залишаємо останній успішний курс;
        // його timestamp НЕ оновлюємо — так UI може чесно показати «stale».
        const refreshMonoEurUah = React.useCallback(async (force = false) => {
            try {
                const COOLDOWN_DEFAULT = 15 * 60 * 1000;
                const lastTry = Number(localStorage.getItem('pf_mono_lastFetchTs') || 0);
                const cooldownMs = Number(localStorage.getItem('pf_mono_cooldownMs') || COOLDOWN_DEFAULT);
                if (!force && Date.now() - lastTry < cooldownMs)
                    return false;
                if (!force && window.__didMonoFetchAtBoot)
                    return false;
                if (!force)
                    window.__didMonoFetchAtBoot = true;
                window.__fxLastMonoTry = Date.now();
                const res = await fetch('https://api.monobank.ua/bank/currency', { cache: 'no-store' });
                if (res.status === 429) {
                    try {
                        localStorage.setItem('pf_mono_lastFetchTs', String(Date.now()));
                        localStorage.setItem('pf_mono_cooldownMs', String(30 * 60 * 1000));
                    }
                    catch (_) { }
                    return false;
                }
                if (!res.ok)
                    return false;
                const arr = await res.json();
                if (!Array.isArray(arr))
                    return false;
                const eurUah = arr.find(r => r && r.currencyCodeA === 978 && r.currencyCodeB === 980);
                if (!eurUah)
                    return false;
                const sell = Number(eurUah.rateSell);
                const buy = Number(eurUah.rateBuy);
                if (!(Number.isFinite(sell) && sell > 0))
                    return false;
                const ts = Date.now();
                setEurUahSellFresh(sell);
                if (Number.isFinite(buy) && buy > 0)
                    setEurUahBuyFresh(buy);
                setEurUahUpdated(ts);
                try {
                    window.__monoEurSell = sell;
                    if (Number.isFinite(buy) && buy > 0)
                        window.__monoEurBuy = buy;
                    localStorage.setItem(PF_MONO_EUR_SELL_LS, String(sell));
                    if (Number.isFinite(buy) && buy > 0)
                        localStorage.setItem(PF_MONO_EUR_BUY_LS, String(buy));
                    localStorage.setItem(PF_MONO_EUR_TS_LS, String(ts));
                    localStorage.setItem('pf_mono_lastFetchTs', String(ts));
                    localStorage.setItem('pf_mono_cooldownMs', String(COOLDOWN_DEFAULT));
                }
                catch (_) { }
                return true;
            }
            catch (_) {
                return false;
            }
        }, []);
        useEffect(() => { refreshMonoEurUah(false); }, [refreshMonoEurUah]);
        // Fetch USD→EUR. При невдачі не вигадуємо курс і не перезаписуємо timestamp кешу.
        const refreshUsdEur = React.useCallback(async () => {
            try {
                const usdPerEur = await fetchUsdPerEurFromApis();
                const rateUsdToEur = (Number.isFinite(usdPerEur) && usdPerEur > 0) ? (1 / usdPerEur) : null;
                if (!Number.isFinite(rateUsdToEur) || rateUsdToEur <= 0)
                    return false;
                const ts = Date.now();
                setUsdToEurFresh(rateUsdToEur);
                setUsdToEurUpdated(ts);
                try {
                    window.__usdToEurFresh = rateUsdToEur;
                    localStorage.setItem(PF_USD_EUR_LS, String(rateUsdToEur));
                    localStorage.setItem(PF_USD_EUR_TS_LS, String(ts));
                }
                catch (_) { }
                return true;
            }
            catch (_) {
                return false;
            }
        }, []);
        useEffect(() => { refreshUsdEur(); }, [refreshUsdEur]);
        // Currency / FX
        const [baseCcy, setBaseCcy] = useState(() => { try {
            return localStorage.getItem('pf_baseCcy') || 'EUR';
        }
        catch (e) {
            console.warn('LocalStorage baseCcy init error:', e);
            return 'EUR';
        } });
        const [fx, setFx] = useState({ base: 'EUR', rates: { EUR: 1 }, updated: null, source: '', error: '' });
        const symbol = useMemo(() => CURRENCY_SYMBOL(baseCcy), [baseCcy]);
        const fmtRaw = useNumberFormatter(locale);
        const fmt = React.useCallback((n) => ensureThinSpaces(fmtRaw(n)), [fmtRaw, ensureThinSpaces]);
        const axisTickCurrency = (v) => {
            const num = Number(v);
            if (!Number.isFinite(num))
                return '';
            const k = num / 1000;
            const isK = Math.abs(k - Math.round(k)) < 1e-6 && Math.abs(num) >= 1000;
            if (isK) {
                const kInt = Math.round(k);
                const sign = num < 0 ? '-' : '';
                return `${symbol} ${ensureThinSpaces(`${sign}${Math.abs(kInt)}k`)}`;
            }
            // Осі графіків — завжди цілі числа (налаштування знаків після коми їх не стосується)
            return `${symbol} ${ensureThinSpaces(Math.round(num).toLocaleString(locale))}`;
        };
        // Palettes and helpers for category coloring and dynamic heights
        const INCOME_PALETTE = ['#60a5fa', '#38bdf8', '#22d3ee', '#34d399', '#93c5fd', '#67e8f9', '#84cc16', '#2dd4bf'];
        const EXPENSE_PALETTE = ['#f87171', '#fb7185', '#fca5a5', '#f97316', '#ef4444', '#f59e0b', '#e11d48', '#f43f5e'];
        function hashStringToIndex(s, mod) { let h = 0; for (let i = 0; i < s.length; i++) {
            h = ((h << 5) - h) + s.charCodeAt(i);
            h |= 0;
        } return Math.abs(h) % mod; }
        function getCategoryColor(name, kind) { const key = String(name || '—'); return kind === 'income' ? INCOME_PALETTE[hashStringToIndex(key, INCOME_PALETTE.length)] : EXPENSE_PALETTE[hashStringToIndex(key, EXPENSE_PALETTE.length)]; }
        // helper: detect monobank name in different variants
        function isMonobankName(name) { const s = String(name || '').trim().toLowerCase(); return /\bmono\s*bank\b/.test(s) || s.includes('monobank') || s.includes('монобанк'); }
        // === Static balances (не залежать від фільтрів) ===
        const CHART_SIZES = {
            incomeCat: { height: 220, margin: { left: 5, right: 10, top: 16, bottom: 5 } },
            expenseCat: { height: 220, margin: { left: 5, right: 10, top: 16, bottom: 5 }, yAxisWidth: 110 },
            actualVsTarget: { height: 220, margin: { left: 5, right: 10, top: 16, bottom: 5 } },
            avgIncomeCat: { height: 220, margin: { left: 5, right: 10, top: 16, bottom: 5 }, yAxisWidth: 110 },
            avgExpenseCat: { height: 220, margin: { left: 5, right: 10, top: 16, bottom: 5 }, yAxisWidth: 110 }
        };
        // --- Sizing helpers for Recharts labels (NEW) ---
        function measureTextWidth(text, font = '12px system-ui, sans-serif') {
            const c = measureTextWidth._c || (measureTextWidth._c = document.createElement('canvas'));
            const ctx = c.getContext('2d');
            ctx.font = font;
            return ctx.measureText(String(text ?? '')).width;
        }
        function truncateToWidth(str, maxW, font = '12px system-ui, sans-serif') {
            const s = String(str ?? '');
            if (maxW <= 8)
                return '…';
            if (measureTextWidth(s, font) <= maxW)
                return s;
            const ell = '…';
            let cut = s.length;
            while (cut > 0 && measureTextWidth(s.slice(0, cut) + ell, font) > maxW)
                cut--;
            return cut <= 0 ? ell : s.slice(0, cut) + ell;
        }
        function computeBarChartMargins(data, valueFmt, symbol = '') {
            const names = data.map(d => String(d.name || ''));
            const values = data.map(d => `${symbol} ${valueFmt ? valueFmt(d.value) : d.value}`);
            const nameW = Math.ceil(Math.max(56, ...names.map((n) => measureTextWidth(n))));
            const valueW = Math.ceil(Math.max(44, ...values.map(measureTextWidth)));
            return {
                yWidth: nameW + 10, // ширина оси Y под подписи (без дубля с margin.left)
                left: nameW + 16, // для графиков, где left реально задаётся отдельно
                right: valueW + 16,
                top: 4, bottom: 4
            };
        }
        // default height helper
        // Dynamic width for numeric inputs based on value length
        function widthForNumberInput(n) { const s = String(n ?? ''); const len = s.length || 1; const ch = Math.min(16, Math.max(3, len + 2)); return ch + "ch"; }
        // Currency options – restrict to EUR, USD, UAH
        const ALLOWED_CCYS = ['EUR', 'USD', 'UAH'];
        const currencyOptions = useMemo(() => ALLOWED_CCYS, []);
        const fetchRates = React.useCallback(async function fetchRates(base) {
            const baseUp = String(base || 'EUR').toUpperCase();
            let lastError = '';
            try {
                let data = null, source = '';
                // 1) Повний публічний набір курсів із CORS-підтримкою (працює і з file://).
                try {
                    const jsd = await fetchJsdelivrCurrencyApi(baseUp);
                    if (jsd && jsd.rates) {
                        data = jsd;
                        source = 'jsdelivr/currency-api';
                    }
                }
                catch (e) {
                    lastError = String(e?.message || e);
                }
                // 2) Офіційний Frankfurter — додаткове джерело для http(s).
                const notFileFx = typeof window === 'undefined' || window.location?.protocol !== 'file:';
                if (!data && notFileFx) {
                    try {
                        const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(baseUp)}`);
                        if (res.ok) {
                            const j = await res.json();
                            if (j && j.rates) {
                                data = { base: j.base || baseUp, rates: j.rates };
                                source = 'frankfurter.dev';
                            }
                        }
                    }
                    catch (e) {
                        lastError = String(e?.message || e);
                    }
                }
                if (data && data.rates) {
                    const cleanRates = { [baseUp]: 1 };
                    for (const [k, v] of Object.entries(data.rates || {})) {
                        const n = Number(v);
                        if (Number.isFinite(n) && n > 0)
                            cleanRates[String(k).toUpperCase()] = n;
                    }
                    // Для обраних валют потрібні лише EUR/USD/UAH. Не домішуємо жодних умовних значень.
                    const ts = Date.now();
                    const fxObj = { base: baseUp, rates: cleanRates, updated: ts, source, error: '' };
                    setFx(fxObj);
                    // Якщо повний FX-набір містить USD та EUR, оновлюємо і спеціальний USD→EUR кеш.
                    const usdR = Number(cleanRates.USD), eurR = Number(cleanRates.EUR);
                    if (Number.isFinite(usdR) && usdR > 0 && Number.isFinite(eurR) && eurR > 0) {
                        const usdToEur = eurR / usdR;
                        if (Number.isFinite(usdToEur) && usdToEur > 0) {
                            setUsdToEurFresh(usdToEur);
                            setUsdToEurUpdated(ts);
                            try {
                                window.__usdToEurFresh = usdToEur;
                                localStorage.setItem(PF_USD_EUR_LS, String(usdToEur));
                                localStorage.setItem(PF_USD_EUR_TS_LS, String(ts));
                            }
                            catch (_) { }
                        }
                    }
                    try {
                        localStorage.setItem('pf_fx_' + baseUp, JSON.stringify(fxObj));
                    }
                    catch (_) { }
                    return true;
                }
                // Онлайн-оновлення не вдалося: використовуємо лише попередній УСПІШНИЙ кеш,
                // залишаючи його старий timestamp, щоб UI міг показати stale.
                try {
                    const cachedRaw = localStorage.getItem('pf_fx_' + baseUp);
                    const cached = cachedRaw ? JSON.parse(cachedRaw) : null;
                    if (cached && cached.rates && cached.updated && cached.source !== 'fallback') {
                        setFx({ ...cached, error: lastError || 'FX refresh failed; cached rate is used' });
                        return false;
                    }
                }
                catch (_) { }
                setFx({ base: baseUp, rates: { [baseUp]: 1 }, updated: null, source: '', error: lastError || 'FX rates unavailable' });
                return false;
            }
            catch (e) {
                setFx(prev => ({ ...prev, error: String(e?.message || e) }));
                return false;
            }
        }, []);
        useEffect(() => {
            try {
                window.__fxLastMonoTry = 0;
            }
            catch (_) { }
        }, []);
        useEffect(() => {
            try {
                const cached = localStorage.getItem('pf_fx_' + baseCcy.toUpperCase());
                if (cached) {
                    const obj = JSON.parse(cached);
                    if (obj && obj.rates && obj.source !== 'fallback') {
                        setFx(obj);
                    }
                    else if (obj && obj.source === 'fallback') {
                        localStorage.removeItem('pf_fx_' + baseCcy.toUpperCase());
                    }
                }
            }
            catch (e) {
                console.warn('LocalStorage FX cache error:', e);
            }
            fetchRates(baseCcy);
        }, [baseCcy, fetchRates]);
        // Clamp baseCcy to allowed list
        useEffect(() => { if (!ALLOWED_CCYS.includes(String(baseCcy).toUpperCase()))
            setBaseCcy('EUR'); }, [baseCcy]);
        // Persist UI state
        useEffect(() => { try {
            localStorage.setItem('pf_filterYears', JSON.stringify(filterYears));
        }
        catch (e) {
            console.warn('LocalStorage filterYears error:', e);
        } }, [filterYears]);
        useEffect(() => { try {
            localStorage.setItem('pf_filterMonths', JSON.stringify(filterMonths));
        }
        catch (e) {
            console.warn('LocalStorage filterMonths error:', e);
        } }, [filterMonths]);
        useEffect(() => { try {
            localStorage.setItem('pf_filterAccount', String(filterAccount === ALL_VALUE ? ALL_VALUE : filterAccount));
        }
        catch (e) {
            console.warn('LocalStorage filterAccount error:', e);
        } }, [filterAccount]);
        useEffect(() => { try {
            localStorage.setItem('pf_filterCategory', String(filterCategory === ALL_VALUE ? ALL_VALUE : filterCategory));
        }
        catch (e) {
            console.warn('LocalStorage filterCategory error:', e);
        } }, [filterCategory]);
        useEffect(() => { try {
            localStorage.setItem('pf_filterSubcategory', String(filterSubcategory === ALL_VALUE ? ALL_VALUE : filterSubcategory));
        }
        catch (e) {
            console.warn('LocalStorage filterSubcategory error:', e);
        } }, [filterSubcategory]);
        useEffect(() => { try {
            localStorage.setItem('pf_filterNote', filterNote);
        }
        catch (e) {
            console.warn('LocalStorage filterNote error:', e);
        } }, [filterNote]);
        useEffect(() => {
            try {
                if (fuelPrices && typeof fuelPrices.diesel === 'number' && typeof fuelPrices.e5 === 'number' && typeof fuelPrices.e10 === 'number') {
                    localStorage.setItem(pfFuelKey(fuelPrices.land), JSON.stringify(fuelPrices));
                }
            }
            catch (e) {
                console.warn('LocalStorage fuelPrices error:', e);
            }
        }, [fuelPrices]);
        // Fetch fuel prices from API или используем сохраненные значения
        const updateFuelPrices = React.useCallback(async (landArg) => {
            const land = landArg || fuelLandRef.current || 'HE';
            const isCurrent = () => fuelLandRef.current === land;
            try {
                // Проверяем, нужно ли обновление (данные старше 1 часа)
                const stored = localStorage.getItem(pfFuelKey(land));
                let needsUpdate = true;
                let storedData = null;
                if (stored) {
                    try {
                        const parsed = JSON.parse(stored);
                        if (parsed && (parsed.isEstimate === true || parsed.source === 'estimate')) {
                            try { localStorage.removeItem(pfFuelKey(land)); } catch (e2) { }
                        }
                        else if (parsed && typeof parsed.diesel === 'number' && typeof parsed.e5 === 'number' && typeof parsed.e10 === 'number') {
                            storedData = { ...parsed, updated: Number(parsed.updated) || null, source: String(parsed.source || 'saved'), isEstimate: parsed.isEstimate !== false, land };
                            // Показываем сохраненные данные сразу
                            if (isCurrent())
                                setFuelPrices(storedData);
                            // Проверяем возраст данных
                            const age = parsed.updated ? (Date.now() - parsed.updated) : Infinity;
                            const maxAge = 60 * 60 * 1000; // 1 час
                            needsUpdate = age > maxAge;
                        }
                    }
                    catch (e) {
                        // Игнорируем ошибки парсинга
                    }
                }
                // Для цієї землі ще немає збережених цін: не показувати ціни іншої землі
                if (!storedData && isCurrent())
                    setFuelPrices({ diesel: null, e5: null, e10: null, updated: null, source: 'none', isEstimate: false, land });
                if (!needsUpdate)
                    return;
                // Всегда пытаемся получить актуальные данные с benzinpreis-blitz.de (сторінка вибраної землі)
                const targetUrl = pfLandFuelUrl(land);
                let html = null;
                // Пробуем несколько CORS прокси с разными форматами
                // В Electron/Tauri можно использовать прямой запрос без прокси
                const isElectron = window.navigator.userAgent.includes('Electron');
                const isTauri = window.__TAURI__ !== undefined;
                let corsProxies = [];
                if (isElectron || isTauri) {
                    // В Electron/Tauri можно попробовать прямой запрос
                    corsProxies.push({ url: '', format: 'direct', isDirect: true });
                }
                // Добавляем публичные прокси
                corsProxies.push({ url: 'https://api.codetabs.com/v1/proxy?quest=', format: 'direct' }, { url: 'https://api.allorigins.win/get?url=', format: 'json' });
                for (const proxy of corsProxies) {
                    let timeoutId = null;
                    try {
                        let proxyUrl;
                        if (proxy.isDirect) {
                            proxyUrl = targetUrl;
                        }
                        else if (proxy.format === 'json') {
                            proxyUrl = proxy.url + encodeURIComponent(targetUrl);
                        }
                        else {
                            proxyUrl = proxy.url + targetUrl;
                        }
                        const controller = new AbortController();
                        timeoutId = setTimeout(() => controller.abort(), 8000);
                        const fetchOptions = {
                            cache: 'no-store',
                            headers: {
                                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                            },
                            signal: controller.signal
                        };
                        // В Electron/Tauri можно использовать mode: 'no-cors' или вообще не указывать mode
                        if (!proxy.isDirect) {
                            fetchOptions.mode = 'cors';
                        }
                        const res = await fetch(proxyUrl, fetchOptions);
                        // Всегда очищаем timeout после fetch, независимо от результата
                        if (timeoutId) {
                            clearTimeout(timeoutId);
                            timeoutId = null;
                        }
                        if (res.ok) {
                            const data = await res.text();
                            // Если прокси возвращает JSON с полем contents
                            if (proxy.format === 'json') {
                                try {
                                    const json = JSON.parse(data);
                                    html = json.contents || json.content || json.data || data;
                                }
                                catch (e) {
                                    html = data;
                                }
                            }
                            else {
                                html = data;
                            }
                            if (html && html.includes('Durchschnitt')) {
                                break; // Успешно получили HTML
                            }
                        }
                    }
                    catch (e) {
                        // Всегда очищаем timeout при ошибке
                        if (timeoutId) {
                            clearTimeout(timeoutId);
                            timeoutId = null;
                        }
                        // Пробуем следующий прокси
                        continue;
                    }
                }
                // Парсим HTML и извлекаем ТОЛЬКО средние цены из строки "Durchschnitt"
                if (html && html.includes('Durchschnitt')) {
                    let diesel = null, e5 = null, e10 = null;
                    // Метод 1: Точный поиск строки таблицы с "Durchschnitt"
                    // Ищем паттерн: <tr>...Durchschnitt...</tr> с тремя <td> содержащими цены
                    // Порядок: Durchschnitt | Diesel | Super E5 | Super E10
                    const tableRowPattern = /<tr[^>]*>[\s\S]{0,500}?Durchschnitt[\s\S]{0,500}?<\/td>\s*<td[^>]*>[\s\S]{0,200}?(\d{1,2}[,.]\d{3})[\s\S]{0,200}?<\/td>\s*<td[^>]*>[\s\S]{0,200}?(\d{1,2}[,.]\d{3})[\s\S]{0,200}?<\/td>\s*<td[^>]*>[\s\S]{0,200}?(\d{1,2}[,.]\d{3})[\s\S]{0,200}?<\/td>/i;
                    const tableRowMatch = html.match(tableRowPattern);
                    if (tableRowMatch && tableRowMatch.length >= 4) {
                        diesel = parseFloat(tableRowMatch[1].replace(',', '.'));
                        e5 = parseFloat(tableRowMatch[2].replace(',', '.'));
                        e10 = parseFloat(tableRowMatch[3].replace(',', '.'));
                    }
                    // Метод 2: Поиск в markdown-подобном формате таблицы
                    // Формат: | Durchschnitt | 1,592 | 1,712 | 1,655 |
                    if ((!diesel || !e5 || !e10) || (diesel === e5 && e5 === e10)) {
                        const markdownPattern = /\|\s*Durchschnitt\s*\|[^|]*\|\s*(\d{1,2}[,.]\d{3})\s*\|[^|]*\|\s*(\d{1,2}[,.]\d{3})\s*\|[^|]*\|\s*(\d{1,2}[,.]\d{3})\s*\|/i;
                        const markdownMatch = html.match(markdownPattern);
                        if (markdownMatch && markdownMatch.length >= 4) {
                            const d = parseFloat(markdownMatch[1].replace(',', '.'));
                            const e = parseFloat(markdownMatch[2].replace(',', '.'));
                            const e10val = parseFloat(markdownMatch[3].replace(',', '.'));
                            if (d !== e && e !== e10val && d !== e10val &&
                                d > 0.5 && d < 3.0 && e > 0.5 && e < 3.0 && e10val > 0.5 && e10val < 3.0) {
                                diesel = d;
                                e5 = e;
                                e10 = e10val;
                            }
                        }
                    }
                    // Метод 3: Точный поиск в фрагменте после "Durchschnitt"
                    // Извлекаем только первые три числа, которые идут сразу после "Durchschnitt" в той же строке
                    if ((!diesel || !e5 || !e10) || (diesel === e5 && e5 === e10)) {
                        const durchschnittIndex = html.indexOf('Durchschnitt');
                        if (durchschnittIndex !== -1) {
                            // Берем небольшой фрагмент после "Durchschnitt" (до 500 символов, чтобы не захватить другие строки)
                            const fragment = html.substring(durchschnittIndex, durchschnittIndex + 500);
                            // Ищем три числа в формате X,XXX или X.XXX, которые идут сразу после "Durchschnitt"
                            // Используем более строгий паттерн, чтобы не захватить числа из других строк
                            const numbers = fragment.match(/(?:Durchschnitt|<\/td>|>)\s*(\d{1,2}[,.]\d{3})\s*(?:<\/td>|<td|>)/gi);
                            if (numbers && numbers.length >= 3) {
                                // Извлекаем числа из совпадений
                                const extractedNumbers = [];
                                for (let i = 0; i < numbers.length && extractedNumbers.length < 3; i++) {
                                    const numMatch = numbers[i].match(/(\d{1,2}[,.]\d{3})/);
                                    if (numMatch) {
                                        extractedNumbers.push(parseFloat(numMatch[1].replace(',', '.')));
                                    }
                                }
                                if (extractedNumbers.length === 3) {
                                    const d = extractedNumbers[0];
                                    const e = extractedNumbers[1];
                                    const e10val = extractedNumbers[2];
                                    if (d !== e && e !== e10val && d !== e10val &&
                                        d > 0.5 && d < 3.0 && e > 0.5 && e < 3.0 && e10val > 0.5 && e10val < 3.0) {
                                        diesel = d;
                                        e5 = e;
                                        e10 = e10val;
                                    }
                                }
                            }
                        }
                    }
                    // Если нашли все три РАЗНЫХ значения и они разумные, обновляем цены
                    if (diesel && e5 && e10 &&
                        diesel !== e5 && e5 !== e10 && diesel !== e10 &&
                        diesel > 0.5 && diesel < 3.0 &&
                        e5 > 0.5 && e5 < 3.0 &&
                        e10 > 0.5 && e10 < 3.0) {
                        const newPrices = { diesel, e5, e10, updated: Date.now(), source: 'benzinpreis-blitz.de', isEstimate: false, land };
                        if (isCurrent())
                            setFuelPrices(newPrices);
                        try {
                            localStorage.setItem(pfFuelKey(land), JSON.stringify(newPrices));
                        }
                        catch (e) { }
                        return;
                    }
                }
                // Keep saved values with their original timestamp; stale data must remain visibly stale.
                if (storedData)
                    return;
                // No current data: show nothing instead of made-up prices.
                if (isCurrent())
                    setFuelPrices({ diesel: null, e5: null, e10: null, updated: null, source: 'none', isEstimate: false, land });
            }
            catch (e) {
                // Тихо игнорируем ошибки
            }
        }, []);
        // Tankerkönig: кеш свіжий 15 хв; новий запит лише при відкритті дашборду, вікна «Автомобіль», поверненні на вкладку або кнопкою ⟳
        const updateTkPrices = React.useCallback(async (force) => {
            const f = pfNormFuel(window.__pfSettings && window.__pfSettings.fuel);
            if (!pfTkKey()) {
                setTkPrices(null);
                setTkError('');
                return;
            }
            const cached = pfTkReadCache(f);
            setTkPrices(cached);
            const age = cached ? Date.now() - Number(cached.updated) : Infinity;
            if (cached && !force && age >= 0 && age < PF_TK_FRESH_MS)
                return;
            try {
                const r = await pfFetchTankerkoenig(f);
                setTkPrices(r);
                setTkError('');
            }
            catch (e) {
                if (e && (e.code === 'rate' || e.code === 'nokey'))
                    return;
                setTkError(String((e && e.message) || e));
            }
        }, []);
        const tkFuelSig = JSON.stringify(pfNormFuel(pfSettings.fuel));
        useEffect(() => { updateTkPrices(false); }, [tkFuelSig, updateTkPrices]);
        // Середні по землі: тепер і при відкритті дашборду, не лише у вікні «Автомобіль»
        useEffect(() => { updateFuelPrices(pfMainLand); }, []);
        useEffect(() => {
            const onVis = () => {
                if (document.visibilityState !== 'visible')
                    return;
                updateTkPrices(false);
                updateFuelPrices(fuelLandRef.current);
            };
            document.addEventListener('visibilitychange', onVis);
            return () => document.removeEventListener('visibilitychange', onVis);
        }, [updateTkPrices, updateFuelPrices]);
        useEffect(() => {
            if (!showCar)
                return;
            updateFuelPrices(fuelLand);
            updateTkPrices(false);
            const interval = setInterval(() => {
                if (document.visibilityState !== 'hidden') {
                    updateFuelPrices(fuelLand);
                    updateTkPrices(false);
                }
            }, 60 * 60 * 1000);
            return () => clearInterval(interval);
        }, [showCar, updateFuelPrices, updateTkPrices, fuelLand]);
        // Экспортируем функцию обновления для ручного вызова из консоли
        useEffect(() => {
            try {
                window.__updateFuelPrices = () => {
                    updateFuelPrices();
                };
                window.__setFuelPrices = (diesel, e5, e10) => {
                    const newPrices = {
                        diesel: Number(diesel),
                        e5: Number(e5),
                        e10: Number(e10),
                        updated: Date.now(),
                        source: 'manual',
                        isEstimate: false,
                        land: fuelLandRef.current
                    };
                    setFuelPrices(newPrices);
                };
            }
            catch (e) { }
        }, [updateFuelPrices, fuelPrices]);
        useEffect(() => { try {
            localStorage.setItem('pf_incomeTarget', String(incomeTarget));
        }
        catch (e) {
            console.warn('LocalStorage incomeTarget error:', e);
        } }, [incomeTarget]);
        useEffect(() => { try {
            localStorage.setItem('pf_expenseTarget', String(expenseTarget));
        }
        catch (e) {
            console.warn('LocalStorage expenseTarget error:', e);
        } }, [expenseTarget]);
        useEffect(() => { try {
            localStorage.setItem('pf_baseCcy', baseCcy);
        }
        catch (e) {
            console.warn('LocalStorage baseCcy error:', e);
        } }, [baseCcy]);
        useEffect(() => { try {
            localStorage.setItem('pf_kpi_show_savings_rate', showSavingsRateKpi ? 'true' : 'false');
        }
        catch (e) { } }, [showSavingsRateKpi]);
        // Конвертація без прихованих fallback-курсів. Якщо потрібного курсу немає,
        // повертаємо NaN: відповідний показник не повинен маскуватися під 0 або під суму в іншій валюті.
        const amountInBase = React.useCallback((r) => {
            const baseUp = String(baseCcy || 'EUR').toUpperCase();
            const e = toNum(r.eurCol ?? r.amountEur);
            if (Number.isFinite(e)) {
                if (baseUp === 'EUR')
                    return e;
                const converted = convertFx(e, 'EUR', baseUp, fx);
                if (Number.isFinite(converted))
                    return converted;
                return NaN;
            }
            const raw = toNum(r.amountRaw);
            const rawCcy = String(r.currency || '').toUpperCase();
            if (Number.isFinite(raw) && rawCcy === baseUp)
                return raw;
            if (Number.isFinite(raw) && rawCcy) {
                const converted = convertFx(raw, rawCcy, baseUp, fx);
                if (Number.isFinite(converted))
                    return converted;
            }
            return NaN;
        }, [baseCcy, fx]);
        const refreshAllFx = React.useCallback(async () => {
            await Promise.allSettled([
                fetchRates(baseCcy),
                refreshUsdEur(),
                refreshMonoEurUah(true)
            ]);
        }, [baseCcy, fetchRates, refreshUsdEur, refreshMonoEurUah]);
        const fxHealth = React.useMemo(() => {
            const now = Date.now();
            const hasRows = Array.isArray(rows) && rows.length > 0;
            const needsUsd = hasRows && rows.some(r => {
                const a = String(r.account || '').trim().toLowerCase();
                const c = String(r.currency || '').toUpperCase();
                return c === 'USD' || a === 'dollar' || a === 'binance';
            });
            const needsUah = hasRows && rows.some(r => {
                const a = String(r.account || '').trim().toLowerCase();
                const c = String(r.currency || '').toUpperCase();
                return c === 'UAH' || a === 'депозит' || isMonobankName(a);
            });
            const checks = [];
            if (String(baseCcy).toUpperCase() !== 'EUR') {
                const rate = convertFx(1, 'EUR', baseCcy, fx);
                const ok = Number.isFinite(rate);
                checks.push({ key: `EUR→${String(baseCcy).toUpperCase()}`, ok, ts: Number(fx.updated) || null, rate: ok ? rate : null, rateText: ok ? `1 EUR = ${Number(rate).toLocaleString(locale, { maximumFractionDigits: 6 })} ${String(baseCcy).toUpperCase()}` : '' });
            }
            if (needsUsd) {
                const rate = convertUsdToEur(1, usdToEurFresh, fx);
                const ok = Number.isFinite(rate);
                const ts = Number(usdToEurUpdated) || (ok ? Number(fx.updated) || null : null);
                checks.push({ key: 'USD→EUR', ok, ts, rate: ok ? rate : null, rateText: ok ? `1 USD = ${Number(rate).toLocaleString(locale, { maximumFractionDigits: 6 })} EUR` : '' });
            }
            if (needsUah) {
                const direct = Number(eurUahSellFresh);
                const general = convertFx(1, 'UAH', 'EUR', fx);
                const usingDirect = Number.isFinite(direct) && direct > 0;
                const ok = usingDirect || Number.isFinite(general);
                const rate = usingDirect ? (1 / direct) : (Number.isFinite(general) ? general : null);
                const ts = usingDirect ? (Number(eurUahUpdated) || null) : (ok ? Number(fx.updated) || null : null);
                checks.push({ key: 'UAH→EUR', ok, ts, rate, rateText: ok ? `1 UAH = ${Number(rate).toLocaleString(locale, { maximumFractionDigits: 6 })} EUR` : '' });
            }
            if (!checks.length)
                checks.push({ key: 'FX', ok: true, ts: Number(fx.updated) || null, optional: true });
            const missing = checks.filter(x => !x.ok);
            const stale = checks.filter(x => x.ok && !x.optional && (!x.ts || now - x.ts > FX_STALE_MS));
            const state = missing.length ? 'unavailable' : (stale.length ? 'stale' : 'ok');
            const labels = {
                uk: { ok: 'актуально', stale: 'застаріло', unavailable: 'курс недоступний', updated: 'Оновлено', source: 'Джерело' },
                de: { ok: 'aktuell', stale: 'veraltet', unavailable: 'Kurs fehlt', updated: 'Aktualisiert', source: 'Quelle' },
                en: { ok: 'current', stale: 'stale', unavailable: 'rate unavailable', updated: 'Updated', source: 'Source' },
                pl: { ok: 'aktualny', stale: 'nieaktualny', unavailable: 'kurs niedostępny', updated: 'Zaktualizowano', source: 'Źródło' },
                es: { ok: 'actual', stale: 'desactualizado', unavailable: 'tipo no disponible', updated: 'Actualizado', source: 'Fuente' },
                fr: { ok: 'à jour', stale: 'périmé', unavailable: 'taux indisponible', updated: 'Mis à jour', source: 'Source' },
                it: { ok: 'aggiornato', stale: 'non aggiornato', unavailable: 'cambio non disponibile', updated: 'Aggiornato', source: 'Fonte' }
            };
            const L = labels[lang] || labels.en;
            const detailParts = checks.filter(x => !x.optional).map(x => {
                const when = x.ts ? new Date(x.ts).toLocaleString(locale) : '—';
                return `${x.key}: ${x.ok ? (x.ts && now - x.ts <= FX_STALE_MS ? L.ok : L.stale) : L.unavailable}${x.rateText ? ` · ${x.rateText}` : ''} · ${L.updated}: ${when}`;
            });
            if (fx.source)
                detailParts.push(`${L.source}: ${fx.source}`);
            return { state, label: L[state], detail: detailParts.join('\n'), missing: missing.map(x => x.key), stale: stale.map(x => x.key) };
        }, [rows, baseCcy, fx, usdToEurFresh, usdToEurUpdated, eurUahSellFresh, eurUahUpdated, lang, locale]);
        const resetAllFilters = React.useCallback(() => {
            setFilterYears([]);
            setFilterMonths([]);
            setFilterAccount(ALL_VALUE);
            setFilterCategory(ALL_VALUE);
            setFilterSubcategory(ALL_VALUE);
            setFilterNote('');
            setFilterNoteInput('');
        }, []);
        const onFile = async (file) => {
            let persistenceStarted = false;
            const copy = ({
                uk: { accepted: 'Валідних рядків', rejected: 'Відхилено рядків', sheets: 'Аркуші', mismatches: 'Розбіжностей Amount / дубль Accounts', fx: 'Рядків без готової EUR-суми (буде використано валютний курс)', skipped: 'Пропущено аркушів без потрібної схеми', ask: 'Замінити поточний набір даних? Перед заміною буде створено резервну копію.', cancelled: 'Імпорт скасовано. Попередні дані не змінено.', failed: 'Імпорт не виконано. Попередні дані не змінено:', undoAsk: 'Відновити набір даних, що був до останнього імпорту?', undoDone: 'Попередній набір даних відновлено.' },
                de: { accepted: 'Gültige Zeilen', rejected: 'Abgelehnte Zeilen', sheets: 'Blätter', mismatches: 'Abweichungen Amount / doppeltes Accounts', fx: 'Zeilen ohne fertigen EUR-Betrag (Wechselkurs wird verwendet)', skipped: 'Blätter ohne passendes Schema übersprungen', ask: 'Aktuellen Datensatz ersetzen? Zuvor wird eine Sicherung erstellt.', cancelled: 'Import abgebrochen. Vorherige Daten wurden nicht geändert.', failed: 'Import fehlgeschlagen. Vorherige Daten wurden nicht geändert:', undoAsk: 'Den Datensatz vor dem letzten Import wiederherstellen?', undoDone: 'Der vorherige Datensatz wurde wiederhergestellt.' },
                en: { accepted: 'Valid rows', rejected: 'Rejected rows', sheets: 'Sheets', mismatches: 'Amount / duplicate Accounts mismatches', fx: 'Rows without a ready EUR amount (FX will be used)', skipped: 'Sheets skipped for incompatible schema', ask: 'Replace the current dataset? A backup will be created first.', cancelled: 'Import cancelled. Previous data was not changed.', failed: 'Import failed. Previous data was not changed:', undoAsk: 'Restore the dataset from before the last import?', undoDone: 'The previous dataset was restored.' },
                pl: { accepted: 'Poprawne wiersze', rejected: 'Odrzucone wiersze', sheets: 'Arkusze', mismatches: 'Niezgodności kwoty / zduplikowanej kolumny Accounts', fx: 'Wiersze bez gotowej kwoty w EUR (zostanie użyty kurs)', skipped: 'Pominięte arkusze z niezgodnym schematem', ask: 'Zastąpić bieżące dane? Najpierw zostanie utworzona kopia zapasowa.', cancelled: 'Import anulowany. Poprzednie dane nie zostały zmienione.', failed: 'Import nie powiódł się. Poprzednie dane nie zostały zmienione:', undoAsk: 'Przywrócić dane sprzed ostatniego importu?', undoDone: 'Przywrócono poprzednie dane.' },
                es: { accepted: 'Filas válidas', rejected: 'Filas rechazadas', sheets: 'Hojas', mismatches: 'Discrepancias de importe / columna Accounts duplicada', fx: 'Filas sin importe en EUR (se usará el tipo de cambio)', skipped: 'Hojas omitidas por esquema incompatible', ask: '¿Reemplazar los datos actuales? Primero se creará una copia de seguridad.', cancelled: 'Importación cancelada. Los datos anteriores no se modificaron.', failed: 'La importación falló. Los datos anteriores no se modificaron:', undoAsk: '¿Restaurar los datos anteriores a la última importación?', undoDone: 'Se restauraron los datos anteriores.' },
                fr: { accepted: 'Lignes valides', rejected: 'Lignes rejetées', sheets: 'Feuilles', mismatches: 'Écarts montant / colonne Accounts dupliquée', fx: 'Lignes sans montant en EUR (le taux de change sera utilisé)', skipped: 'Feuilles ignorées pour schéma incompatible', ask: 'Remplacer les données actuelles ? Une sauvegarde sera créée d’abord.', cancelled: 'Import annulé. Les données précédentes n’ont pas été modifiées.', failed: 'L’import a échoué. Les données précédentes n’ont pas été modifiées :', undoAsk: 'Restaurer les données d’avant le dernier import ?', undoDone: 'Les données précédentes ont été restaurées.' },
                it: { accepted: 'Righe valide', rejected: 'Righe rifiutate', sheets: 'Fogli', mismatches: 'Discrepanze importo / colonna Accounts duplicata', fx: 'Righe senza importo in EUR (verrà usato il cambio)', skipped: 'Fogli saltati per schema incompatibile', ask: 'Sostituire i dati attuali? Prima verrà creato un backup.', cancelled: 'Importazione annullata. I dati precedenti non sono stati modificati.', failed: 'Importazione non riuscita. I dati precedenti non sono stati modificati:', undoAsk: 'Ripristinare i dati precedenti all’ultima importazione?', undoDone: 'I dati precedenti sono stati ripristinati.' }
            })[lang] || null;
            try {
                const report = await parseTransactionWorkbook(file);
                const summary = [
                    `${copy.accepted}: ${report.rows.length}`,
                    `${copy.rejected}: ${report.rejectedRows}`,
                    `${copy.sheets}: ${report.sheetNames.join(', ')}`,
                    `${copy.mismatches}: ${report.duplicateAmountMismatches}`,
                    `${copy.fx}: ${report.nonEurWithoutEur}`,
                    `${copy.skipped}: ${report.skippedSheets.length}`,
                    '', copy.ask
                ].join('\n');
                if (!window.confirm(summary)) {
                    setError('');
                    return;
                }
                txImportStartedRef.current = true;
                const mapped = report.rows;
                const last = mapped.reduce((acc, r) => (!acc || (r.date && r.date > acc) ? r.date : acc), null);
                const importedAt = Date.now();
                const compactReport = {
                    sheetNames: report.sheetNames,
                    skippedSheets: report.skippedSheets.map(x => x.name),
                    totalRows: report.totalRows,
                    acceptedRows: mapped.length,
                    rejectedRows: report.rejectedRows,
                    rejectedReasons: report.rejectedReasons,
                    unknownTypes: report.unknownTypes,
                    duplicateAmountMismatches: report.duplicateAmountMismatches,
                    nonEurWithoutEur: report.nonEurWithoutEur,
                };
                persistenceStarted = true;
                setTxStorageState('saving');
                // Persist and back up first. UI state changes only after the atomic write succeeds.
                const saved = await replacePersistentTransactionDataset(mapped, {
                    sourceName: file?.name || '', importedAt, lastTxDate: last, importReport: compactReport,
                });
                setRows(mapped);
                setLastTxDate(last ? new Date(last) : null);
                resetAllFilters();
                setTxStorageMeta({
                    rowCount: mapped.length,
                    sourceName: saved.sourceName || '',
                    importedAt: Number(saved.importedAt) || importedAt,
                    importReport: compactReport,
                });
                setCanUndoImport(!!saved.hadPrevious);
                setTxStorageState('ready');
                setError('');
            }
            catch (err) {
                console.error('File processing error:', err);
                if (persistenceStarted)
                    setTxStorageState('unavailable');
                setError(`${copy?.failed || 'Import failed:'} ${String(err?.message || err)}`);
            }
        };
        const undoLastImport = async () => {
            const copy = ({
                uk: { ask: 'Відновити набір даних, що був до останнього імпорту?', done: 'Попередній набір даних відновлено.', failed: 'Не вдалося відновити резервну копію:' },
                de: { ask: 'Den Datensatz vor dem letzten Import wiederherstellen?', done: 'Der vorherige Datensatz wurde wiederhergestellt.', failed: 'Sicherung konnte nicht wiederhergestellt werden:' },
                en: { ask: 'Restore the dataset from before the last import?', done: 'The previous dataset was restored.', failed: 'Could not restore the backup:' },
                pl: { ask: 'Przywrócić dane sprzed ostatniego importu?', done: 'Przywrócono poprzednie dane.', failed: 'Nie udało się przywrócić kopii zapasowej:' },
                es: { ask: '¿Restaurar los datos anteriores a la última importación?', done: 'Se restauraron los datos anteriores.', failed: 'No se pudo restaurar la copia de seguridad:' },
                fr: { ask: 'Restaurer les données d’avant le dernier import ?', done: 'Les données précédentes ont été restaurées.', failed: 'Impossible de restaurer la sauvegarde :' },
                it: { ask: 'Ripristinare i dati precedenti all’ultima importazione?', done: 'I dati precedenti sono stati ripristinati.', failed: 'Impossibile ripristinare il backup:' }
            })[lang];
            if (!canUndoImport || !window.confirm(copy.ask))
                return;
            try {
                setTxStorageState('saving');
                const restored = await restorePersistentTransactionBackup();
                const restoredRows = Array.isArray(restored.rows) ? restored.rows : [];
                const last = restored.lastTxDate || restoredRows.reduce((acc, r) => (!acc || (r.date && r.date > acc) ? r.date : acc), null);
                setRows(restoredRows);
                setLastTxDate(last ? new Date(last) : null);
                resetAllFilters();
                setTxStorageMeta({ rowCount: restoredRows.length, sourceName: restored.sourceName || '', importedAt: Number(restored.importedAt) || null, importReport: restored.importReport || null });
                setCanUndoImport(false);
                setTxStorageState('ready');
                setError(copy.done);
            }
            catch (err) {
                setTxStorageState('unavailable');
                setError(`${copy.failed} ${String(err?.message || err)}`);
            }
        };
        // ---- PFinance (read only): records from the PFinance app's account ----
        const [showCloud, setShowCloud] = useState(false);
        const [cloudOn, setCloudOn] = useState(() => !!(window.PFinanceCloud && window.PFinanceCloud.session()));
        const [cloudLoadedAt, setCloudLoadedAt] = useState(() => { try {
            return Number(localStorage.getItem('pf_cloud_loadedAt')) || null;
        }
        catch (e) {
            return null;
        } });
        const [cloudRecords, setCloudRecords] = useState(null);
        const cloudAutoRef = React.useRef(false);
        /** Loads PFinance's records and installs them like an Excel import (the previous set is kept as backup).
         *  Without [force] it skips when nothing changed since the last load. */
        const loadFromCloud = React.useCallback(async (force) => {
            const cloud = window.PFinanceCloud;
            const items = await cloud.fetchItems();
            const res = cloud.toRows(items, mapExcelRow);
            setCloudRecords(res.records);
            const plan = cloud.toPlan(items);
            setCloudPlan(plan);
            try { localStorage.setItem('pf_cloud_plan', JSON.stringify(plan)); } catch (e) { }
            const now = Date.now();
            if (!force && res.signature === cloud.lastSignature()) {
                setCloudLoadedAt(now);
                try { localStorage.setItem('pf_cloud_loadedAt', String(now)); } catch (e) { }
                return { skipped: true, records: res.records };
            }
            const mapped = res.rows;
            const last = mapped.reduce((acc, r) => (!acc || (r.date && r.date > acc) ? r.date : acc), null);
            const report = { source: 'PFinance', acceptedRows: mapped.length, records: res.records };
            txImportStartedRef.current = true;
            setTxStorageState('saving');
            try {
                const saved = await replacePersistentTransactionDataset(mapped, { sourceName: 'PFinance', importedAt: now, lastTxDate: last, importReport: report });
                setRows(mapped);
                setLastTxDate(last ? new Date(last) : null);
                if (force)
                    resetAllFilters();
                setTxStorageMeta({ rowCount: mapped.length, sourceName: 'PFinance', importedAt: now, importReport: report });
                setCanUndoImport(!!saved.hadPrevious);
                setTxStorageState('ready');
            }
            catch (err) {
                setTxStorageState('unavailable');
                throw err;
            }
            cloud.setSignature(res.signature);
            setCloudLoadedAt(now);
            try { localStorage.setItem('pf_cloud_loadedAt', String(now)); } catch (e) { }
            setCloudOn(true);
            return { skipped: false, records: res.records };
        }, [resetAllFilters]);
        // Public build: the first visit without data asks to connect PFinance
        const cloudAskRef = React.useRef(false);
        useEffect(() => {
            if (!PF_PUBLIC || cloudAskRef.current || txStorageState !== 'ready' || !window.PFinanceCloud || window.PFinanceCloud.session() || (rows && rows.length))
                return;
            cloudAskRef.current = true;
            setShowCloud(true);
        }, [txStorageState, rows]);
        // Connected: keep in step with PFinance while the dashboard is open (every 3 min and when the window comes back).
        useEffect(() => {
            if (!cloudOn || txStorageState !== 'ready')
                return;
            let last = Date.now();
            const tick = (always) => {
                if (document.hidden || (!always && Date.now() - last < 10000))
                    return;
                last = Date.now();
                loadFromCloud(false).catch(err => {
                    console.warn('PFinance refresh failed:', err);
                    if (!window.PFinanceCloud.session()) {
                        setCloudOn(false);
                        setCloudPlan(null);
                    }
                });
            };
            const id = setInterval(() => tick(true), 180000);
            const onFocus = () => tick(false);
            window.addEventListener('focus', onFocus);
            document.addEventListener('visibilitychange', onFocus);
            return () => { clearInterval(id); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
        }, [cloudOn, txStorageState, loadFromCloud]);
        // Connected: refresh from PFinance once the saved data has been restored.
        useEffect(() => {
            if (txStorageState !== 'ready' || cloudAutoRef.current || !window.PFinanceCloud || !window.PFinanceCloud.session())
                return;
            cloudAutoRef.current = true;
            loadFromCloud(false).catch(err => {
                console.warn('PFinance refresh failed:', err);
                setCloudOn(!!window.PFinanceCloud.session());
                if (!window.PFinanceCloud.session())
                    setCloudPlan(null);
                setError(`PFinance: ${window.PFinanceCloud.message(err, lang)}`);
            });
        }, [txStorageState, loadFromCloud, lang]);
        // Оптимизация: один проход по массиву вместо пяти для извлечения уникальных значений
        const uniqueValues = useMemo(() => {
            const sets = {
                years: new Set(),
                months: new Set(),
                accounts: new Set(),
                categories: new Set(),
                subcategories: new Set()
            };
            for (const r of rows) {
                if (r.yk)
                    sets.years.add(r.yk);
                const monthKey = r.mk?.slice(5, 7);
                if (monthKey)
                    sets.months.add(monthKey);
                if (r.account)
                    sets.accounts.add(r.account);
                if (r.category)
                    sets.categories.add(r.category);
                if (r.subcategory)
                    sets.subcategories.add(r.subcategory);
            }
            return {
                years: Array.from(sets.years).sort(),
                months: Array.from(sets.months).sort(),
                accounts: Array.from(sets.accounts).sort(),
                categories: Array.from(sets.categories).sort(),
                subcategories: Array.from(sets.subcategories).sort()
            };
        }, [rows]);
        const years = uniqueValues.years;
        const months = uniqueValues.months;
        const accounts = uniqueValues.accounts;
        const categories = uniqueValues.categories;
        const subcategories = uniqueValues.subcategories;
        const monthNames = useMemo(() => {
            try {
                const fmtMonth = new Intl.DateTimeFormat(locale, { month: 'short' });
                return Array.from({ length: 12 }, (_, i) => fmtMonth.format(new Date(2020, i, 1)));
            }
            catch (_) {
                return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            }
        }, [locale]);
        const monthsList = PF_MONTHS_LIST;
        // Проміжок даних: від місяця першої до місяця останньої транзакції (YYYY-MM).
        const dataMonthRange = useMemo(() => {
            let min = null, max = null;
            for (const r of rows) {
                const mk = r.mkRaw || r.mk;
                if (!mk || !/^\d{4}-\d{2}$/.test(mk))
                    continue;
                if (min == null || mk < min)
                    min = mk;
                if (max == null || mk > max)
                    max = mk;
            }
            return min ? { min, max } : null;
        }, [rows]);
        // Оптимизация: единая функция фильтрации вместо дублирования логики
        const createFilterFn = React.useCallback((options = {}) => {
            return (r) => {
                if (!r.date)
                    return false;
                if (filterYears.length > 0 && !filterYears.includes(r.yk))
                    return false;
                if (filterMonths.length > 0 && !filterMonths.includes(r.mk?.slice(5, 7)))
                    return false;
                if (!options.skipAccount && filterAccount !== ALL_VALUE && r.account !== filterAccount)
                    return false;
                if (!options.skipCatSubcat && filterCategory !== ALL_VALUE && r.category !== filterCategory)
                    return false;
                if (!options.skipCatSubcat && filterSubcategory !== ALL_VALUE) {
                    const rSub = String(r.subcategory || '').trim();
                    if (filterSubcategory === '—') {
                        if (rSub !== '' && rSub !== '—')
                            return false;
                    }
                    else if (rSub !== filterSubcategory)
                        return false;
                }
                if (!options.skipNote && String(filterNote || "").trim() && !String(r.note || "").toLowerCase().includes(String(filterNote).toLowerCase()))
                    return false;
                return true;
            };
        }, [filterYears, filterMonths, filterAccount, filterCategory, filterSubcategory, filterNote]);
        const filtered = useMemo(() => rows.filter(createFilterFn()), [rows, createFilterFn]);
        const filteredNoNote = useMemo(() => rows.filter(createFilterFn({ skipNote: true })), [rows, createFilterFn]);
        const filteredNoCatSubcat = useMemo(() => rows.filter(createFilterFn({ skipCatSubcat: true })), [rows, createFilterFn]);
        // Спеціально для банківських карток: ігноруємо фільтр Account,
        // щоб показники за рахунком не обнулялись при виборі іншого рахунку
        const filteredForCards = useMemo(() => rows.filter(createFilterFn({ skipAccount: true })), [rows, createFilterFn]);
        // Brush selection helper for range selecting chips
        function useBrushRange(items, apply) {
            const [isDown, setIsDown] = useState(false);
            const startIdxRef = React.useRef(-1);
            const [preview, setPreview] = useState([]);
            const cancelClickRef = React.useRef(false);
            const start = (idx) => { setIsDown(true); startIdxRef.current = idx; setPreview([items[idx]]); cancelClickRef.current = false; };
            const enter = (idx) => { if (!isDown)
                return; const s = startIdxRef.current; const a = Math.min(s, idx); const b = Math.max(s, idx); setPreview(items.slice(a, b + 1)); if (Math.abs(idx - s) >= 1)
                cancelClickRef.current = true; };
            const up = () => { if (!isDown)
                return; setIsDown(false); const sel = preview.slice(); setPreview([]); startIdxRef.current = -1; if (sel.length > 0)
                apply(sel); };
            const cancelClick = () => cancelClickRef.current;
            useEffect(() => { const onWinUp = () => up(); if (isDown) {
                window.addEventListener('mouseup', onWinUp);
            } return () => window.removeEventListener('mouseup', onWinUp); }, [isDown, preview]);
            return { preview, isDown, start, enter, up, cancelClick };
        }
        const brushYears = useBrushRange(years, (sel) => {
            if (sel.length > 1) {
                setFilterYears(sel);
            }
            else {
                const y = sel[0];
                setFilterYears(y != null ? [y] : []);
            }
        });
        const brushMonths = useBrushRange(monthsList, (sel) => {
            if (sel.length > 1) {
                setFilterMonths(sel);
            }
            else {
                const m = sel[0];
                setFilterMonths(m != null ? [m] : []);
            }
        });
        const noteSuggestions = useMemo(() => {
            const q = String(filterNote || '').trim().toLowerCase();
            let list = Array.from(new Set((filteredNoNote || []).map(r => r.note).filter(Boolean)));
            if (q) {
                list = list.filter(n => String(n).toLowerCase().includes(q));
                list.sort((a, b) => a.toLowerCase().indexOf(q) - b.toLowerCase().indexOf(q) || String(a).localeCompare(String(b)));
            }
            return list.slice(0, 8);
        }, [filteredNoNote, filterNote]);
        const moneyRows = useMemo(() => filtered.filter(r => isIncome(r) || isExpense(r)), [filtered]);
        // Оптимизация: используем мемоизированную функцию конвертации
        const moneyFX = useMemo(() => moneyRows.map(r => { const v = amountInBase(r); return { ...r, amountEur: v }; }), [moneyRows, amountInBase]);
        // Дані для карток, де не застосовується фільтр Account
        const cardRows = useMemo(() => filteredForCards.filter(r => (isIncome(r) || isExpense(r) || isTransfer(r)) && !hasBalance(r)), [filteredForCards]);
        const cardFX = useMemo(() => cardRows.map(r => ({ ...r, amountEur: amountInBase(r) })), [cardRows, amountInBase]);
        // завжди-актуальні баланси, не залежать від фільтрів
        // Назви рахунків з даних (для «Налаштування → Картки й рахунки»), від найчастішого
        const pfAccountNames = React.useMemo(() => {
            const cnt = new Map();
            for (const r of rows) {
                const a = String(r.account || '').trim();
                if (!a || a === '—')
                    continue;
                cnt.set(a, (cnt.get(a) || 0) + 1);
            }
            return [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
        }, [rows]);
        const staticBalances = React.useMemo(() => {
            // Рядки "Balance" не враховуються (рішення власника): залишок картки = сума рухів,
            // так само як у панелі «Активи».
            return computeNetByAccount(rows, amountInBase); // Map(account -> balance in base currency)
        }, [rows, baseCcy, fx]);
        const incomes = useMemo(() => moneyFX.filter(isIncome), [moneyFX]);
        const expenses = useMemo(() => moneyFX.filter(isExpense), [moneyFX]);
        const topExpenseRows = useMemo(() => {
            const list = (expenses || []).filter(r => (Number(r.amountEur) || 0) > 0);
            list.sort((a, b) => (Number(b.amountEur) || 0) - (Number(a.amountEur) || 0));
            return list.slice(0, 10);
        }, [expenses]);
        const expenseAnomalies = useMemo(() => {
            const byCat = new Map();
            for (const r of expenses || []) {
                const amt = Number(r.amountEur) || 0;
                if (amt <= 0)
                    continue;
                const cat = String(r.category || '').trim() || '—';
                if (!byCat.has(cat))
                    byCat.set(cat, []);
                byCat.get(cat).push(r);
            }
            const candidates = [];
            for (const [, list] of byCat) {
                if (list.length < 3)
                    continue;
                const mean = list.reduce((s, row) => s + (Number(row.amountEur) || 0), 0) / list.length;
                if (!(mean > 0))
                    continue;
                for (const row of list) {
                    const a = Number(row.amountEur) || 0;
                    if (a >= mean * 3)
                        candidates.push({ r: row, ratio: a / mean, catMean: mean });
                }
            }
            candidates.sort((x, y) => y.ratio - x.ratio || (Number(y.r.amountEur) || 0) - (Number(x.r.amountEur) || 0));
            const out = [];
            const seen = new Set();
            for (const c of candidates) {
                const r = c.r;
                const key = `${r.date?.getTime?.() || 0}|${r.amountEur}|${String(r.category)}|${String(r.subcategory)}|${String(r.note)}`;
                if (seen.has(key))
                    continue;
                seen.add(key);
                out.push(c);
                if (out.length >= 10)
                    break;
            }
            return out;
        }, [expenses]);
        const recurringExpenseInsights = useMemo(() => {
            const list = (expenses || []).filter(r => (Number(r.amountEur) || 0) > 0);
            const byFp = new Map();
            for (const r of list) {
                const cat = String(r.category || '').trim() || '—';
                const sub = String(r.subcategory || '').trim() || '—';
                const cents = Math.round((Number(r.amountEur) || 0) * 100);
                const fp = `${cat}\u0001${sub}\u0001${cents}`;
                if (!byFp.has(fp))
                    byFp.set(fp, { cat, sub, cents, rows: [], months: new Set() });
                const o = byFp.get(fp);
                o.rows.push(r);
                if (r.mk)
                    o.months.add(String(r.mk));
            }
            const groups = [];
            for (const [, o] of byFp) {
                if (o.months.size < 2)
                    continue;
                const total = o.rows.reduce((s, row) => s + (Number(row.amountEur) || 0), 0);
                groups.push({
                    cat: o.cat,
                    sub: o.sub,
                    typicalAmount: o.cents / 100,
                    monthCount: o.months.size,
                    txCount: o.rows.length,
                    total,
                    avgPerActiveMonth: total / o.months.size
                });
            }
            groups.sort((a, b) => b.total - a.total);
            const recurringTotal = groups.reduce((s, g) => s + g.total, 0);
            const expenseTot = list.reduce((s, r) => s + (Number(r.amountEur) || 0), 0);
            const variableApprox = Math.max(0, expenseTot - recurringTotal);
            const sharePct = expenseTot > 0 ? (recurringTotal / expenseTot) * 100 : 0;
            return { groups, recurringTotal, variableApprox, sharePct, expenseTot };
        }, [expenses]);
        const incomeTotal = useMemo(() => sum(incomes.map(r => r.amountEur)), [incomes]);
        const expenseTotal = useMemo(() => sum(expenses.map(r => r.amountEur)), [expenses]);
        // Cash share: account «Готівка» (author's setup); in the public build PFinance accounts of the cash kind
        const cashExpenseTotal = useMemo(() => sum(expenses.filter(r => PF_PUBLIC ? pfCloudAccounts().some(a => a.kind === 'cash' && a.name === String(r.account || '').trim()) : String(r.account || '').trim().toLowerCase() === 'готівка').map(r => r.amountEur)), [expenses, cloudPlan]);
        const cardCashWithdrawalTotal = useMemo(() => {
            let s = 0;
            for (const r of filtered) {
                if (!r.date)
                    continue;
                if (!isTransferOut(r))
                    continue;
                if (!isBankCardSourceAccount(r.account))
                    continue;
                const destKey = inferTransferOutDestinationAvailIncKey(r);
                if (destKey == null)
                    continue;
                if (TRANSFER_DEST_BANK_CARD_KEYS.has(destKey))
                    continue;
                if (!assetsAvailInc[destKey])
                    continue;
                s += Number(amountInBase(r)) || 0;
            }
            return s;
        }, [filtered, assetsAvailInc, amountInBase]);
        const cashExpensePct = useMemo(() => (expenseTotal > 0 ? (cashExpenseTotal / expenseTotal) * 100 : 0), [cashExpenseTotal, expenseTotal]);
        const net = useMemo(() => incomeTotal - expenseTotal, [incomeTotal, expenseTotal]);
        const savingsTotal = useMemo(() => {
            // Savings = all transfers to account "Euro" minus all transfers from account "Euro"
            const isEuro = (r) => pfIsSavingsRow(r);
            const plus = sum((filtered || []).filter(r => isEuro(r) && isTransferIn(r)).map(r => amountInBase(r)));
            const minus = sum((filtered || []).filter(r => isEuro(r) && isTransferOut(r)).map(r => amountInBase(r)));
            return plus - minus;
        }, [filtered, baseCcy, fx]);
        const groups = useMemo(() => {
            const groupByFn = (list, keySel) => { const map = new Map(); for (const r of list) {
                const k = keySel(r);
                if (!k)
                    continue;
                const agg = map.get(k) || { key: k, income: 0, expense: 0 };
                const value = Number(r.amountEur);
                if (!Number.isFinite(value))
                    continue;
                if (isIncome(r))
                    agg.income += value;
                if (isExpense(r))
                    agg.expense += value;
                map.set(k, agg);
            } return Array.from(map.values()); };
            if (groupByPeriod === 'year') {
                const g = groupByFn(moneyFX, x => x.yk);
                return g.sort((a, b) => a.key.localeCompare(b.key));
            }
            const g = groupByFn(moneyFX, x => x.mk);
            return g.sort((a, b) => a.key.localeCompare(b.key));
        }, [moneyFX, groupByPeriod]);
        const monthly = useMemo(() => monthlyStats(moneyFX), [moneyFX]);
        // Public build: instead of the author's two salaries and benefits, the three largest income categories
        const pubIncomeCats = useMemo(() => {
            if (!PF_PUBLIC)
                return [];
            const tot = new Map();
            for (const r of moneyFX || []) {
                if (!isIncome(r))
                    continue;
                const c = String(r.category || '').trim() || '—';
                tot.set(c, (tot.get(c) || 0) + (Number(r.amountEur) || 0));
            }
            return [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
        }, [moneyFX]);
        const monthlySalary = useMemo(() => {
            if (!PF_PUBLIC)
                return monthlySalaryStats(moneyFX);
            const keys = ['salaryA', 'salaryL', 'socialBenefits'];
            const g = new Map();
            for (const r of moneyFX || []) {
                if (!r.mk)
                    continue;
                const m = g.get(r.mk) || { mk: r.mk, salaryA: 0, salaryL: 0, socialBenefits: 0 };
                const i = isIncome(r) ? pubIncomeCats.indexOf(String(r.category || '').trim() || '—') : -1;
                if (i >= 0)
                    m[keys[i]] += Number(r.amountEur) || 0;
                g.set(r.mk, m);
            }
            return [...g.values()].sort((a, b) => a.mk.localeCompare(b.mk));
        }, [moneyFX, pubIncomeCats]);
        // Місяці для середніх «за місяць»: усі завершені місяці проміжку даних (з урахуванням фільтра
        // року/місяця), незалежно від того, чи були в них транзакції після фільтрів категорії/рахунку.
        // Неповний поточний місяць не враховується ні в сумі, ні в кількості місяців.
        const avgMonthKeys = useMemo(() => {
            if (!dataMonthRange)
                return [];
            const cur = monthKey(new Date());
            const out = [];
            const [y0, m0] = dataMonthRange.min.split('-').map(Number);
            let y = y0, m = m0;
            for (let guard = 0; guard < 1200; guard++) {
                const mk = `${y}-${String(m).padStart(2, '0')}`;
                if (mk > dataMonthRange.max || mk >= cur)
                    break;
                const yOk = !filterYears.length || filterYears.includes(String(y));
                const mOk = !filterMonths.length || filterMonths.includes(String(m).padStart(2, '0'));
                if (yOk && mOk)
                    out.push(mk);
                m++;
                if (m > 12) { m = 1; y++; }
            }
            return out;
        }, [dataMonthRange, filterYears, filterMonths]);
        const avgMonthSet = useMemo(() => new Set(avgMonthKeys), [avgMonthKeys]);
        // Якщо завершених місяців у виборі немає (напр., вибрано лише поточний місяць) — стара логіка.
        const inAvgMonth = React.useCallback((mk) => avgMonthKeys.length ? avgMonthSet.has(mk) : true, [avgMonthKeys, avgMonthSet]);
        const monthsCount = avgMonthKeys.length || Math.max(monthly.length, 1);
        const avgMonthlyExpense = useMemo(() => sum(monthly.filter(m => inAvgMonth(m.mk)).map(m => m.expense)) / monthsCount, [monthly, monthsCount, inAvgMonth]);
        const avgMonthlyIncome = useMemo(() => sum(monthly.filter(m => inAvgMonth(m.mk)).map(m => m.income)) / monthsCount, [monthly, monthsCount, inAvgMonth]);
        // Calculate daily averages (assuming 30.44 days per month)
        const avgDailyIncome = useMemo(() => avgMonthlyIncome / 30.44, [avgMonthlyIncome]);
        const avgDailyExpense = useMemo(() => avgMonthlyExpense / 30.44, [avgMonthlyExpense]);
        const overallSavingsRate = useMemo(() => incomeTotal > 0 ? ((incomeTotal - expenseTotal) / incomeTotal) * 100 : 0, [incomeTotal, expenseTotal]);
        const savingsRateSeries = useMemo(() => monthly.map(m => {
            const rate = m.income > 0 ? ((m.income - m.expense) / m.income) * 100 : 0;
            return { x: m.mk, y: rate };
        }), [monthly]);
        const balanceMonthlySeries = useMemo(() => monthly.map(m => ({ x: m.mk, y: m.income - m.expense })), [monthly]);
        const monthlyIncomeSeries = useMemo(() => monthly.map(m => ({ x: m.mk, y: m.income })), [monthly]);
        const monthlyExpenseSeries = useMemo(() => monthly.map(m => ({ x: m.mk, y: m.expense })), [monthly]);
        const netWorthSeries = useMemo(() => {
            const g = new Map();
            for (const r of rows) {
                if (!r.date || !r.mk)
                    continue;
                const v = amountInBase(r);
                if (!Number.isFinite(v))
                    continue;
                const cur = g.get(r.mk) || { income: 0, expense: 0 };
                if (isIncome(r))
                    cur.income += v;
                else if (isExpense(r))
                    cur.expense += v;
                g.set(r.mk, cur);
            }
            const sorted = Array.from(g.entries()).sort((a, b) => a[0].localeCompare(b[0]));
            let cumulative = 0;
            return sorted.map(([mk, d]) => {
                cumulative += (d.income - d.expense);
                return { mk, netWorth: cumulative, income: d.income, expense: -d.expense };
            });
        }, [rows, amountInBase]);
        const savingsMonthlySeries = useMemo(() => {
            const g = new Map();
            for (const r of filtered) {
                const isEuro = pfIsSavingsRow(r);
                if (!isEuro)
                    continue;
                const mk = r.mk;
                if (!mk)
                    continue;
                const v = amountInBase(r);
                const cur = g.get(mk) || 0;
                if (isTransferIn(r))
                    g.set(mk, cur + v);
                else if (isTransferOut(r))
                    g.set(mk, cur - v);
            }
            return Array.from(g, ([mk, v]) => ({ x: mk, y: v })).sort((a, b) => a.x.localeCompare(b.x));
        }, [filtered, amountInBase]);
        // Data for KPI mini chart: yearly income and YoY change
        const incomeByYear = React.useMemo(() => {
            const map = new Map();
            for (const r of incomes) {
                const y = r.yk || (r.date && r.date.getFullYear && r.date.getFullYear());
                if (!y)
                    continue;
                map.set(y, (map.get(y) || 0) + (Number(r.amountEur) || 0));
            }
            return Array.from(map, ([year, value]) => ({ year: String(year), value })).sort((a, b) => a.year.localeCompare(b.year));
        }, [incomes]);
        // Non-filtered version (ignores year/month/account/category filters)
        const incomeByYearAll = React.useMemo(() => {
            const map = new Map();
            for (const r of rows) {
                if (!isIncome(r))
                    continue;
                const y = r.yk || (r.date && r.date.getFullYear && r.date.getFullYear());
                if (!y)
                    continue;
                const v = amountInBase(r);
                map.set(y, (map.get(y) || 0) + (Number(v) || 0));
            }
            return Array.from(map, ([year, value]) => ({ year: String(year), value })).sort((a, b) => a.year.localeCompare(b.year));
        }, [rows, baseCcy, fx]);
        const incomeByYearSeriesAll = React.useMemo(() => incomeByYearAll.map(d => ({ x: d.year, y: d.value })), [incomeByYearAll]);
        const incomeYoYByYear = React.useMemo(() => {
            const out = new Map();
            for (let i = 1; i < incomeByYearAll.length; i++) {
                const prev = incomeByYearAll[i - 1].value || 0;
                const cur = incomeByYearAll[i].value || 0;
                if (prev > 0) {
                    out.set(incomeByYearAll[i].year, ((cur - prev) / prev) * 100);
                }
            }
            return out; // Map(year -> yoy%)
        }, [incomeByYearAll]);
        const incomeYoYPct = React.useMemo(() => {
            const src = incomeByYearAll;
            if (!src || src.length < 2)
                return null;
            const n = src.length;
            const prev = src[n - 2].value || 0;
            const cur = src[n - 1].value || 0;
            if (prev === 0)
                return null;
            return ((cur - prev) / prev) * 100;
        }, [incomeByYearAll]);
        // Expense yearly (non-filtered) for KPI mini-chart
        const expenseByYearAll = React.useMemo(() => {
            const map = new Map();
            for (const r of rows) {
                if (!isExpense(r))
                    continue;
                const y = r.yk || (r.date && r.date.getFullYear && r.date.getFullYear());
                if (!y)
                    continue;
                const v = amountInBase(r);
                map.set(y, (map.get(y) || 0) + (Number(v) || 0));
            }
            return Array.from(map, ([year, value]) => ({ year: String(year), value })).sort((a, b) => a.year.localeCompare(b.year));
        }, [rows, baseCcy, fx]);
        const expenseByYearSeriesAll = React.useMemo(() => expenseByYearAll.map(d => ({ x: d.year, y: d.value })), [expenseByYearAll]);
        const expenseYoYByYear = React.useMemo(() => {
            const out = new Map();
            for (let i = 1; i < expenseByYearAll.length; i++) {
                const prev = expenseByYearAll[i - 1].value || 0;
                const cur = expenseByYearAll[i].value || 0;
                if (prev > 0) {
                    out.set(expenseByYearAll[i].year, ((cur - prev) / prev) * 100);
                }
            }
            return out; // Map(year -> yoy%)
        }, [expenseByYearAll]);
        const expByCatMonthlyAvg = useMemo(() => {
            const sums = new Map();
            for (const r of moneyFX) {
                if (!isExpense(r) || !inAvgMonth(r.mk))
                    continue;
                const cat = r.category || "—";
                const prev = sums.get(cat) || 0;
                sums.set(cat, prev + (Number(r.amountEur) || 0));
            }
            return Array.from(sums, ([name, s]) => ({ name, value: s / monthsCount })).sort((a, b) => b.value - a.value);
        }, [moneyFX, monthsCount, inAvgMonth]);
        const incByCatMonthlyAvg = useMemo(() => {
            const sums = new Map();
            for (const r of moneyFX) {
                if (!isIncome(r) || !inAvgMonth(r.mk))
                    continue;
                const cat = r.category || "—";
                const prev = sums.get(cat) || 0;
                sums.set(cat, prev + (Number(r.amountEur) || 0));
            }
            return Array.from(sums, ([name, s]) => ({ name, value: s / monthsCount })).sort((a, b) => b.value - a.value);
        }, [moneyFX, monthsCount, inAvgMonth]);
        const expByCategory = useMemo(() => aggregateBy(expenses, r => r.category).sort((a, b) => b.value - a.value), [expenses]);
        const expByCategoryCombined = useMemo(() => {
            const combined = [];
            for (const exp of expByCategory) {
                const avgItem = expByCatMonthlyAvg.find(avg => avg.name === exp.name);
                combined.push({
                    name: exp.name,
                    total: exp.value,
                    avg: avgItem ? avgItem.value : 0
                });
            }
            return combined.sort((a, b) => b.total - a.total);
        }, [expByCategory, expByCatMonthlyAvg]);
        // Укорачиваем полоски для Expense, чтобы подписи не выходили за карточку
        const EXP_BAR_SHRINK = 0.88;
        const expByCategoryDisplay = useMemo(() => (expByCategoryCombined || []).map(d => ({
            name: String(d.name || ''),
            totalDisp: Number(d.total || 0) * EXP_BAR_SHRINK,
            avgDisp: Number(d.avg || 0) * EXP_BAR_SHRINK,
        })), [expByCategoryCombined]);
        const incByCategory = useMemo(() => aggregateBy(incomes, r => r.category).sort((a, b) => b.value - a.value), [incomes]);
        const incByCategoryCombined = useMemo(() => {
            const combined = [];
            for (const inc of incByCategory) {
                const avgItem = incByCatMonthlyAvg.find(avg => avg.name === inc.name);
                combined.push({
                    name: inc.name,
                    total: inc.value,
                    avg: avgItem ? avgItem.value : 0
                });
            }
            return combined.sort((a, b) => b.total - a.total);
        }, [incByCategory, incByCatMonthlyAvg]);
        // Кільце «Доходи за категоріями»: частки, суми, середні за місяць; колір без повторів у межах кільця.
        const incDonut = useMemo(() => {
            const pos = incByCategoryCombined.filter(x => Number(x.total) > 0);
            const total = pos.reduce((acc, x) => acc + Number(x.total || 0), 0);
            const avgTotal = pos.reduce((acc, x) => acc + Number(x.avg || 0), 0);
            const used = new Set();
            const items = pos.map(x => {
                let color = getCategoryColor(x.name, 'income');
                if (used.has(color)) color = INCOME_PALETTE.find(c => !used.has(c)) || color;
                used.add(color);
                return { ...x, color, share: total > 0 ? (Number(x.total) / total) * 100 : 0 };
            });
            const fc = String(filterCategory || '').trim();
            const active = (fc && fc !== ALL_VALUE && items.some(x => x.name === fc)) ? fc : null;
            return { items, total, avgTotal, active };
        }, [incByCategoryCombined, filterCategory]);
        // Кільце доходів: власний SVG — відсотки на секторах, назва + сума виносками збоку.
        const [incDonutEl, setIncDonutEl] = useState(null);
        const [incDonutSize, setIncDonutSize] = useState({ w: 300, h: 240 });
        useEffect(() => {
            if (!incDonutEl || typeof ResizeObserver === 'undefined') return;
            // SVG лежить абсолютно всередині цього блоку, тож його розмір не впливає на розмір картки (без зациклення)
            const ro = new ResizeObserver(entries => {
                const w = Math.round(entries[0]?.contentRect?.width || 0);
                const h = Math.round(entries[0]?.contentRect?.height || 0);
                if (w > 0 && h > 0) setIncDonutSize(prev => (Math.abs(prev.w - w) > 1 || Math.abs(prev.h - h) > 1 ? { w, h } : prev));
            });
            ro.observe(incDonutEl);
            return () => ro.disconnect();
        }, [incDonutEl]);
        const renderIncomeDonut = () => {
            const items = incDonut.items;
            if (!items.length) return React.createElement("div", { style: { opacity: .6, fontSize: 12, padding: '24px 0', textAlign: 'center' } }, "—");
            const W = Math.max(200, incDonutSize.w);
            const H = Math.max(180, incDonutSize.h);
            const TAU = Math.PI * 2;
            const pad = items.length > 1 ? 0.025 : 0;
            const pctText = (v) => v >= 10 ? `${Math.round(v)}%` : `${fmtPct1.format(v)}%`;
            const sumText = (d) => `${symbol} ${fmt(Math.round(d.total))}`;
            let acc = -Math.PI / 2;
            const segs = items.map(d => {
                const span = (d.share / 100) * TAU;
                const a0 = acc, a1 = acc + span;
                acc = a1;
                const m = (a0 + a1) / 2;
                return { d, a0, a1, m, span, side: Math.cos(m) >= 0 ? 'r' : 'l', half: Math.sin(m) < 0 ? 't' : 'b' };
            });
            // Режим «збоку»: колонки виносок ліворуч/праворуч (ширина — за довжиною тексту; бік без виносок = 0)
            const LH = 30;
            const textW = (sg) => Math.max(Math.min(sg.d.name.length * 6.0, W * 0.3), (sumText(sg.d).length + 7) * 6.4);
            const sideW = { l: 0, r: 0 };
            segs.forEach(sg => { sideW[sg.side] = Math.max(sideW[sg.side], textW(sg) + 26); });
            const rSide = Math.min(H / 2 - 12, (W - sideW.l - sideW.r) / 2 - 4, 150);
            // Режим «зверху/знизу» для вузьких карток: виноски рядками над і під кільцем
            const RH = 17;
            const topN = segs.filter(sg => sg.half === 't').length, botN = segs.length - topN;
            const topH = topN ? topN * RH + 10 : 0, botH = botN ? botN * RH + 10 : 0;
            const rStack = Math.min(W / 2 - 6, (H - topH - botH) / 2 - 6, 150);
            const stacked = rStack > rSide * 1.12;
            const R = Math.max(36, stacked ? rStack : rSide);
            const r0 = R * 0.7;
            const cxC = stacked ? W / 2 : Math.min(Math.max(W / 2, sideW.l + R + 2), W - sideW.r - R - 2);
            const cy = stacked ? topH + 6 + R + Math.max(0, (H - topH - botH - 12 - 2 * R) / 2) : H / 2;
            const pt = (r, a) => [cxC + r * Math.cos(a), cy + r * Math.sin(a)];
            const arcPath = (a0, a1) => {
                if (a1 - a0 >= TAU - 1e-6) {
                    const [ox, oy] = pt(R, a0), [mx, my] = pt(R, a0 + Math.PI), [ix, iy] = pt(r0, a0), [jx, jy] = pt(r0, a0 + Math.PI);
                    return `M${ox},${oy} A${R},${R} 0 1 1 ${mx},${my} A${R},${R} 0 1 1 ${ox},${oy} Z M${ix},${iy} A${r0},${r0} 0 1 0 ${jx},${jy} A${r0},${r0} 0 1 0 ${ix},${iy} Z`;
                }
                const b0 = a0 + pad / 2, b1 = Math.max(b0 + 0.002, a1 - pad / 2);
                const large = (b1 - b0) > Math.PI ? 1 : 0;
                const [x0, y0] = pt(R, b0), [x1, y1] = pt(R, b1), [x2, y2] = pt(r0, b1), [x3, y3] = pt(r0, b0);
                return `M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
            };
            const midR = (R + r0) / 2;
            segs.forEach(sg => { sg.inRing = sg.span * midR >= 30 && (R - r0) >= 14; });
            if (stacked) {
                // верхні рядки: найближчий до кільця — нижній; ліві сектори ліворуч, праві праворуч
                const top = segs.filter(sg => sg.half === 't').sort((a, b) => Math.sin(a.m) - Math.sin(b.m));
                top.forEach((sg, i) => { sg.ly = 12 + i * RH; });
                const bot = segs.filter(sg => sg.half === 'b').sort((a, b) => Math.sin(a.m) - Math.sin(b.m));
                bot.forEach((sg, i) => { sg.ly = H - botH + 14 + i * RH; });
            }
            else {
                for (const side of ['l', 'r']) {
                    const list = segs.filter(sg => sg.side === side).map(sg => { sg.ly = cy + (R + 14) * Math.sin(sg.m); return sg; }).sort((a, b) => a.ly - b.ly);
                    for (let i = 1; i < list.length; i++) if (list[i].ly < list[i - 1].ly + LH) list[i].ly = list[i - 1].ly + LH;
                    const over = list.length ? list[list.length - 1].ly - (H - 18) : 0;
                    if (over > 0) list.forEach(sg => { sg.ly -= over; });
                    for (let i = 0; i < list.length; i++) if (list[i].ly < 14 + i * LH) list[i].ly = 14 + i * LH;
                }
            }
            const maxChars = (side) => Math.max(6, Math.floor((side === 'r' ? (W - cxC - R - 26) : (cxC - R - 26)) / 5.9));
            const clipTo = (str, n) => str.length > n ? str.slice(0, Math.max(1, n - 1)) + '…' : str;
            const active = incDonut.active;
            const totalTxt = `${symbol} ${fmt(Math.round(incDonut.total))}`;
            const avgTxt = `${symbol} ${fmt(Math.round(incDonut.avgTotal))} / ${t('fMonthsShort')}`;
            const inner = 2 * r0 * 0.86;
            const fsTotal = Math.max(9, Math.min(26, inner / (totalTxt.length * 0.6)));
            const fsAvg = Math.max(9, Math.min(15, inner / (avgTxt.length * 0.56), fsTotal * 0.72));
            const centerEl = React.createElement("g", { className: "inc-donut-center", pointerEvents: "none" },
                React.createElement("text", { x: cxC, y: cy - 2, textAnchor: "middle", className: "inc-donut-center-v", style: { fontSize: fsTotal } }, totalTxt),
                React.createElement("text", { x: cxC, y: cy + fsAvg + 3, textAnchor: "middle", className: "inc-donut-center-s", style: { fontSize: fsAvg } }, avgTxt));
            return React.createElement("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, className: "inc-donut-svg", role: "img", "aria-label": t('incomeByCat') },
                centerEl,
                segs.map(sg => {
                    const d = sg.d;
                    const dim = active && active !== d.name;
                    const [px, py] = pt(midR, sg.m);
                    const [ax, ay] = pt(R + 3, sg.m);
                    const tip = `${d.name}: ${symbol} ${fmt(Math.round(d.total))} · ${fmtPct1.format(d.share)}%\n${t('avgMonthly')}: ${symbol} ${fmt(Math.round(d.avg || 0))}`;
                    const onClick = () => toggleIncomeCategory(d.name);
                    const outPct = sg.inRing ? null : React.createElement("tspan", { className: "inc-donut-pct-out" }, ` · ${pctText(d.share)}`);
                    let callout;
                    if (stacked) {
                        const left = sg.side === 'l';
                        const tail = sumText(d) + (sg.inRing ? '' : ` · ${pctText(d.share)}`);
                        const room = Math.floor((W - 8) / 6.1) - tail.length - 2;
                        const name = clipTo(d.name, Math.max(4, room));
                        const estW = (name.length + 1) * 6.1 + tail.length * 6.6;
                        const tx = left ? 2 : W - 2;
                        const endX = left ? Math.min(tx + estW + 6, ax) : Math.max(tx - estW - 6, ax);
                        const ly = sg.ly + 4;
                        callout = [
                            React.createElement("polyline", { key: "l", points: `${ax},${ay} ${ax},${ly} ${endX},${ly}`, fill: "none", stroke: d.color, strokeWidth: 1, opacity: 0.8 }),
                            React.createElement("text", { key: "t", x: tx, y: sg.ly, textAnchor: left ? 'start' : 'end', className: "inc-donut-name" },
                                name, " ",
                                React.createElement("tspan", { className: "inc-donut-sum", fill: d.color, style: { "--c": d.color } }, sumText(d)), outPct)
                        ];
                    }
                    else {
                        const ex = cxC + (R + 12) * Math.cos(sg.m) + (sg.side === 'r' ? 4 : -4);
                        const lx = sg.side === 'r' ? cxC + R + 22 : cxC - R - 22;
                        const tx = sg.side === 'r' ? lx + 4 : lx - 4;
                        const anchor = sg.side === 'r' ? 'start' : 'end';
                        callout = [
                            React.createElement("polyline", { key: "l", points: `${ax},${ay} ${ex},${sg.ly} ${lx},${sg.ly}`, fill: "none", stroke: d.color, strokeWidth: 1, opacity: 0.8 }),
                            React.createElement("text", { key: "n", x: tx, y: sg.ly - 3, textAnchor: anchor, className: "inc-donut-name" }, clipTo(d.name, maxChars(sg.side))),
                            React.createElement("text", { key: "s", x: tx, y: sg.ly + 11, textAnchor: anchor, className: "inc-donut-sum", fill: d.color, style: { "--c": d.color } }, sumText(d), outPct)
                        ];
                    }
                    return React.createElement("g", { key: "inc-seg-" + d.name, className: "inc-donut-seg", opacity: dim ? 0.35 : 1, onClick, style: { cursor: 'pointer' }, "data-pf-tooltip-text": tip },
                        React.createElement("path", { d: arcPath(sg.a0, sg.a1), fill: d.color, fillRule: "evenodd" }),
                        sg.inRing && React.createElement("text", { x: px, y: py, dy: 4, textAnchor: "middle", className: "inc-donut-pct" }, pctText(d.share)),
                        callout);
                }));
        };
        const toggleIncomeCategory = (name) => {
            if (!name) return;
            const n = normalizeAll(String(name).trim());
            const cur = String(filterCategory || '').trim();
            setFilterCategory(cur === n && cur !== ALL_VALUE ? ALL_VALUE : n);
        };
        const [drillCategory, setDrillCategory] = useState(null);
        const categoriesWithSubcats = useMemo(() => {
            const map = new Map();
            for (const r of filteredNoCatSubcat) {
                if (!isExpense(r))
                    continue;
                const cat = String(r.category || '').trim();
                if (!cat)
                    continue;
                const sub = String(r.subcategory || '').trim();
                if (!map.has(cat))
                    map.set(cat, new Set());
                if (sub && sub !== '—')
                    map.get(cat).add(sub);
            }
            const result = new Set();
            for (const [cat, subs] of map) {
                if (subs.size > 0)
                    result.add(cat);
            }
            return result;
        }, [filteredNoCatSubcat]);
        const drillExpenses = useMemo(() => {
            if (!drillCategory)
                return [];
            return filteredNoCatSubcat.filter(r => isExpense(r) && String(r.category || '').trim() === drillCategory).map(r => ({ ...r, amountEur: amountInBase(r) }));
        }, [filteredNoCatSubcat, drillCategory, amountInBase]);
        const subcatBreakdown = useMemo(() => {
            if (!drillCategory)
                return [];
            const map = new Map();
            for (const r of drillExpenses) {
                const sub = String(r.subcategory || '—').trim();
                map.set(sub, (map.get(sub) || 0) + (Number(r.amountEur) || 0));
            }
            return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
        }, [drillExpenses, drillCategory]);
        const subcatMonthlyAvg = useMemo(() => {
            if (!drillCategory || !monthsCount)
                return [];
            const map = new Map();
            for (const r of drillExpenses) {
                if (!inAvgMonth(r.mk))
                    continue;
                const sub = String(r.subcategory || '—').trim();
                map.set(sub, (map.get(sub) || 0) + (Number(r.amountEur) || 0));
            }
            return Array.from(map, ([name, value]) => ({ name, avg: value / monthsCount })).sort((a, b) => b.avg - a.avg);
        }, [drillExpenses, drillCategory, monthsCount, inAvgMonth]);
        const waterfallData = useMemo(() => {
            const items = [];
            let running = 0;
            for (const ic of incByCategory) {
                items.push({ name: ic.name, value: ic.value, base: running, kind: 'income' });
                running += ic.value;
            }
            items.push({ name: t('incomeTotal'), value: running, base: 0, kind: 'total-income' });
            const incomeEnd = running;
            for (const ec of expByCategory) {
                running -= ec.value;
                items.push({ name: ec.name, value: ec.value, base: running, kind: 'expense' });
            }
            items.push({ name: t('balance'), value: running, base: 0, kind: 'total-balance' });
            return items;
        }, [incByCategory, expByCategory, t]);
        /* Expense: узкий margin.left + ширина оси под самую длинную подпись; без дубля «left ≈ width» */
        const expenseBarChartMargin = useMemo(() => ({ ...CHART_SIZES.expenseCat.margin, left: 10 }), []);
        const EXPENSE_Y_TICK_FONT = '12px system-ui, sans-serif';
        const expenseYAxisWidth = useMemo(() => {
            const names = (expByCategory || []).map((d) => String(d.name || ''));
            if (!names.length)
                return CHART_SIZES.expenseCat.yAxisWidth;
            const maxName = Math.max(56, ...names.map((n) => measureTextWidth(n, EXPENSE_Y_TICK_FONT)));
            return Math.ceil(Math.max(CHART_SIZES.expenseCat.yAxisWidth, maxName + 24));
        }, [expByCategory]);
        const ExpenseYAxisTick = React.useCallback((props) => {
            const { x = 0, y = 0, payload } = props || {};
            const full = String(payload?.value ?? '');
            const maxText = Math.max(28, expenseYAxisWidth - 20);
            const shown = truncateToWidth(full, maxText, EXPENSE_Y_TICK_FONT);
            return React.createElement("text", { x: x, y: y, dy: "0.35em", textAnchor: "end", fill: "var(--tick)", fontSize: 12, title: full }, shown);
        }, [expenseYAxisWidth]);
        // Контейнер и измерение ширины области графика расходов
        const expChartBoxRef = React.useRef(null);
        const [expChartWidth, setExpChartWidth] = React.useState(0);
        React.useEffect(() => {
            const el = expChartBoxRef.current;
            if (!el)
                return;
            try {
                const ro = new ResizeObserver((entries) => {
                    const rect = entries && entries[0] ? entries[0].contentRect : null;
                    const w = Math.ceil((rect && rect.width) ? rect.width : (el.clientWidth || 0));
                    setExpChartWidth(w);
                });
                ro.observe(el);
                setExpChartWidth(Math.ceil(el.clientWidth || 0));
                return () => ro.disconnect();
            }
            catch (_) {
                const onResize = () => setExpChartWidth(Math.ceil((expChartBoxRef.current && expChartBoxRef.current.clientWidth) || 0));
                onResize();
                window.addEventListener('resize', onResize);
                return () => window.removeEventListener('resize', onResize);
            }
        }, []);
        // Transactions height observer to sync square radar card
        const txSectionRef = React.useRef(null);
        const [txHeight, setTxHeight] = React.useState(360);
        const TX_COLLAPSED_ROWS = 10;
        const [txShowAll, setTxShowAll] = React.useState(false);
        // Транзакції: точні суми з копійками, без округлення до цілих
        const fmtTx = React.useMemo(() => {
            let nf;
            try { nf = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
            catch (_) { nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
            return (n) => ensureThinSpaces(nf.format(n));
        }, [locale, ensureThinSpaces]);
        const txSorted = React.useMemo(() => moneyFX.slice().sort((a, b) => (b.date?.getTime?.() || 0) - (a.date?.getTime?.() || 0)), [moneyFX]);
        React.useEffect(() => {
            const el = txSectionRef.current;
            if (!el)
                return;
            const measure = () => {
                try {
                    const rect = el.getBoundingClientRect && el.getBoundingClientRect();
                    const h = rect && rect.height ? Math.ceil(rect.height) : Math.ceil(el.clientHeight || 0);
                    if (h && Number.isFinite(h))
                        setTxHeight(h);
                }
                catch (_) { }
            };
            measure();
            try {
                const ro = new ResizeObserver(() => measure());
                ro.observe(el);
                return () => ro.disconnect();
            }
            catch (_) {
                window.addEventListener('resize', measure);
                return () => window.removeEventListener('resize', measure);
            }
        }, []);
        // Адаптивные колонки для Transactions: на мобильных одна колонка
        const [isMobile, setIsMobile] = React.useState(() => typeof window !== 'undefined' && window.innerWidth <= 767);
        React.useEffect(() => {
            const handleResize = () => {
                setIsMobile(window.innerWidth <= 767);
            };
            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }, []);
        const focusExpenseInTable = React.useCallback((r) => {
            const cat = String(r.category || '').trim();
            const sub = String(r.subcategory || '').trim();
            if (cat)
                setFilterCategory(cat);
            else
                setFilterCategory(ALL_VALUE);
            if (sub)
                setFilterSubcategory(sub);
            else
                setFilterSubcategory(ALL_VALUE);
            setDrillCategory(null);
            requestAnimationFrame(() => {
                try {
                    txSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
                catch (_) { }
            });
        }, [ALL_VALUE]);
        // Desktop: Unforeseen & Utility — прежняя фиксированная ширина (как высота блока, min 200px); Transactions — остаток строки
        const txGridCols = React.useMemo(() => {
            if (isMobile)
                return '1fr';
            const radarColW = Math.max(200, Math.round(txHeight));
            return `minmax(0, 1fr) ${radarColW}px`;
        }, [txHeight, isMobile]);
        // Кастомный рендер правых подписей: гарантированно внутри правой границы и справа от бара
        const ExpRightLabel = React.useCallback((props) => {
            const { value, viewBox, payload } = props || {};
            if (!viewBox)
                return null;
            const v = Number(value || 0);
            const original = Math.round(v / EXP_BAR_SHRINK);
            const text = fmt(original);
            const textW = measureTextWidth(String(text || ''), '12px system-ui');
            const idxPayload = (payload && typeof payload.index === 'number') ? payload.index : null;
            const idx = (props && typeof props.index === 'number') ? props.index : idxPayload;
            const categoryName = (idx != null && expByCategoryDisplay && expByCategoryDisplay[idx] && expByCategoryDisplay[idx].name)
                || (payload && payload.name)
                || (payload && payload.payload && payload.payload.name)
                || '';
            const labelColor = (typeof getCategoryColor === 'function') ? (getCategoryColor(String(categoryName || ''), 'expense') || 'var(--text)') : 'var(--text)';
            const leftMargin = expenseBarChartMargin.left || 0;
            const rightMargin = expenseBarChartMargin.right || 0;
            const yAxisW = expenseYAxisWidth;
            const plotLeft = leftMargin + yAxisW;
            const containerW = Math.max(0, expChartWidth || 0);
            const plotRight = Math.max(plotLeft + 1, containerW - rightMargin);
            const barEndX = (viewBox && typeof viewBox.x === 'number' && typeof viewBox.width === 'number') ? (viewBox.x + viewBox.width) : 0;
            const yMiddle = (viewBox.y || 0) + (viewBox.height || 0) / 2;
            const offset = 8;
            const maxLabelX = plotRight - textW - 2;
            const desiredX = barEndX + offset;
            const clampedX = Math.max(plotLeft + 2, Math.min(desiredX, maxLabelX));
            return (React.createElement("text", { x: clampedX, y: yMiddle, dominantBaseline: "middle", textAnchor: "start", fontSize: 12, fill: labelColor, style: { pointerEvents: 'none' } }, text));
        }, [expenseBarChartMargin, expenseYAxisWidth, expChartWidth, EXP_BAR_SHRINK, fmt, expByCategoryDisplay]);
        // Кастомная геометрия бара: гарантируем, что правый край бара левее подписи
        const ExpBarShape = React.useCallback((props) => {
            const { x = 0, y = 0, width = 0, height = 0, fill = '#999', value } = props || {};
            const labelText = fmt(Math.round(Number(value || 0) / EXP_BAR_SHRINK));
            const labelW = measureTextWidth(String(labelText || ''), '12px system-ui');
            const leftMargin = expenseBarChartMargin.left || 0;
            const rightMargin = expenseBarChartMargin.right || 0;
            const yAxisW = expenseYAxisWidth;
            const plotLeft = leftMargin + yAxisW;
            const containerW = Math.max(0, expChartWidth || 0);
            const plotRight = Math.max(plotLeft + 1, containerW - rightMargin);
            const offset = 8;
            const maxEndX = plotRight - labelW - 2 - offset; // максимум X конца бара, чтобы справа поместилась подпись
            const desiredEndX = x + width;
            const clippedEndX = Math.min(desiredEndX, maxEndX);
            const newWidth = Math.max(0, clippedEndX - x);
            return React.createElement("rect", { x: x, y: y, width: newWidth, height: height, fill: fill, rx: 2, ry: 2 });
        }, [expenseBarChartMargin, expenseYAxisWidth, expChartWidth, EXP_BAR_SHRINK, fmt]);
        // Custom YoY label for the last bar of Income mini chart
        const IncomeYoYLabel = React.useCallback((props) => {
            if (!Number.isFinite(incomeYoYPct))
                return null;
            const { index, x = 0, y = 0, width = 0 } = props || {};
            const arr = incomeByYearSeriesAll || [];
            const isLast = typeof index === 'number' && index === (arr.length - 1);
            if (!isLast)
                return null;
            const text = (incomeYoYPct > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(incomeYoYPct)) + '%';
            const tw = measureTextWidth(String(text || ''), '10px system-ui');
            const bw = Math.max(28, tw + 12);
            const bh = 16;
            // place the badge to the right of the last bar with a gap, above its top
            const bx = x + width + 18;
            const by = y - bh - 8;
            return (React.createElement("g", null,
                React.createElement("rect", { x: bx, y: by, width: bw, height: bh, rx: 8, ry: 8, fill: "rgba(255,255,255,0.18)", stroke: "var(--border)" }),
                React.createElement("text", { x: bx + bw / 2, y: by + bh / 2 + 3, textAnchor: "middle", fontSize: 10, fill: "var(--text)" }, text)));
        }, [incomeYoYPct, incomeByYearSeriesAll]);
        const expByAccount = useMemo(() => aggregateBy(expenses, r => r.account).sort((a, b) => b.value - a.value), [expenses]);
        const incByAccount = useMemo(() => aggregateBy(incomes, r => r.account).sort((a, b) => b.value - a.value), [incomes]);
        const monthlySeries = monthly;
        // Radar data: Expenses for category "Непередб." grouped by subcategory
        const pubRadarCats = useMemo(() => {
            if (!PF_PUBLIC)
                return [];
            const tot = new Map();
            for (const r of expenses) {
                if (!String(r.subcategory || '').trim())
                    continue;
                const c = String(r.category || '').trim();
                tot.set(c, (tot.get(c) || 0) + (Number(r.amountEur) || 0));
            }
            return [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
        }, [expenses]);
        const unplannedBySubcat = useMemo(() => {
            const map = new Map();
            for (const r of expenses) {
                const cat = String(r.category || '').trim();
                if (PF_PUBLIC ? !pubRadarCats.includes(cat) : (cat !== 'Непередб.' && cat !== 'Комуналка'))
                    continue;
                const sub = String(r.subcategory || '—');
                map.set(sub, (map.get(sub) || 0) + (Number(r.amountEur) || 0));
            }
            return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
        }, [expenses, pubRadarCats]);
        // Titles of the two charts that the public build fills with the user's own categories
        const pubT = (k) => {
            if (PF_PUBLIC) {
                if (k === 'salaryTrendsTitle')
                    return ({ uk: 'Тренди — Доходи за категоріями', de: 'Trends — Einnahmen nach Kategorie', en: 'Trends — Income by category', pl: 'Trendy — Przychody według kategorii', es: 'Tendencias — Ingresos por categoría', fr: 'Tendances — Revenus par catégorie', it: 'Tendenze — Entrate per categoria' })[lang] || 'Trends — Income by category';
                const i = ['salaryA', 'salaryL', 'socialBenefits'].indexOf(k);
                if (i >= 0)
                    return pubIncomeCats[i] || '';
                if (k === 'unforeseenUtility')
                    return pubRadarCats.length ? pubRadarCats.join(' · ') : (({ uk: 'Підкатегорії', de: 'Unterkategorien', en: 'Subcategories', pl: 'Podkategorie', es: 'Subcategorías', fr: 'Sous-catégories', it: 'Sottocategorie' })[lang] || 'Subcategories');
            }
            return t(k);
        };
        // Поточний календарний місяць ще не завершився: у трендах і прогнозі він тягнув би лінію вниз.
        const currentMonthKey = monthKey(new Date());
        const completeMonthlySeries = useMemo(() => (monthlySeries || []).filter(m => m.mk < currentMonthKey), [monthlySeries, currentMonthKey]);
        // Тренди: повні місяці — суцільна лінія; поточний (неповний) місяць — блідий пунктирний «хвіст» від останнього повного.
        const splitPartialMonth = (arr) => {
            const solid = [], tail = [];
            let lastComplete = null;
            for (const m of (arr || [])) {
                if (m.mk < currentMonthKey) { solid.push(m); lastComplete = m; }
                else tail.push({ ...m, __partial: true });
            }
            if (tail.length && lastComplete) tail.unshift({ ...lastComplete, __bridge: true });
            return { solid, tail };
        };
        const trendSplit = useMemo(() => splitPartialMonth(monthlySeries), [monthlySeries, currentMonthKey]);
        const salarySplit = useMemo(() => splitPartialMonth(monthlySalary), [monthlySalary, currentMonthKey]);
        const partialDot = (color) => (props) => (props && props.payload && props.payload.__partial && Number.isFinite(props.cx) && Number.isFinite(props.cy))
            ? React.createElement("circle", { key: `pd-${props.index}`, cx: props.cx, cy: props.cy, r: 3, fill: color, opacity: 0.6 })
            : React.createElement("g", { key: `pd-${props && props.index}` });
        const partialLegend = trendSplit.tail.length > 0 && React.createElement("span", { style: { display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' } },
            React.createElement("span", { style: { display: 'inline-flex', width: 14, height: 0, borderBottom: '2px dashed currentColor', opacity: 0.6 } }),
            t('partialMonth'));
        const incMA = useMemo(() => rollingAvg(completeMonthlySeries.map(x => ({ mk: x.mk, income: x.income })), 'income', maWindow), [completeMonthlySeries, maWindow]);
        const expMA = useMemo(() => rollingAvg(completeMonthlySeries.map(x => ({ mk: x.mk, expense: x.expense })), 'expense', maWindow), [completeMonthlySeries, maWindow]);
        // Середні для «Факт/Ціль» без неповного поточного місяця (якщо є хоч один повний місяць).
        const targetAvgMonthly = useMemo(() => {
            const src = completeMonthlySeries.length ? completeMonthlySeries : (monthlySeries || []);
            const n = Math.max(src.length, 1);
            return { income: sum(src.map(m => m.income)) / n, expense: sum(src.map(m => m.expense)) / n };
        }, [completeMonthlySeries, monthlySeries]);
        const { projectionChartData, projectionNetCumulative } = useMemo(() => {
            const all = monthlySeries || [];
            const ms = completeMonthlySeries;
            if (ms.length < 2)
                return { projectionChartData: [], projectionNetCumulative: 0 };
            const W = Math.max(2, Math.min(projectionBasisMonths, ms.length));
            const lastMk = ms[ms.length - 1].mk;
            const slice = ms.slice(-W);
            const xs = slice.map((_, i) => i);
            const fitInc = fitLinear(xs, slice.map(p => p.income));
            const fitExp = fitLinear(xs, slice.map(p => p.expense));
            const H = projectionHorizon;
            // Факт показуємо за всі місяці (включно з поточним), прогноз — від першого неповного місяця.
            const hist = all.map(m => ({ mk: m.mk, incomeAct: m.income, expenseAct: m.expense, incomePr: null, expensePr: null }));
            const histByMk = new Map(hist.map(h => [h.mk, h]));
            let netSum = 0;
            const future = [];
            for (let j = 0; j < H; j++) {
                const mk = addMonthsToMk(lastMk, j + 1);
                const x = W + j;
                const incP = Math.max(0, fitInc.slope * x + fitInc.intercept);
                const expP = Math.max(0, fitExp.slope * x + fitExp.intercept);
                netSum += incP - expP;
                const existing = histByMk.get(mk);
                if (existing) {
                    existing.incomePr = incP;
                    existing.expensePr = expP;
                }
                else
                    future.push({ mk, incomeAct: null, expenseAct: null, incomePr: incP, expensePr: expP });
            }
            return { projectionChartData: [...hist, ...future], projectionNetCumulative: netSum };
        }, [monthlySeries, completeMonthlySeries, projectionBasisMonths, projectionHorizon]);
        const lastGroup = groups[groups.length - 1];
        const actualIncome = lastGroup?.income || 0;
        const actualExpense = lastGroup?.expense || 0;
        const exportToExcel = () => {
            try {
                const wb = XLSX.utils.book_new();
                const addSheet = (name, rows) => { const ws = XLSX.utils.json_to_sheet(rows); XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31)); };
                const canonicalEUR = (r) => Number.isFinite(r?.eurCol) ? Number(r.eurCol)
                    : (String(r?.currency || '').toUpperCase() === 'EUR' && Number.isFinite(r?.amountRaw) ? Number(r.amountRaw) : '');
                addSheet('KPIs', [{ incomeTotal: Number(incomeTotal || 0), expenseTotal: Number(expenseTotal || 0), net: Number(net || 0), avgMonthlyIncome: Number(avgMonthlyIncome || 0), avgMonthlyExpense: Number(avgMonthlyExpense || 0), avgDailyIncome: Number(avgDailyIncome || 0), avgDailyExpense: Number(avgDailyExpense || 0), emergencyFundMonths: (emergencyFundMonths != null && Number.isFinite(emergencyFundMonths)) ? Number(emergencyFundMonths) : '', goalAmountEUR: Number(goalAmountEUR || 0), goalDateISO: goalDateISO || '', goalProgressPct: (financialGoalMetrics && financialGoalMetrics.active) ? Number((financialGoalMetrics.pctToward || 0).toFixed(2)) : '', groupBy: groupByPeriod, baseCurrency: baseCcy, fxUpdated: (fx.updated ? new Date(fx.updated).toISOString() : ''), fxSource: fx.source, filterYears: filterYears.join(','), filterMonths: filterMonths.join(','), filterAccount, filterCategory, filterSubcategory, filterNote }]);
                addSheet('Monthly', (monthlySeries || []).map(x => ({ month: x.mk, income: x.income, expense: x.expense })));
                addSheet('MovingAvg', (incMA || []).map((p, i) => ({ month: p.x, incomeMA: p.value, expenseMA: (expMA?.[i]?.value ?? null) })));
                addSheet('Inc_ByCategory', incByCategoryCombined || []);
                addSheet('Exp_ByCategory', expByCategoryCombined || []);
                addSheet('AvgMonthly_IncByCat', incByCatMonthlyAvg || []);
                addSheet('AvgMonthly_ExpByCat', expByCatMonthlyAvg || []);
                addSheet('Inc_ByAccount', incByAccount || []);
                addSheet('Exp_ByAccount', expByAccount || []);
                addSheet('Targets', [{ name: 'Income', actual: Number(actualIncome || 0), target: Number(incomeTarget || 0), delta: Number((actualIncome || 0) - (incomeTarget || 0)) }, { name: 'Expense', actual: Number(actualExpense || 0), target: Number(expenseTarget || 0), delta: Number((actualExpense || 0) - (expenseTarget || 0)) },]);
                addSheet('TopExpenses', (topExpenseRows || []).map(r => ({ dateISO: r.date ? r.date.toISOString() : '', category: r.category || '', subcategory: r.subcategory || '', amountBase: Number(r.amountEur || 0), baseCurrency: baseCcy, amountEUR: canonicalEUR(r), note: r.note || '' })));
                addSheet('ExpenseAnomalies', (expenseAnomalies || []).map(({ r, ratio, catMean }) => ({ dateISO: r.date ? r.date.toISOString() : '', category: r.category || '', subcategory: r.subcategory || '', amountBase: Number(r.amountEur || 0), categoryAvgBase: Number(catMean || 0), baseCurrency: baseCcy, amountEUR: canonicalEUR(r), ratioVsAvg: Number(ratio || 0), note: r.note || '' })));
                addSheet('RecurringExpenses', (recurringExpenseInsights.groups || []).map(g => ({ category: g.cat, subcategory: g.sub, typicalBase: Number(g.typicalAmount || 0), monthsDistinct: g.monthCount, transactions: g.txCount, totalBase: Number(g.total || 0), avgPerMonthBase: Number(g.avgPerActiveMonth || 0), baseCurrency: baseCcy })));
                addSheet('Transactions', (moneyFX || []).map(r => ({ dateISO: r.date ? r.date.toISOString() : '', year: r.yk, month: r.mk, type: isIncome(r) ? 'Income' : (isExpense(r) ? 'Expense' : r.type || ''), account: r.account, category: r.category, subcategory: r.subcategory, amountOriginal: Number.isFinite(r.amountRaw) ? Number(r.amountRaw) : '', originalCurrency: r.currency, amountEUR: canonicalEUR(r), amountBase: Number.isFinite(r.amountEur) ? Number(r.amountEur) : '', baseCurrency: baseCcy, note: r.note })));
                XLSX.writeFile(wb, 'PF_Dashboard_export.xlsx');
            }
            catch (e) {
                alert((({ uk: 'Не вдалося експортувати: ', de: 'Export fehlgeschlagen: ', en: 'Export failed: ', pl: 'Eksport nie powiódł się: ', es: 'La exportación falló: ', fr: 'L’export a échoué : ', it: 'Esportazione non riuscita: ' })[lang] || 'Export failed: ') + (e?.message || e));
            }
        };
        // Предрасчёт данных для тултипов категорий: выбранные месяцы, дни, суммы и €/d
        const selectedMonthKeys = useMemo(() => {
            const yearsSrc = (Array.isArray(filterYears) && filterYears.length > 0) ? filterYears : years;
            const monthsSrc = (Array.isArray(filterMonths) && filterMonths.length > 0) ? filterMonths : monthsList;
            const out = [];
            for (const y of yearsSrc) {
                for (const m of monthsSrc) {
                    const mk = `${y}-${m}`;
                    if (dataMonthRange && (mk < dataMonthRange.min || mk > dataMonthRange.max))
                        continue;
                    out.push(mk);
                }
            }
            return out;
        }, [filterYears, filterMonths, years, monthsList, dataMonthRange]);
        const selectedMonthsSet = useMemo(() => new Set(selectedMonthKeys), [selectedMonthKeys]);
        const totalDaysSelected = useMemo(() => {
            let total = 0;
            for (const mk of selectedMonthKeys) {
                const [yy, mm] = String(mk).split('-').map(Number);
                if (Number.isFinite(yy) && Number.isFinite(mm) && mm >= 1 && mm <= 12) {
                    total += new Date(yy, mm, 0).getDate();
                }
            }
            return total;
        }, [selectedMonthKeys]);
        const incomeTotalByCategorySel = useMemo(() => {
            const map = new Map();
            for (const r of (moneyFX || [])) {
                if (!isIncome(r))
                    continue;
                if (!selectedMonthsSet.has(r.mk))
                    continue;
                const cat = r.category || '—';
                map.set(cat, (map.get(cat) || 0) + (Number(r.amountEur) || 0));
            }
            return map;
        }, [moneyFX, selectedMonthsSet]);
        const expenseTotalByCategorySel = useMemo(() => {
            const map = new Map();
            for (const r of (moneyFX || [])) {
                if (!isExpense(r))
                    continue;
                if (!selectedMonthsSet.has(r.mk))
                    continue;
                const cat = r.category || '—';
                map.set(cat, (map.get(cat) || 0) + (Number(r.amountEur) || 0));
            }
            return map;
        }, [moneyFX, selectedMonthsSet]);
        const incomePerDayByCategory = useMemo(() => {
            const res = new Map();
            const denom = Number(totalDaysSelected || 0);
            for (const [cat, sum] of incomeTotalByCategorySel) {
                res.set(cat, denom > 0 ? (sum / denom) : 0);
            }
            return res;
        }, [incomeTotalByCategorySel, totalDaysSelected]);
        const expensePerDayByCategory = useMemo(() => {
            const res = new Map();
            const denom = Number(totalDaysSelected || 0);
            for (const [cat, sum] of expenseTotalByCategorySel) {
                res.set(cat, denom > 0 ? (sum / denom) : 0);
            }
            return res;
        }, [expenseTotalByCategorySel, totalDaysSelected]);
        const incAvgByCategoryMap = useMemo(() => {
            const m = new Map();
            for (const it of (incByCatMonthlyAvg || [])) {
                m.set(String(it.name || ''), Number(it.value || 0));
            }
            return m;
        }, [incByCatMonthlyAvg]);
        const expCombinedByCategoryMap = useMemo(() => {
            const m = new Map();
            for (const it of (expByCategoryCombined || [])) {
                m.set(String(it.name || ''), it);
            }
            return m;
        }, [expByCategoryCombined]);
        const budgetPctByCategory = useMemo(() => {
            const res = new Map();
            for (const [cat, item] of expCombinedByCategoryMap) {
                const avg = Number(item?.avg || 0);
                const bud = Number((budgetsView || {})[cat] || 0);
                const pct = bud > 0 ? (avg / bud) * 100 : 0;
                res.set(cat, pct);
            }
            return res;
        }, [expCombinedByCategoryMap, budgetsView]);
        const incomeMonthlyPercentByCategory = useMemo(() => {
            const res = new Map();
            const denom = Number(avgMonthlyIncome || 0);
            for (const [cat, avgVal] of incAvgByCategoryMap) {
                res.set(cat, denom > 0 ? (avgVal / denom) * 100 : 0);
            }
            return res;
        }, [incAvgByCategoryMap, avgMonthlyIncome]);
        const renderCategoryTooltip = ({ active, payload, label }) => {
            if (!active || !payload || !payload.length)
                return null;
            // Определяем тип графика: расходы (использует *Disp ключи) или доходы (total/avg)
            const isExpenseChart = (payload || []).some(p => ['totalDisp', 'avgDisp'].includes(String(p?.dataKey || '')));
            const isIncomeChart = !isExpenseChart && (payload || []).some(p => ['total', 'avg'].includes(String(p?.dataKey || '')));
            // Данные категории из предрасчётов
            const categoryName = String(label || '');
            const pctOfBudget = Number(budgetPctByCategory.get(categoryName) || 0);
            const dailyAvgExpense = Number(expensePerDayByCategory.get(categoryName) || 0);
            const dailyAvgIncome = Number(incomePerDayByCategory.get(categoryName) || 0);
            const pctOfMonthlyIncome = Number(incomeMonthlyPercentByCategory.get(categoryName) || 0);
            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                React.createElement("div", { style: { fontSize: 12, opacity: .8, marginBottom: 4 } }, label),
                payload.map((it, i) => {
                    const valueColor = it.color || it.payload?.fill || 'var(--text)';
                    const series = String(it.dataKey || '');
                    const seriesName = (series === 'total' && isIncomeChart) ? t('byCategory')
                        : (series === 'totalDisp' && isExpenseChart) ? t('budgetRealized')
                            : (series === 'avg' || series === 'avgDisp') ? t('avgDaily')
                                : (it.name || 'Value');
                    // Для графика расходов мы сжимаем бары (totalDisp/avgDisp). Тултип должен показывать исходные значения,
                    // но по требованию заменяем отображаемые значения: Total -> % от бюджета (по Avg Monthly), Avg Monthly -> €/d
                    const resolveValue = () => {
                        if (series === 'totalDisp' || series === 'avgDisp') {
                            const item = expCombinedByCategoryMap.get(String(label || ''));
                            if (item) {
                                return series === 'totalDisp' ? item.total : item.avg;
                            }
                        }
                        return it.value;
                    };
                    const shownValue = resolveValue();
                    const formattedValue = (() => {
                        if (isExpenseChart) {
                            if (series === 'totalDisp')
                                return `${fmtPct1.format(pctOfBudget)}%`;
                            if (series === 'avgDisp')
                                return `${axisTickCurrency(dailyAvgExpense)}/d`;
                        }
                        if (isIncomeChart) {
                            if (series === 'total')
                                return `${fmtPct1.format(pctOfMonthlyIncome)}%`;
                            if (series === 'avg')
                                return `${axisTickCurrency(dailyAvgIncome)}/d`;
                        }
                        return axisTickCurrency(shownValue);
                    })();
                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                        React.createElement("span", { style: { opacity: .9 } }, seriesName),
                        React.createElement("span", { style: { color: valueColor, fontWeight: 700 } }, formattedValue)));
                })));
        };
        const renderAVTTooltip = ({ active, payload, label }) => {
            if (!active || !payload || !payload.length)
                return null;
            const colorFor = (seriesLabel, itemName) => {
                const isExpense = (seriesLabel === t('expenseTotal') || seriesLabel === 'Expense');
                const isActual = (itemName === t('actual') || itemName === 'Actual');
                return isExpense ? (isActual ? '#f87171' : '#60a5fa') : (isActual ? '#60a5fa' : '#f87171');
            };
            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                React.createElement("div", { style: { fontSize: 12, opacity: .9, marginBottom: 4 } }, label),
                payload.map((it, i) => {
                    const c = colorFor(label, it.name);
                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, it.name),
                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(it.value))));
                })));
        };
        const ThemedTooltip = ({ active, payload, label }) => {
            if (!active || !payload || !payload.length)
                return null;
            const first = payload.find(Boolean) || {};
            const seriesColor = first.color || first.payload?.fill || (label === 'Expense' ? '#f87171' : '#60a5fa');
            const bg = `rgba(${parseInt(seriesColor.slice(1, 3), 16)},${parseInt(seriesColor.slice(3, 5), 16)},${parseInt(seriesColor.slice(5, 7), 16)},0.12)`;
            const br = seriesColor;
            return (React.createElement("div", { style: { background: bg, border: `1px solid ${br}`, borderRadius: 12, color: 'var(--text)', padding: 8, boxShadow: `0 0 8px ${br}55` } },
                React.createElement("div", { style: { fontSize: 12, opacity: 1, marginBottom: 4, color: br, fontWeight: 700 } }, label),
                payload.map((it, i) => {
                    const colorFor = (lbl, name) => {
                        const isExpense = (lbl === t('expenseTotal') || lbl === 'Expense');
                        if (name === t('actual') || name === 'Actual')
                            return isExpense ? '#f87171' : '#60a5fa';
                        if (name === t('remaining') || name === 'Remaining')
                            return isExpense ? '#60a5fa' : '#f87171';
                        return it.color || it.payload?.fill || br;
                    };
                    const c = colorFor(label, it.name);
                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                        React.createElement("span", { style: { opacity: .9, color: c } }, it.name),
                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(it.value))));
                })));
        };
        // === BANK CARDS ===
        // Один місяць конкретного року. Без вибраного року місяць рахується за всі роки в межах даних.
        // ===== Filter panel: compact bar, quick periods, bottom sheet (2026-11-07) =====
        const filtersSectionRef = useRef(null);
        const [filtersCompact, setFiltersCompact] = useState(false);
        const [filtersOpen, setFiltersOpen] = useState(false);
        const [filtersPanelH, setFiltersPanelH] = useState(0);
        useEffect(() => {
            let raf = 0;
            const mq = window.matchMedia('(max-width: 1023px)');
            const update = () => {
                raf = 0;
                const sec = filtersSectionRef.current;
                if (!sec)
                    return;
                if (mq.matches) {
                    setFiltersCompact(false);
                    return;
                }
                const r = sec.getBoundingClientRect();
                sec.style.setProperty('--fb-left', r.left + 'px');
                sec.style.setProperty('--fb-width', r.width + 'px');
                const compact = r.bottom < 70;
                if (!compact) {
                    const panel = sec.querySelector('.filters-panel');
                    if (panel && panel.offsetHeight)
                        setFiltersPanelH(panel.offsetHeight);
                    setFiltersOpen(false);
                }
                setFiltersCompact(compact);
            };
            const onScroll = () => { if (!raf)
                raf = requestAnimationFrame(update); };
            window.addEventListener('scroll', onScroll, { passive: true });
            window.addEventListener('resize', onScroll);
            update();
            return () => {
                window.removeEventListener('scroll', onScroll);
                window.removeEventListener('resize', onScroll);
                if (raf)
                    cancelAnimationFrame(raf);
            };
        }, []);
        useEffect(() => {
            if (!filtersOpen)
                return;
            const onDown = (e) => {
                const target = e.target;
                if (filtersSectionRef.current && filtersSectionRef.current.contains(target))
                    return;
                if (target && target.closest && target.closest('.dashboard-select-menu, .dashboard-menu'))
                    return;
                setFiltersOpen(false);
            };
            const onKey = (e) => { if (e.key === 'Escape')
                setFiltersOpen(false); };
            document.addEventListener('pointerdown', onDown, true);
            document.addEventListener('keydown', onKey);
            return () => {
                document.removeEventListener('pointerdown', onDown, true);
                document.removeEventListener('keydown', onKey);
            };
        }, [filtersOpen]);
        const filterChips = (() => {
            const out = [];
            const ys = (filterYears || []).map(String).sort();
            if (ys.length) {
                const nums = ys.map(Number);
                const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
                out.push({ key: 'y', label: (ys.length > 2 && contiguous) ? `${ys[0]}–${ys[ys.length - 1]}` : ys.join(', '), clear: () => setFilterYears([]) });
            }
            const ms = (filterMonths || []).map(m => String(m).padStart(2, '0')).sort();
            if (ms.length) {
                const idx = ms.map(m => Number(m) - 1);
                const contiguous = idx.every((n, i) => i === 0 || n === idx[i - 1] + 1);
                const label = ms.length === 1 ? monthNames[idx[0]]
                    : contiguous ? `${monthNames[idx[0]]}–${monthNames[idx[idx.length - 1]]}`
                        : ms.length <= 3 ? idx.map(i => monthNames[i]).join(', ')
                            : `${ms.length} ${t('fMonthsShort')}`;
                out.push({ key: 'm', label, clear: () => setFilterMonths([]) });
            }
            if (normalizeAll(filterAccount) !== ALL_VALUE)
                out.push({ key: 'a', label: filterAccount, clear: () => setFilterAccount(ALL_VALUE) });
            if (normalizeAll(filterCategory) !== ALL_VALUE)
                out.push({ key: 'c', label: filterCategory, clear: () => setFilterCategory(ALL_VALUE) });
            if (normalizeAll(filterSubcategory) !== ALL_VALUE)
                out.push({ key: 's', label: filterSubcategory, clear: () => setFilterSubcategory(ALL_VALUE) });
            if (String(filterNote || '').trim())
                out.push({ key: 'n', label: `«${String(filterNote).trim()}»`, clear: () => { setFilterNote(''); setFilterNoteInput(''); } });
            return out;
        })();
        const anyFilterActive = filterChips.length > 0;
        const quickPeriods = (() => {
            const now = new Date();
            const Y = now.getFullYear();
            const M = now.getMonth() + 1;
            const mm = (n) => String(n).padStart(2, '0');
            const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => mm(a + i));
            return [
                { key: 'thisMonth', label: t('fThisMonth'), years: [String(Y)], months: [mm(M)] },
                { key: 'last3', label: t('fLast3'), years: [String(Y)], months: M >= 3 ? range(M - 2, M) : null, hint: M >= 3 ? '' : t('fLast3Cross') },
                { key: 'ytd', label: t('fYtd'), years: [String(Y)], months: range(1, M) },
                { key: 'lastYear', label: t('fLastYear'), years: [String(Y - 1)], months: [] },
            ];
        })();
        const sameValueSet = (a, b) => (a || []).map(String).sort().join('|') === (b || []).map(String).sort().join('|');
        const filtersBar = React.createElement("div", { className: "filters-bar", role: "toolbar", "aria-label": t('filters') },
            React.createElement("svg", { className: "filters-bar-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                React.createElement("path", { d: "M3 5h18l-7 8v6l-4 2v-8z" })),
            React.createElement("div", { className: "filters-bar-chips" }, anyFilterActive
                ? filterChips.map(c => React.createElement("span", { key: c.key, className: `filters-chip${chipFull === c.key ? ' is-full' : ''}${!chipFull && String(c.label).length <= 5 ? ' is-short' : ''}`, style: { flexShrink: Math.max(1, Math.pow(String(c.label).length, 3) / 100) } },
                    React.createElement("span", { className: "filters-chip-label", title: c.label, onClick: () => setChipFull(k => k === c.key ? '' : c.key) }, c.label),
                    React.createElement("button", { type: "button", className: "filters-chip-x", onClick: c.clear, "aria-label": `${t('fReset')}: ${c.label}`, title: `${t('fReset')}: ${c.label}` }, "✕")))
                : React.createElement("span", { className: "filters-bar-all" }, t('fAllData'))),
            anyFilterActive && React.createElement("button", { type: "button", className: "filters-bar-reset", onClick: resetAllFilters, title: t('fReset'), "aria-label": t('fReset') },
                React.createElement("svg", { className: "fb-ico", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                    React.createElement("path", { d: "M3 12a9 9 0 1 0 3-6.7" }),
                    React.createElement("path", { d: "M3 4v5h5" })),
                React.createElement("span", { className: "fb-txt" }, t('fReset'))),
            React.createElement("button", { type: "button", className: `filters-bar-toggle${filtersOpen ? ' is-open' : ''}`, onClick: () => setFiltersOpen(v => !v), "aria-expanded": filtersOpen, title: t('filters'), "aria-label": t('filters') },
                React.createElement("svg", { className: "fb-ico", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true" },
                    React.createElement("path", { d: "M4 7h10M18 7h2M4 17h4M12 17h8" }),
                    React.createElement("circle", { cx: 16, cy: 7, r: 2 }),
                    React.createElement("circle", { cx: 10, cy: 17, r: 2 })),
                React.createElement("span", { className: "fb-txt" }, t('filters')),
                React.createElement("span", { className: "filters-bar-caret", "aria-hidden": "true" }, filtersOpen ? '▴' : '▾')));
        const bankCardsSelectedMonthKey = (filterYears.length === 1 && filterMonths.length === 1)
            ? `${filterYears[0]}-${filterMonths[0]}` : null;
        const accountCardDataRaw = useAccountCardData(cardFX, fmt, symbol, bankCardsSelectedMonthKey, baseCcy, filterYears, filterMonths, years, monthsList, dataMonthRange);
        // Asset calculations restored from the supplied reference file.
        const assetsData = React.useMemo(() => {
            const isMono = (rowAcc) => isMonobankName(rowAcc);
            const cashEUR = netEUR(rows, r => accEq(r.account, 'Готівка'));
            const euroEUR = netEUR(rows, r => accEq(r.account, 'Euro'));
            const metalsEUR = netEUR(rows, r => accEq(r.account, 'Метали'));
            const dollarUSD = netUSD(rows, r => accEq(r.account, 'Dollar'));
            const depositUAH = netUAH(rows, r => accEq(r.account, 'Депозит'));
            // Налаштування → Активи: які рахунки входять у кожен рядок (без налаштувань — як раніше)
            const assetCfg = pfAssetRowsConfig(pfSettings);
            const accPred = (a) => { const ks = new Set((a.accounts || []).map(pfAccKey)); return r => ks.has(pfAccKey(r.account)); };
            const cryptoCfg = assetCfg.find(a => a.builtin === 'crypto');
            const cryptoAccountUSD = netACC(rows, cryptoCfg ? accPred(cryptoCfg) : (r => accEq(r.account, 'Binance')));
            const tradingEUR = netEUR(rows, r => accEq(r.account, 'Trading'));
            const monoEUR = netEUR(rows, r => isMono(r.account));
            const dkbLEUR = netEUR(rows, r => accEq(r.account, 'DKB (Л)'));
            const dkbAEUR = netEUR(rows, r => isDkbA(r.account));
            // Convert to EUR for totals/percents
            const usdToEurFn = (n) => convertUsdToEur(Number(n || 0), usdToEurFresh, fx);
            const uahToEurFn = (n) => {
                const eurSell = Number.isFinite(eurUahSellFresh) && eurUahSellFresh > 0 ? eurUahSellFresh : Number(window.__monoEurSell);
                if (Number.isFinite(eurSell) && eurSell > 0)
                    return Number(n || 0) / eurSell;
                // Немає курсу — NaN (показується «—» і попередження), а не тихий 0.
                return convertFx(n || 0, 'UAH', 'EUR', fx);
            };
            const dollarEUR = usdToEurFn(dollarUSD);
            const avgBuyPriceUSD = Number(cryptoSettings.avgBuyPriceUSD);
            const adjustmentUSD = Math.max(0, Number(cryptoSettings.adjustmentUSD) || 0);
            const derivedCostUSD = Math.max(0, cryptoAccountUSD - adjustmentUSD);
            const hasManualQuantity = Number.isFinite(cryptoSettings.btcQuantity) && cryptoSettings.btcQuantity > 0;
            const btcAmount = hasManualQuantity
                ? cryptoSettings.btcQuantity
                : (Number.isFinite(avgBuyPriceUSD) && avgBuyPriceUSD > 0 ? derivedCostUSD / avgBuyPriceUSD : 0);
            const cryptoUsdCost = hasManualQuantity ? btcAmount * avgBuyPriceUSD : derivedCostUSD;
            const cryptoUsdMtm = (Number.isFinite(btcUsdt) && btcUsdt > 0)
                ? (btcAmount * btcUsdt)
                : cryptoUsdCost;
            const cryptoProfitUSD = (Number.isFinite(cryptoUsdMtm) ? cryptoUsdMtm : 0) - (Number.isFinite(cryptoUsdCost) ? cryptoUsdCost : 0);
            const cryptoUSDDisplay = cryptoUsdMtm;
            const cryptoEUR = usdToEurFn(cryptoUSDDisplay);
            const depositEUR = uahToEurFn(depositUAH);
            let monoUAH = 0;
            for (const r of rows) {
                // Усі варіанти назви (monobank, mono bank, Монобанк).
                if (!isMonobankName(r.account))
                    continue;
                // Сума в гривнях: з другої колонки Accounts; якщо її немає — з Amount для UAH-рядків.
                let v = accountAmountValue(r);
                if (v == null && String(r.currency || '').toUpperCase() === 'UAH')
                    v = parseOptionalNumber(r.amountRaw);
                if (v == null)
                    continue;
                const typeStr = String(r.type || r["Income/Expense"] || '').toLowerCase();
                if (typeStr.includes('income') || typeStr.includes('transfer-in'))
                    monoUAH += v;
                else if (typeStr.includes('exp') || typeStr.includes('transfer-out'))
                    monoUAH -= v;
            }
            const eurSellForMono = Number.isFinite(eurUahSellFresh) && eurUahSellFresh > 0 ? eurUahSellFresh : Number(window.__monoEurSell);
            const monoForAvailableEUR = (Number.isFinite(eurSellForMono) && eurSellForMono > 0)
                ? monoUAH / eurSellForMono
                : convertFx(monoUAH, 'UAH', 'EUR', fx);
            const ccyToEur = (n, ccy) => {
                const c = String(ccy || 'EUR').toUpperCase();
                if (c === 'EUR')
                    return Number(n || 0);
                if (c === 'USD')
                    return usdToEurFn(n);
                if (c === 'UAH')
                    return uahToEurFn(n);
                return convertFx(Number(n || 0), c, 'EUR', fx);
            };
            const netCcy = (pred, ccy) => { let v = 0; const c = String(ccy || '').toUpperCase(); for (const r of rows) {
                if (pred(r) && String(r.currency || '').toUpperCase() === c)
                    v += typeDelta(r, toNum(r.amountRaw));
            } return v; };
            // Рядки картки «Активи»: показані рядки з налаштувань, у кожного своя сума в EUR для загальної суми й «Доступно»
            const nowDay = new Date();
            const assetRows = assetCfg.filter(a => a.show !== false).map(a => {
                const pred = accPred(a);
                let info = null;
                const type = PF_ASSET_TYPES.includes(a.type) ? a.type : 'bank';
                const ccy = String(a.ccy || 'EUR').toUpperCase();
                const label = String(a.label || '').trim() || (a.builtin ? t(a.builtin) : String((a.accounts || [])[0] || '—'));
                let native, eur, sym;
                if (a.builtin === 'crypto') {
                    native = cryptoUSDDisplay;
                    eur = cryptoEUR;
                    sym = '$';
                }
                else if (type === 'manual') {
                    // Етап 3: ручний актив — остання оцінка мінус знецінення
                    const mv = pfManualValue(a, nowDay);
                    native = mv.value;
                    eur = ccyToEur(native, ccy);
                    sym = CURRENCY_SYMBOL(ccy);
                    info = { kind: 'manual', date: mv.date, stale: mv.stale };
                }
                else if (type === 'debt') {
                    // Етап 3: борг — від'ємний рядок (за графіком платежів або сума − надходження на рахунки з Excel)
                    const paid = a.debtMode === 'account' ? (ccy === 'EUR' ? netEUR(rows, pred) : netCcy(pred, ccy)) : 0;
                    const rem = pfDebtRemaining(a, nowDay, paid);
                    native = rem > 0 ? -rem : 0;
                    eur = ccyToEur(native, ccy);
                    sym = CURRENCY_SYMBOL(ccy);
                    const pay = Number(a.payment);
                    info = { kind: 'debt', monthsLeft: (a.debtMode !== 'account' && pay > 0 && rem > 0) ? Math.ceil(rem / pay) : null, done: rem <= 0 && Number(a.principal) > 0 };
                }
                else if (type === 'currency' || type === 'deposit') {
                    native = netCcy(pred, ccy);
                    eur = ccyToEur(native, ccy);
                    sym = CURRENCY_SYMBOL(ccy);
                    if (type === 'deposit' && a.dep && a.dep.on === true) {
                        // Етап 3: відсотки депозиту, нараховані на сьогодні (після податку)
                        const acc = pfDepositAccrual(a.dep, Math.max(0, native), nowDay);
                        if (a.dep.inExcel === true) {
                            acc.accrued = 0;
                            acc.active = false;
                        }
                        native = native + acc.accrued;
                        eur = ccyToEur(native, ccy);
                        info = { kind: 'deposit', accrued: acc.accrued, daysLeft: acc.daysLeft, ended: acc.ended, endAmount: acc.endAmount, active: acc.active };
                    }
                }
                else {
                    native = netEUR(rows, pred);
                    eur = native;
                    sym = '€';
                    const m = a.mkt || {};
                    if (type === 'metals' && m.on === true && Number(m.grams) > 0 && Number(m.ppg) > 0) {
                        // Етап 3: метали за ринком (вага × ціна за грам); сума з Excel — ціна покупки
                        const mc = String(m.ccy || 'EUR').toUpperCase();
                        const cost = native;
                        native = Number(m.grams) * Number(m.ppg);
                        eur = ccyToEur(native, mc);
                        sym = CURRENCY_SYMBOL(mc);
                        const pd = pfParseDay(m.date);
                        info = { kind: 'metals', plEUR: Number.isFinite(eur) ? eur - cost : NaN, priceDate: pd, priceStale: !!(pd && (nowDay - pd) / 864e5 > 31) };
                    }
                }
                return { id: a.id, builtin: a.builtin || null, type, icon: a.icon || 'bank', label, url: String(a.url || '').trim(), availKey: pfAssetAvailKey(a), native, display: type === 'deposit' ? Math.max(0, native) : native, sym, eur, ccy, info };
            });
            // Картки з Налаштувань, позначені «входить у суму Активів» (рахунки поза рядками Активів і не monobank/DKB)
            const extraCards = [];
            if (Array.isArray(pfSettings.cards)) {
                const seen = new Set();
                for (const c of pfSettings.cards) {
                    if (!c || c.show === false || c.inAssets !== true || pfIsCoreCardAccount(c.account) || pfAssetRowForAccount(c.account, pfSettings))
                        continue;
                    const k = pfAccKey(c.account);
                    if (seen.has(k))
                        continue;
                    seen.add(k);
                    extraCards.push({ key: k, availKey: 'acc:' + k, eur: netEUR(rows, r => pfAccKey(r.account) === k) });
                }
            }
            // Які рахунки не вдалося перевести в EUR через відсутній курс (сума без них неповна).
            const missingFx = [];
            const lacks = (native, eur) => Number.isFinite(Number(native)) && Number(native) !== 0 && !Number.isFinite(eur);
            for (const ar of assetRows) {
                if (lacks(ar.native, ar.eur))
                    missingFx.push(`${ar.label} (${ar.builtin === 'crypto' ? 'USD' : ar.ccy}→EUR)`);
            }
            if (lacks(monoUAH, monoForAvailableEUR))
                missingFx.push('monobank (UAH→EUR)');
            const totalEUR = [...assetRows.map(x => x.eur), ...extraCards.map(x => x.eur), monoForAvailableEUR, dkbLEUR, dkbAEUR].reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
            // Борги (етап 3): для розкладу «Майно · Борги» під загальною сумою
            const hasDebts = assetRows.some(x => x.type === 'debt');
            const debtsEUR = assetRows.filter(x => x.type === 'debt').reduce((a, x) => a + (Number.isFinite(x.eur) ? x.eur : 0), 0);
            const manualEUR = assetRows.filter(x => x.type === 'manual').reduce((a, x) => a + (Number.isFinite(x.eur) ? x.eur : 0), 0);
            // «Майно» (без боргів) — база для часток; «гроші» (без ручних активів і боргів) — база для цілей
            const grossEUR = totalEUR - debtsEUR;
            const liquidEUR = totalEUR - debtsEUR - manualEUR;
            const hasManualOrDebt = hasDebts || assetRows.some(x => x.type === 'manual');
            return {
                cashEUR, euroEUR, metalsEUR, dollarUSD, depositUAH, cryptoAccountUSD, tradingEUR,
                monoEUR, monoUAH, dkbLEUR, dkbAEUR,
                monoForAvailableEUR,
                dollarEUR, cryptoEUR, cryptoUSDDisplay, cryptoUsdCost, cryptoProfitUSD, depositEUR, btcAmount,
                assetRows, extraCards, hasDebts, debtsEUR, manualEUR, grossEUR, liquidEUR, hasManualOrDebt,
                totalEUR, missingFx, fxComplete: missingFx.length === 0
            };
        }, [rows, fx, usdToEurFresh, eurUahSellFresh, btcUsdt, cryptoSettings, t, pfSettings, cloudPlan]);
        const assetsAvailableEUR = React.useMemo(() => {
            const d = assetsData;
            const inc = assetsAvailInc;
            const p = (key, v) => inc[key] ? (Number.isFinite(v) ? v : 0) : 0;
            const monoTerm = inc.mono ? (Number.isFinite(d.monoForAvailableEUR) ? d.monoForAvailableEUR : 0) : 0;
            const dkbLTerm = inc.dkbL ? (Number.isFinite(d.dkbLEUR) ? d.dkbLEUR : 0) : 0;
            const dkbATerm = inc.dkbA ? (Number.isFinite(d.dkbAEUR) ? d.dkbAEUR : 0) : 0;
            // Рядки Активів (з налаштувань) і картки «поза Активами» з плюсиком (ключ acc:<рахунок>)
            let rowsTerm = 0;
            for (const ar of d.assetRows || [])
                rowsTerm += p(ar.availKey, ar.eur);
            let extraTerm = 0;
            if (Array.isArray(pfSettings.cards)) {
                const seen = new Set();
                for (const c of pfSettings.cards) {
                    if (!c || c.show === false || pfIsCoreCardAccount(c.account) || pfAssetRowForAccount(c.account, pfSettings))
                        continue;
                    const k = pfAccKey(c.account);
                    if (seen.has(k) || !inc['acc:' + k])
                        continue;
                    seen.add(k);
                    const v = netEUR(rows, r => pfAccKey(r.account) === k);
                    extraTerm += Number.isFinite(v) ? v : 0;
                }
            }
            return rowsTerm + dkbLTerm + dkbATerm + monoTerm + extraTerm;
        }, [assetsData, assetsAvailInc, pfSettings, rows]);
        // Доступні активи рахуються в EUR; для резерву переводимо їх у вибрану валюту дашборду,
        // щоб ділити суми в одній валюті. Немає курсу — NaN, а не хибне число.
        const assetsAvailableBase = React.useMemo(() => {
            const v = Number(assetsAvailableEUR);
            if (!Number.isFinite(v))
                return NaN;
            if (String(baseCcy || 'EUR').toUpperCase() === 'EUR')
                return v;
            return convertFx(v, 'EUR', baseCcy, fx);
        }, [assetsAvailableEUR, baseCcy, fx]);
        const emergencyFundMonths = React.useMemo(() => {
            const liq = Number(assetsAvailableBase);
            if (!Number.isFinite(liq))
                return null;
            const exp = Number(avgMonthlyExpense) || 0;
            if (exp <= 0)
                return null;
            const mo = liq / exp;
            return Number.isFinite(mo) ? mo : null;
        }, [assetsAvailableBase, avgMonthlyExpense]);
        // Помісячний чистий приріст (доходи − витрати) у €, з даних без фільтрів
        const goalNetByMonth = React.useMemo(() => {
            const baseUp = String(baseCcy || 'EUR').toUpperCase();
            const toEur = (v) => baseUp === 'EUR' ? v : convertFx(v, baseUp, 'EUR', fx);
            return (netWorthSeries || []).map(m => ({ mk: m.mk, net: toEur((Number(m.income) || 0) + (Number(m.expense) || 0)) })).filter(m => Number.isFinite(m.net));
        }, [netWorthSeries, baseCcy, fx]);
        const goalPace = React.useMemo(() => {
            const curMk = monthKey(new Date());
            const done = goalNetByMonth.filter(m => m.mk < curMk).slice(-12);
            if (!done.length)
                return { pace: null, months: 0 };
            return { pace: done.reduce((a, m) => a + m.net, 0) / done.length, months: done.length };
        }, [goalNetByMonth]);
        const computeGoalMetrics = React.useCallback((goal) => {
            if (!goal)
                return { active: false };
            const target = Math.max(0, Number(goal.amount) || 0);
            // Ціль «від усіх Активів» рахується без ручних активів і боргів, якщо в цілі не ввімкнено інше
            const current = goal.pf ? goal.current : goal.base === 'avail' ? assetsAvailableEUR : (goal.withManual === true ? assetsData.totalEUR : assetsData.liquidEUR);
            if (target <= 0)
                return { active: false };
            if (!Number.isFinite(current))
                return { active: true, unavailable: true, target };
            const remaining = Math.max(0, target - current);
            const pctToward = Math.min(100, target > 0 ? (current / target) * 100 : 0);
            const reached = current >= target - 1e-6;
            let daysLeft = null, overdue = false, endValid = false;
            if (goal.date && /^\d{4}-\d{2}-\d{2}$/.test(goal.date)) {
                endValid = true;
                const end = new Date(goal.date + 'T23:59:59');
                const start = new Date();
                start.setHours(0, 0, 0, 0);
                daysLeft = Math.ceil((end.getTime() - start.getTime()) / 86400000);
                overdue = daysLeft < 0 && !reached;
            }
            let monthlyPace = null;
            if (!reached && endValid && daysLeft != null && daysLeft > 0)
                monthlyPace = remaining / (daysLeft / 30.44);
            const actualPace = goal.pf ? (Number.isFinite(goal.pace) ? goal.pace : null) : Number.isFinite(goalPace.pace) ? goalPace.pace : null;
            let etaDate = null;
            if (!reached && actualPace != null && actualPace > 0) {
                const months = remaining / actualPace;
                if (months <= 1200) {
                    etaDate = new Date();
                    etaDate.setDate(1);
                    etaDate.setMonth(etaDate.getMonth() + Math.ceil(months));
                }
            }
            const onTrack = (!reached && monthlyPace != null && actualPace != null) ? actualPace >= monthlyPace : null;
            return { active: true, target, current, remaining, pctToward, reached, daysLeft, endValid, overdue, monthlyPace, actualPace, paceMonths: goal.pf ? 3 : goalPace.months, etaDate, onTrack };
        }, [assetsData.totalEUR, assetsData.liquidEUR, assetsAvailableEUR, goalPace]);
        const financialGoalMetrics = React.useMemo(() => computeGoalMetrics(activeGoal), [computeGoalMetrics, activeGoal]);
        // Графік цілі: оцінка історії бази (поточна сума мінус чистий приріст наступних місяців) + потрібна траєкторія до дати
        const goalChartData = React.useMemo(() => {
            const m = financialGoalMetrics;
            if (!m.active || m.unavailable)
                return null;
            const now = new Date();
            const curMk = monthKey(now);
            const hist = goalNetByMonth.filter(x => x.mk <= curMk);
            const pts = [];
            if (activeGoal && activeGoal.pf) // PFinance: the goal's own accounts at each month end
                pts.push(...(activeGoal.history || []).filter(x => Number.isFinite(x.assets)).slice(-24));
            let after = 0; // чистий приріст після кінця місяця
            for (let k = activeGoal && activeGoal.pf ? -1 : hist.length - 1; k >= 0 && pts.length < 24; k--) {
                const [y, mo] = hist[k].mk.split('-').map(Number);
                const endOfMonth = new Date(y, mo, 0, 23, 59, 59).getTime();
                if (hist[k].mk === curMk) {
                    after += hist[k].net;
                    continue;
                }
                pts.unshift({ t: endOfMonth, assets: m.current - after });
                after += hist[k].net;
            }
            pts.push({ t: now.getTime(), assets: m.current, need: m.endValid && !m.reached && !m.overdue ? m.current : undefined });
            if (m.endValid && !m.reached && !m.overdue)
                pts.push({ t: new Date(goalDateISO + 'T23:59:59').getTime(), need: m.target });
            return pts;
        }, [financialGoalMetrics, goalNetByMonth, goalDateISO, activeGoal]);
        // Мобільний «Огляд» (лише на телефоні): період, витрати проти бюджетів, дохід/заощадження, понад бюджет, останні транзакції
        const mobileOverview = React.useMemo(() => {
            if (!isPhone)
                return null;
            const y = ovAnchor.getFullYear(), m = ovAnchor.getMonth();
            const inPeriod = ovPeriod === 'year' ? (d => d.getFullYear() === y) : (d => d.getFullYear() === y && d.getMonth() === m);
            const now = new Date();
            let income = 0, expense = 0, euroIn = 0, euroOut = 0;
            const byCat = new Map();
            const list = [];
            for (const r of (rows || [])) {
                const d = (r && r.date instanceof Date && !Number.isNaN(r.date.getTime())) ? r.date : null;
                if (!d)
                    continue;
                const inc = isIncome(r), exp = isExpense(r);
                if (inc || exp)
                    list.push(r);
                if (!inPeriod(d))
                    continue;
                if (inc || exp) {
                    const v = Math.abs(Number(amountInBase(r)) || 0);
                    if (inc)
                        income += v;
                    else {
                        expense += v;
                        const c = String(r.category || '').trim() || '—';
                        byCat.set(c, (byCat.get(c) || 0) + v);
                    }
                }
                else if (pfIsSavingsRow(r)) {
                    if (isTransferIn(r))
                        euroIn += Number(amountInBase(r)) || 0;
                    else if (isTransferOut(r))
                        euroOut += Number(amountInBase(r)) || 0;
                }
            }
            const isCurrent = ovPeriod === 'year' ? y === now.getFullYear() : (y === now.getFullYear() && m === now.getMonth());
            const months = ovPeriod === 'year' ? (y < now.getFullYear() ? 12 : (y === now.getFullYear() ? now.getMonth() + 1 : 0)) : 1;
            const budget = (Number(budgetSum) || 0) * months;
            const over = [];
            for (const [cat, b] of Object.entries(budgetsView || {})) {
                const lim = (Number(b) || 0) * months;
                if (!(lim > 0))
                    continue;
                const spent = byCat.get(cat) || 0;
                if (spent > lim)
                    over.push({ cat, spent, lim, over: spent - lim });
            }
            over.sort((a, b) => b.over - a.over);
            let perDay = null, daysLeft = null;
            if (ovPeriod === 'month' && isCurrent && budget > 0) {
                const dim = new Date(y, m + 1, 0).getDate();
                daysLeft = dim - now.getDate() + 1;
                perDay = Math.max(0, budget - expense) / daysLeft;
            }
            list.sort((a, b) => b.date.getTime() - a.date.getTime());
            return { income, expense, savings: euroIn - euroOut, budget, over: over.slice(0, 3), overCount: over.length, perDay, daysLeft, last: list.slice(0, 5), isCurrent };
        }, [isPhone, rows, ovPeriod, ovAnchor, amountInBase, budgetSum, budgetsView]);
        const txStatusView = React.useMemo(() => {
            const L = ({
                uk: { loading: 'дані завантажуються', saving: 'збереження…', ready: 'локально збережено', empty: 'даних ще немає', unavailable: 'сховище недоступне', rows: 'Рядків', source: 'Джерело', imported: 'Імпортовано', rejected: 'Відхилено', undo: 'Скасувати імпорт' },
                de: { loading: 'Daten werden geladen', saving: 'wird gespeichert…', ready: 'lokal gespeichert', empty: 'noch keine Daten', unavailable: 'Speicher nicht verfügbar', rows: 'Zeilen', source: 'Quelle', imported: 'Importiert', rejected: 'Abgelehnt', undo: 'Import rückgängig' },
                en: { loading: 'loading data', saving: 'saving…', ready: 'saved locally', empty: 'no data yet', unavailable: 'storage unavailable', rows: 'Rows', source: 'Source', imported: 'Imported', rejected: 'Rejected', undo: 'Undo import' },
                pl: { loading: 'ładowanie danych', saving: 'zapisywanie…', ready: 'zapisano lokalnie', empty: 'brak danych', unavailable: 'pamięć niedostępna', rows: 'Wiersze', source: 'Źródło', imported: 'Zaimportowano', rejected: 'Odrzucono', undo: 'Cofnij import' },
                es: { loading: 'cargando datos', saving: 'guardando…', ready: 'guardado localmente', empty: 'aún no hay datos', unavailable: 'almacenamiento no disponible', rows: 'Filas', source: 'Fuente', imported: 'Importadas', rejected: 'Rechazadas', undo: 'Deshacer importación' },
                fr: { loading: 'chargement des données', saving: 'enregistrement…', ready: 'enregistré localement', empty: 'pas encore de données', unavailable: 'stockage indisponible', rows: 'Lignes', source: 'Source', imported: 'Importées', rejected: 'Rejetées', undo: 'Annuler l’import' },
                it: { loading: 'caricamento dati', saving: 'salvataggio…', ready: 'salvato in locale', empty: 'ancora nessun dato', unavailable: 'archiviazione non disponibile', rows: 'Righe', source: 'Fonte', imported: 'Importate', rejected: 'Rifiutate', undo: 'Annulla importazione' }
            })[lang];
            const state = txStorageState === 'ready' ? 'ok' : (txStorageState === 'unavailable' ? 'unavailable' : 'stale');
            const details = [];
            if (txStorageMeta) {
                details.push(`${L.rows}: ${Number(txStorageMeta.rowCount) || 0}`);
                if (txStorageMeta.sourceName)
                    details.push(`${L.source}: ${txStorageMeta.sourceName}`);
                if (txStorageMeta.importedAt)
                    details.push(`${L.imported}: ${new Date(txStorageMeta.importedAt).toLocaleString(locale)}`);
                const rejected = Number(txStorageMeta.importReport?.rejectedRows) || 0;
                if (rejected)
                    details.push(`${L.rejected}: ${rejected}`);
            }
            const label = txStorageState === 'ready' && !txStorageMeta ? L.empty : (L[txStorageState] || txStorageState);
            return { label, state, title: details.join('\n'), undo: L.undo };
        }, [txStorageState, txStorageMeta, lang, locale]);
        const txTableCopy = ({
            uk: { date: 'Дата', type: 'Тип', amount: 'Сума', empty: 'Немає даних для відображення за поточними фільтрами.', apply: 'Фільтрувати за значенням', clear: 'Скинути цей фільтр' },
            de: { date: 'Datum', type: 'Typ', amount: 'Betrag', empty: 'Keine Daten für die aktuellen Filter.', apply: 'Nach diesem Wert filtern', clear: 'Diesen Filter zurücksetzen' },
            en: { date: 'Date', type: 'Type', amount: 'Amount', empty: 'No data for the current filters.', apply: 'Filter by this value', clear: 'Clear this filter' },
            pl: { date: 'Data', type: 'Typ', amount: 'Kwota', empty: 'Brak danych dla bieżących filtrów.', apply: 'Filtruj według tej wartości', clear: 'Wyczyść ten filtr' },
            es: { date: 'Fecha', type: 'Tipo', amount: 'Importe', empty: 'No hay datos para los filtros actuales.', apply: 'Filtrar por este valor', clear: 'Quitar este filtro' },
            fr: { date: 'Date', type: 'Type', amount: 'Montant', empty: 'Aucune donnée pour les filtres actuels.', apply: 'Filtrer sur cette valeur', clear: 'Effacer ce filtre' },
            it: { date: 'Data', type: 'Tipo', amount: 'Importo', empty: 'Nessun dato per i filtri attuali.', apply: 'Filtra per questo valore', clear: 'Rimuovi questo filtro' }
        })[lang];
        // ---------- Телефон: «Огляд», «Ще» і нижня панель вкладок ----------
        const ML = (o) => o[lang] || o.uk;
        const mMoney = (v) => Number.isFinite(v) ? `${symbol} ${fmt(Math.round(v))}` : '—';
        const mEur = (v) => Number.isFinite(v) ? `€ ${fmt(Math.round(v))}` : '—';
        const goMobileTx = () => {
            setMobileTab('more');
            setTimeout(() => { try { txSectionRef.current && txSectionRef.current.scrollIntoView({ block: 'start' }); } catch (e) { } }, 60);
        };
        const shiftOvAnchor = (dir) => setOvAnchor(d => ovPeriod === 'year' ? new Date(d.getFullYear() + dir, d.getMonth(), 1) : new Date(d.getFullYear(), d.getMonth() + dir, 1));
        const renderMobileOverview = () => {
            const o = mobileOverview;
            if (!o)
                return null;
            const periodLbl = ovPeriod === 'year' ? String(ovAnchor.getFullYear()) : `${new Intl.DateTimeFormat(locale, { month: 'long' }).format(ovAnchor)} ${ovAnchor.getFullYear()}`;
            const pct = o.budget > 0 ? (o.expense / o.budget) * 100 : null;
            const overBudget = pct != null && pct > 100;
            const R = 34, C = 2 * Math.PI * R;
            const ringPct = pct == null ? 0 : Math.min(100, pct);
            const ringCol = pct == null ? 'var(--muted)' : (overBudget ? '#f87171' : (pct > 85 ? '#fbbf24' : 'var(--accent)'));
            const g = financialGoalMetrics;
            const goalName = activeGoal && activeGoal.name && activeGoal.name.trim() ? activeGoal.name.trim() : t('goalTitle');
            const fmtDay = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
            return React.createElement("section", { className: "m-overview", "data-msec": "overview" },
                React.createElement("div", { className: "m-period" },
                    React.createElement("div", { className: "seg-toggle", "data-pos": ovPeriod === 'year' ? '1' : '0', role: "group" },
                        React.createElement("span", { className: "seg-thumb" }),
                        React.createElement("button", { type: "button", className: `seg-btn${ovPeriod === 'month' ? ' is-active' : ''}`, onClick: () => setOvPeriod('month') }, ML({ uk: 'Місяць', de: 'Monat', en: 'Month', pl: 'Miesiąc', es: 'Mes', fr: 'Mois', it: 'Mese' })),
                        React.createElement("button", { type: "button", className: `seg-btn${ovPeriod === 'year' ? ' is-active' : ''}`, onClick: () => setOvPeriod('year') }, ML({ uk: 'Рік', de: 'Jahr', en: 'Year', pl: 'Rok', es: 'Año', fr: 'Année', it: 'Anno' }))),
                    React.createElement("div", { className: "m-period-nav" },
                        React.createElement("button", { type: "button", className: "m-nav-btn", onClick: () => shiftOvAnchor(-1), "aria-label": ML({ uk: 'Попередній', de: 'Zurück', en: 'Previous', pl: 'Poprzednia', es: 'Anterior', fr: 'Précédent', it: 'Precedente' }) }, '‹'),
                        React.createElement("span", { className: "m-period-lbl" }, periodLbl),
                        React.createElement("button", { type: "button", className: "m-nav-btn", onClick: () => shiftOvAnchor(1), "aria-label": ML({ uk: 'Наступний', de: 'Weiter', en: 'Next', pl: 'Następna', es: 'Siguiente', fr: 'Suivant', it: 'Successivo' }) }, '›'))),
                React.createElement("button", { type: "button", className: "m-card m-hero bg-zinc-900 rounded-2xl", onClick: () => setMobileTab('assets') },
                    React.createElement("span", { className: "m-label" }, ML({ uk: 'Усього грошей', de: 'Gesamtvermögen', en: 'Total money', pl: 'Wszystkie pieniądze', es: 'Dinero total', fr: 'Argent total', it: 'Denaro totale' })),
                    React.createElement("span", { className: "m-hero-value" }, mEur(assetsData.totalEUR)),
                    React.createElement("span", { className: "m-sub" }, t('availableShort'), ' ', React.createElement("b", null, mEur(assetsAvailableEUR)))),
                React.createElement("button", { type: "button", className: "m-card m-spend bg-zinc-900 rounded-2xl", onClick: () => setMobileTab('spend') },
                    React.createElement("svg", { className: "m-ring", viewBox: "0 0 80 80", "aria-hidden": "true" },
                        React.createElement("circle", { cx: 40, cy: 40, r: R, className: "m-ring-track" }),
                        React.createElement("circle", { cx: 40, cy: 40, r: R, className: "m-ring-fill", stroke: ringCol, strokeDasharray: `${(ringPct / 100) * C} ${C}`, transform: "rotate(-90 40 40)" }),
                        React.createElement("text", { x: 40, y: 40, dy: "0.35em", textAnchor: "middle", className: "m-ring-pct" }, pct == null ? '—' : `${Math.round(pct)}%`)),
                    React.createElement("span", { className: "m-spend-body" },
                        React.createElement("span", { className: "m-label" }, ML({ uk: 'Витрати', de: 'Ausgaben', en: 'Expenses', pl: 'Wydatki', es: 'Gastos', fr: 'Dépenses', it: 'Spese' })),
                        React.createElement("span", { className: "m-value is-exp" }, mMoney(o.expense)),
                        o.budget > 0
                            ? React.createElement("span", { className: "m-sub" }, ML({ uk: 'бюджет', de: 'Budget', en: 'budget', pl: 'budżet', es: 'presupuesto', fr: 'budget', it: 'budget' }), ' ', mMoney(o.budget), ' · ', overBudget
                                ? React.createElement("b", { className: "is-bad" }, ML({ uk: 'понад на', de: 'darüber um', en: 'over by', pl: 'przekroczono o', es: 'excedido en', fr: 'dépassé de', it: 'superato di' }), ' ', mMoney(o.expense - o.budget))
                                : React.createElement("b", null, ML({ uk: 'залишок', de: 'Rest', en: 'left', pl: 'zostało', es: 'restante', fr: 'restant', it: 'rimanente' }), ' ', mMoney(o.budget - o.expense)))
                            : React.createElement("span", { className: "m-sub" }, ML({ uk: 'Місячні бюджети не задані', de: 'Keine Monatsbudgets', en: 'No monthly budgets set', pl: 'Brak ustawionych budżetów miesięcznych', es: 'No hay presupuestos mensuales', fr: 'Aucun budget mensuel défini', it: 'Nessun budget mensile impostato' })),
                        o.perDay != null && React.createElement("span", { className: "m-sub" }, ML({ uk: 'можна', de: 'möglich', en: 'allowed', pl: 'dozwolone', es: 'permitido', fr: 'autorisé', it: 'consentito' }), ' ', React.createElement("b", null, mMoney(o.perDay)), ML({ uk: ' на день, ще ', de: ' pro Tag, noch ', en: ' per day, ', pl: ' dziennie, ', es: ' al día, ', fr: ' par jour, ', it: ' al giorno, ' }), o.daysLeft, ML({ uk: ' дн.', de: ' Tg.', en: ' days left', pl: ' dni zostało', es: ' días restantes', fr: ' jours restants', it: ' giorni rimanenti' })))),
                React.createElement("div", { className: "m-duo" },
                    React.createElement("div", { className: "m-card m-mini bg-zinc-900 rounded-2xl" },
                        React.createElement("span", { className: "m-label" }, ML({ uk: 'Дохід', de: 'Einnahmen', en: 'Income', pl: 'Przychody', es: 'Ingresos', fr: 'Revenus', it: 'Entrate' })),
                        React.createElement("span", { className: "m-value is-inc" }, mMoney(o.income))),
                    React.createElement("div", { className: "m-card m-mini bg-zinc-900 rounded-2xl" },
                        React.createElement("span", { className: "m-label" }, t('savings')),
                        React.createElement("span", { className: "m-value" }, mMoney(o.savings)))),
                o.budget > 0 && React.createElement("button", { type: "button", className: "m-card m-over bg-zinc-900 rounded-2xl", onClick: () => setMobileTab('spend') },
                    React.createElement("span", { className: "m-card-title" }, ML({ uk: 'Понад бюджет', de: 'Über Budget', en: 'Over budget', pl: 'Budżet przekroczony', es: 'Presupuesto excedido', fr: 'Budget dépassé', it: 'Budget superato' }), o.overCount > 0 && React.createElement("span", { className: "m-count" }, o.overCount)),
                    o.over.length === 0
                        ? React.createElement("span", { className: "m-sub" }, ML({ uk: 'Усі категорії в межах бюджету', de: 'Alle Kategorien im Budget', en: 'All categories within budget', pl: 'Wszystkie kategorie w budżecie', es: 'Todas las categorías dentro del presupuesto', fr: 'Toutes les catégories dans le budget', it: 'Tutte le categorie entro il budget' }))
                        : o.over.map(x => React.createElement("span", { key: x.cat, className: "m-over-row" },
                            React.createElement("span", { className: "m-over-head" },
                                React.createElement("span", { className: "m-over-cat" }, x.cat),
                                React.createElement("span", { className: "m-over-amt" }, '+', mMoney(x.over))),
                            React.createElement("span", { className: "m-bar" },
                                React.createElement("span", { className: "m-bar-fill is-bad", style: { width: '100%' } }),
                                React.createElement("span", { className: "m-bar-mark", style: { left: `${Math.max(4, Math.min(100, (x.lim / x.spent) * 100))}%` } }))))),
                g && g.active && !g.unavailable && React.createElement("button", { type: "button", className: "m-card m-goal bg-zinc-900 rounded-2xl", onClick: () => setMobileTab('assets') },
                    React.createElement("span", { className: "m-card-title" }, goalName, React.createElement("span", { className: "m-goal-pct" }, `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(g.pctToward)}%`)),
                    React.createElement("span", { className: "m-bar" },
                        React.createElement("span", { className: "m-bar-fill", style: { width: `${Math.max(0, Math.min(100, g.pctToward))}%` } })),
                    React.createElement("span", { className: "m-sub" },
                        mEur(g.current), ' / ', mEur(g.target),
                        g.reached ? React.createElement("b", { className: "is-good" }, ' · ', t('goalReached'))
                            : g.onTrack === true ? React.createElement("b", { className: "is-good" }, ' · ', ML({ uk: 'Встигаєте', de: 'Im Plan', en: 'On track', pl: 'Zgodnie z planem', es: 'En camino', fr: 'Dans les temps', it: 'In linea' }))
                                : g.onTrack === false ? React.createElement("b", { className: "is-bad" }, ' · ', ML({ uk: 'Не встигаєте', de: 'Nicht im Plan', en: 'Behind', pl: 'Opóźnienie', es: 'Con retraso', fr: 'En retard', it: 'In ritardo' }))
                                    : null)),
                React.createElement("div", { className: "m-card m-last bg-zinc-900 rounded-2xl" },
                    React.createElement("span", { className: "m-card-title" }, ML({ uk: 'Останні транзакції', de: 'Letzte Transaktionen', en: 'Latest transactions', pl: 'Ostatnie transakcje', es: 'Últimas transacciones', fr: 'Dernières transactions', it: 'Ultime transazioni' })),
                    o.last.length === 0 ? React.createElement("span", { className: "m-sub" }, ML({ uk: 'Транзакцій немає', de: 'Keine Transaktionen', en: 'No transactions', pl: 'Brak transakcji', es: 'Sin transacciones', fr: 'Aucune transaction', it: 'Nessuna transazione' })) : o.last.map((r, i) => {
                        const inc = isIncome(r);
                        const v = Math.abs(Number(amountInBase(r)) || 0);
                        const cat = (r.category || '').trim() || '—';
                        const sub = [(r.subcategory || '').trim(), (r.account || '').trim()].filter(Boolean).join(' · ');
                        return React.createElement("div", { key: i, className: "m-tx-row" },
                            React.createElement("span", { className: "m-tx-date" }, fmtDay.format(r.date)),
                            React.createElement("span", { className: "m-tx-meta" },
                                React.createElement("span", { className: "m-tx-cat" }, cat),
                                sub && React.createElement("span", { className: "m-tx-sub" }, sub)),
                            React.createElement("span", { className: `m-tx-amt ${inc ? 'is-inc' : 'is-exp'}` }, inc ? '+' : '−', mMoney(v)));
                    }),
                    React.createElement("button", { type: "button", className: "m-link", onClick: goMobileTx }, ML({ uk: 'Усі транзакції', de: 'Alle Transaktionen', en: 'All transactions', pl: 'Wszystkie transakcje', es: 'Todas las transacciones', fr: 'Toutes les transactions', it: 'Tutte le transazioni' }), ' ›')));
        };
        const renderMobileMore = () => React.createElement("section", { className: "m-more", "data-msec": "more" },
            React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: toggleCalendar }, ML({ uk: 'Календар', de: 'Kalender', en: 'Calendar', pl: 'Kalendarz', es: 'Calendario', fr: 'Calendrier', it: 'Calendario' }), React.createElement("span", null, '›')),
            !PF_PUBLIC && React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: toggleCar }, ML({ uk: 'Автомобіль', de: 'Auto', en: 'Car', pl: 'Samochód', es: 'Coche', fr: 'Voiture', it: 'Auto' }), React.createElement("span", null, '›')),
            !PF_PUBLIC && React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: toggleSalary }, ML({ uk: 'Зарплатні відомості', de: 'Gehaltsabrechnungen', en: 'Payslips', pl: 'Odcinki płacowe', es: 'Nóminas', fr: 'Fiches de paie', it: 'Buste paga' }), React.createElement("span", null, '›')),
            React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: goMobileTx }, t('transactions'), React.createElement("span", null, '›')),
            React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: openGuide }, ML({ uk: 'Інструкція', de: 'Anleitung', en: 'User guide', pl: 'Instrukcja', es: 'Guía de uso', fr: 'Guide d’utilisation', it: 'Guida' }), React.createElement("span", null, '›')),
            React.createElement("button", { type: "button", className: "m-card m-more-btn bg-zinc-900 rounded-2xl", onClick: openSettings }, ML({ uk: 'Налаштування', de: 'Einstellungen', en: 'Settings', pl: 'Ustawienia', es: 'Ajustes', fr: 'Paramètres', it: 'Impostazioni' }), React.createElement("span", null, '›')));
        const M_TABS = [
            { k: 'overview', l: { uk: 'Огляд', de: 'Übersicht', en: 'Overview', pl: 'Przegląd', es: 'Resumen', fr: 'Aperçu', it: 'Panoramica' }, s: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>' },
            { k: 'spend', l: { uk: 'Витрати', de: 'Ausgaben', en: 'Spending', pl: 'Wydatki', es: 'Gastos', fr: 'Dépenses', it: 'Spese' }, s: '<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>' },
            { k: 'trends', l: { uk: 'Тренди', de: 'Trends', en: 'Trends', pl: 'Trendy', es: 'Tendencias', fr: 'Tendances', it: 'Tendenze' }, s: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
            { k: 'assets', l: { uk: 'Активи', de: 'Vermögen', en: 'Assets', pl: 'Aktywa', es: 'Activos', fr: 'Actifs', it: 'Attività' }, s: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>' },
            { k: 'more', l: { uk: 'Ще', de: 'Mehr', en: 'More', pl: 'Więcej', es: 'Más', fr: 'Plus', it: 'Altro' }, s: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>' }
        ];
        const renderMobileTabbar = () => React.createElement("nav", { className: "m-tabbar", "aria-label": ML({ uk: 'Розділи', de: 'Bereiche', en: 'Sections', pl: 'Sekcje', es: 'Secciones', fr: 'Sections', it: 'Sezioni' }) }, M_TABS.map(tb => React.createElement("button", { key: tb.k, type: "button", className: `m-tab${mobileTab === tb.k ? ' is-active' : ''}`, "aria-current": mobileTab === tb.k ? 'page' : undefined, onClick: () => setMobileTab(tb.k) },
            React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", dangerouslySetInnerHTML: { __html: tb.s } }),
            React.createElement("span", null, ML(tb.l)))));
        return (React.createElement(React.Fragment, null,
            React.createElement(CalendarDashboard, { isVisible: showCalendar, onClose: closeCalendar, lang: lang, locale: locale, rows: rows }),
            isPhone && renderMobileTabbar(),
            !PF_PUBLIC && React.createElement(CarDashboard, { isVisible: showCar, onClose: () => setShowCar(false), lang: lang, locale: locale, rows: rows, amountInBase: amountInBase, symbol: symbol, fuelPrices: fuelPrices, tkPrices: tkPrices, tkError: tkError, tkOn: !!pfTkKey(), onRefreshTk: () => updateTkPrices(true), fuelLand: fuelLand, mainLand: pfMainLand, onSetFuelLand: setFuelLand, onSetFuelPrices: (d, e5, e10) => { const np = { diesel: d, e5, e10, updated: Date.now(), source: 'manual', isEstimate: false, land: fuelLand }; setFuelPrices(np); try { localStorage.setItem(pfFuelKey(fuelLand), JSON.stringify(np)); } catch (e) { } } }),
            !PF_PUBLIC && React.createElement(SalaryDashboard, { isVisible: showSalary, onClose: () => setShowSalary(false), lang: lang, locale: locale }),
            React.createElement(GuideDashboard, { isVisible: showGuide, onClose: closeGuide, lang: lang }),
            React.createElement(SettingsDashboard, { isVisible: showSettings, onClose: closeSettings, lang: lang, locale: locale, accounts: pfAccountNames, baseCcy: baseCcy }),
            React.createElement(PfPrivacyPill, { lang: lang }),
            window.PFinanceCloudDialog && React.createElement(window.PFinanceCloudDialog, { isVisible: showCloud, onClose: () => { setShowCloud(false); setCloudOn(!!window.PFinanceCloud.session()); if (!window.PFinanceCloud.session()) setCloudPlan(null); }, onSignOut: () => { setCloudOn(false); setCloudPlan(null); }, lang: lang, locale: locale, onLoad: loadFromCloud, loadedAt: cloudLoadedAt, records: cloudRecords }),
            React.createElement("div", { className: "dashboard-shell min-h-screen bg-zinc-950 text-zinc-100 p-4 space-y-4", "data-mtab": isPhone ? mobileTab : undefined, style: { position: 'relative' } },
                React.createElement("header", { className: "flex flex-col md:flex-row md:items-center md:justify-between gap-3" },
                    React.createElement("h1", { className: "pf-brand", "aria-label": lastTxDate ? `${t('pfCaption')} — ${t('asOf')} ${lastTxDate.toLocaleDateString(locale)}` : t('pfCaption') },
                        React.createElement("button", { type: "button", className: "pf-brand-btn", onClick: openGuide, title: ({ uk: 'Інструкція користування', de: 'Bedienungsanleitung', en: 'User guide', pl: 'Instrukcja', es: 'Guía de uso', fr: 'Guide d’utilisation', it: 'Guida' })[lang] || 'User guide', "aria-label": ({ uk: 'Відкрити інструкцію користування', de: 'Bedienungsanleitung öffnen', en: 'Open the user guide', pl: 'Otwórz instrukcję', es: 'Abrir la guía de uso', fr: 'Ouvrir le guide d’utilisation', it: 'Apri la guida' })[lang] || 'Open the user guide' },
                            React.createElement(PfLogo, { caption: t('pfCaption') })),
                        lastTxDate && React.createElement("span", { className: "pf-brand-sep", "aria-hidden": "true" }),
                        lastTxDate && React.createElement("span", { className: "pf-brand-asof", "aria-hidden": "true" },
                            React.createElement("span", { className: "pf-brand-asof-label" }, t('asOf')),
                            React.createElement("span", { className: "pf-brand-asof-date" }, lastTxDate.toLocaleDateString(locale)))),
                    React.createElement("div", { className: "flex flex-wrap items-center hdr-groups", "data-msec": "more" },
                        React.createElement("div", { className: "hdr-group" },
                            React.createElement("label", { className: "ctrl-icon", title: [t('importExcel'), txStatusView.title || txStatusView.label].filter(Boolean).join('\n'), "aria-label": t('importExcel') },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" }),
                                    React.createElement("path", { d: "M14 2v4a2 2 0 0 0 2 2h4" }),
                                    React.createElement("path", { d: "M12 12v6" }),
                                    React.createElement("path", { d: "m15 15-3-3-3 3" })),
                                React.createElement("input", { className: "ctrl-icon-input", type: "file", accept: ".xlsx,.xls", disabled: txStorageState === 'loading' || txStorageState === 'saving', onChange: (e) => { const fl = e.target.files; const f = (fl && fl.length > 0) ? fl[0] : null; if (f) {
                                        onFile(f);
                                    } e.target.value = ''; } })),
                            window.PFinanceCloud && React.createElement("button", { type: "button", className: `ctrl-icon-btn pfc-toggle-btn${cloudOn ? ' is-on' : ''}`, onClick: () => setShowCloud(true), title: ({ uk: 'Дані з PFinance', de: 'Daten aus PFinance', en: 'Data from PFinance' })[lang] || 'Data from PFinance', "aria-label": ({ uk: 'Дані з PFinance', de: 'Daten aus PFinance', en: 'Data from PFinance' })[lang] || 'Data from PFinance', "aria-pressed": showCloud },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" }),
                                    cloudOn ? React.createElement("path", { d: "m9 14 2 2 4-4" }) : React.createElement("path", { d: "M12 12v5m-2.5-2.5h5" }))),
                            React.createElement("button", { type: "button", className: "ctrl-icon-btn", onClick: refreshAllFx, title: `${t('refreshFx')} · ${fxHealth.label}${fxHealth.detail ? `\n${fxHealth.detail}` : ''}`, "aria-label": t('refreshFx') },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }),
                                    React.createElement("path", { d: "M21 3v5h-5" }),
                                    React.createElement("path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }),
                                    React.createElement("path", { d: "M8 16H3v5" })))),
                        React.createElement("div", { className: "hdr-group" },
                            !PF_PUBLIC && React.createElement("button", { type: "button", className: "ctrl-icon-btn car-toggle-btn", onClick: toggleCar, title: ({ uk: 'Дашборд «Автомобіль»', de: 'Auto-Dashboard', en: 'Car dashboard', pl: 'Panel samochodu', es: 'Panel del coche', fr: 'Tableau de bord voiture', it: 'Dashboard auto' })[lang] || 'Car dashboard', "aria-label": ({ uk: 'Дашборд «Автомобіль»', de: 'Auto-Dashboard', en: 'Car dashboard', pl: 'Panel samochodu', es: 'Panel del coche', fr: 'Tableau de bord voiture', it: 'Dashboard auto' })[lang] || 'Car dashboard', "aria-pressed": showCar },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" }),
                                    React.createElement("path", { d: "M7 14h.01" }),
                                    React.createElement("path", { d: "M17 14h.01" }),
                                    React.createElement("rect", { width: "18", height: "8", x: "3", y: "10", rx: "2" }),
                                    React.createElement("path", { d: "M5 18v2" }),
                                    React.createElement("path", { d: "M19 18v2" }))),
                            !PF_PUBLIC && React.createElement("button", { type: "button", className: "ctrl-icon-btn salary-toggle-btn", onClick: toggleSalary, title: ({ uk: 'Дашборд зарплатних відомостей', de: 'Gehaltsabrechnungs-Dashboard', en: 'Payslip dashboard', pl: 'Panel odcinków płacowych', es: 'Panel de nóminas', fr: 'Tableau des fiches de paie', it: 'Dashboard buste paga' })[lang] || 'Payslip dashboard', "aria-label": ({ uk: 'Дашборд зарплатних відомостей', de: 'Gehaltsabrechnungs-Dashboard', en: 'Payslip dashboard', pl: 'Panel odcinków płacowych', es: 'Panel de nóminas', fr: 'Tableau des fiches de paie', it: 'Dashboard buste paga' })[lang] || 'Payslip dashboard', "aria-pressed": showSalary },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" }),
                                    React.createElement("path", { d: "M14 8H8" }),
                                    React.createElement("path", { d: "M16 12H8" }),
                                    React.createElement("path", { d: "M13 16H8" }))),
                            React.createElement("button", { type: "button", className: "ctrl-icon-btn cal-toggle-btn", onClick: toggleCalendar, title: ({ uk: 'Календар', de: 'Kalender', en: 'Calendar', pl: 'Kalendarz', es: 'Calendario', fr: 'Calendrier', it: 'Calendario' })[lang] || 'Calendar', "aria-label": ({ uk: 'Календар', de: 'Kalender', en: 'Calendar', pl: 'Kalendarz', es: 'Calendario', fr: 'Calendrier', it: 'Calendario' })[lang] || 'Calendar', "aria-pressed": showCalendar },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M8 2v4" }),
                                    React.createElement("path", { d: "M16 2v4" }),
                                    React.createElement("rect", { width: "18", height: "18", x: "3", y: "4", rx: "2" }),
                                    React.createElement("path", { d: "M3 10h18" }),
                                    React.createElement("path", { d: "M8 14h.01" }),
                                    React.createElement("path", { d: "M12 14h.01" }),
                                    React.createElement("path", { d: "M16 14h.01" }),
                                    React.createElement("path", { d: "M8 18h.01" }),
                                    React.createElement("path", { d: "M12 18h.01" }),
                                    React.createElement("path", { d: "M16 18h.01" })))),
                        React.createElement("div", { className: "hdr-group" },
                            React.createElement("div", { className: "ctrl-icon", title: `${t('language')}: ${lang.toUpperCase()}`, "aria-label": t('language') },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "m5 8 6 6" }),
                                    React.createElement("path", { d: "m4 14 6-6 2-3" }),
                                    React.createElement("path", { d: "M2 5h12" }),
                                    React.createElement("path", { d: "M7 2h1" }),
                                    React.createElement("path", { d: "m22 22-5-10-5 10" }),
                                    React.createElement("path", { d: "M14 18h6" })),
                                React.createElement("span", { className: "ci-value" }, lang.toUpperCase()),
                                React.createElement(DashboardSelect, { className: "ctrl-icon-select", value: lang, onChange: (e) => setLang(e.target.value), "aria-label": t('language') },
                                    React.createElement("option", { value: "uk" }, "UA"),
                                    React.createElement("option", { value: "de" }, "DE"),
                                    React.createElement("option", { value: "en" }, "EN"),
                                    React.createElement("option", { value: "pl" }, "PL"),
                                    React.createElement("option", { value: "es" }, "ES"),
                                    React.createElement("option", { value: "fr" }, "FR"),
                                    React.createElement("option", { value: "it" }, "IT"))),
                            React.createElement("div", { className: "ctrl-icon", title: `${t('currency')}: ${baseCcy}`, "aria-label": t('currency') },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("circle", { cx: "8", cy: "8", r: "6" }),
                                    React.createElement("path", { d: "M18.09 10.37A6 6 0 1 1 10.34 18" }),
                                    React.createElement("path", { d: "M7 6h1v4" }),
                                    React.createElement("path", { d: "m16.71 13.88.7.71-2.82 2.82" })),
                                React.createElement("span", { className: "ci-value" }, baseCcy),
                                React.createElement(DashboardSelect, { className: "ctrl-icon-select", value: baseCcy, onChange: e => setBaseCcy(e.target.value), "aria-label": t('currency') }, currencyOptions.map(c => React.createElement("option", { key: c, value: c }, c))))),
                        React.createElement("div", { className: "hdr-group" },
                            React.createElement("button", { type: "button", className: "theme-toggle", onClick: () => setTheme(theme === 'light' ? 'dark' : 'light'), title: theme === 'light' ? t('oled') : t('light'), "aria-label": theme === 'light' ? t('oled') : t('light') }, theme === 'light' ? (React.createElement("svg", { className: "theme-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                React.createElement("path", { d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" }))) : (React.createElement("svg", { className: "theme-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                React.createElement("circle", { cx: "12", cy: "12", r: "4" }),
                                React.createElement("path", { d: "M12 2v2" }),
                                React.createElement("path", { d: "M12 20v2" }),
                                React.createElement("path", { d: "m4.93 4.93 1.41 1.41" }),
                                React.createElement("path", { d: "m17.66 17.66 1.41 1.41" }),
                                React.createElement("path", { d: "M2 12h2" }),
                                React.createElement("path", { d: "M20 12h2" }),
                                React.createElement("path", { d: "m6.34 17.66-1.41 1.41" }),
                                React.createElement("path", { d: "m19.07 4.93-1.41 1.41" })))),
                            React.createElement("button", { type: "button", className: "theme-toggle", "data-fs-toggle": "true", onClick: toggleFullscreen, title: (({ uk: 'Повноекранний режим (F)', de: 'Vollbildmodus (F)', en: 'Fullscreen (F)', pl: 'Pełny ekran (F)', es: 'Pantalla completa (F)', fr: 'Plein écran (F)', it: 'Schermo intero (F)' })[lang]) || 'Fullscreen (F)', "aria-label": (({ uk: 'Повноекранний режим', de: 'Vollbildmodus', en: 'Fullscreen', pl: 'Pełny ekran', es: 'Pantalla completa', fr: 'Plein écran', it: 'Schermo intero' })[lang]) || 'Fullscreen', "aria-pressed": isFullscreen }, isFullscreen ? (React.createElement("svg", { className: "theme-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                React.createElement("path", { d: "M8 3v3a2 2 0 0 1-2 2H3" }),
                                React.createElement("path", { d: "M21 8h-3a2 2 0 0 1-2-2V3" }),
                                React.createElement("path", { d: "M3 16h3a2 2 0 0 1 2 2v3" }),
                                React.createElement("path", { d: "M16 21v-3a2 2 0 0 1 2-2h3" }))) : (React.createElement("svg", { className: "theme-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                React.createElement("path", { d: "M8 3H5a2 2 0 0 0-2 2v3" }),
                                React.createElement("path", { d: "M21 8V5a2 2 0 0 0-2-2h-3" }),
                                React.createElement("path", { d: "M3 16v3a2 2 0 0 0 2 2h3" }),
                                React.createElement("path", { d: "M16 21h3a2 2 0 0 0 2-2v-3" })))),
                            React.createElement("button", { type: "button", className: "ctrl-icon-btn pf-settings-btn", onClick: openSettings, title: ({ uk: 'Налаштування', de: 'Einstellungen', en: 'Settings', pl: 'Ustawienia', es: 'Ajustes', fr: 'Paramètres', it: 'Impostazioni' })[lang] || 'Settings', "aria-label": ({ uk: 'Налаштування', de: 'Einstellungen', en: 'Settings', pl: 'Ustawienia', es: 'Ajustes', fr: 'Paramètres', it: 'Impostazioni' })[lang] || 'Settings' },
                                React.createElement("svg", { className: "ci-glyph", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                                    React.createElement("path", { d: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" })))))),
                React.createElement("div", { className: "dashboard-content-grid" },
                    React.createElement("main", { className: "dashboard-main-column" },
                        isPhone && renderMobileOverview(),
                        isPhone && renderMobileMore(),
                        React.createElement("section", { className: "kpi-grid", "data-msec": "trends" },
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 62 } },
                                React.createElement("div", { className: "label", style: { cursor: 'pointer', userSelect: 'none', borderBottom: showWaterfall ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: 1, transition: 'border-color .2s', display: 'inline-block' }, onClick: () => setShowWaterfall(v => !v), title: showWaterfall ? t('cashFlowWaterfall') + ' ✕' : t('cashFlowWaterfall') }, t('incomeTotal')),
                                React.createElement("div", { className: "value" },
                                    symbol,
                                    " ",
                                    fmt(incomeTotal)),
                                React.createElement("div", { style: { position: 'absolute', left: 8, right: 8, bottom: -8, height: 60, overflow: 'hidden' } },
                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                        React.createElement(BarChart, { data: incomeByYearSeriesAll, margin: { left: 0, right: 52, top: 0, bottom: 14 } },
                                            React.createElement(XAxis, { dataKey: "x", tick: { fill: 'var(--tick)', fontSize: 11, dy: 1 }, axisLine: false, tickLine: false, interval: (incomeByYearSeriesAll || []).length > 14 ? 2 : (incomeByYearSeriesAll || []).length > 9 ? 1 : 0, tickFormatter: formatKpiYearTick, height: 18 }),
                                            React.createElement(YAxis, { hide: true }),
                                            React.createElement(Tooltip, { cursor: { fill: 'rgba(255,255,255,0.06)' }, content: ({ active, payload }) => {
                                                    if (!active || !payload || !payload.length)
                                                        return null;
                                                    const year = payload[0]?.payload?.x;
                                                    const yoy = year ? incomeYoYByYear.get(String(year)) : null;
                                                    if (yoy == null || !Number.isFinite(yoy))
                                                        return null;
                                                    const text = `${yoy > 0 ? '▲' : '▼'} ${Math.abs(Math.round(yoy))}%`;
                                                    return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, padding: '4px 8px', color: 'var(--tooltip-text)', boxShadow: 'var(--tooltip-shadow)' } }, text));
                                                } }),
                                            React.createElement(Bar, { dataKey: "y", radius: [5, 5, 0, 0], fill: "#93c5fd" })))),
                                Number.isFinite(incomeYoYPct) && (React.createElement("div", { className: "kpi-pct", title: t('yoyChange') },
                                    incomeYoYPct > 0 ? '▲' : '▼',
                                    " ",
                                    new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.abs(incomeYoYPct)),
                                    "%"))),
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 62 } },
                                React.createElement("div", { className: "label", style: { cursor: 'pointer', userSelect: 'none', borderBottom: showExpenseTopBlock ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: 1, transition: 'border-color .2s', display: 'inline-block' }, onClick: () => setShowExpenseTopBlock(v => !v), title: showExpenseTopBlock ? `${t('topExpensesTitle')} · ${t('expenseAnomaliesTitle')} — ✕` : `${t('expenseTotal')} — ${t('topExpensesTitle')} / ${t('expenseAnomaliesTitle')}` }, t('expenseTotal')),
                                React.createElement("div", { className: "value" },
                                    symbol,
                                    " ",
                                    fmt(expenseTotal)),
                                incomeTotal > 0 && (React.createElement("div", { className: "kpi-pct", title: t('shareOfIncome') },
                                    new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format((expenseTotal / incomeTotal) * 100),
                                    "%")),
                                React.createElement("div", { style: { position: 'absolute', left: 8, right: 8, bottom: -8, height: 60, overflow: 'hidden' } },
                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                        React.createElement(BarChart, { data: expenseByYearSeriesAll, margin: { left: 0, right: 52, top: 0, bottom: 14 } },
                                            React.createElement(XAxis, { dataKey: "x", tick: { fill: 'var(--tick)', fontSize: 11, dy: 1 }, axisLine: false, tickLine: false, interval: (expenseByYearSeriesAll || []).length > 14 ? 2 : (expenseByYearSeriesAll || []).length > 9 ? 1 : 0, tickFormatter: formatKpiYearTick, height: 18 }),
                                            React.createElement(YAxis, { hide: true }),
                                            React.createElement(Tooltip, { cursor: { fill: 'rgba(255,255,255,0.06)' }, content: ({ active, payload }) => {
                                                    if (!active || !payload || !payload.length)
                                                        return null;
                                                    const year = payload[0]?.payload?.x;
                                                    const yoy = year ? expenseYoYByYear.get(String(year)) : null;
                                                    if (yoy == null || !Number.isFinite(yoy))
                                                        return null;
                                                    const text = `${yoy > 0 ? '▲' : '▼'} ${Math.abs(Math.round(yoy))}%`;
                                                    return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, padding: '4px 8px', color: 'var(--tooltip-text)', boxShadow: 'var(--tooltip-shadow)' } }, text));
                                                } }),
                                            React.createElement(Bar, { dataKey: "y", radius: [5, 5, 0, 0], fill: "#fca5a5" }))))),
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 62 } },
                                React.createElement("div", { className: "label" }, t('balance')),
                                React.createElement("div", { className: "value" },
                                    symbol,
                                    " ",
                                    fmt(net)),
                                incomeTotal > 0 && React.createElement("div", { className: "kpi-sub", title: `${t('savingsRate')} = ${t('shareOfIncome')} · ${symbol} ${fmt(Math.round(avgMonthlyIncome - avgMonthlyExpense))}/m` },
                                    React.createElement("span", null, t('savingsRate')),
                                    " ",
                                    React.createElement("b", { style: { color: overallSavingsRate >= 20 ? '#34d399' : overallSavingsRate >= 10 ? '#fbbf24' : '#f87171' } }, fmtPct1.format(overallSavingsRate), "%")),
                                React.createElement("div", { style: { position: 'absolute', left: 8, right: 8, bottom: -8, height: 60, overflow: 'hidden' } },
                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                        React.createElement(AreaChart, { data: balanceMonthlySeries, margin: { left: 0, right: 0, top: 4, bottom: 14 } },
                                            React.createElement("defs", null,
                                                React.createElement("linearGradient", { id: "balGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                                    React.createElement("stop", { offset: "0%", stopColor: "#60a5fa", stopOpacity: 0.45 }),
                                                    React.createElement("stop", { offset: "100%", stopColor: "#60a5fa", stopOpacity: 0.05 }))),
                                            React.createElement(XAxis, { dataKey: "x", hide: true }),
                                            React.createElement(YAxis, { hide: true }),
                                            React.createElement(Area, { type: "monotone", dataKey: "y", stroke: "#60a5fa", strokeWidth: 2, fill: "url(#balGrad)", dot: false }),
                                            React.createElement(ReferenceLine, { y: 0, stroke: "var(--grid)", strokeDasharray: "3 3" })))),
                                ),
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 62 } },
                                React.createElement("div", { className: "label" }, t('savings')),
                                React.createElement("div", { className: "value" },
                                    symbol,
                                    " ",
                                    fmt(savingsTotal)),
                                React.createElement("div", { style: { position: 'absolute', left: 8, right: 8, bottom: -8, height: 60, overflow: 'hidden' } },
                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                        React.createElement(AreaChart, { data: savingsMonthlySeries, margin: { left: 0, right: 0, top: 4, bottom: 14 } },
                                            React.createElement("defs", null,
                                                React.createElement("linearGradient", { id: "savGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                                    React.createElement("stop", { offset: "0%", stopColor: "#a78bfa", stopOpacity: 0.45 }),
                                                    React.createElement("stop", { offset: "100%", stopColor: "#a78bfa", stopOpacity: 0.05 }))),
                                            React.createElement(XAxis, { dataKey: "x", hide: true }),
                                            React.createElement(YAxis, { hide: true }),
                                            React.createElement(Area, { type: "monotone", dataKey: "y", stroke: "#a78bfa", strokeWidth: 2, fill: "url(#savGrad)", dot: false })))),
                                incomeTotal > 0 && (React.createElement("div", { className: "kpi-pct", title: t('shareOfIncome') },
                                    new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format((savingsTotal / incomeTotal) * 100),
                                    "%"))),
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card kpi-avg-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 62 } },
                                React.createElement("div", { className: "label" }, t('kpiAvgTitle')),
                                React.createElement("div", { className: "kpi-avg-rows" },
                                    React.createElement("div", { className: "kpi-avg-row is-inc", title: `${t('avgMonthlyIncome')}: ${symbol} ${fmt(avgMonthlyIncome)} · ${symbol} ${fmt(avgDailyIncome)}/d` },
                                        React.createElement("span", { className: "n" }, t('kpiAvgInc')),
                                        React.createElement("span", { className: "v" }, symbol, " ", fmt(avgMonthlyIncome)),
                                        React.createElement("span", { className: "d" }, symbol, " ", fmt(avgDailyIncome), "/d")),
                                    React.createElement("div", { className: "kpi-avg-row is-exp", title: `${t('avgMonthlyExpense')}: ${symbol} ${fmt(avgMonthlyExpense)} · ${symbol} ${fmt(avgDailyExpense)}/d` },
                                        React.createElement("span", { className: "n" }, t('kpiAvgExp')),
                                        React.createElement("span", { className: "v" }, symbol, " ", fmt(avgMonthlyExpense)),
                                        React.createElement("span", { className: "d" }, symbol, " ", fmt(avgDailyExpense), "/d"))),
                                React.createElement("div", { style: { position: 'absolute', left: 8, right: 8, bottom: -8, height: 60, overflow: 'hidden' } },
                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                        React.createElement(AreaChart, { data: (() => { const ex = new Map((monthlyExpenseSeries || []).map(d => [d.x, d.y])); const keys = new Set([...(monthlyIncomeSeries || []).map(d => d.x), ...ex.keys()]); const inc = new Map((monthlyIncomeSeries || []).map(d => [d.x, d.y])); return Array.from(keys).map(x => ({ x, inc: inc.get(x), exp: ex.get(x) })); })(), margin: { left: 0, right: 0, top: 4, bottom: 14 } },
                                            React.createElement("defs", null,
                                                React.createElement("linearGradient", { id: "incMGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                                    React.createElement("stop", { offset: "0%", stopColor: "#93c5fd", stopOpacity: 0.35 }),
                                                    React.createElement("stop", { offset: "100%", stopColor: "#93c5fd", stopOpacity: 0.03 })),
                                                React.createElement("linearGradient", { id: "expMGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                                    React.createElement("stop", { offset: "0%", stopColor: "#fca5a5", stopOpacity: 0.35 }),
                                                    React.createElement("stop", { offset: "100%", stopColor: "#fca5a5", stopOpacity: 0.03 }))),
                                            React.createElement(XAxis, { dataKey: "x", hide: true }),
                                            React.createElement(YAxis, { hide: true }),
                                            React.createElement(Area, { type: "monotone", dataKey: "inc", stroke: "#93c5fd", strokeWidth: 2, fill: "url(#incMGrad)", dot: false, connectNulls: true }),
                                            React.createElement(Area, { type: "monotone", dataKey: "exp", stroke: "#fca5a5", strokeWidth: 2, fill: "url(#expMGrad)", dot: false, connectNulls: true }))))),
                            React.createElement("div", { "data-msec": "trends", className: "card glass kpi kpi-card", style: { gridColumn: 'span 1', position: 'relative', paddingRight: 12, paddingBottom: 52 }, title: t('emergencyFundHint') },
                                React.createElement("div", { className: "label" }, t('emergencyFund')),
                                emergencyFundMonths != null && (React.createElement("div", { className: "kpi-pct kpi-pct-inline", style: { position: 'static', display: 'inline-block', margin: '4px 0 2px', fontSize: 11, whiteSpace: 'nowrap' }, title: `${t('availableShort')}: ${symbol} ${fmt(assetsAvailableBase)} / ${t('avgMonthlyExpense')}: ${symbol} ${fmt(avgMonthlyExpense)}` }, t('emergencyFundTarget'))),
                                React.createElement("div", { className: "value", style: {
                                        color: emergencyFundMonths == null ? 'var(--text)' : (emergencyFundMonths < 1 ? '#f87171' : emergencyFundMonths < 3 ? '#fbbf24' : emergencyFundMonths < 6 ? '#34d399' : '#22c55e')
                                    } }, emergencyFundMonths != null && Number.isFinite(emergencyFundMonths)
                                    ? React.createElement(React.Fragment, null,
                                        new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(emergencyFundMonths),
                                        " ",
                                        React.createElement("span", { style: { fontSize: '0.55em', opacity: 0.85, fontWeight: 600 } }, t('emergencyFundMo')))
                                    : t('emergencyFundNoExpense')),
                                React.createElement("div", { style: { position: 'absolute', left: 12, right: 12, bottom: 10 } },
                                    React.createElement("div", { style: { fontSize: 10, opacity: 0.6, marginBottom: 4, display: 'flex', justifyContent: 'space-between' } },
                                        React.createElement("span", null, "0"),
                                        React.createElement("span", null, "3"),
                                        React.createElement("span", null, "6"),
                                        React.createElement("span", null, "12")),
                                    React.createElement("div", { style: { height: 10, borderRadius: 5, background: 'rgba(255,255,255,.08)', position: 'relative', overflow: 'hidden' } },
                                        React.createElement("div", { style: {
                                                position: 'absolute', left: 0, top: 0, bottom: 0,
                                                width: (emergencyFundMonths != null && Number.isFinite(emergencyFundMonths))
                                                    ? `${Math.min(100, (emergencyFundMonths / 12) * 100)}%`
                                                    : '0%',
                                                background: emergencyFundMonths == null ? '#64748b' : (emergencyFundMonths < 1 ? '#f87171' : emergencyFundMonths < 3 ? '#fbbf24' : emergencyFundMonths < 6 ? '#34d399' : '#22c55e'),
                                                borderRadius: 5,
                                                transition: 'width .35s ease'
                                            } }),
                                        React.createElement("div", { style: { position: 'absolute', left: '25%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,.2)' }, title: "3" }),
                                        React.createElement("div", { style: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,.2)' }, title: "6" }))))),
                        React.createElement("section", { ref: filtersSectionRef, "data-msec": "spend trends more", className: `grid xl:grid-cols-4 gap-4 filters-section${filtersCompact ? ' is-compact' : ''}${filtersOpen ? ' is-open' : ''}`, style: (filtersCompact && filtersPanelH) ? { minHeight: filtersPanelH } : undefined },
                            filtersBar,
                            filtersOpen && React.createElement("div", { className: "filters-backdrop", onClick: () => setFiltersOpen(false), "aria-hidden": "true" }),
                            React.createElement(Card, { className: "bg-zinc-900  rounded-2xl xl:col-span-4 filters-panel", style: { overflow: 'visible' } },
                                React.createElement(CardContent, { style: { overflow: 'visible' } },
                                    React.createElement("button", { type: "button", className: "filters-panel-close", onClick: () => setFiltersOpen(false), "aria-label": t('fClose'), title: t('fClose') }, "✕"),
                                    React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-2 mb-3" },
                                        React.createElement("div", { className: "flex flex-wrap gap-2 mb-3", onMouseLeave: () => brushYears.up() }, years.map((y, idx) => {
                                            const inPreview = brushYears.preview.includes(y);
                                            const active = filterYears.includes(y) || inPreview;
                                            return (React.createElement("button", { key: y, className: "badge " + (active ? 'active' : ''), onMouseDown: (e) => { brushYears.start(idx); e.preventDefault(); }, onMouseEnter: () => brushYears.enter(idx), onClick: (e) => { if (brushYears.cancelClick()) {
                                                    e.preventDefault();
                                                    return;
                                                } setFilterYears([y]); } }, y));
                                        })),
                                        React.createElement("div", { className: "flex flex-wrap gap-2 mb-3 filters-quick" }, quickPeriods.map(p => {
                                            const active = !!p.months && sameValueSet(filterYears, p.years) && sameValueSet(filterMonths, p.months);
                                            return React.createElement("button", { key: p.key, type: "button", className: "badge filters-quick-chip " + (active ? 'active' : ''), disabled: !p.months, title: p.hint || undefined, onClick: () => { if (!p.months)
                                                    return; setFilterYears(p.years); setFilterMonths(p.months); } }, p.label);
                                        })),
                                        anyFilterActive && React.createElement("div", { className: "flex items-center gap-2 filters-reset" },
                                            React.createElement(Button, { onClick: resetAllFilters }, t('resetFilters'))),
                                        React.createElement("div", { className: "flex items-center gap-3 flex-wrap" },
                                            React.createElement("div", { className: "flex items-center gap-2" },
                                                React.createElement("div", { className: "text-xs opacity-70" }, t('month')),
                                                React.createElement("div", { className: "flex flex-wrap gap-1", onMouseLeave: () => brushMonths.up() }, monthsList.map((m, idx) => {
                                                    const inPreview = brushMonths.preview.includes(m);
                                                    const active = filterMonths.includes(m) || inPreview;
                                                    return (React.createElement("button", { key: m, className: "badge " + (active ? 'active' : ''), onMouseDown: (e) => { brushMonths.start(idx); e.preventDefault(); }, onMouseEnter: () => brushMonths.enter(idx), onClick: (e) => { if (brushMonths.cancelClick()) {
                                                            e.preventDefault();
                                                            return;
                                                        } setFilterMonths([m]); } }, monthNames[idx]));
                                                }))),
                                            React.createElement("div", { className: "flex items-center gap-2" },
                                                React.createElement("div", { className: "text-xs opacity-70" }, t('account')),
                                                React.createElement(DashboardSelect, { className: "input", value: filterAccount, onChange: e => setFilterAccount(normalizeAll(e.target.value)), "aria-label": t('account') },
                                                    React.createElement("option", { value: ALL_VALUE }, ALL_LABEL),
                                                    accounts.map(a => React.createElement("option", { key: a, value: a }, a)))),
                                            React.createElement("div", { className: "flex items-center gap-2" },
                                                React.createElement("div", { className: "text-xs opacity-70" }, t('category')),
                                                React.createElement(DashboardSelect, { className: "input", value: filterCategory, onChange: e => setFilterCategory(normalizeAll(e.target.value)), "aria-label": t('category') },
                                                    React.createElement("option", { value: ALL_VALUE }, ALL_LABEL),
                                                    categories.map(a => React.createElement("option", { key: a, value: a }, a)))),
                                            React.createElement("div", { className: "flex items-center gap-2" },
                                                React.createElement("div", { className: "text-xs opacity-70" }, t('subcategory')),
                                                React.createElement(DashboardSelect, { className: "input", value: filterSubcategory, onChange: e => setFilterSubcategory(normalizeAll(e.target.value)), "aria-label": t('subcategory') },
                                                    React.createElement("option", { value: ALL_VALUE }, ALL_LABEL),
                                                    subcategories.map(a => React.createElement("option", { key: a, value: a }, a)))),
                                            React.createElement("div", { className: "flex items-center gap-2", style: { position: 'relative' }, ref: noteInputRef },
                                                React.createElement("div", { className: "text-xs opacity-70" }, t('note')),
                                                React.createElement(Input, { value: filterNoteInput, onChange: e => setFilterNoteInput(e.target.value), onFocus: (e) => {
                                                        setNoteFocused(true);
                                                        setTimeout(() => {
                                                            if (noteInputRef.current && e.target) {
                                                                const containerRect = noteInputRef.current.getBoundingClientRect();
                                                                const inputRect = e.target.getBoundingClientRect();
                                                                setNoteDropdownPos({
                                                                    top: inputRect.bottom + 6,
                                                                    left: containerRect.left + 60
                                                                });
                                                            }
                                                        }, 0);
                                                    }, onBlur: () => setTimeout(() => setNoteFocused(false), 150), placeholder: t('noteContains') || 'contains...' }),
                                                ReactDOM.createPortal((noteFocused && filterNote.trim() && noteSuggestions.length > 0) ? (React.createElement("div", { className: "dashboard-menu dashboard-autocomplete-menu", role: "listbox", "aria-label": t('note'), style: {
                                                        position: 'fixed',
                                                        top: noteDropdownPos.top || 0,
                                                        left: noteDropdownPos.left || 0,
                                                        zIndex: 999999,
                                                        minWidth: 220, maxHeight: 200
                                                    } }, noteSuggestions.map((n, i) => (React.createElement("button", { type: "button", role: "option", key: i, className: "dashboard-menu-option", onMouseDown: () => { setFilterNote(String(n)); setFilterNoteInput(String(n)); } }, String(n)))))) : null, document.body)))),
                                    error && React.createElement("div", { className: "text-sm", style: { color: '#f87171' } }, error),
                                    fxHealth.state === 'unavailable' && React.createElement("div", { className: "text-sm", style: { color: '#f87171' } }, (({ uk: 'Валютний курс недоступний. Залежні показники не розраховуються.', de: 'Wechselkurs nicht verfügbar. Abhängige Werte werden nicht berechnet.', en: 'Exchange rate unavailable. Dependent values are not calculated.', pl: 'Kurs wymiany niedostępny. Zależne wartości nie są obliczane.', es: 'Tipo de cambio no disponible. Los valores dependientes no se calculan.', fr: 'Taux de change indisponible. Les valeurs dépendantes ne sont pas calculées.', it: 'Cambio non disponibile. I valori dipendenti non vengono calcolati.' })[lang] || 'Exchange rate unavailable.'))))),
                        React.createElement("section", { className: "grid xl:grid-cols-4 gap-4 charts-section", "data-msec": "spend trends more" },
                            React.createElement("div", { className: "xl:col-span-4", "data-msec": "trends", style: { display: 'flex', gap: '16px', flexWrap: isMobile ? 'wrap' : 'nowrap', flexDirection: isMobile ? 'column' : 'row' } },
                                React.createElement(Card, { className: "bg-zinc-900  rounded-2xl", style: { flex: '1', minWidth: '0' } },
                                    React.createElement(CardContent, null,
                                        React.createElement("div", { className: "flex items-center justify-between mb-2", style: { flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? '8px' : '0' } },
                                            React.createElement("div", { className: "text-lg font-medium", style: { cursor: 'pointer', userSelect: 'none', borderBottom: showProjection ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: 2, transition: 'border-color .2s' }, onClick: () => setShowProjection(v => !v), title: showProjection ? (t('projectionTitle') + ' — ✕') : (t('trendsTitle') + ' — ' + t('projectionTitle')) }, t('trendsTitle')),
                                            React.createElement("div", { className: "flex items-center gap-3 text-xs opacity-70", style: { flexWrap: 'wrap', justifyContent: isMobile ? 'flex-start' : 'flex-end', rowGap: 6, minWidth: 0, width: isMobile ? '100%' : 'auto' } },
                                                React.createElement("div", { className: "flex items-center gap-2", style: { flexWrap: 'wrap', rowGap: 4 } },
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#60a5fa' } }),
                                                    " ",
                                                    t('incomeTotal'),
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#f87171' } }),
                                                    " ",
                                                    t('expenseTotal'),
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#93c5fd' } }),
                                                    " ",
                                                    t('incomeMA') || 'Income MA',
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#fca5a5' } }),
                                                    " ",
                                                    t('expenseMA') || 'Expense MA',
                                                    partialLegend),
                                                React.createElement("div", { className: "flex items-center gap-2", style: { flex: 'none' } },
                                                    React.createElement("span", null,
                                                        t('maWindow'),
                                                        ":"),
                                                    React.createElement("input", { type: "range", min: "1", max: "12", value: maWindow, onChange: e => setMaWindow(Number(e.target.value)), style: { width: 90, flex: 'none' } }),
                                                    React.createElement("span", { style: { minWidth: 14, textAlign: 'right' } }, maWindow)))),
                                        React.createElement("div", { className: "h-56", style: { display: 'flex', alignItems: 'center' } },
                                            React.createElement(ResponsiveContainer, { width: "100%", height: "90%" },
                                                React.createElement(LineChart, null,
                                                    React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                    React.createElement(XAxis, { tick: { fill: 'var(--tick)' }, dataKey: "mk", type: "category", allowDuplicatedCategory: false, tickFormatter: formatTrendAxisMonth }),
                                                    React.createElement(YAxis, { tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency, width: 80 }),
                                                    React.createElement(Tooltip, { content: (props) => {
                                                            const { active, payload, label } = props || {};
                                                            if (!active || !payload || !payload.length)
                                                                return null;
                                                            const colorForSeries = (it) => {
                                                                // Prefer stroke/color from the line itself — language-agnostic.
                                                                const direct = it && (it.color || it.stroke || (it.payload && it.payload.stroke));
                                                                if (direct)
                                                                    return direct;
                                                                // Fallback: match by dataKey, then by translated name.
                                                                const k = String(it && it.dataKey || '').toLowerCase();
                                                                if (k === 'income')
                                                                    return '#60a5fa';
                                                                if (k === 'expense')
                                                                    return '#f87171';
                                                                const incomeMAName = String(t('incomeMA') || 'Income MA').toLowerCase();
                                                                const expenseMAName = String(t('expenseMA') || 'Expense MA').toLowerCase();
                                                                const incomeName = String(t('incomeTotal') || '').toLowerCase();
                                                                const expenseName = String(t('expenseTotal') || '').toLowerCase();
                                                                const n = String(it && it.name || '').toLowerCase();
                                                                if (incomeMAName && n.startsWith(incomeMAName))
                                                                    return '#93c5fd';
                                                                if (expenseMAName && n.startsWith(expenseMAName))
                                                                    return '#fca5a5';
                                                                if (incomeName && n.startsWith(incomeName))
                                                                    return '#60a5fa';
                                                                if (expenseName && n.startsWith(expenseName))
                                                                    return '#f87171';
                                                                return 'var(--text)';
                                                            };
                                                            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                                React.createElement("div", { style: { fontSize: 12, opacity: .9, marginBottom: 4 } }, formatTrendAxisMonth(label), String(label) >= currentMonthKey ? ` · ${t('partialMonth')}` : ''),
                                                                payload.filter(it => !(it && it.payload && it.payload.__bridge)).map((it, i) => {
                                                                    const c = colorForSeries(it);
                                                                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, it.name),
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(it.value))));
                                                                })));
                                                        } }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "income", name: t('incomeTotal'), data: trendSplit.solid, stroke: "#60a5fa", strokeWidth: 2, dot: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "expense", name: t('expenseTotal'), data: trendSplit.solid, stroke: "#f87171", strokeWidth: 2, dot: false }),
                                                    trendSplit.tail.length > 0 && React.createElement(Line, { type: "linear", dataKey: "income", name: t('incomeTotal'), data: trendSplit.tail, stroke: "#60a5fa", strokeWidth: 1.5, strokeDasharray: "3 4", strokeOpacity: 0.55, dot: partialDot('#60a5fa'), legendType: 'none' }),
                                                    trendSplit.tail.length > 0 && React.createElement(Line, { type: "linear", dataKey: "expense", name: t('expenseTotal'), data: trendSplit.tail, stroke: "#f87171", strokeWidth: 1.5, strokeDasharray: "3 4", strokeOpacity: 0.55, dot: partialDot('#f87171'), legendType: 'none' }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "value", name: `${t('incomeMA') || 'Income MA'} (${maWindow})`, data: incMA, stroke: "#93c5fd", strokeWidth: 2, strokeDasharray: "4 4", dot: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "value", name: `${t('expenseMA') || 'Expense MA'} (${maWindow})`, data: expMA, stroke: "#fca5a5", strokeWidth: 2, strokeDasharray: "4 4", dot: false })))))),
                                React.createElement(Card, { className: "bg-zinc-900  rounded-2xl", style: { flex: '1', minWidth: '0' } },
                                    React.createElement(CardContent, null,
                                        React.createElement("div", { className: "flex items-center justify-between mb-2", style: { flexWrap: 'wrap', gap: 8 } },
                                            React.createElement("div", { className: "text-lg font-medium" }, pubT('salaryTrendsTitle')),
                                            React.createElement("div", { className: "flex items-center gap-3 text-xs opacity-70", style: { minWidth: 0 } },
                                                React.createElement("div", { className: "flex items-center gap-2", style: { flexWrap: 'wrap', rowGap: 4 } },
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#56ab2f' } }),
                                                    " ",
                                                    pubT('salaryA'),
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#0072ff' } }),
                                                    " ",
                                                    pubT('salaryL'),
                                                    React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#9ca3af' } }),
                                                    " ",
                                                    pubT('socialBenefits'),
                                                    salarySplit.tail.length > 0 && partialLegend))),
                                        React.createElement("div", { className: "h-56", style: { display: 'flex', alignItems: 'center' } },
                                            React.createElement(ResponsiveContainer, { width: "100%", height: "90%" },
                                                React.createElement(LineChart, null,
                                                    React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                    React.createElement(XAxis, { tick: { fill: 'var(--tick)' }, dataKey: "mk", type: "category", allowDuplicatedCategory: false, tickFormatter: formatTrendAxisMonth }),
                                                    React.createElement(YAxis, { tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency, width: 80 }),
                                                    React.createElement(Tooltip, { content: (props) => {
                                                            const { active, payload, label } = props || {};
                                                            if (!active || !payload || !payload.length)
                                                                return null;
                                                            const colorForSeries = (seriesName) => {
                                                                if (PF_PUBLIC) {
                                                                    const i = pubIncomeCats.indexOf(seriesName);
                                                                    return i >= 0 ? ['#56ab2f', '#0072ff', '#9ca3af'][i] : 'var(--text)';
                                                                }
                                                                const n = String(seriesName || '').toLowerCase();
                                                                if (n.includes('зарплата а') || n.includes('salary a') || n.includes('gehalt a'))
                                                                    return '#56ab2f';
                                                                if (n.includes('зарплата л') || n.includes('salary l') || n.includes('gehalt l'))
                                                                    return '#0072ff';
                                                                if (n.includes('соц') || n.includes('social') || n.includes('sozial'))
                                                                    return '#9ca3af';
                                                                return 'var(--text)';
                                                            };
                                                            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                                React.createElement("div", { style: { fontSize: 12, opacity: .9, marginBottom: 4 } }, formatTrendAxisMonth(label), String(label) >= currentMonthKey ? ` · ${t('partialMonth')}` : ''),
                                                                payload.filter(it => !(it && it.payload && it.payload.__bridge)).map((it, i) => {
                                                                    const c = colorForSeries(it.name);
                                                                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, it.name),
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(it.value))));
                                                                })));
                                                        } }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "salaryA", name: pubT('salaryA'), data: salarySplit.solid, stroke: "#56ab2f", strokeWidth: 2, dot: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "salaryL", name: pubT('salaryL'), data: salarySplit.solid, stroke: "#0072ff", strokeWidth: 2, dot: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "socialBenefits", name: pubT('socialBenefits'), data: salarySplit.solid, stroke: "#9ca3af", strokeWidth: 2, dot: false }),
                                                    salarySplit.tail.length > 0 && React.createElement(Line, { type: "linear", dataKey: "salaryA", name: pubT('salaryA'), data: salarySplit.tail, stroke: "#56ab2f", strokeWidth: 1.5, strokeDasharray: "3 4", strokeOpacity: 0.55, dot: partialDot('#56ab2f') }),
                                                    salarySplit.tail.length > 0 && React.createElement(Line, { type: "linear", dataKey: "salaryL", name: pubT('salaryL'), data: salarySplit.tail, stroke: "#0072ff", strokeWidth: 1.5, strokeDasharray: "3 4", strokeOpacity: 0.55, dot: partialDot('#0072ff') }),
                                                    salarySplit.tail.length > 0 && React.createElement(Line, { type: "linear", dataKey: "socialBenefits", name: pubT('socialBenefits'), data: salarySplit.tail, stroke: "#9ca3af", strokeWidth: 1.5, strokeDasharray: "3 4", strokeOpacity: 0.55, dot: partialDot('#9ca3af') }))))))),
                            showProjection && React.createElement(Card, { "data-msec": "trends", className: "bg-zinc-900 rounded-2xl xl:col-span-4" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "flex items-center justify-between mb-2", style: { flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? '8px' : '0' } },
                                        React.createElement("div", { className: "text-lg font-medium" }, t('projectionTitle')),
                                        React.createElement("div", { className: "flex flex-wrap items-center gap-3 text-xs opacity-70" },
                                            React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
                                                React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#60a5fa' } }),
                                                " ",
                                                t('incomeTotal'),
                                                React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#f87171' } }),
                                                " ",
                                                t('expenseTotal'),
                                                React.createElement("span", { style: { display: 'inline-flex', width: 14, height: 0, borderBottom: '2px dashed #93c5fd' } }),
                                                " ",
                                                t('projectionIncomePr'),
                                                React.createElement("span", { style: { display: 'inline-flex', width: 14, height: 0, borderBottom: '2px dashed #fca5a5' } }),
                                                " ",
                                                t('projectionExpensePr')),
                                            React.createElement("div", { className: "flex items-center gap-1 flex-wrap" },
                                                React.createElement("span", null,
                                                    t('projectionHorizon'),
                                                    ":"),
                                                [3, 6, 12].map((n) => (React.createElement("button", { key: n, type: "button", onClick: () => setProjectionHorizon(n), style: {
                                                        padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border, rgba(255,255,255,.12))',
                                                        background: projectionHorizon === n ? 'rgba(255,255,255,.12)' : 'transparent', cursor: 'pointer', fontSize: 11
                                                    } }, n)))),
                                            React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
                                                React.createElement("span", null,
                                                    t('projectionBasis'),
                                                    ":"),
                                                React.createElement("input", { type: "range", min: 2, max: Math.max(2, Math.min(24, (monthlySeries || []).length)), value: Math.max(2, Math.min(projectionBasisMonths, (monthlySeries || []).length || 2)), onChange: (e) => setProjectionBasisMonths(Number(e.target.value)), style: { width: isMobile ? '100px' : '120px' } }),
                                                React.createElement("span", null, Math.max(2, Math.min(projectionBasisMonths, (monthlySeries || []).length || 2)))))),
                                    React.createElement("p", { className: "text-xs opacity-60 mb-1" }, t('projectionNote')),
                                    (monthlySeries || []).length < 2 ? (React.createElement("div", { className: "text-sm opacity-70 py-8" }, t('projectionNeedData'))) : (React.createElement(React.Fragment, null,
                                        React.createElement("div", { className: "text-sm mb-2" },
                                            t('projectionNetSum'),
                                            ":",
                                            ' ',
                                            React.createElement("span", { style: { fontWeight: 700, color: projectionNetCumulative >= 0 ? '#4ade80' : '#f87171' } }, axisTickCurrency(projectionNetCumulative))),
                                        React.createElement("div", { className: "h-56", style: { display: 'flex', alignItems: 'center' } },
                                            React.createElement(ResponsiveContainer, { width: "100%", height: "90%" },
                                                React.createElement(LineChart, { data: projectionChartData },
                                                    React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                    React.createElement(XAxis, { tick: { fill: 'var(--tick)' }, dataKey: "mk", type: "category", allowDuplicatedCategory: false, tickFormatter: formatTrendAxisMonth }),
                                                    React.createElement(YAxis, { tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency, width: 80 }),
                                                    React.createElement(Tooltip, { content: (props) => {
                                                            const { active, payload, label } = props || {};
                                                            if (!active || !payload || !payload.length)
                                                                return null;
                                                            const colorForSeries = (it) => {
                                                                const k = it.dataKey;
                                                                if (k === 'incomePr')
                                                                    return '#93c5fd';
                                                                if (k === 'expensePr')
                                                                    return '#fca5a5';
                                                                if (k === 'incomeAct')
                                                                    return '#60a5fa';
                                                                if (k === 'expenseAct')
                                                                    return '#f87171';
                                                                return 'var(--text)';
                                                            };
                                                            const rows = payload.filter((it) => it.value != null && Number.isFinite(Number(it.value)));
                                                            if (!rows.length)
                                                                return null;
                                                            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                                React.createElement("div", { style: { fontSize: 12, opacity: .9, marginBottom: 4 } }, formatTrendAxisMonth(label)),
                                                                rows.map((it, i) => {
                                                                    const c = colorForSeries(it);
                                                                    return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, it.name),
                                                                        React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(it.value))));
                                                                })));
                                                        } }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "incomeAct", name: t('incomeTotal'), stroke: "#60a5fa", strokeWidth: 2, dot: false, connectNulls: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "expenseAct", name: t('expenseTotal'), stroke: "#f87171", strokeWidth: 2, dot: false, connectNulls: false }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "incomePr", name: t('projectionIncomePr'), stroke: "#93c5fd", strokeWidth: 2, strokeDasharray: "5 5", dot: false, connectNulls: true }),
                                                    React.createElement(Line, { type: "monotone", dataKey: "expensePr", name: t('projectionExpensePr'), stroke: "#fca5a5", strokeWidth: 2, strokeDasharray: "5 5", dot: false, connectNulls: true })))))))),
                            showNetWorth && React.createElement(Card, { "data-msec": "trends", className: "bg-zinc-900 rounded-2xl xl:col-span-4" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "flex items-center justify-between mb-2" },
                                        React.createElement("div", { className: "text-lg font-medium" }, t('netWorthTrend')),
                                        React.createElement("div", { className: "flex items-center gap-3 text-xs opacity-70" },
                                            React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: 'var(--accent)' } }),
                                            " ",
                                            t('netWorth'),
                                            React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#60a5fa' } }),
                                            " ",
                                            t('incomeTotal'),
                                            React.createElement("span", { style: { display: 'inline-flex', width: 12, height: 2, background: '#f87171' } }),
                                            " ",
                                            t('expenseTotal'))),
                                    React.createElement("div", { className: "h-56", style: { display: 'flex', alignItems: 'center' } },
                                        React.createElement(ResponsiveContainer, { width: "100%", height: "90%" },
                                            React.createElement(ComposedChart, { data: netWorthSeries, margin: { left: 5, right: 10, top: 10, bottom: 5 } },
                                                React.createElement("defs", null,
                                                    React.createElement("linearGradient", { id: "nwGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
                                                        React.createElement("stop", { offset: "0%", stopColor: "var(--accent)", stopOpacity: 0.3 }),
                                                        React.createElement("stop", { offset: "100%", stopColor: "var(--accent)", stopOpacity: 0.02 }))),
                                                React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                React.createElement(XAxis, { dataKey: "mk", tick: { fill: 'var(--tick)' }, tickFormatter: formatTrendAxisMonth }),
                                                React.createElement(YAxis, { yAxisId: "nw", tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency, width: 80 }),
                                                React.createElement(YAxis, { yAxisId: "bars", orientation: "right", tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency, width: 70 }),
                                                React.createElement(Tooltip, { content: (props) => {
                                                        const { active, payload, label } = props || {};
                                                        if (!active || !payload || !payload.length)
                                                            return null;
                                                        return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                            React.createElement("div", { style: { fontSize: 12, opacity: .9, marginBottom: 4 } }, formatTrendAxisMonth(label)),
                                                            payload.map((it, i) => {
                                                                const c = it.dataKey === 'netWorth' ? 'var(--accent)' : it.dataKey === 'income' ? '#60a5fa' : '#f87171';
                                                                const name = it.dataKey === 'netWorth' ? t('netWorth') : it.dataKey === 'income' ? t('incomeTotal') : t('expenseTotal');
                                                                const v = it.dataKey === 'expense' ? Math.abs(it.value) : it.value;
                                                                return (React.createElement("div", { key: i, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' } },
                                                                    React.createElement("span", { style: { color: c, fontWeight: 700 } }, name),
                                                                    React.createElement("span", { style: { color: c, fontWeight: 700 } }, axisTickCurrency(v))));
                                                            })));
                                                    } }),
                                                React.createElement(Bar, { yAxisId: "bars", dataKey: "income", fill: "#60a5fa", opacity: 0.35, radius: [3, 3, 0, 0] }),
                                                React.createElement(Bar, { yAxisId: "bars", dataKey: "expense", fill: "#f87171", opacity: 0.35, radius: [0, 0, 3, 3] }),
                                                React.createElement(Area, { yAxisId: "nw", type: "monotone", dataKey: "netWorth", stroke: "var(--accent)", strokeWidth: 2.5, fill: "url(#nwGrad)", dot: false }),
                                                React.createElement(ReferenceLine, { yAxisId: "nw", y: 0, stroke: "var(--grid)", strokeDasharray: "3 3" })))))),
                            showWaterfall && React.createElement(Card, { "data-msec": "trends", className: "bg-zinc-900 rounded-2xl xl:col-span-4" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "text-lg font-medium mb-2" }, t('cashFlowWaterfall')),
                                    (() => {
                                        const wfLabelMaxW = Math.ceil(Math.max(40, ...waterfallData.map(d => measureTextWidth(d.name, '12px system-ui, sans-serif')))) + 14;
                                        const wfValueMaxW = Math.ceil(Math.max(40, ...waterfallData.map(d => measureTextWidth(axisTickCurrency(d.kind.startsWith('total') ? d.value : d.value), '11px system-ui, sans-serif')))) + 16;
                                        return (React.createElement("div", { style: { height: Math.max(180, waterfallData.length * 26 + 30) + 'px' } },
                                            React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                                React.createElement(BarChart, { data: waterfallData, layout: "vertical", margin: { left: 10, right: wfValueMaxW, top: 4, bottom: 4 }, barCategoryGap: "20%" },
                                                    React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)", horizontal: false }),
                                                    React.createElement(XAxis, { type: "number", tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency }),
                                                    React.createElement(YAxis, { type: "category", dataKey: "name", width: wfLabelMaxW, tick: { fill: 'var(--tick)', fontSize: 12 }, interval: 0 }),
                                                    React.createElement(Tooltip, { cursor: { fill: 'color-mix(in oklab, var(--accent) 8%, transparent)' }, content: ({ active, payload, label }) => {
                                                            if (!active || !payload || !payload.length)
                                                                return null;
                                                            const d = payload[0]?.payload;
                                                            if (!d)
                                                                return null;
                                                            const isTotal = d.kind?.startsWith('total');
                                                            const color = d.kind === 'income' ? '#60a5fa' : d.kind === 'expense' ? '#f87171' : 'var(--accent)';
                                                            return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                                React.createElement("div", { style: { fontSize: 12, opacity: .8, marginBottom: 4 } }, label),
                                                                React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 12 } },
                                                                    React.createElement("span", { style: { color, fontWeight: 700 } }, isTotal ? axisTickCurrency(d.value) : (d.kind === 'income' ? '+' : '−') + ' ' + axisTickCurrency(d.value)))));
                                                        } }),
                                                    React.createElement(Bar, { dataKey: "base", stackId: "wf", fill: "transparent", isAnimationActive: false }),
                                                    React.createElement(Bar, { dataKey: "value", stackId: "wf", radius: [0, 4, 4, 0], isAnimationActive: true },
                                                        waterfallData.map((d, i) => {
                                                            const fill = d.kind === 'income' ? getCategoryColor(d.name, 'income')
                                                                : d.kind === 'expense' ? getCategoryColor(d.name, 'expense')
                                                                    : d.kind === 'total-income' ? '#3b82f6'
                                                                        : d.value >= 0 ? '#34d399' : '#f87171';
                                                            const opacity = d.kind.startsWith('total') ? 1 : 0.85;
                                                            return React.createElement(Cell, { key: "wf-" + i, fill: fill, opacity: opacity });
                                                        }),
                                                        React.createElement(LabelList, { content: (props) => {
                                                                const { x, y, width, height, value, index } = props;
                                                                const d = waterfallData[index];
                                                                if (!d || !Number.isFinite(value))
                                                                    return null;
                                                                const label = d.kind === 'income' ? '+' + axisTickCurrency(value) : d.kind === 'expense' ? '−' + axisTickCurrency(value) : axisTickCurrency(value);
                                                                return React.createElement("text", { x: (x || 0) + (width || 0) + 6, y: (y || 0) + (height || 0) / 2, dy: 4, fill: "var(--tick)", fontSize: 11 }, label);
                                                            } }))))));
                                    })())),
                            React.createElement("div", { className: "grid gap-4 cat-row", "data-msec": "spend" }, (() => {
                                return (React.createElement(React.Fragment, null,
                                    React.createElement(Card, { className: "bg-zinc-900  rounded-2xl income-donut-card cat-inc" },
                                        React.createElement(CardContent, null,
                                            React.createElement("div", { className: "text-lg font-medium mb-2" }, t('incomeByCat')),
                                            React.createElement("div", { className: "inc-donut", ref: setIncDonutEl }, renderIncomeDonut()))),
                                    React.createElement(Card, { className: "bg-zinc-900 rounded-2xl expense-breakdown-card cat-exp" },
                                        React.createElement(CardContent, null,
                                            React.createElement("div", { className: "expense-card-header" },
                                                React.createElement("div", { className: "text-lg font-medium", style: { cursor: 'pointer', userSelect: 'none', borderBottom: showRecurringBlock ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: 2, transition: 'border-color .2s', display: 'inline-block' }, onClick: () => setShowRecurringBlock(v => !v), title: showRecurringBlock ? `${t('recurringTitle')} — ✕` : `${t('expenseByCat')} — ${t('recurringTitle')}` }, t('expenseByCat')),
                                                React.createElement("div", { className: "expense-payment-split" },
                                                    React.createElement("div", { className: "kpi-pct", style: { position: 'static' } },
                                                        t('cash'),
                                                        " ",
                                                        Math.round(cashExpensePct),
                                                        "%"),
                                                    React.createElement("div", { className: "kpi-pct", style: { position: 'static' } },
                                                        t('cards'),
                                                        " ",
                                                        Math.round(100 - cashExpensePct),
                                                        "%"))),
                                            React.createElement("div", { className: "expense-budget-layout" },
                                                React.createElement("div", { ref: expChartBoxRef, className: "expense-chart-pane", style: { height: CHART_SIZES.expenseCat.height + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
                                                    React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                                        React.createElement(BarChart, { data: expByCategoryDisplay, layout: "vertical", margin: expenseBarChartMargin, onClick: (data) => {
                                                                if (data && data.activePayload && data.activePayload.length > 0) {
                                                                    const payload = data.activePayload[0].payload;
                                                                    if (payload && payload.name) {
                                                                        const categoryName = String(payload.name).trim();
                                                                        const normalizedName = normalizeAll(categoryName);
                                                                        const closing = filterCategory === normalizedName && filterCategory !== ALL_VALUE;
                                                                        setFilterCategory(closing ? ALL_VALUE : normalizedName);
                                                                        setFilterSubcategory(ALL_VALUE);
                                                                        if (categoriesWithSubcats.has(categoryName)) {
                                                                            setDrillCategory(closing ? null : categoryName);
                                                                        }
                                                                        else {
                                                                            setDrillCategory(null);
                                                                        }
                                                                    }
                                                                }
                                                            }, style: { cursor: 'pointer' } },
                                                            React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                            React.createElement(XAxis, { tick: { fill: 'var(--tick)' }, type: "number", tickFormatter: axisTickCurrency }),
                                                            React.createElement(YAxis, { tick: ExpenseYAxisTick, type: "category", dataKey: "name", width: expenseYAxisWidth, interval: 0 }),
                                                            React.createElement(Tooltip, { cursor: { fill: 'color-mix(in oklab, var(--accent) 12%, transparent)' }, content: renderCategoryTooltip }),
                                                            React.createElement(Bar, { dataKey: "totalDisp", name: t('totalExpense') || 'Total Expense', shape: React.createElement(ExpBarShape, null), style: { cursor: 'pointer' } },
                                                                expByCategoryCombined.map((e, i) => React.createElement(Cell, { key: "exp-cat-total-" + i, fill: getCategoryColor(e.name, 'expense') })),
                                                                React.createElement(LabelList, { dataKey: "totalDisp", content: React.createElement(ExpRightLabel, null) })),
                                                            React.createElement(Bar, { dataKey: "avgDisp", name: t('avgMonthly') || 'Avg Monthly', shape: React.createElement(ExpBarShape, null), style: { cursor: 'pointer' } },
                                                                expByCategoryCombined.map((e, i) => React.createElement(Cell, { key: "exp-cat-avg-" + i, fill: getCategoryColor(e.name, 'expense'), opacity: 0.7 })),
                                                                React.createElement(LabelList, { dataKey: "avgDisp", content: React.createElement(ExpRightLabel, null) }))))),
                                                React.createElement("div", { className: "rounded-xl expense-budget-pane" },
                                                    React.createElement("div", { className: "text-sm opacity-70", style: { marginBottom: 6 } }, t('monthlyBudgets')),
                                                    React.createElement("div", { style: { display: 'grid', gridTemplateColumns: '1fr 84px', gap: 6, alignItems: 'center' } }, expByCategoryCombined.map((row, i) => (React.createElement(React.Fragment, { key: row.name || i },
                                                        React.createElement("div", { className: "text-xs", style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, row.name),
                                                        React.createElement("input", { className: "input", style: { padding: '4px 6px' }, type: "number", min: "0", step: "1", value: Number(budgetsView[row.name] || 0), readOnly: !!cloudPlan, onChange: (e) => { if (!cloudPlan) updateBudget(row.name, e.target.value); } }))))))),
                                            drillCategory && subcatBreakdown.length > 0 && (React.createElement("div", { style: { marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 12 } },
                                                React.createElement("div", { className: "flex items-center justify-between mb-2" },
                                                    React.createElement("div", { className: "text-sm font-medium", style: { display: 'flex', alignItems: 'center', gap: 8 } },
                                                        React.createElement("span", { style: { color: getCategoryColor(drillCategory, 'expense'), fontWeight: 700 } }, drillCategory),
                                                        React.createElement("span", { className: "opacity-60" },
                                                            "\u2014 ",
                                                            t('expenseBySubcat'))),
                                                    React.createElement("div", { className: "text-xs", style: { cursor: 'pointer', color: 'var(--accent)', opacity: .8 }, onClick: () => { setDrillCategory(null); setFilterCategory(ALL_VALUE); setFilterSubcategory(ALL_VALUE); } }, t('backToCategories'))),
                                                (() => {
                                                    const subcatLabelMaxW = Math.ceil(Math.max(40, ...subcatBreakdown.map(d => measureTextWidth(axisTickCurrency(d.value), '11px system-ui, sans-serif')))) + 16;
                                                    return (React.createElement("div", { style: { height: Math.max(120, subcatBreakdown.length * 28 + 20) + 'px' } },
                                                        React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                                            React.createElement(BarChart, { data: subcatBreakdown, layout: "vertical", margin: { left: 10, right: subcatLabelMaxW, top: 4, bottom: 4 } },
                                                                React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)" }),
                                                                React.createElement(XAxis, { type: "number", tick: { fill: 'var(--tick)' }, tickFormatter: axisTickCurrency }),
                                                                React.createElement(YAxis, { type: "category", dataKey: "name", width: Math.min(140, Math.max(60, ...subcatBreakdown.map(d => measureTextWidth(d.name) + 10))), tick: { fill: 'var(--tick)', fontSize: 12 }, interval: 0 }),
                                                                React.createElement(Tooltip, { cursor: { fill: 'color-mix(in oklab, var(--accent) 12%, transparent)' }, content: ({ active, payload, label }) => {
                                                                        if (!active || !payload || !payload.length)
                                                                            return null;
                                                                        const v = payload[0]?.value;
                                                                        const avgVal = subcatMonthlyAvg.find(s => s.name === label)?.avg;
                                                                        return (React.createElement("div", { style: { background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: 12, color: 'var(--tooltip-text)', padding: 8, boxShadow: 'var(--tooltip-shadow)' } },
                                                                            React.createElement("div", { style: { fontSize: 12, opacity: .8, marginBottom: 4 } }, label),
                                                                            React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 12 } },
                                                                                React.createElement("span", null, t('totalExpense')),
                                                                                React.createElement("span", { style: { fontWeight: 700 } }, axisTickCurrency(v))),
                                                                            avgVal != null && (React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 12 } },
                                                                                React.createElement("span", null, t('avgMonthly')),
                                                                                React.createElement("span", { style: { fontWeight: 700 } }, axisTickCurrency(avgVal))))));
                                                                    } }),
                                                                React.createElement(Bar, { dataKey: "value", radius: [0, 4, 4, 0], onClick: (data) => { const subName = data?.payload?.name || data?.name; if (subName) {
                                                                        setFilterCategory(drillCategory);
                                                                        setFilterSubcategory(prev => prev === subName ? ALL_VALUE : subName);
                                                                    } }, style: { cursor: 'pointer' } },
                                                                    subcatBreakdown.map((e, i) => React.createElement(Cell, { key: "sub-" + i, fill: getCategoryColor(e.name, 'expense'), opacity: 0.85 })),
                                                                    React.createElement(LabelList, { dataKey: "value", position: "right", offset: 6, formatter: (v) => axisTickCurrency(v), style: { fill: 'var(--tick)', fontSize: 11 } }))))));
                                                })())))),
                                    React.createElement("section", { className: "bg-zinc-900  rounded-2xl p-4 cat-radar", style: { margin: 0, minWidth: 0, width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' } },
                                    React.createElement("div", { className: "text-lg font-medium mb-2" }, pubT('unforeseenUtility')),
                                    React.createElement("div", { style: { flex: 1, display: 'flex', alignItems: 'stretch', justifyContent: 'flex-end' } },
                                        React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                            React.createElement(RadarChart, { data: unplannedBySubcat, outerRadius: "92%", cx: "50%", cy: "50%", margin: { top: 6, right: 2, bottom: 2, left: 2 } },
                                                React.createElement(PolarGrid, { stroke: "var(--radar-grid)", strokeWidth: 1 }),
                                                React.createElement(PolarAngleAxis, { dataKey: "name", tick: false, tickLine: false, radius: "96%" }),
                                                React.createElement(Radar, { name: t('expenseTotal'), dataKey: "value", stroke: "var(--danger)", fill: "var(--danger)", fillOpacity: 0.35 }),
                                                React.createElement(Tooltip, { formatter: (v) => symbol + " " + fmt(v), contentStyle: { background: 'transparent', border: 'none', boxShadow: 'none' }, wrapperStyle: { outline: 'none' }, cursor: theme === 'light' ? { stroke: 'hsl(240 10% 30%)', strokeWidth: 1 } : undefined })))))));
                            })()),
                            (showExpenseTopBlock || mSpend) && React.createElement(Card, { "data-msec": "spend", className: "bg-zinc-900 rounded-2xl xl:col-span-4" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "text-xs opacity-65 mb-3" }, t('topExpensesHint')),
                                    React.createElement("div", { style: { display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)', gap: 20 } },
                                        React.createElement("div", null,
                                            React.createElement("div", { className: "text-lg font-medium mb-2" }, t('topExpensesTitle')),
                                            React.createElement("div", { className: "overflow-auto rounded-xl", style: { maxHeight: 320 } }, topExpenseRows.length === 0 ? (React.createElement("div", { className: "text-sm opacity-70 py-2" }, t('topExpensesEmpty'))) : (React.createElement("table", { className: "min-w-full text-sm" },
                                                React.createElement("thead", null,
                                                    React.createElement("tr", { className: "text-left opacity-70" },
                                                        React.createElement("th", { className: "p-2" }, t('topExpensesDate')),
                                                        React.createElement("th", { className: "p-2" }, t('category')),
                                                        React.createElement("th", { className: "p-2" }, t('subcategory')),
                                                        React.createElement("th", { className: "p-2 text-right" }, t('topExpensesAmount')))),
                                                React.createElement("tbody", null, topExpenseRows.map((r, idx) => (React.createElement("tr", { key: idx, className: "border-t td-clickable", style: { cursor: 'pointer' }, role: "button", tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => focusExpenseInTable(r), title: t('topExpensesClickHint') },
                                                    React.createElement("td", { className: "p-2 whitespace-nowrap" }, r.date ? r.date.toLocaleDateString(locale) : '—'),
                                                    React.createElement("td", { className: "p-2" }, r.category || '—'),
                                                    React.createElement("td", { className: "p-2" }, r.subcategory || '—'),
                                                    React.createElement("td", { className: "p-2 text-right font-medium", style: { color: '#f87171' } }, axisTickCurrency(Number(r.amountEur))))))))))),
                                        React.createElement("div", null,
                                            React.createElement("div", { className: "text-lg font-medium mb-2" }, t('expenseAnomaliesTitle')),
                                            React.createElement("div", { className: "overflow-auto rounded-xl", style: { maxHeight: 320 } }, expenseAnomalies.length === 0 ? (React.createElement("div", { className: "text-sm opacity-70 py-2" }, t('anomaliesEmpty'))) : (React.createElement("table", { className: "min-w-full text-sm" },
                                                React.createElement("thead", null,
                                                    React.createElement("tr", { className: "text-left opacity-70" },
                                                        React.createElement("th", { className: "p-2" }, t('topExpensesDate')),
                                                        React.createElement("th", { className: "p-2" }, t('category')),
                                                        React.createElement("th", { className: "p-2 text-right" }, t('topExpensesAmount')),
                                                        React.createElement("th", { className: "p-2 text-right" }, t('anomalyRatio')))),
                                                React.createElement("tbody", null, expenseAnomalies.map((item, idx) => {
                                                    const r = item.r;
                                                    return (React.createElement("tr", { key: idx, className: "border-t td-clickable", style: { cursor: 'pointer', boxShadow: 'inset 3px 0 0 #fbbf24' }, role: "button", tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => focusExpenseInTable(r), title: t('topExpensesClickHint') },
                                                        React.createElement("td", { className: "p-2 whitespace-nowrap" }, r.date ? r.date.toLocaleDateString(locale) : '—'),
                                                        React.createElement("td", { className: "p-2" }, r.category || '—'),
                                                        React.createElement("td", { className: "p-2 text-right font-medium", style: { color: '#f87171' } }, axisTickCurrency(Number(r.amountEur))),
                                                        React.createElement("td", { className: "p-2 text-right opacity-90" }, `${fmtPct1.format(item.ratio)}×`)));
                                                }))))))))),
                            (showRecurringBlock || mSpend) && React.createElement(Card, { "data-msec": "spend", className: "bg-zinc-900 rounded-2xl xl:col-span-4" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "text-lg font-medium mb-1" }, t('recurringTitle')),
                                    React.createElement("div", { className: "text-xs opacity-65 mb-3" }, t('recurringHint')),
                                    React.createElement("div", { className: "flex flex-wrap gap-x-6 gap-y-2 mb-3 text-sm", style: { alignItems: 'baseline' } },
                                        React.createElement("span", null,
                                            React.createElement("span", { className: "opacity-70" },
                                                t('recurringFixedTotal'),
                                                ":"),
                                            ' ',
                                            React.createElement("strong", { style: { color: '#a78bfa' } }, axisTickCurrency(recurringExpenseInsights.recurringTotal))),
                                        React.createElement("span", null,
                                            React.createElement("span", { className: "opacity-70" },
                                                t('recurringVariableTotal'),
                                                ":"),
                                            ' ',
                                            React.createElement("strong", null, axisTickCurrency(recurringExpenseInsights.variableApprox))),
                                        recurringExpenseInsights.expenseTot > 0 && (React.createElement("span", { className: "opacity-85" },
                                            t('recurringShare'),
                                            ": ",
                                            fmtPct1.format(recurringExpenseInsights.sharePct),
                                            "%"))),
                                    React.createElement("div", { className: "overflow-auto rounded-xl", style: { maxHeight: 360 } }, recurringExpenseInsights.groups.length === 0 ? (React.createElement("div", { className: "text-sm opacity-70 py-2" }, t('recurringEmpty'))) : (React.createElement("table", { className: "min-w-full text-sm" },
                                        React.createElement("thead", null,
                                            React.createElement("tr", { className: "text-left opacity-70" },
                                                React.createElement("th", { className: "p-2" }, t('category')),
                                                React.createElement("th", { className: "p-2" }, t('subcategory')),
                                                React.createElement("th", { className: "p-2 text-right" }, t('recurringColTypical')),
                                                React.createElement("th", { className: "p-2 text-right" }, t('recurringColMonths')),
                                                React.createElement("th", { className: "p-2 text-right" }, t('recurringColTx')),
                                                React.createElement("th", { className: "p-2 text-right" }, t('recurringColAvgMo')),
                                                React.createElement("th", { className: "p-2 text-right" }, t('recurringColTotal')))),
                                        React.createElement("tbody", null, recurringExpenseInsights.groups.slice(0, 40).map((g, idx) => (React.createElement("tr", { key: idx, className: "border-t td-clickable", style: { cursor: 'pointer' }, role: "button", tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => focusExpenseInTable({ category: g.cat === '—' ? '' : g.cat, subcategory: g.sub === '—' ? '' : g.sub }), title: t('recurringClickHint') },
                                            React.createElement("td", { className: "p-2" }, g.cat),
                                            React.createElement("td", { className: "p-2" }, g.sub),
                                            React.createElement("td", { className: "p-2 text-right font-medium", style: { color: '#c4b5fd' } }, axisTickCurrency(g.typicalAmount)),
                                            React.createElement("td", { className: "p-2 text-right" }, g.monthCount),
                                            React.createElement("td", { className: "p-2 text-right" }, g.txCount),
                                            React.createElement("td", { className: "p-2 text-right" }, axisTickCurrency(g.avgPerActiveMonth)),
                                            React.createElement("td", { className: "p-2 text-right font-medium", style: { color: '#f87171' } }, axisTickCurrency(g.total))))))))))),
                            React.createElement("div", { className: "xl:col-span-4", "data-msec": "more", style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16, alignItems: 'start', width: '100%', minWidth: 0 } },
                                React.createElement("section", { ref: txSectionRef, className: "bg-zinc-900  rounded-2xl p-4", style: { margin: 0, minWidth: 0 } },
                                    React.createElement("div", { className: "flex items-center justify-between gap-3 mb-2 pr-1" },
                                        React.createElement("div", { className: "text-lg font-medium" }, t('transactions')),
                                        !PF_PUBLIC && React.createElement("div", { className: "kpi-pct", style: { position: 'static', flexShrink: 0, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }, title: t('cardCashWithdrawnHint') },
                                            t('cardCashWithdrawn'),
                                            " ",
                                            symbol,
                                            " ",
                                            fmt(cardCashWithdrawalTotal))),
                                    React.createElement("div", { className: "overflow-auto rounded-xl", style: { maxHeight: txShowAll ? '70vh' : 'none' } },
                                        moneyFX.length === 0 && (React.createElement("div", { className: "p-3 text-sm opacity-70" }, txTableCopy.empty)),
                                        React.createElement("table", { className: "min-w-full text-sm" },
                                            React.createElement("thead", { className: "bg-zinc-900", style: { position: 'sticky', top: 0, zIndex: 5, background: 'var(--panel-2)' } },
                                                React.createElement("tr", { className: "text-left opacity-70" },
                                                    React.createElement("th", { className: "p-2" }, txTableCopy.date),
                                                    React.createElement("th", { className: "p-2" }, txTableCopy.type),
                                                    React.createElement("th", { className: "p-2" }, t('account')),
                                                    React.createElement("th", { className: "p-2" }, t('category')),
                                                    React.createElement("th", { className: "p-2" }, t('subcategory')),
                                                    React.createElement("th", { className: "p-2 text-right" }, `${txTableCopy.amount} (${baseCcy})`),
                                                    React.createElement("th", { className: "p-2" }, t('note')))),
                                            React.createElement("tbody", null, (txShowAll ? txSorted : txSorted.slice(0, TX_COLLAPSED_ROWS)).map((r, i) => (React.createElement("tr", { key: i, className: "border-t " },
                                                React.createElement("td", { className: "p-2 whitespace-nowrap" }, r.date ? r.date.toLocaleDateString(locale) : '—'),
                                                React.createElement("td", { className: "p-2" }, isIncome(r) ? t('incomeTotal') : isExpense(r) ? t('expenseTotal') : r.type),
                                                React.createElement("td", { className: `p-2${r.account?.trim() ? ' td-clickable' : ''}${filterAccount === (r.account?.trim() || '') ? ' td-active' : ''}`, role: r.account?.trim() ? 'button' : undefined, tabIndex: r.account?.trim() ? 0 : undefined, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => {
                                                        if (r.account && r.account.trim()) {
                                                            const accountValue = r.account.trim();
                                                            if (filterAccount === accountValue) {
                                                                setFilterAccount(ALL_VALUE);
                                                            }
                                                            else {
                                                                setFilterAccount(accountValue);
                                                            }
                                                        }
                                                    }, title: r.account?.trim() ? (filterAccount === r.account.trim() ? txTableCopy.clear : txTableCopy.apply) : '' }, r.account),
                                                React.createElement("td", { className: `p-2${r.category?.trim() ? ' td-clickable' : ''}${filterCategory === (r.category?.trim() || '') ? ' td-active' : ''}`, role: r.category?.trim() ? 'button' : undefined, tabIndex: r.category?.trim() ? 0 : undefined, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => {
                                                        if (r.category && r.category.trim()) {
                                                            const categoryValue = r.category.trim();
                                                            if (filterCategory === categoryValue) {
                                                                setFilterCategory(ALL_VALUE);
                                                            }
                                                            else {
                                                                setFilterCategory(categoryValue);
                                                            }
                                                        }
                                                    }, title: r.category?.trim() ? (filterCategory === r.category.trim() ? txTableCopy.clear : txTableCopy.apply) : '' }, r.category),
                                                React.createElement("td", { className: `p-2${r.subcategory?.trim() ? ' td-clickable' : ''}${filterSubcategory === (r.subcategory?.trim() || '') ? ' td-active' : ''}`, role: r.subcategory?.trim() ? 'button' : undefined, tabIndex: r.subcategory?.trim() ? 0 : undefined, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => {
                                                        if (r.subcategory && r.subcategory.trim()) {
                                                            const subcategoryValue = r.subcategory.trim();
                                                            if (filterSubcategory === subcategoryValue) {
                                                                setFilterSubcategory(ALL_VALUE);
                                                            }
                                                            else {
                                                                setFilterSubcategory(subcategoryValue);
                                                            }
                                                        }
                                                    }, title: r.subcategory?.trim() ? (filterSubcategory === r.subcategory.trim() ? txTableCopy.clear : txTableCopy.apply) : '' }, r.subcategory || "—"),
                                                React.createElement("td", { className: "p-2 text-right whitespace-nowrap" }, Number.isFinite(r.amountEur) ? fmtTx(r.amountEur) : '—'),
                                                React.createElement("td", { className: `p-2${r.note?.trim() ? ' td-clickable' : ''}${filterNote && filterNote === (r.note?.trim() || '') ? ' td-active' : ''}`, role: r.note?.trim() ? 'button' : undefined, tabIndex: r.note?.trim() ? 0 : undefined, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }, onClick: () => {
                                                        if (r.note && r.note.trim()) {
                                                            const noteValue = r.note.trim();
                                                            if (filterNote === noteValue) {
                                                                setFilterNote('');
                                                                setFilterNoteInput('');
                                                            }
                                                            else {
                                                                setFilterNote(noteValue);
                                                                setFilterNoteInput(noteValue);
                                                            }
                                                        }
                                                    }, title: r.note?.trim() ? (filterNote === r.note.trim() ? txTableCopy.clear : txTableCopy.apply) : '' }, r.note))))))),
                                    txSorted.length > TX_COLLAPSED_ROWS && React.createElement("div", { className: "tx-more" },
                                        React.createElement("button", { type: "button", className: "badge tx-more-btn", onClick: () => setTxShowAll(v => !v), "aria-expanded": txShowAll },
                                            txShowAll ? t('txCollapse') : `${t('txShowAll')} (${txSorted.length.toLocaleString(locale)})`,
                                            React.createElement("span", { "aria-hidden": "true", style: { marginLeft: 6, fontSize: 10 } }, txShowAll ? '▴' : '▾'))))))),
                    React.createElement("aside", { className: "dashboard-right-rail", "data-msec": "assets" },
                        (() => {
                            const baseCards = accountCardDataRaw.map(c => ({
                                ...c,
                                // форсовано беремо глобальний останній баланс (ключі нормалізовані в нижній регістр)
                                balance: (staticBalances.get(String(c.account || '').trim().toLowerCase()) ?? c.balance)
                            }));
                            // Додаємо обов'язкові картки, якщо їх немає в транзакціях (напр. при іншій валюті)
                            const have = new Set(baseCards.map(x => String(x.account || '').trim().toLowerCase()));
                            const makeCard = (accountName) => {
                                const key = String(accountName || '').trim().toLowerCase();
                                const bal = Number(staticBalances.get(key) ?? 0);
                                return { account: accountName, balance: bal, avgPerMonth: 0, avgPerDay: 0, seriesIncome: [], seriesExpense: [], pct: 0 };
                            };
                            if (!PF_PUBLIC && ![...have].some(n => isMonobankName(n)))
                                baseCards.push(makeCard('monobank'));
                            if (!PF_PUBLIC && ![...have].some(n => n === 'dkb (л)' || n === 'dkb (л.)'))
                                baseCards.push(makeCard('DKB (Л)'));
                            if (!PF_PUBLIC && ![...have].some(n => n === 'dkb (a)' || n === 'dkb (а)'))
                                baseCards.push(makeCard('DKB (A)'));
                            // Фіксований порядок: 1) monobank 2) DKB (Л) 3) DKB (А|A), потім інші
                            function orderPinned(arr) {
                                const out = [];
                                const used = new Set();
                                const take = (pred) => { const i = arr.findIndex(x => !used.has(x.account) && pred(x)); if (i >= 0) {
                                    used.add(arr[i].account);
                                    out.push(arr[i]);
                                } };
                                take(x => isMonobankName(x.account));
                                take(x => String(x.account || '').trim().toLowerCase() === 'dkb (л)');
                                take(x => { const n = String(x.account || '').trim().toLowerCase(); return n === 'dkb (а)' || n === 'dkb (a)'; });
                                for (const c of arr) {
                                    if (!used.has(c.account))
                                        out.push(c);
                                }
                                return out.slice(0, 3);
                            }
                            // Налаштування → Картки й рахунки: свій набір, порядок і вигляд карток (інакше — як раніше)
                            const cardCfgs = Array.isArray(pfSettings.cards) ? pfSettings.cards.filter(x => x.show !== false) : (PF_PUBLIC && cloudPlan ? pfDefaultCards() : null);
                            const cards = cardCfgs
                                ? cardCfgs.map(cfg => {
                                    const k = pfAccKey(cfg.account);
                                    const found = baseCards.find(x => pfAccKey(x.account) === k) || makeCard(cfg.account);
                                    return { ...found, __cfg: cfg };
                                })
                                : orderPinned(baseCards);
                            // 3 кольорові теми приблизно як на скріні
                            const themes = [
                                { bg: 'linear-gradient(135deg,#eaedf0,#dfe5ea)', text: '#0b1320', line1: '#60a5fa', line2: '#f87171' }, // світла
                                { bg: 'linear-gradient(135deg,#0072ff,#00c6ff)', text: '#eef5ff', line1: '#eef5ff', line2: '#ffd2d2' }, // синя
                                { bg: 'linear-gradient(135deg,#56ab2f,#a8e063)', text: '#f5fff2', line1: '#f5fff2', line2: '#ffe7b2' } // зелена
                            ];
                            // Card badge calculation restored from the supplied reference file.
                            // Частка рахунку рахується від тієї ж суми й тими ж значеннями, що й панель «Активи».
                            const conservationTotalEUR = Number.isFinite(assetsData.grossEUR) ? assetsData.grossEUR : assetsData.totalEUR;
                            const eurMap = new Map([
                                ['monobank', assetsData.monoForAvailableEUR],
                                ['dkb (л)', assetsData.dkbLEUR],
                                ['dkb (л.)', assetsData.dkbLEUR],
                                ['dkb (a)', assetsData.dkbAEUR],
                                ['dkb (а)', assetsData.dkbAEUR]
                            ]);
                            // Інші картки з Налаштувань: частка від Активів за сумою рахунку в EUR
                            for (const c of cards) {
                                if (!c.__cfg || pfIsCoreCardAccount(c.account))
                                    continue;
                                const kk = pfAccKey(c.account);
                                const v = netEUR(rows, r => pfAccKey(r.account) === kk);
                                eurMap.set(String(c.account || '').trim().toLowerCase(), v);
                            }
                            return (React.createElement("div", null,
                                React.createElement("div", { className: "bank-cards-container" },
                                    React.createElement("div", { ref: cardsBoxRef, className: `cards-container ${cardsStacked ? 'cards-stacked' : 'cards-normal'}` },
                                        React.createElement("div", { className: "flex flex-col gap-4" }, (() => {
                                            let lastThemeIdx = -1;
                                            return cards.map((c, i) => {
                                                const name = String(c.account || '').trim();
                                                // Примусова тема для відомих акаунтів
                                                let forcedTheme = null;
                                                if (isMonobankName(name))
                                                    forcedTheme = themes[0];
                                                else if (name === 'DKB (Л)')
                                                    forcedTheme = themes[1];
                                                else if (name === 'DKB (А)' || name === 'DKB (A)')
                                                    forcedTheme = themes[2];
                                                // Уникнення дублів кольорів для сусідніх карток
                                                let theme = (c.__cfg && pfCardTheme(c.__cfg)) || forcedTheme;
                                                if (!theme) {
                                                    let idx = i % themes.length;
                                                    if (idx === lastThemeIdx)
                                                        idx = (idx + 1) % themes.length;
                                                    theme = themes[idx];
                                                    lastThemeIdx = idx;
                                                }
                                                else {
                                                    lastThemeIdx = themes.indexOf(theme);
                                                }
                                                // Специальная логика для monobank: основной баланс всегда в UAH
                                                const cfgCcy = c.__cfg && c.__cfg.ccy ? String(c.__cfg.ccy).toUpperCase() : '';
                                                const isMono = isMonobankName(name) && (!cfgCcy || cfgCcy === 'UAH');
                                                // Валюта рахунку з налаштувань: великою цифрою — баланс у валюті рахунку, під ним — у валюті дашборду
                                                const altCcy = (!isMono && cfgCcy && cfgCcy !== String(baseCcy).toUpperCase()) ? cfgCcy : '';
                                                const altBalance = altCcy ? pfNetInCcy(rows, c.account, altCcy) : null;
                                                let monobankUahBalance = null;
                                                let monobankMainCurrencyBalance = null;
                                                if (isMono) {
                                                    monobankUahBalance = Number.isFinite(assetsData.monoUAH) ? assetsData.monoUAH : 0;
                                                    // Вторичный баланс в основной валюте дашборда
                                                    // Конвертируем основной баланс monobank (UAH) в выбранную валюту дашборда
                                                    let convertedFromUah = convertFx(monobankUahBalance, 'UAH', baseCcy, fx);
                                                    // Если нужна конверсия строго в EUR — используем именно курс продажи EUR monobank
                                                    try {
                                                        const eurSell = (Number.isFinite(eurUahSellFresh) && eurUahSellFresh > 0) ? eurUahSellFresh : Number(window.__monoEurSell);
                                                        if (Number.isFinite(eurSell) && eurSell > 0 && String(baseCcy).toUpperCase() === 'EUR') {
                                                            convertedFromUah = monobankUahBalance / eurSell;
                                                        }
                                                    }
                                                    catch (_) { }
                                                    monobankMainCurrencyBalance = Number.isFinite(convertedFromUah) ? convertedFromUah : 0;
                                                }
                                                const titleToShow = isMono ? 'monobank' : c.account;
                                                const cardTitle = (c.__cfg && String(c.__cfg.title || '').trim()) || titleToShow;
                                                const cardSubtitle = c.__cfg ? String(c.__cfg.subtitle || '') : (isMono ? "Universal Bank" : "Das kann Bank");
                                                // Проценты бейджа относительно Conservation total
                                                const keyLower = String(titleToShow || '').trim().toLowerCase();
                                                const valEur = eurMap.get(keyLower);
                                                const badgePct = Number.isFinite(conservationTotalEUR) && conservationTotalEUR !== 0 && Number.isFinite(valEur)
                                                    ? (valEur / conservationTotalEUR) * 100
                                                    : null;
                                                let bankAvailKey = null;
                                                if (isMonobankName(name))
                                                    bankAvailKey = 'mono';
                                                else if (name === 'DKB (Л)')
                                                    bankAvailKey = 'dkbL';
                                                else if (name === 'DKB (А)' || name === 'DKB (A)')
                                                    bankAvailKey = 'dkbA';
                                                else if (c.__cfg)
                                                    // Інші рахунки: той самий перемикач, що й у рядку «Активів» (cash, euro…), або власний acc:<рахунок>
                                                    bankAvailKey = accountNameToAvailIncKey(name) || ('acc:' + pfAccKey(name));
                                                const stackTitle = (({ uk: cardsStacked ? 'Розгорнути картки' : 'Скласти картки в стос', de: cardsStacked ? 'Karten ausklappen' : 'Karten stapeln', en: cardsStacked ? 'Expand cards' : 'Stack cards', pl: cardsStacked ? 'Rozłóż karty' : 'Złóż karty w stos', es: cardsStacked ? 'Desplegar tarjetas' : 'Apilar tarjetas', fr: cardsStacked ? 'Déplier les cartes' : 'Empiler les cartes', it: cardsStacked ? 'Espandi le carte' : 'Impila le carte' })[lang]) || 'Toggle card stack';
                                                const toggleStack = toggleCardsStack;
                                                return (React.createElement("div", { key: c.account, className: "bank-card", onClick: toggleStack, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleStack(); } }, role: "button", tabIndex: 0, style: { cursor: 'pointer' }, title: stackTitle, "aria-label": stackTitle },
                                                    React.createElement(BankCard, { title: cardTitle, subtitle: cardSubtitle, monoMode: isMono, altBalance: altBalance, altSymbol: altCcy ? CURRENCY_SYMBOL(altCcy) : '', numOpts: pfSettings.num, badgePct: badgePct, balance: c.balance, perMonth: c.avgPerMonth, perDay: c.avgPerDay, seriesIncome: c.seriesIncome, seriesExpense: c.seriesExpense, theme: theme, currencySymbol: symbol, baseCcy: baseCcy, monobankUahBalance: monobankUahBalance, monobankMainCurrencyBalance: monobankMainCurrencyBalance, locale: locale, t: t, ensureThinSpaces: ensureThinSpaces, eurUahBuyFresh: eurUahBuyFresh, eurUahSellFresh: eurUahSellFresh, bankAvailKey: bankAvailKey, bankAvailOn: bankAvailKey ? !!assetsAvailInc[bankAvailKey] : false, onBankAvailToggle: (key) => setAssetsAvailInc(prev => ({ ...prev, [key]: !prev[key] })) })));
                                            });
                                        })())))));
                        })(),
                        React.createElement("div", { className: `assets-positioned stacked-${cardsStacked}` },
                            React.createElement("div", { className: "assets-container" }, (() => {
                                // Используем предвычисленные данные из useMemo
                                const { cashEUR, euroEUR, metalsEUR, dollarUSD, depositUAH, tradingEUR, dollarEUR, cryptoEUR, cryptoUSDDisplay, cryptoUsdCost, cryptoProfitUSD, depositEUR, totalEUR } = assetsData;
                                // Частки рахуються від «Майна» (без боргів), щоб із боргами сума часток не перевищувала 100%
                                const pctBase = Number.isFinite(assetsData.grossEUR) ? assetsData.grossEUR : totalEUR;
                                const percent = (v) => {
                                    if (!Number.isFinite(pctBase) || pctBase <= 0 || !Number.isFinite(v))
                                        return null;
                                    return v / pctBase * 100;
                                };
                                const fmt0 = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
                                const fmt0s = (n) => (n != null && Number.isFinite(Number(n))) ? fmt(Number(n)) : '—';
                                const fmt1 = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
                                const fmt1pct = (n) => fmt1.format(Number(n || 0));
                                const availablePercent = percent(assetsAvailableEUR);
                                const availablePercentText = Number.isFinite(availablePercent) ? `${fmt1pct(availablePercent)}%` : '—';
                                const availablePercentTooltip = (({
                                    uk: `Частка від усіх активів: ${availablePercentText}`,
                                    de: `Anteil am Gesamtvermögen: ${availablePercentText}`,
                                    en: `Share of total assets: ${availablePercentText}`,
                                    pl: `Udział w sumie aktywów: ${availablePercentText}`,
                                    es: `Parte del total de activos: ${availablePercentText}`,
                                    fr: `Part du total des actifs : ${availablePercentText}`,
                                    it: `Quota del totale attività: ${availablePercentText}`
                                })[lang]) || `Share of total assets: ${availablePercentText}`;
                                const iconColor = 'var(--text)';
                                const iconBox = { width: 44, height: 44 };
                                const IconCash = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                                    React.createElement("rect", { x: "4", y: "9", width: "18", height: "12", rx: "2" }),
                                    React.createElement("circle", { cx: "13", cy: "15", r: "3" }),
                                    React.createElement("rect", { x: "10", y: "13", width: "18", height: "12", rx: "2" })));
                                const IconEuro = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "currentColor", style: { display: 'block' } },
                                    React.createElement("text", { x: "16", y: "22", textAnchor: "middle", fontSize: "20", fontWeight: "700", fill: "currentColor" }, "\u20AC")));
                                const IconDollar = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "currentColor", style: { display: 'block' } },
                                    React.createElement("text", { x: "16", y: "22", textAnchor: "middle", fontSize: "20", fontWeight: "700", fill: "currentColor" }, "$")));
                                const IconBank = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                                    React.createElement("polygon", { points: "16,6 28,12 4,12" }),
                                    React.createElement("line", { x1: "8", y1: "12", x2: "8", y2: "22" }),
                                    React.createElement("line", { x1: "12", y1: "12", x2: "12", y2: "22" }),
                                    React.createElement("line", { x1: "20", y1: "12", x2: "20", y2: "22" }),
                                    React.createElement("line", { x1: "24", y1: "12", x2: "24", y2: "22" }),
                                    React.createElement("rect", { x: "6", y: "22", width: "20", height: "2" })));
                                const IconBtc = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "currentColor", style: { display: 'block' } },
                                    React.createElement("text", { x: "16", y: "22", textAnchor: "middle", fontSize: "18", fontWeight: "700", fill: "currentColor" }, "\u20BF")));
                                const IconMetal = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                                    React.createElement("rect", { x: "6", y: "18", width: "18", height: "6", rx: "1" }),
                                    React.createElement("rect", { x: "10", y: "12", width: "18", height: "6", rx: "1" })));
                                const IconTrading = () => (React.createElement("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                                    React.createElement("polyline", { points: "4,20 8,16 12,20 16,12 20,16 24,12 28,16" }),
                                    React.createElement("line", { x1: "4", y1: "24", x2: "28", y2: "24" })));
                                const TooltipIcon = ({ label, children }) => (React.createElement("div", { style: { position: 'relative', display: 'grid', placeItems: 'center' } },
                                    React.createElement("div", { style: { width: iconBox.width, height: iconBox.height, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.06)', border: '1px solid var(--border)', color: iconColor } }, children),
                                    React.createElement("div", { className: "conserv-tt", style: { position: 'absolute', bottom: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)', display: 'none', whiteSpace: 'nowrap', background: 'var(--tooltip-bg)', color: 'var(--tooltip-text)', border: '1px solid var(--tooltip-border)', borderRadius: 10, padding: '6px 8px', fontSize: 12, boxShadow: 'var(--tooltip-shadow)' } }, label)));
                                const row = (icon, label, value, suffix, eurForPct, url, availKey, inlineControl = null, sub = null) => {
                                    const onAvail = !!(availKey && assetsAvailInc[availKey]);
                                    const content = (React.createElement("div", { className: "assets-card-row flex items-center justify-between rounded-xl", style: { padding: '10px 4px 10px 14px', marginTop: 12, position: 'relative' }, onMouseEnter: (e) => { const t = e.currentTarget.querySelector('.conserv-tt'); if (t)
                                            t.style.display = 'block'; }, onMouseLeave: (e) => { const t = e.currentTarget.querySelector('.conserv-tt'); if (t)
                                            t.style.display = 'none'; } },
                                        inlineControl && url && React.createElement("a", { className: "assets-row-link-overlay", href: url, target: "_blank", rel: "noopener noreferrer", "aria-label": label }),
                                        availKey != null && (React.createElement("button", { type: "button", className: "assets-avail-toggle", onClick: (e) => { e.preventDefault(); e.stopPropagation(); setAssetsAvailInc(prev => ({ ...prev, [availKey]: !prev[availKey] })); }, title: onAvail ? t('availInAvailable') : t('availOutAvailable'), "aria-label": t('availToggleAria'), "aria-pressed": onAvail, style: {
                                                position: 'absolute',
                                                top: 6,
                                                right: 0,
                                                width: 20,
                                                height: 20,
                                                margin: 0,
                                                border: 'none',
                                                borderRadius: 4,
                                                background: 'transparent',
                                                color: 'var(--muted)',
                                                fontSize: 14,
                                                fontWeight: 700,
                                                lineHeight: 1,
                                                padding: 0,
                                                cursor: 'pointer',
                                                display: 'grid',
                                                placeItems: 'center',
                                                zIndex: 2
                                            } }, onAvail ? '+' : '−')),
                                        React.createElement("div", { className: "flex items-center gap-3" },
                                            React.createElement(TooltipIcon, { label: label }, icon),
                                            React.createElement("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.1, willChange: 'transform' } },
                                                React.createElement("div", { className: "text-sm opacity-70" }, percent(eurForPct) == null ? '—' : `${fmt1pct(percent(eurForPct))}%`),
                                                availKey === 'crypto' && (React.createElement(React.Fragment, null,
                                                    React.createElement("div", { className: "crypto-rate-line", style: { fontSize: 11, lineHeight: '11px', color: '#fd9937', whiteSpace: 'nowrap', marginTop: 0 } },
                                                        "BTC/USDT ",
                                                        Number.isFinite(btcUsdt) ? ensureThinSpaces(new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(btcUsdt)) : '—'))))),
                                        React.createElement("div", { style: { flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.1, paddingRight: availKey != null ? 18 : 0 } },
                                            React.createElement("div", { className: `text-lg font-semibold${Number(value) < 0 ? ' value-negative' : ''}` },
                                                fmt0s(value),
                                                " ",
                                                suffix),
                                            availKey === 'crypto' && Number.isFinite(cryptoProfitUSD) && Number.isFinite(cryptoUsdCost) && cryptoUsdCost > 0 && (React.createElement("div", { style: {
                                                    fontSize: 12,
                                                    fontWeight: 700,
                                                    color: cryptoProfitUSD > 0 ? '#56ab2f' : cryptoProfitUSD < 0 ? '#f87171' : 'var(--muted)',
                                                    whiteSpace: 'nowrap',
                                                    marginTop: 2
                                                } },
                                                cryptoProfitUSD > 0 ? '+' : cryptoProfitUSD < 0 ? '−' : '',
                                                fmt0s(Math.abs(cryptoProfitUSD)),
                                                " $")),
                                            sub && React.createElement("div", { className: `assets-row-sub${sub.tone ? ' is-' + sub.tone : ''}`, title: sub.title || undefined }, sub.text)),
                                        inlineControl));
                                    if (url && !inlineControl) {
                                        return (React.createElement("a", { href: url, target: "_blank", rel: "noopener noreferrer", style: { display: 'block', textDecoration: 'none', color: 'inherit' } }, content));
                                    }
                                    return content;
                                };
                                const AT3 = PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk;
                                const dShort = (d) => d ? d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
                                const rowSub = (ar) => {
                                    const i = ar.info;
                                    if (!i)
                                        return null;
                                    if (i.kind === 'manual')
                                        return i.date ? { text: (i.stale ? AT3.sub.stale : AT3.sub.val)(dShort(i.date)), tone: i.stale ? 'warn' : '' } : { text: AT3.sub.noVal, tone: 'warn' };
                                    if (i.kind === 'debt')
                                        return i.done ? { text: AT3.sub.debtDone, tone: 'pos' } : (i.monthsLeft ? { text: AT3.sub.debtLeft(i.monthsLeft) } : null);
                                    if (i.kind === 'metals' && i.priceStale)
                                        return { text: AT3.sub.priceStale(dShort(i.priceDate)), tone: 'warn' };
                                    if (i.kind === 'metals' && Number.isFinite(i.plEUR))
                                        return { text: `${i.plEUR > 0 ? '+' : i.plEUR < 0 ? '−' : ''}${fmt0s(Math.abs(i.plEUR))} € ${AT3.sub.pl}`, tone: i.plEUR > 0 ? 'pos' : i.plEUR < 0 ? 'neg' : '' };
                                    if (i.kind === 'deposit') {
                                        const parts = [];
                                        if (i.active)
                                            parts.push(AT3.sub.accr(`${fmt0s(i.accrued)} ${ar.sym}`));
                                        if (i.ended)
                                            parts.push(AT3.sub.ended);
                                        else if (Number.isFinite(i.daysLeft))
                                            parts.push(i.daysLeft <= 7 ? AT3.sub.soon(i.daysLeft) : AT3.sub.days(i.daysLeft));
                                        const warn = i.ended || (Number.isFinite(i.daysLeft) && i.daysLeft <= 7);
                                        return parts.length ? { text: parts.join(' · '), tone: warn ? 'warn' : '', title: Number.isFinite(i.endAmount) ? `${fmt0s(i.endAmount)} ${ar.sym}` : '' } : null;
                                    }
                                    return null;
                                };
                                return (React.createElement(React.Fragment, null,
                                    React.createElement(Card, { className: "bg-zinc-900  rounded-2xl assets-card" },
                                        React.createElement(CardContent, null,
                                            React.createElement("div", { className: "flex items-baseline justify-between mb-2" },
                                                React.createElement("div", { style: { display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginLeft: -4, paddingTop: 2 } },
                                                React.createElement("button", { type: "button", className: `assets-collapse-btn${assetsCollapsed ? ' is-collapsed' : ''}`, "aria-expanded": !assetsCollapsed, onClick: () => setAssetsCollapsed(v => !v), title: assetsCollapsed ? (({ uk: 'Розгорнути', de: 'Ausklappen', en: 'Expand', pl: 'Rozwiń', es: 'Desplegar', fr: 'Déplier', it: 'Espandi' })[lang] || 'Expand') : (({ uk: 'Згорнути', de: 'Einklappen', en: 'Collapse', pl: 'Zwiń', es: 'Contraer', fr: 'Réduire', it: 'Comprimi' })[lang] || 'Collapse') },
                                                    React.createElement("svg", { viewBox: "0 0 24 24", width: 16, height: 16, "aria-hidden": "true" },
                                                        React.createElement("polyline", { points: "6 9 12 15 18 9", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" }))),
                                                React.createElement("div", { className: "text-lg font-medium", style: { cursor: 'pointer', userSelect: 'none', borderBottom: showNetWorth ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: 2, transition: 'border-color .2s' }, onClick: () => setShowNetWorth(v => !v), title: showNetWorth ? t('netWorthTrend') + ' ✕' : t('netWorthTrend') }, t('conservation'))),
                                                React.createElement("div", { className: "text-right" },
                                                    React.createElement("div", { className: "text-2xl font-bold", style: { color: 'var(--accent)' } },
                                                        fmt0s(totalEUR),
                                                        Number.isFinite(totalEUR) ? ' €' : ''),
                                                    React.createElement("div", { className: "text-sm opacity-70", style: { marginTop: 2, cursor: 'help' }, title: availablePercentTooltip, tabIndex: 0, "aria-label": availablePercentTooltip },
                                                        t('availableShort'),
                                                        ": ",
                                                        fmt0s(assetsAvailableEUR),
                                                        Number.isFinite(assetsAvailableEUR) ? ' €' : ''),
                                                    assetsData.hasDebts && React.createElement("div", { className: "assets-net-split text-xs" },
                                                        `${(PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk).gross} ${fmt0s(totalEUR - assetsData.debtsEUR)} € · ${(PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk).debts} −${fmt0s(Math.abs(assetsData.debtsEUR))} €`),
                                                    assetsData.missingFx && assetsData.missingFx.length > 0 && (React.createElement("div", { className: "text-xs", style: { marginTop: 4, color: '#f59e0b', maxWidth: 220 } },
                                                        (({ uk: 'Сума неповна, немає курсу', de: 'Summe unvollständig, Kurs fehlt', en: 'Total incomplete, rate missing', pl: 'Suma niepełna, brak kursu', es: 'Total incompleto, falta el tipo de cambio', fr: 'Total incomplet, taux manquant', it: 'Totale incompleto, cambio mancante' })[lang] || 'Total incomplete, rate missing'),
                                                        ": ",
                                                        assetsData.missingFx.join(', '))))),
                                            !assetsCollapsed && React.createElement(React.Fragment, null,
                                            (assetsData.assetRows || []).filter(ar => !(pfSettings.assetsHideZero && Math.abs(Number(ar.display) || 0) < 0.5)).map(ar => React.createElement(React.Fragment, { key: ar.id }, ar.builtin !== 'crypto' ? row(React.createElement(PfAssetIcon, { id: ar.icon, size: 28 }), ar.label, ar.display, ar.sym, ar.type === 'debt' ? null : ar.eur, ar.url || undefined, ar.availKey, null, rowSub(ar)) : React.createElement(React.Fragment, null,
                                            row(React.createElement(PfAssetIcon, { id: ar.icon || 'btc', size: 28 }), ar.label, cryptoUSDDisplay, '$', cryptoEUR, ar.url || undefined, 'crypto',
                                                React.createElement("button", { type: "button", className: `crypto-settings-toggle${showCryptoSettings ? ' is-active' : ''}`, onClick: (e) => { e.preventDefault(); e.stopPropagation(); setShowCryptoSettings(open => !open); }, title: (({ uk: 'Налаштування криптовалюти', de: 'Krypto-Einstellungen', en: 'Crypto settings', pl: 'Ustawienia kryptowalut', es: 'Ajustes de cripto', fr: 'Paramètres crypto', it: 'Impostazioni cripto' })[lang]), "aria-label": (({ uk: 'Налаштування криптовалюти', de: 'Krypto-Einstellungen', en: 'Crypto settings', pl: 'Ustawienia kryptowalut', es: 'Ajustes de cripto', fr: 'Paramètres crypto', it: 'Impostazioni cripto' })[lang]), "aria-expanded": showCryptoSettings },
                                                    React.createElement("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" },
                                                        React.createElement("line", { x1: "4", y1: "7", x2: "20", y2: "7" }),
                                                        React.createElement("circle", { cx: "9", cy: "7", r: "2" }),
                                                        React.createElement("line", { x1: "4", y1: "17", x2: "20", y2: "17" }),
                                                        React.createElement("circle", { cx: "15", cy: "17", r: "2" })))),
                                            showCryptoSettings && React.createElement("div", { className: "crypto-settings", "aria-label": (({ uk: 'Налаштування криптовалюти', de: 'Krypto-Einstellungen', en: 'Crypto settings', pl: 'Ustawienia kryptowalut', es: 'Ajustes de cripto', fr: 'Paramètres crypto', it: 'Impostazioni cripto' })[lang]) },
                                                React.createElement("label", null,
                                                    (({ uk: 'Кількість BTC (порожньо = авто)', de: 'BTC-Menge (leer = auto)', en: 'BTC quantity (blank = auto)', pl: 'Ilość BTC (puste = auto)', es: 'Cantidad de BTC (vacío = auto)', fr: 'Quantité de BTC (vide = auto)', it: 'Quantità BTC (vuoto = auto)' })[lang]),
                                                    React.createElement(Input, { type: "number", min: 0, step: "0.00000001", value: cryptoSettings.btcQuantity ?? '', placeholder: (({ uk: 'авто', de: 'auto', en: 'auto', pl: 'auto', es: 'auto', fr: 'auto', it: 'auto' })[lang]), onChange: (e) => setCryptoSettings(prev => ({ ...prev, btcQuantity: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })) })),
                                                React.createElement("label", null,
                                                    (({ uk: 'Середня ціна купівлі, USD', de: 'Ø Kaufpreis, USD', en: 'Average buy price, USD', pl: 'Średnia cena zakupu, USD', es: 'Precio medio de compra, USD', fr: 'Prix d’achat moyen, USD', it: 'Prezzo medio di acquisto, USD' })[lang]),
                                                    React.createElement(Input, { type: "number", min: 0.01, step: 1, value: cryptoSettings.avgBuyPriceUSD, onChange: (e) => setCryptoSettings(prev => ({ ...prev, avgBuyPriceUSD: Math.max(0.01, Number(e.target.value) || prev.avgBuyPriceUSD) })) })),
                                                React.createElement("label", null,
                                                    (({ uk: 'Корекція автооцінки, USD', de: 'Auto-Korrektur, USD', en: 'Auto estimate adjustment, USD', pl: 'Korekta automatycznego szacunku, USD', es: 'Ajuste de la estimación automática, USD', fr: 'Ajustement de l’estimation auto, USD', it: 'Correzione della stima automatica, USD' })[lang]),
                                                    React.createElement(Input, { type: "number", min: 0, step: 0.01, value: cryptoSettings.adjustmentUSD, onChange: (e) => setCryptoSettings(prev => ({ ...prev, adjustmentUSD: Math.max(0, Number(e.target.value) || 0) })) }))))))))),
                                    React.createElement(Card, { className: "bg-zinc-900 rounded-2xl assets-card goals-fact-card" },
                                React.createElement(CardContent, null,
                                    React.createElement("div", { className: "flex items-center justify-between mb-2" },
                                        React.createElement("div", { className: "text-lg font-medium" }, t('actualTarget')),
                                        React.createElement("div", { className: "flex items-center gap-3 text-xs opacity-70" },
                                            React.createElement("div", { className: "seg-toggle", "data-pos": groupByPeriod === 'year' ? '1' : '0', role: "group", "aria-label": t('group'), title: `${t('group')}: ${groupByPeriod === 'month' ? t('byMonth') : t('byYear')}` },
                                                React.createElement("span", { className: "seg-thumb", "aria-hidden": "true" }),
                                                React.createElement("button", { type: "button", className: `seg-btn ${groupByPeriod === 'month' ? 'is-active' : ''}`, onClick: () => setGroupByPeriod('month'), "aria-pressed": groupByPeriod === 'month', title: t('byMonth') }, "M"),
                                                React.createElement("button", { type: "button", className: `seg-btn ${groupByPeriod === 'year' ? 'is-active' : ''}`, onClick: () => setGroupByPeriod('year'), "aria-pressed": groupByPeriod === 'year', title: t('byYear') }, "Y")),
                                            React.createElement("div", { className: "flex items-center gap-2 at-targets", style: { flexWrap: 'wrap', rowGap: 8 } },
                                                React.createElement("span", { className: "flex items-center gap-2" }, React.createElement("span", { className: "whitespace-nowrap" }, t('incTarget')),
                                                React.createElement(Input, { type: "number", value: incomeTarget, onChange: e => setIncomeTarget(Number(e.target.value || 0)), style: { width: widthForNumberInput(incomeTarget) } })),
                                                React.createElement("span", { className: "flex items-center gap-2" }, React.createElement("span", { className: "whitespace-nowrap" }, t('expTarget')),
                                                React.createElement(Input, { type: "number", value: expenseTarget, readOnly: true, title: (({ uk: 'Автоматично синхронізовано з місячними бюджетами', de: 'Automatisch mit Monatsbudgets synchronisiert', en: 'Automatically synced with monthly budgets', pl: 'Automatycznie synchronizowane z budżetami miesięcznymi', es: 'Sincronizado automáticamente con los presupuestos mensuales', fr: 'Synchronisé automatiquement avec les budgets mensuels', it: 'Sincronizzato automaticamente con i budget mensili' })[lang]), style: { width: widthForNumberInput(expenseTarget), opacity: .85 } }))))),
                                    (() => {
                                        // Масштабируем цель по количеству выбранных месяцев ТОЛЬКО при Group by Year
                                        const monthMult = (groupByPeriod === 'year' && Array.isArray(filterMonths) && filterMonths.length > 0)
                                            ? new Set(filterMonths).size
                                            : 1;
                                        const actualInc = Number(targetAvgMonthly.income || 0) * monthMult;
                                        const actualExp = Number(targetAvgMonthly.expense || 0) * monthMult;
                                        const rows = [
                                            { name: t('kpiAvgInc'), actual: actualInc, target: Number(incomeTarget || 0) * monthMult, color: '#60a5fa' },
                                            { name: t('kpiAvgExp'), actual: actualExp, target: Number(expenseTarget || 0) * monthMult, color: '#f87171' },
                                        ];
                                        return (React.createElement("div", { style: { display: 'grid', gap: 10 } }, rows.map((r, i) => {
                                            const rawPct = r.target > 0 ? (r.actual / r.target) : 0;
                                            const pct = Math.max(0, Math.min(1, rawPct));
                                            const pctLabel = fmtPct1.format(rawPct * 100) + '%';
                                            const trackColor = 'var(--grid)';
                                            const textColor = 'var(--tick)';
                                            const onEnter = (e) => {
                                                // Не показываем тултип сразу, только инициализируем текст
                                                setAvtTip({ show: false, x: 0, y: 0, text: pctLabel });
                                            };
                                            const onMouseMove = (e) => {
                                                const rect = e.currentTarget.getBoundingClientRect();
                                                const cardRect = e.currentTarget.closest('.bg-zinc-900').getBoundingClientRect();
                                                const relativeX = e.clientX - cardRect.left;
                                                const relativeY = e.clientY - cardRect.top;
                                                setAvtTip({ show: true, x: relativeX, y: relativeY - 10, text: pctLabel });
                                            };
                                            const onLeave = () => setAvtTip(s => ({ ...s, show: false }));
                                            return (React.createElement("div", { key: i, style: { display: 'grid', gridTemplateColumns: 'auto minmax(40px, 1fr) auto', alignItems: 'center', gap: 12, position: 'relative' } },
                                                React.createElement("div", { className: "text-sm", style: { color: textColor, whiteSpace: 'nowrap' } }, r.name),
                                                React.createElement("div", { style: { position: 'relative', height: 10 }, role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(pct * 100), onMouseEnter: onEnter, onMouseMove: onMouseMove, onMouseLeave: onLeave },
                                                    React.createElement("div", { style: { position: 'absolute', left: 0, right: 0, top: '50%', height: 2, background: trackColor, transform: 'translateY(-50%)', borderRadius: 2 } }),
                                                    React.createElement("div", { style: { position: 'absolute', left: 0, top: '50%', height: 6, width: (pct * 100) + '%', background: r.color, transform: 'translateY(-50%)', borderRadius: 3 } }),
                                                    React.createElement("div", { style: { position: 'absolute', left: 'calc(100% - 1px)', top: 0, bottom: 0, width: 2, background: trackColor, opacity: .8 } })),
                                                React.createElement("div", { className: "text-sm", style: { color: textColor, textAlign: 'right', whiteSpace: 'nowrap' } },
                                                    axisTickCurrency(r.actual),
                                                    " / ",
                                                    axisTickCurrency(r.target))));
                                        })));
                                    })(),
                                    avtTip?.show && (React.createElement("div", { className: "pf-chart-tooltip", style: { position: 'absolute', left: avtTip.x, top: avtTip.y, transform: 'translate(-50%,-100%)', background: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', color: 'var(--tooltip-text)', borderRadius: 8, padding: '4px 8px', fontSize: 12, pointerEvents: 'none', boxShadow: 'var(--tooltip-shadow)', zIndex: 1000 } }, avtTip.text)))),
                                    (() => {
                                        const m = financialGoalMetrics;
                                        const g = activeGoal;
                                        const L = (o) => o[lang] || o.en;
                                        const editing = !!g && !cloudPlan && (goalEditing || !m.active);
                                        const eur = (v) => `€ ${fmt(v)}`;
                                        const mo = L({ uk: 'міс.', de: 'Mon.', en: 'mo.', pl: 'mies.', es: 'meses', fr: 'mois', it: 'mesi' });
                                        const goalName = (goal, idx) => (goal && goal.name && goal.name.trim()) || `${L({ uk: 'Ціль', de: 'Ziel', en: 'Goal', pl: 'Cel', es: 'Objetivo', fr: 'Objectif', it: 'Obiettivo' })} ${idx + 1}`;
                                        const gIdx = g ? goalsView.findIndex(x => x.id === g.id) : -1;
                                        const pctTxt = m.active && !m.unavailable ? `${fmtPct1.format(m.pctToward)}%` : '—';
                                        const dateTxt = m.endValid ? new Date(goalDateISO + 'T00:00:00').toLocaleDateString(locale) : null;
                                        const etaTxt = m.etaDate ? m.etaDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' }) : null;
                                        const baseLbl = (b) => b === 'avail' ? L({ uk: 'Доступно', de: 'Verfügbar', en: 'Available', pl: 'Dostępne', es: 'Disponible', fr: 'Disponible', it: 'Disponibile' }) : L({ uk: 'Усі активи', de: 'Gesamtvermögen', en: 'All assets', pl: 'Wszystkie aktywa', es: 'Todos los activos', fr: 'Tous les actifs', it: 'Tutte le attività' });
                                        const addGoal = () => {
                                            const id = 'g' + Date.now().toString(36);
                                            setGoals(list => [...list, { id, name: '', amount: 0, date: '', base: 'total' }]);
                                            setActiveGoalId(id);
                                            setGoalEditing(true);
                                            setGoalCollapsed(false);
                                        };
                                        const removeGoal = (id) => {
                                            const rest = goals.filter(x => x.id !== id);
                                            setGoals(rest);
                                            setActiveGoalId(rest[0] ? rest[0].id : '');
                                            setGoalEditing(false);
                                        };
                                        const ring = () => {
                                            const R = 38, C = 2 * Math.PI * R, pct = Math.max(0, Math.min(100, m.pctToward || 0));
                                            const col = m.reached ? '#34d399' : 'var(--accent)';
                                            const ticks = [25, 50, 75].map(v => {
                                                const a = (v / 100) * 2 * Math.PI - Math.PI / 2;
                                                return React.createElement("line", { key: v, x1: 50 + Math.cos(a) * (R - 7), y1: 50 + Math.sin(a) * (R - 7), x2: 50 + Math.cos(a) * (R + 7), y2: 50 + Math.sin(a) * (R + 7), className: `fg-ring-tick${pct >= v ? ' is-passed' : ''}`, "data-pf-tooltip-text": `${v}%` });
                                            });
                                            return React.createElement("svg", { className: "fg-ring", viewBox: "0 0 100 100", role: "img", "aria-label": `${t('goalProgressLabel')}: ${pctTxt}` },
                                                React.createElement("circle", { cx: 50, cy: 50, r: R, className: "fg-ring-track" }),
                                                React.createElement("circle", { cx: 50, cy: 50, r: R, className: "fg-ring-fill", stroke: col, strokeDasharray: `${(pct / 100) * C} ${C}`, transform: "rotate(-90 50 50)" }),
                                                ticks,
                                                React.createElement("text", { x: 50, y: 50, dy: "0.35em", textAnchor: "middle", className: "fg-ring-pct" }, m.reached ? '✓' : pctTxt));
                                        };
                                        const chart = () => {
                                            const d = goalChartData;
                                            if (!d || d.filter(x => Number.isFinite(x.assets)).length < 2)
                                                return null;
                                            const fmtT = (v) => { const dt = new Date(v); return `${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getFullYear()).slice(2)}`; };
                                            const vals = d.flatMap(x => [x.assets, x.need]).filter(Number.isFinite).concat([m.target]);
                                            const lo0 = Math.min(...vals), hi0 = Math.max(...vals);
                                            const raw = Math.max((hi0 - lo0) / 3, Math.abs(hi0) * 0.02, 1), mag = Math.pow(10, Math.floor(Math.log10(raw)));
                                            const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(v => v >= raw) || raw;
                                            const yLo = Math.max(0, Math.floor(lo0 / step) * step), yHi = Math.ceil(hi0 / step) * step;
                                            const yTicks = [];
                                            for (let v = yLo; v <= yHi + step / 2 && yTicks.length < 8; v += step) yTicks.push(v);
                                            const fmtY = (v) => Math.abs(v) >= 1e6 ? `€${(v / 1e6).toLocaleString(locale, { maximumFractionDigits: 2 })}M` : Math.abs(v) >= 1000 ? `€${Math.round(v / 1000)}k` : `€${Math.round(v)}`;
                                            return React.createElement("div", { className: "fg-chart" },
                                                React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                                    React.createElement(ComposedChart, { data: d, margin: { top: 14, right: 16, bottom: 0, left: 0 } },
                                                        React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "var(--grid)", vertical: false }),
                                                        React.createElement(XAxis, { dataKey: "t", type: "number", scale: "time", domain: ['dataMin', 'dataMax'], tickFormatter: fmtT, tick: { fill: 'var(--tick)', fontSize: 10 }, tickCount: 5, minTickGap: 18 }),
                                                        React.createElement(YAxis, { width: 46, tick: { fill: 'var(--tick)', fontSize: 10 }, tickFormatter: fmtY, domain: [yLo, yHi], ticks: yTicks, interval: 0 }),
                                                        React.createElement(Tooltip, { labelFormatter: (v) => new Date(v).toLocaleDateString(locale, { month: 'long', year: 'numeric' }), formatter: (v, n) => [eur(v), n], cursor: { stroke: 'var(--muted)', strokeDasharray: '3 3' } }),
                                                        React.createElement(ReferenceLine, { y: m.target, stroke: "#34d399", strokeDasharray: "5 4", strokeWidth: 1.4, ifOverflow: "extendDomain", label: { value: L({ uk: 'ціль', de: 'Ziel', en: 'goal', pl: 'cel', es: 'objetivo', fr: 'objectif', it: 'obiettivo' }), position: 'insideTopLeft', fill: '#34d399', fontSize: 10 } }),
                                                        React.createElement(Line, { type: "monotone", dataKey: "assets", name: L({ uk: 'Активи (оцінка)', de: 'Vermögen (Schätzung)', en: 'Assets (estimate)', pl: 'Aktywa (szacunek)', es: 'Activos (estimación)', fr: 'Actifs (estimation)', it: 'Attività (stima)' }), stroke: "var(--accent)", strokeWidth: 2, dot: false, connectNulls: true, isAnimationActive: false }),
                                                        React.createElement(Line, { type: "linear", dataKey: "need", name: L({ uk: 'Потрібна траєкторія', de: 'Nötiger Verlauf', en: 'Required path', pl: 'Wymagana ścieżka', es: 'Ruta necesaria', fr: 'Trajectoire requise', it: 'Percorso necessario' }), stroke: "var(--muted)", strokeWidth: 1.8, strokeDasharray: "6 5", dot: false, connectNulls: true, isAnimationActive: false }))));
                                        };
                                        const forecast = () => {
                                            if (m.reached)
                                                return React.createElement("div", { className: "fg-banner fg-banner--ok", role: "status" }, t('goalReached'));
                                            const paceLbl = L({ uk: `Ваш темп (сер. за ${m.paceMonths} міс.)`, de: `Ihr Tempo (Ø ${m.paceMonths} Mon.)`, en: `Your pace (avg ${m.paceMonths} mo.)`, pl: `Twoje tempo (śr. ${m.paceMonths} mies.)`, es: `Tu ritmo (media ${m.paceMonths} meses)`, fr: `Votre rythme (moy. ${m.paceMonths} mois)`, it: `Il tuo ritmo (media ${m.paceMonths} mesi)` });
                                            const out = [];
                                            if (m.actualPace == null) {
                                                out.push(React.createElement("div", { key: "np", className: "fg-banner fg-banner--muted" }, L({ uk: 'Недостатньо завершених місяців для прогнозу.', de: 'Zu wenige abgeschlossene Monate für eine Prognose.', en: 'Not enough completed months for a forecast.', pl: 'Za mało zakończonych miesięcy do prognozy.', es: 'No hay suficientes meses completos para una proyección.', fr: 'Pas assez de mois complets pour une projection.', it: 'Non ci sono abbastanza mesi completi per una previsione.' })));
                                            }
                                            else if (m.actualPace <= 0) {
                                                out.push(React.createElement("div", { key: "neg", className: "fg-banner fg-banner--warn" }, L({ uk: `За останні ${m.paceMonths} міс. активи в середньому не зростали (${eur(m.actualPace)}/міс.), прогноз неможливий.`, de: `In den letzten ${m.paceMonths} Mon. ist das Vermögen im Schnitt nicht gewachsen (${eur(m.actualPace)}/Mon.).`, en: `Assets did not grow on average over the last ${m.paceMonths} mo. (${eur(m.actualPace)}/mo.).`, pl: `Aktywa średnio nie rosły przez ostatnie ${m.paceMonths} mies. (${eur(m.actualPace)}/mies.).`, es: `Los activos no crecieron de media en los últimos ${m.paceMonths} meses (${eur(m.actualPace)}/mes).`, fr: `Les actifs n’ont pas augmenté en moyenne sur les ${m.paceMonths} derniers mois (${eur(m.actualPace)}/mois).`, it: `In media le attività non sono cresciute negli ultimi ${m.paceMonths} mesi (${eur(m.actualPace)}/mese).` })));
                                            }
                                            else if (m.onTrack != null && !m.overdue) {
                                                out.push(React.createElement("div", { key: "trk", className: `fg-banner ${m.onTrack ? 'fg-banner--ok' : 'fg-banner--warn'}`, role: "status" },
                                                    React.createElement("div", { className: "fg-verdict" }, m.onTrack ? L({ uk: 'Встигаєте ✓', de: 'Im Plan ✓', en: 'On track ✓', pl: 'Zgodnie z planem ✓', es: 'En camino ✓', fr: 'Dans les temps ✓', it: 'In linea ✓' }) : L({ uk: 'Не встигаєте', de: 'Nicht im Plan', en: 'Behind schedule', pl: 'Opóźnienie względem planu', es: 'Por detrás del plan', fr: 'En retard sur le plan', it: 'In ritardo sul piano' })),
                                                    React.createElement("div", { className: "fg-pace-grid" },
                                                        React.createElement("span", null, L({ uk: 'Потрібно', de: 'Nötig', en: 'Needed', pl: 'Potrzeba', es: 'Necesario', fr: 'Nécessaire', it: 'Necessario' })), React.createElement("b", null, `${eur(m.monthlyPace)}/${mo}`),
                                                        React.createElement("span", null, paceLbl), React.createElement("b", null, `${eur(m.actualPace)}/${mo}`),
                                                        !m.onTrack && React.createElement(React.Fragment, null, React.createElement("span", null, L({ uk: 'Бракує', de: 'Fehlt', en: 'Short by', pl: 'Brakuje', es: 'Faltan', fr: 'Manque', it: 'Mancano' })), React.createElement("b", { className: "fg-short" }, `${eur(m.monthlyPace - m.actualPace)}/${mo}`)))));
                                            }
                                            else {
                                                out.push(React.createElement("div", { key: "pc", className: "fg-banner fg-banner--accent" },
                                                    React.createElement("div", { className: "fg-pace-grid" },
                                                        React.createElement("span", null, paceLbl), React.createElement("b", null, `${eur(m.actualPace)}/${mo}`))));
                                            }
                                            if (etaTxt)
                                                out.push(React.createElement("div", { key: "eta", className: "fg-eta" }, L({ uk: 'За поточного темпу ціль буде досягнута ≈ ', de: 'Beim aktuellen Tempo erreicht ≈ ', en: 'At the current pace you reach it ≈ ', pl: 'Przy obecnym tempie osiągniesz to ≈ ', es: 'Al ritmo actual lo alcanzarás ≈ ', fr: 'Au rythme actuel, vous l’atteindrez ≈ ', it: 'Al ritmo attuale lo raggiungerai ≈ ' }), React.createElement("b", null, etaTxt)));
                                            if (!g.pf && goals.length > 1 && m.actualPace != null && m.actualPace > 0)
                                                out.push(React.createElement("div", { key: "sh", className: "fg-eta fg-note" }, L({ uk: 'Темп спільний для всіх цілей: кожна ціль оцінюється так, ніби весь приріст іде в неї.', de: 'Das Tempo gilt für alle Ziele gemeinsam.', en: 'The pace is shared by all goals.', pl: 'Tempo jest wspólne dla wszystkich celów.', es: 'El ritmo es común a todos los objetivos.', fr: 'Le rythme est commun à tous les objectifs.', it: 'Il ritmo è comune a tutti gli obiettivi.' })));
                                            return out;
                                        };
                                        const chips = () => goalsView.length > 0 && React.createElement("div", { className: "fg-chips", role: "tablist" },
                                            goalsView.map((x, i) => {
                                                const mx = computeGoalMetrics(x);
                                                const on = g && x.id === g.id;
                                                return React.createElement("button", { key: x.id, type: "button", role: "tab", "aria-selected": on, className: `fg-chip${on ? ' is-active' : ''}`, onClick: () => { setActiveGoalId(x.id); if (x.id !== (g && g.id)) setGoalEditing(false); } },
                                                    React.createElement("span", { className: "fg-chip-name" }, goalName(x, i)),
                                                    mx.active && !mx.unavailable && React.createElement("span", { className: "fg-chip-pct" }, mx.reached ? '✓' : `${Math.floor(mx.pctToward)}%`),
                                                    mx.active && !mx.unavailable && React.createElement("span", { className: "fg-chip-bar", "aria-hidden": "true" }, React.createElement("i", { style: { width: `${mx.pctToward}%`, background: mx.reached ? '#34d399' : undefined } })));
                                            }),
                                            !cloudPlan && React.createElement("button", { type: "button", className: "fg-chip fg-chip-add", onClick: addGoal, title: L({ uk: 'Додати ціль', de: 'Ziel hinzufügen', en: 'Add goal', pl: 'Dodaj cel', es: 'Añadir objetivo', fr: 'Ajouter un objectif', it: 'Aggiungi obiettivo' }), "aria-label": L({ uk: 'Додати ціль', de: 'Ziel hinzufügen', en: 'Add goal', pl: 'Dodaj cel', es: 'Añadir objetivo', fr: 'Ajouter un objectif', it: 'Aggiungi obiettivo' }) }, "+"));
                                        return React.createElement(Card, { className: `bg-zinc-900 rounded-2xl assets-card financial-goal-card${goalCollapsed ? ' is-collapsed' : ''}` },
                                            React.createElement(CardContent, { style: { position: 'relative' } },
                                                React.createElement("div", { className: "fg-head" },
                                                    React.createElement("div", { className: "fg-head-main" },
                                                        React.createElement("button", { type: "button", className: `assets-collapse-btn${goalCollapsed ? ' is-collapsed' : ''}`, "aria-expanded": !goalCollapsed, onClick: () => setGoalCollapsed(v => !v), title: goalCollapsed ? L({ uk: 'Розгорнути', de: 'Ausklappen', en: 'Expand', pl: 'Rozwiń', es: 'Desplegar', fr: 'Déplier', it: 'Espandi' }) : L({ uk: 'Згорнути', de: 'Einklappen', en: 'Collapse', pl: 'Zwiń', es: 'Contraer', fr: 'Réduire', it: 'Comprimi' }) },
                                                            React.createElement("svg", { viewBox: "0 0 24 24", width: 16, height: 16, "aria-hidden": "true" },
                                                                React.createElement("polyline", { points: "6 9 12 15 18 9", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" }))),
                                                        React.createElement("div", { className: "fg-title" }, goalsView.length > 1 ? L({ uk: 'Фінансові цілі', de: 'Finanzielle Ziele', en: 'Financial goals', pl: 'Cele finansowe', es: 'Objetivos financieros', fr: 'Objectifs financiers', it: 'Obiettivi finanziari' }) : t('goalTitle'))),
                                                    goalCollapsed ? (m.active && !m.unavailable && React.createElement("div", { className: "fg-mini" }, goalsView.length > 1 && `${goalName(g, gIdx)} · `, React.createElement("b", null, pctTxt), ` · ${eur(m.current)} / ${eur(m.target)}`))
                                                        : (g && m.active && !cloudPlan && React.createElement("button", { type: "button", className: `fg-edit-btn${editing ? ' is-active' : ''}`, onClick: () => setGoalEditing(v => !v), title: editing ? L({ uk: 'Готово', de: 'Fertig', en: 'Done', pl: 'Gotowe', es: 'Listo', fr: 'Terminé', it: 'Fatto' }) : L({ uk: 'Редагувати ціль', de: 'Ziel bearbeiten', en: 'Edit goal', pl: 'Edytuj cel', es: 'Editar objetivo', fr: 'Modifier l’objectif', it: 'Modifica obiettivo' }), "aria-pressed": editing },
                                                            editing ? '✓' : '✎'))),
                                                !goalCollapsed && React.createElement(React.Fragment, null,
                                                    chips(),
                                                    !g && React.createElement("div", { className: "fg-empty" },
                                                        React.createElement("div", null, t('goalEmptySetup')),
                                                        !cloudPlan && React.createElement(Button, { type: "button", className: "fg-btn-done", style: { marginTop: 10 }, onClick: addGoal }, L({ uk: '+ Додати ціль', de: '+ Ziel hinzufügen', en: '+ Add goal', pl: '+ Dodaj cel', es: '+ Añadir objetivo', fr: '+ Ajouter un objectif', it: '+ Aggiungi obiettivo' }))),
                                                    editing && React.createElement("div", { className: "fg-edit" },
                                                        React.createElement("div", { className: "fg-form-row" },
                                                            React.createElement("div", { className: "fg-field-name" },
                                                                React.createElement("div", { className: "fg-field-label" }, L({ uk: 'Назва', de: 'Name', en: 'Name', pl: 'Nazwa', es: 'Nombre', fr: 'Nom', it: 'Nome' })),
                                                                React.createElement(Input, { type: "text", className: "fg-input", value: g.name, maxLength: 40, placeholder: goalName({ name: '' }, gIdx), onChange: (e) => updateGoal(g.id, { name: e.target.value }) })),
                                                            React.createElement("div", null,
                                                                React.createElement("div", { className: "fg-field-label" }, t('goalTargetEUR')),
                                                                React.createElement(Input, { type: "number", min: 0, step: 100, className: "fg-input", value: g.amount === 0 ? '' : g.amount, onChange: (e) => updateGoal(g.id, { amount: Math.max(0, Number(e.target.value) || 0) }), style: { width: 148 }, placeholder: "0" })),
                                                            React.createElement("div", null,
                                                                React.createElement("div", { className: "fg-field-label" }, t('goalTargetDate')),
                                                                React.createElement(Input, { type: "date", className: "fg-input", value: g.date, onChange: (e) => updateGoal(g.id, { date: e.target.value }), style: { width: 176 } }))),
                                                        React.createElement("div", { className: "fg-field-label" }, L({ uk: 'База для прогресу', de: 'Basis für den Fortschritt', en: 'Progress based on', pl: 'Postęp liczony według', es: 'Progreso basado en', fr: 'Progression basée sur', it: 'Avanzamento basato su' })),
                                                        React.createElement("div", { className: "fg-base-seg", role: "radiogroup" },
                                                            ['total', 'avail'].map(b => React.createElement("button", { key: b, type: "button", role: "radio", "aria-checked": g.base === b, className: `fg-base-opt${g.base === b ? ' is-active' : ''}`, onClick: () => updateGoal(g.id, { base: b }) },
                                                                baseLbl(b), React.createElement("small", null, eur(b === 'avail' ? assetsAvailableEUR : (g.withManual === true ? assetsData.totalEUR : assetsData.liquidEUR)))))),
                                                        assetsData.hasManualOrDebt && g.base !== 'avail' && React.createElement("div", { className: "fg-manual-switch" },
                                                            React.createElement(PfSwitch, { checked: g.withManual === true, onChange: v => updateGoal(g.id, { withManual: v }), label: (PF_ASSET_TEXT[lang] || PF_ASSET_TEXT.uk).goalWithManual })),
                                                        React.createElement("div", { className: "fg-edit-actions" },
                                                            React.createElement(Button, { type: "button", className: `fg-btn-clear${goalDelArm === g.id ? ' is-armed' : ''}`, onClick: () => { if (goalDelArm === g.id) { setGoalDelArm(''); removeGoal(g.id); } else setGoalDelArm(g.id); }, onBlur: () => setGoalDelArm('') }, goalDelArm === g.id ? L({ uk: 'Точно видалити?', de: 'Wirklich löschen?', en: 'Really delete?', pl: 'Na pewno usunąć?', es: '¿Seguro que quieres eliminarlo?', fr: 'Vraiment supprimer ?', it: 'Eliminare davvero?' }) : L({ uk: 'Видалити ціль', de: 'Ziel löschen', en: 'Delete goal', pl: 'Usuń cel', es: 'Eliminar objetivo', fr: 'Supprimer l’objectif', it: 'Elimina obiettivo' })),
                                                            m.active && React.createElement(Button, { type: "button", className: "fg-btn-done", onClick: () => setGoalEditing(false) }, L({ uk: 'Готово', de: 'Fertig', en: 'Done', pl: 'Gotowe', es: 'Listo', fr: 'Terminé', it: 'Fatto' })))),
                                                    g && (!m.active ? React.createElement("div", { className: "fg-empty" }, t('goalEmptySetup'))
                                                        : m.unavailable ? React.createElement("div", { className: "fg-banner fg-banner--warn", role: "status" }, L({ uk: 'Прогрес цілі не розраховується: потрібний валютний курс недоступний.', de: 'Zielfortschritt nicht berechenbar: Wechselkurs fehlt.', en: 'Goal progress unavailable: exchange rate missing.', pl: 'Postęp celu niedostępny: brak kursu wymiany.', es: 'Progreso del objetivo no disponible: falta el tipo de cambio.', fr: 'Progression de l’objectif indisponible : taux de change manquant.', it: 'Avanzamento dell’obiettivo non disponibile: manca il cambio.' }))
                                                        : React.createElement(React.Fragment, null,
                                                            React.createElement("div", { className: "fg-view" },
                                                                ring(),
                                                                React.createElement("div", { className: "fg-facts" },
                                                                    React.createElement("div", { className: "fg-fact" }, React.createElement("span", null, L({ uk: 'Ціль', de: 'Ziel', en: 'Target', pl: 'Cel', es: 'Objetivo', fr: 'Objectif', it: 'Obiettivo' })), React.createElement("b", null, eur(m.target))),
                                                                    React.createElement("div", { className: "fg-fact" }, React.createElement("span", null, g.base === 'avail' ? L({ uk: 'Доступно зараз', de: 'Verfügbar jetzt', en: 'Available now', pl: 'Dostępne teraz', es: 'Disponible ahora', fr: 'Disponible maintenant', it: 'Disponibile ora' }) : L({ uk: 'Зараз', de: 'Aktuell', en: 'Now', pl: 'Teraz', es: 'Ahora', fr: 'Maintenant', it: 'Ora' })), React.createElement("b", null, eur(m.current))),
                                                                    !m.reached && React.createElement("div", { className: "fg-fact" }, React.createElement("span", null, t('goalRemaining')), React.createElement("b", { className: "fg-accent" }, eur(m.remaining))),
                                                                    dateTxt && React.createElement("div", { className: "fg-fact" }, React.createElement("span", null, L({ uk: 'Дата', de: 'Datum', en: 'Date', pl: 'Data', es: 'Fecha', fr: 'Date', it: 'Data' })),
                                                                        React.createElement("b", { className: m.overdue ? 'fg-warn' : '' }, dateTxt, !m.reached && m.daysLeft != null && React.createElement("small", null, m.overdue ? ` · ${t('goalOverdue')}` : ` · ${Number(m.daysLeft).toLocaleString(locale)} ${L({ uk: 'дн.', de: 'Tg.', en: 'd', pl: 'd', es: 'd', fr: 'd', it: 'd' })}`))))),
                                                            chart(),
                                                            forecast())))));
                                    })()));
                            })())))),
                React.createElement("footer", { className: "text-xs opacity-60 p-4", "data-msec": "more" },
                    PF_PUBLIC ? "PFinance" : "\u00A9 2025\u2013",
                    PF_PUBLIC ? "" : String(new Date().getFullYear()),
                    PF_PUBLIC ? "" : " Oleksii Yermakov"))));
    }
