/* PF dashboard: Bank card component.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    // «/month» and «/day» after the card's averages, in the dashboard language
    const PF_PER_MONTH = () => pfT({ uk: '/міс.', de: '/Monat', en: '/mo', pl: '/mies.', es: '/mes', fr: '/mois', it: '/mese' });
    const PF_PER_DAY = () => pfT({ uk: '/день', de: '/Tag', en: '/day', pl: '/dzień', es: '/día', fr: '/jour', it: '/giorno' });
    const BankCard = React.memo(function BankCard({ title, subtitle = "", badgePct = 0, balance = 0, perMonth = 0, perDay = 0, seriesIncome = [], seriesExpense = [], theme, currencySymbol = '€', baseCcy = 'EUR', uahCardBalance = null, uahCardMainBalance = null, locale, t, ensureThinSpaces, eurUahBuyFresh, eurUahSellFresh, bankAvailKey = null, bankAvailOn = false, onBankAvailToggle = null, monoMode = null, altBalance = null, altSymbol = '', numOpts = null, offTotal = false, totalSign = null, totalSignTitle = '', onTotalToggle = null }) {
        const preset = theme || {
            bg: 'linear-gradient(135deg,#e9ecef,#dfe3e7)',
            text: '#0b1320',
            shine: '#000',
            line1: '#60a5fa',
            line2: '#f87171'
        };
        // Налаштування «Відображення сум»: знаки після коми і скорочення великих сум
        const nDec = numOpts && (numOpts.decimals === 1 || numOpts.decimals === 2) ? numOpts.decimals : 0;
        const nCompact = !!(numOpts && numOpts.compact) && typeof pfCompactNumber === 'function';
        const big = new Intl.NumberFormat(locale, { minimumFractionDigits: nDec, maximumFractionDigits: nDec });
        const fmtN = (v) => { v = Number.isFinite(v) ? v : 0; return (nCompact && Math.abs(v) >= 10000) ? pfCompactNumber(v, locale) : big.format(nDec ? v : Math.round(v)); };
        const isUahCard = monoMode != null ? !!monoMode : false;
        const uahBalance = Number.isFinite(uahCardBalance) ? uahCardBalance : 0;
        const mainCurrencyBalance = Number.isFinite(uahCardMainBalance) ? uahCardMainBalance : null;
        const cardRef = React.useRef(null);
        const secRef = React.useRef(null);
        const labelRef = React.useRef(null);
        const [monoLabelTop, setMonoLabelTop] = useState(null);
        const [monoLabelH, setMonoLabelH] = useState(0);
        useEffect(() => {
            if (!isUahCard)
                return;
            function recalc() {
                try {
                    const c = cardRef.current;
                    const s = secRef.current;
                    if (!c || !s)
                        return;
                    const rc = c.getBoundingClientRect();
                    const rs = s.getBoundingClientRect();
                    if (!(rc.width > 0 && rc.height > 0))
                        return;
                    const top = (rs.bottom - rc.top);
                    setMonoLabelTop(top);
                }
                catch (e) { }
            }
            recalc();
            window.addEventListener('resize', recalc);
            // Картка могла бути прихована (вкладки на телефоні) або змінити розмір без resize вікна: перераховуємо позицію курсу
            let ro = null;
            try {
                if (typeof ResizeObserver === 'function' && cardRef.current) {
                    ro = new ResizeObserver(() => recalc());
                    ro.observe(cardRef.current);
                }
            }
            catch (e) { }
            return () => { window.removeEventListener('resize', recalc); if (ro)
                ro.disconnect(); };
        }, [isUahCard, uahBalance, mainCurrencyBalance]);
        useEffect(() => {
            if (!isUahCard)
                return;
            try {
                if (labelRef.current) {
                    const rh = labelRef.current.getBoundingClientRect().height;
                    if (Number.isFinite(rh))
                        setMonoLabelH(rh);
                }
            }
            catch (e) { }
        }, [isUahCard, monoLabelTop, uahBalance, mainCurrencyBalance]);
        // PFinance accounts: a fixed «+»/«−» showing the app's «Include in totals» setting (changed in the app)
        const bankAvailBtn = totalSign ? React.createElement(onTotalToggle ? "button" : "span", { type: onTotalToggle ? "button" : undefined, onClick: onTotalToggle ? (e) => { e.preventDefault(); e.stopPropagation(); onTotalToggle(); } : undefined, "aria-pressed": onTotalToggle ? totalSign === '+' : undefined, className: "assets-avail-toggle is-off-total", title: totalSignTitle, "aria-label": totalSignTitle, style: {
                position: 'absolute', top: 8, right: 4, width: 20, height: 20, display: 'grid', placeItems: 'center', border: 'none', background: 'transparent', padding: 0, margin: 0,
                color: preset.text, opacity: 0.45, fontSize: 14, fontWeight: 700, lineHeight: 1, zIndex: 3, cursor: onTotalToggle ? 'pointer' : 'default'
            } }, totalSign) : (bankAvailKey && typeof onBankAvailToggle === 'function') ? (React.createElement("button", { type: "button", className: "assets-avail-toggle", onClick: (e) => { e.preventDefault(); e.stopPropagation(); onBankAvailToggle(bankAvailKey); }, title: bankAvailOn ? t('availInAvailable') : t('availOutAvailable'), "aria-label": t('availToggleAria'), "aria-pressed": !!bankAvailOn, style: {
                position: 'absolute',
                top: 8,
                right: 4,
                width: 20,
                height: 20,
                margin: 0,
                border: 'none',
                borderRadius: 4,
                background: 'transparent',
                color: preset.text,
                opacity: 0.45,
                fontSize: 14,
                fontWeight: 700,
                lineHeight: 1,
                padding: 0,
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                zIndex: 3
            } }, bankAvailOn ? '+' : '−')) : null;
        // Шрифти масштабуються від ширини картки (cqi) і довжини тексту; на широкій картці — як раніше (макс.)
        const fitFs = (max, share, text, k = 0.6) => `min(${max}px, calc(${share}cqi / ${Math.max(1, String(text || '').length * k).toFixed(2)}))`;
        const fmtBig = (v) => ensureThinSpaces(fmtN(v));
        if (isUahCard) {
            return (React.createElement("div", { ref: cardRef, className: "rounded-2xl", style: {
                    background: preset.bg, color: preset.text, border: '1px solid rgba(0,0,0,.08)',
                    boxShadow: '0 14px 30px rgba(0,0,0,.35)', padding: 16, position: 'relative', containerType: 'inline-size'
                } },
                bankAvailBtn,
                React.createElement("div", { style: { position: 'absolute', left: 14, top: 10, fontSize: 12, opacity: .9 } }, offTotal ? '' : Number.isFinite(badgePct) ? `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(badgePct)}%` : '—'),
                React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.15fr)', gap: 12, alignItems: 'center' } },
                    React.createElement("div", { style: { containerType: 'inline-size', minWidth: 0 } },
                        React.createElement("div", { style: { fontSize: fitFs(28, 98, title, 0.58), fontWeight: 800, letterSpacing: .3, whiteSpace: 'nowrap' } }, title),
                        React.createElement("div", { style: { fontSize: 12, opacity: .6, marginTop: -4 } }, subtitle),
                        React.createElement("div", { style: { height: 48, marginTop: 8 } },
                            React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                                React.createElement(LineChart, { margin: { left: 0, right: 0, top: 4, bottom: 0 } },
                                    React.createElement(XAxis, { dataKey: "x", hide: true }),
                                    React.createElement(YAxis, { hide: true }),
                                    React.createElement(Line, { type: "monotone", dataKey: "y", data: seriesIncome, stroke: preset.line1, strokeWidth: 2, dot: false }),
                                    React.createElement(Line, { type: "monotone", dataKey: "y", data: seriesExpense, stroke: preset.line2, strokeWidth: 2, dot: false }))))),
                    React.createElement("div", { style: { textAlign: 'right', paddingRight: bankAvailBtn ? 18 : 0, containerType: 'inline-size', minWidth: 0 } },
                        React.createElement("div", { style: { fontSize: 13, opacity: .8, marginBottom: 2 } }, t(offTotal ? 'balance' : 'availableBalance')),
                        React.createElement("div", { style: { fontSize: fitFs(36, 96, fmtBig(uahBalance) + ' ₴', 0.55), fontWeight: 900, textShadow: '0 6px 16px rgba(0,0,0,.25)', whiteSpace: 'nowrap' } },
                            fmtBig(uahBalance),
                            " \u20B4"),
                        React.createElement("div", { ref: secRef, style: { fontSize: fitFs(30, 96, (Number.isFinite(mainCurrencyBalance) ? fmtBig(mainCurrencyBalance) : '—') + ' ' + currencySymbol), fontWeight: 900, opacity: .35, marginTop: -6, marginBottom: 12, position: 'relative', whiteSpace: 'nowrap' } }, Number.isFinite(mainCurrencyBalance) ? `${fmtBig(mainCurrencyBalance)} ${currencySymbol}` : '—'))),
                monoLabelTop != null && (React.createElement("div", { ref: labelRef, style: { position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: (monoLabelTop - (monoLabelH || 0) + 18) + 'px', fontSize: 14, color: '#3b4047', whiteSpace: 'nowrap', pointerEvents: 'none' } },
                    (Number.isFinite(eurUahBuyFresh) && eurUahBuyFresh > 0
                        ? eurUahBuyFresh
                        : (Number.isFinite(window.__monoEurBuy) ? window.__monoEurBuy : null))?.toLocaleString?.(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) || '—',
                    ' / ',
                    (Number.isFinite(eurUahSellFresh) && eurUahSellFresh > 0
                        ? eurUahSellFresh
                        : (Number.isFinite(window.__monoEurSell) ? window.__monoEurSell : null))?.toLocaleString?.(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) || '—'))));
        }
        return (React.createElement("div", { className: "rounded-2xl", style: {
                background: preset.bg, color: preset.text, border: '1px solid rgba(0,0,0,.08)',
                boxShadow: '0 14px 30px rgba(0,0,0,.35)', padding: 16, position: 'relative', containerType: 'inline-size'
            } },
            bankAvailBtn,
            React.createElement("div", { style: { position: 'absolute', left: 14, top: 10, fontSize: 12, opacity: .9 } }, offTotal ? '' : Number.isFinite(badgePct) ? `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(badgePct)}%` : '—'),
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.15fr)', gap: 12, alignItems: 'center' } },
                React.createElement("div", { style: { containerType: 'inline-size', minWidth: 0 } },
                    React.createElement("div", { style: { fontSize: fitFs(28, 98, title, 0.58), fontWeight: 800, letterSpacing: .3, whiteSpace: 'nowrap' } }, title),
                    React.createElement("div", { style: { fontSize: 12, opacity: .6, marginTop: -4 } }, subtitle),
                    React.createElement("div", { style: { height: 48, marginTop: 8 } },
                        React.createElement(ResponsiveContainer, { width: "100%", height: "100%" },
                            React.createElement(LineChart, { margin: { left: 0, right: 0, top: 4, bottom: 0 } },
                                React.createElement(XAxis, { dataKey: "x", hide: true }),
                                React.createElement(YAxis, { hide: true }),
                                React.createElement(Line, { type: "monotone", dataKey: "y", data: seriesIncome, stroke: preset.line1, strokeWidth: 2, dot: false }),
                                React.createElement(Line, { type: "monotone", dataKey: "y", data: seriesExpense, stroke: preset.line2, strokeWidth: 2, dot: false }))))),
                React.createElement("div", { style: { textAlign: 'right', paddingRight: bankAvailBtn ? 18 : 0, containerType: 'inline-size', minWidth: 0 } },
                    React.createElement("div", { style: { fontSize: 13, opacity: .8, marginBottom: 2 } }, t(offTotal ? 'balance' : 'availableBalance')),
                    Number.isFinite(altBalance) ? React.createElement(React.Fragment, null,
                        React.createElement("div", { style: { fontSize: fitFs(36, 96, fmtBig(altBalance) + ' ' + altSymbol, 0.55), fontWeight: 900, textShadow: '0 6px 16px rgba(0,0,0,.25)', whiteSpace: 'nowrap' } },
                            fmtBig(altBalance),
                            " ",
                            altSymbol),
                        React.createElement("div", { style: { fontSize: fitFs(26, 96, fmtBig(balance) + ' ' + currencySymbol), fontWeight: 900, opacity: .35, marginTop: -6, whiteSpace: 'nowrap' } },
                            fmtBig(balance),
                            " ",
                            currencySymbol)) : React.createElement("div", { style: { fontSize: fitFs(36, 96, fmtBig(balance) + ' ' + currencySymbol, 0.55), fontWeight: 900, textShadow: '0 6px 16px rgba(0,0,0,.25)', whiteSpace: 'nowrap' } },
                        fmtBig(balance),
                        " ",
                        currencySymbol),
                    React.createElement("div", { style: { fontSize: fitFs(22, 96, fmtBig(Number.isFinite(perMonth) ? perMonth : 0) + ' ' + currencySymbol + PF_PER_MONTH()), opacity: .6, fontWeight: 800, whiteSpace: 'nowrap' } },
                        fmtBig(Number.isFinite(perMonth) ? perMonth : 0),
                        " ",
                        currencySymbol,
                        PF_PER_MONTH()),
                    React.createElement("div", { style: { fontSize: 14, opacity: .7, whiteSpace: 'nowrap' } },
                        fmtBig(Number.isFinite(perDay) ? perDay : 0),
                        " ",
                        currencySymbol,
                        PF_PER_DAY())))));
    });
