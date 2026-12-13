/* PF dashboard: React/Recharts aliases and basic UI components (Card, Button, Input, DashboardSelect).
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    installGlobalDashboardTooltips();
    /** Public build (index.html sets window.PF_PUBLIC): the desktop version of PFinance for everyone,
     *  with neutral defaults built from the user's PFinance accounts instead of the author's own setup. */
    const PF_PUBLIC = !!window.PF_PUBLIC;
    /** The «Savings» card is shown only when switched on in Settings → «Savings» */
    function pfSavingsOn(settings) {
        const s = settings || window.__pfSettings || {};
        return s.savingsShow === true && (pfSavingsTerms(s).length > 0 || pfSavingsAccountNames(s).length > 0);
    }
    /** Savings accounts of the «Savings» card (names); by default the PFinance accounts of type savings and investment */
    function pfSavingsAccountNames(settings) {
        const s = settings || window.__pfSettings || {};
        if (Array.isArray(s.savings))
            return s.savings;
        return pfCloudAccounts().filter(a => a.kind === 'savings' || a.kind === 'investment').map(a => a.name);
    }
    /** Whether an account (by name) is one of the savings accounts */
    function pfIsSavingsAccount(name) {
        const k = pfAccKey(name);
        return !!String(name || '').trim() && pfSavingsAccountNames().some(n => pfAccKey(n) === k);
    }
    /** Words and #tags that mark a record as savings (Settings → «Savings»), lower case */
    function pfSavingsTerms(settings) {
        const s = settings || window.__pfSettings || {};
        return String(s.savingsTerms || '').split(/[,;\n]+/).map(x => x.trim().toLowerCase()).filter(x => x && x !== '#');
    }
    const PF_TAG_RE = /#([\p{L}\p{N}_-]+)/gu; // the same tags as PFinance (app_store.dart tags())
    /** Whether a record's note or description carries one of the savings words or tags */
    function pfIsSavingsRow(r) {
        const terms = pfSavingsTerms();
        if (!terms.length)
            return false;
        const text = `${r.note || ''} ${r.memo || ''}`.toLowerCase();
        let tags = null;
        for (const t of terms) {
            if (t.startsWith('#')) {
                if (!tags)
                    tags = new Set(Array.from(text.matchAll(PF_TAG_RE), m => m[1]));
                if (tags.has(t.slice(1)))
                    return true;
            }
            else if (text.includes(t))
                return true;
        }
        return false;
    }
    /** PFinance accounts of the connected user (pfinance-cloud.js keeps them in its plan), in PFinance order */
    let pfCloudAccCache = { raw: null, list: [] };
    function pfCloudAccounts() {
        try {
            const raw = localStorage.getItem('pf_cloud_plan');
            if (raw !== pfCloudAccCache.raw) {
                const p = JSON.parse(raw || 'null');
                pfCloudAccCache = { raw, list: p && Array.isArray(p.accounts) ? p.accounts.filter(a => !a.archived) : [] };
            }
            return pfCloudAccCache.list;
        }
        catch (e) {
            return [];
        }
    }
    const { useMemo, useState, useEffect, useLayoutEffect, useRef } = React;
    /** Мови інтерфейсу (перемикач у шапці, pf_lang). Кожен словник має містити всі ці ключі — перевірка: node tools/i18n-check.js */
    const PF_LANGS = ['uk', 'de', 'en', 'pl', 'es', 'fr', 'it'];
    /** Текст поточною мовою інтерфейсу для коду без доступу до lang (повідомлення data.js тощо). */
    function pfT(dict) {
        let l = 'uk';
        try { l = document.documentElement.getAttribute('lang') || localStorage.getItem('pf_lang') || 'uk'; } catch (e) { }
        return dict[l] || dict.en || dict.uk;
    }
    /** Вертикальные отступы правой панели: топливо выравниваем с KPI; банк и Conservation — как раньше относительно банка */
    const { BarChart, Bar, LineChart, Line, AreaChart, Area, ComposedChart, ReferenceLine, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList, RadarChart, Radar, PolarGrid, PolarAngleAxis, PieChart, Pie } = Recharts;
    const Card = ({ children, className = "", isKpiCard = false, isBankCard = false, ...p }) => {
        // Определяем стили в зависимости от темы и типа карточки
        const isLightTheme = document.documentElement.getAttribute('data-theme') === 'light';
        let baseClasses = "rounded-2xl";
        if (isKpiCard || isBankCard) {
            // KPI и банковские карточки всегда имеют умеренную прозрачность
            baseClasses += " bg-zinc-900";
        }
        else if (isLightTheme) {
            // В светлой теме обычные карточки имеют умеренную прозрачность
            baseClasses += " bg-zinc-900";
        }
        else {
            // В темной теме обычные карточки практически невидимы
            baseClasses += " bg-zinc-900";
        }
        return React.createElement("div", { className: `${baseClasses} ${className}`, ...p }, children);
    };
    /** Логотип PF: знак із точок (сходинки зростання) + літери PF (контури Anurati) + підпис. Кольори — через CSS-класи pf-logo-* (тема). */
    const PF_LOGO_DOTS = '<g class="pf-logo-faint"><circle cx="10" cy="10" r="10"/><circle cx="43" cy="10" r="10"/><circle cx="76" cy="10" r="10"/><circle cx="10" cy="43" r="10"/><circle cx="43" cy="43" r="10"/><circle cx="10" cy="76" r="10"/></g>'
        + '<g class="pf-logo-c0"><circle cx="10" cy="110" r="10"/><circle cx="43" cy="110" r="10"/><circle cx="76" cy="110" r="10"/><circle cx="110" cy="110" r="10"/></g>'
        + '<g class="pf-logo-c1"><circle cx="43" cy="76" r="10"/><circle cx="76" cy="76" r="10"/><circle cx="110" cy="76" r="10"/></g>'
        + '<g class="pf-logo-c2"><circle cx="76" cy="43" r="10"/><circle cx="110" cy="43" r="10"/></g>'
        + '<g class="pf-logo-c3"><circle cx="110" cy="10" r="10"/></g>';
    const PF_LOGO_LETTERS = '<g class="pf-logo-ink" transform="translate(146 93) scale(0.11625 -0.11625)"><path d="M588 722C536 774 473 800 400 800H0L133 666H400C436 666 467 653 493 627C520 601 533 569 533 533C533 496 519 465 493 439C467 413 436 400 400 400H133H0V0H133V266H400C473 266 536 292 588 344C641 396 666 460 666 533C666 606 640 669 588 722Z"/><path transform="translate(866 0)" d="M0 401V0H133V266H533V401H133ZM0 800 133 666H533V800Z"/></g>';
    const PfLogo = ({ caption = '' }) => React.createElement("svg", {
        className: "pf-logo", viewBox: "0 0 330 120", "aria-hidden": "true", focusable: "false",
        dangerouslySetInnerHTML: { __html: PF_LOGO_DOTS + PF_LOGO_LETTERS
                + '<text class="pf-logo-sub" x="147" y="120" font-size="12.4" textLength="163" lengthAdjust="spacing">'
                + String(caption).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]) + '</text>' }
    });
    const CardContent = ({ children, className = "p-3", style }) => React.createElement("div", { className: className, style: style }, children);
    const Button = ({ className = "", ...p }) => React.createElement("button", { className: `btn ${className}`, ...p });
    const Input = ({ className = "", ...p }) => React.createElement("input", { className: `input ${className}`, ...p });
    const DashboardSelect = ({ className = "", value, onChange, children, disabled = false, "aria-label": ariaLabel, title }) => {
        const options = useMemo(() => React.Children.toArray(children).filter(React.isValidElement).map((child, index) => ({
            value: child.props.value,
            label: child.props.children,
            disabled: !!child.props.disabled,
            key: child.key ?? `${String(child.props.value)}-${index}`
        })), [children]);
        const selectedIndex = Math.max(0, options.findIndex(option => String(option.value) === String(value)));
        const selected = options[selectedIndex] || null;
        const [open, setOpen] = useState(false);
        const [activeIndex, setActiveIndex] = useState(selectedIndex);
        const [menuStyle, setMenuStyle] = useState({ top: 0, left: 0, width: 180, maxHeight: 280 });
        const rootRef = useRef(null);
        const menuRef = useRef(null);
        const triggerRef = useRef(null);
        const positionMenu = () => {
            const rect = rootRef.current?.getBoundingClientRect();
            if (!rect)
                return;
            const pad = 8;
            const viewportWidth = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 320);
            const viewportHeight = Math.max(320, window.innerHeight || document.documentElement.clientHeight || 320);
            const estimatedWidth = Math.min(360, Math.max(rect.width, 160, ...options.map(option => String(option.label ?? '').length * 7 + 46)));
            const width = Math.min(estimatedWidth, viewportWidth - pad * 2);
            const desiredHeight = Math.min(280, Math.max(46, options.length * 38 + 12));
            const below = viewportHeight - rect.bottom - pad;
            const above = rect.top - pad;
            const openUp = below < Math.min(180, desiredHeight) && above > below;
            const maxHeight = Math.max(80, Math.min(desiredHeight, openUp ? above - 6 : below - 6));
            const top = openUp ? Math.max(pad, rect.top - maxHeight - 6) : Math.min(viewportHeight - pad - maxHeight, rect.bottom + 6);
            const left = Math.min(Math.max(pad, rect.left), viewportWidth - pad - width);
            setMenuStyle({ top, left, width, maxHeight });
        };
        const choose = (option) => {
            if (!option || option.disabled)
                return;
            setOpen(false);
            if (String(option.value) !== String(value) && typeof onChange === 'function')
                onChange({ target: { value: option.value }, currentTarget: { value: option.value } });
            requestAnimationFrame(() => triggerRef.current?.focus());
        };
        const move = (direction) => {
            if (!options.length)
                return;
            let next = activeIndex;
            for (let i = 0; i < options.length; i++) {
                next = (next + direction + options.length) % options.length;
                if (!options[next]?.disabled)
                    break;
            }
            setActiveIndex(next);
        };
        const onKeyDown = (event) => {
            if (disabled)
                return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (!open) {
                    setActiveIndex(selectedIndex);
                    setOpen(true);
                }
                else
                    move(event.key === 'ArrowDown' ? 1 : -1);
            }
            else if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (open)
                    choose(options[activeIndex]);
                else {
                    setActiveIndex(selectedIndex);
                    setOpen(true);
                }
            }
            else if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
            }
            else if (event.key === 'Tab')
                setOpen(false);
        };
        useLayoutEffect(() => {
            if (open)
                positionMenu();
        }, [open, options.length]);
        useEffect(() => {
            if (!open)
                return;
            const outside = (event) => {
                if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target))
                    setOpen(false);
            };
            const reposition = () => positionMenu();
            document.addEventListener('pointerdown', outside, true);
            window.addEventListener('resize', reposition);
            window.addEventListener('scroll', reposition, true);
            return () => {
                document.removeEventListener('pointerdown', outside, true);
                window.removeEventListener('resize', reposition);
                window.removeEventListener('scroll', reposition, true);
            };
        }, [open, options.length]);
        useEffect(() => {
            if (!open)
                setActiveIndex(selectedIndex);
        }, [selectedIndex, open]);
        const menu = open ? React.createElement("div", { ref: menuRef, className: "dashboard-select-menu", role: "listbox", "aria-label": ariaLabel, style: menuStyle }, options.map((option, index) => React.createElement("button", {
            type: "button", role: "option", key: option.key, disabled: option.disabled,
            "aria-selected": index === selectedIndex,
            className: `dashboard-select-option${index === selectedIndex ? ' is-selected' : ''}${index === activeIndex ? ' is-active' : ''}`,
            onPointerEnter: () => setActiveIndex(index), onClick: () => choose(option)
        }, React.createElement("span", { className: "dashboard-select-option-label" }, option.label), index === selectedIndex && React.createElement("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, React.createElement("path", { d: "M5 12.5l4 4L19 7" }))))) : null;
        return React.createElement("div", { ref: rootRef, className: `dashboard-select${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}${className ? ` ${className}` : ''}` },
            React.createElement("button", { ref: triggerRef, type: "button", className: "dashboard-select-trigger", disabled, title, role: "combobox", "aria-label": ariaLabel, "aria-haspopup": "listbox", "aria-expanded": open, onKeyDown, onClick: () => { if (!disabled) {
                    setActiveIndex(selectedIndex);
                    setOpen(current => !current);
                } } },
                React.createElement("span", { className: "dashboard-select-value" }, selected?.label ?? ''),
                React.createElement("svg", { className: "dashboard-select-chevron", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, React.createElement("path", { d: "m7 10 5 5 5-5" }))),
            open && ReactDOM.createPortal(menu, document.body));
    };
