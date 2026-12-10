/* PF dashboard: Diagnostics, error overlay and mounting the app.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */
    if (window.__PF_ENABLE_DIAGNOSTICS__) {
        window.__pfDiagnostics = Object.freeze({
            parseOptionalNumber, parseDate, mapExcelRow, inspectHeaderRow, parseTransactionWorkbook,
            accountAmountValue, netACC, accountBalanceOriginal, computeLatestBalances, computeNetByAccount,
            reviveStoredTransactionRow, schemaVersion: PF_TX_SCHEMA_VERSION
        });
    }
    // Error overlay for quick debugging
    (function () { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:12px;bottom:12px;max-width:520px;z-index:99999;background:#1f1f22;color:#f4f4f5;border:1px solid #444;padding:10px 12px;border-radius:12px;font:12px/1.4 system-ui;display:none;white-space:pre-wrap;'; box.id = 'error-overlay'; document.body.appendChild(box); function show(msg) { box.textContent = '⚠️ ' + msg; box.style.display = 'block'; } window.addEventListener('error', e => show(e.message || String(e))); window.addEventListener('unhandledrejection', e => show((e.reason && (e.reason.message || String(e.reason))) || String(e))); })();
    const mountEl = document.getElementById('root');
    if (ReactDOM.createRoot) {
        const root = ReactDOM.createRoot(mountEl);
        root.render(React.createElement(PFDarkDashboard, null));
    }
    else {
        ReactDOM.render(React.createElement(PFDarkDashboard, null), mountEl);
    }
