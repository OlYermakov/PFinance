/* PF dashboard: Global tooltip controller.
   Loaded in order by index.html after Recharts is ready; shares global scope with the other js/ files. */

function installGlobalDashboardTooltips() {
    if (window.__pfTooltipController)
        return window.__pfTooltipController;
    if (!document.body)
        return null;
    const tooltip = document.createElement('div');
    tooltip.id = 'pf-global-tooltip';
    tooltip.className = 'pf-global-tooltip';
    tooltip.setAttribute('role', 'tooltip');
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.dataset.placement = 'top';
    document.body.appendChild(tooltip);
    let activeTarget = null;
    let activePoint = null;
    let showTimer = 0;
    let positionFrame = 0;
    let keyboardMode = false;
    const describedByBefore = new WeakMap();
    const migrateTitle = (element) => {
        if (!element || typeof element.getAttribute !== 'function')
            return;
        const title = element.getAttribute('title');
        if (title == null)
            return;
        const text = String(title).trim();
        if (text)
            element.setAttribute('data-pf-tooltip-text', title);
        else
            element.removeAttribute('data-pf-tooltip-text');
        element.removeAttribute('title');
    };
    document.querySelectorAll('[title]').forEach(migrateTitle);
    const titleObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver((records) => {
        for (const record of records) {
            if (record.type === 'attributes' && record.attributeName === 'title')
                migrateTitle(record.target);
            for (const node of record.addedNodes || []) {
                if (!node || node.nodeType !== 1)
                    continue;
                migrateTitle(node);
                if (typeof node.querySelectorAll === 'function')
                    node.querySelectorAll('[title]').forEach(migrateTitle);
            }
        }
    }) : null;
    if (titleObserver)
        titleObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
    const tooltipTarget = (node) => {
        const element = node && node.nodeType === 1 ? node : node?.parentElement;
        return element && typeof element.closest === 'function' ? element.closest('[data-pf-tooltip-text]') : null;
    };
    const clearDescription = (target) => {
        if (!target || !describedByBefore.has(target))
            return;
        const previous = describedByBefore.get(target);
        if (previous)
            target.setAttribute('aria-describedby', previous);
        else
            target.removeAttribute('aria-describedby');
        describedByBefore.delete(target);
    };
    const setDescription = (target) => {
        if (!target || describedByBefore.has(target))
            return;
        const previous = target.getAttribute('aria-describedby') || '';
        describedByBefore.set(target, previous);
        const ids = previous.split(/\s+/).filter(Boolean);
        if (!ids.includes(tooltip.id))
            ids.push(tooltip.id);
        target.setAttribute('aria-describedby', ids.join(' '));
    };
    const place = () => {
        positionFrame = 0;
        if (!activeTarget || !tooltip.classList.contains('is-visible'))
            return;
        const targetRect = activeTarget.getBoundingClientRect();
        const pointer = activePoint && Number.isFinite(activePoint.x) && Number.isFinite(activePoint.y) ? activePoint : null;
        const anchorX = pointer ? pointer.x : targetRect.left + targetRect.width / 2;
        const anchorTop = pointer ? pointer.y : targetRect.top;
        const anchorBottom = pointer ? pointer.y : targetRect.bottom;
        const tipRect = tooltip.getBoundingClientRect();
        const edge = 8;
        const gap = 12;
        let placement = 'top';
        let top = anchorTop - tipRect.height - gap;
        if (top < edge) {
            placement = 'bottom';
            top = anchorBottom + gap;
        }
        top = Math.max(edge, Math.min(top, window.innerHeight - tipRect.height - edge));
        const left = Math.max(edge, Math.min(anchorX - tipRect.width / 2, window.innerWidth - tipRect.width - edge));
        const arrowX = Math.max(14, Math.min(anchorX - left, tipRect.width - 14));
        tooltip.style.left = `${Math.round(left)}px`;
        tooltip.style.top = `${Math.round(top)}px`;
        tooltip.style.setProperty('--pf-tooltip-arrow-x', `${Math.round(arrowX)}px`);
        tooltip.style.setProperty('--pf-tooltip-origin', placement === 'top' ? 'center bottom' : 'center top');
        tooltip.dataset.placement = placement;
    };
    const requestPlace = () => {
        if (positionFrame)
            return;
        positionFrame = requestAnimationFrame(place);
    };
    const hide = () => {
        if (showTimer) {
            clearTimeout(showTimer);
            showTimer = 0;
        }
        if (positionFrame) {
            cancelAnimationFrame(positionFrame);
            positionFrame = 0;
        }
        tooltip.classList.remove('is-visible');
        tooltip.setAttribute('aria-hidden', 'true');
        clearDescription(activeTarget);
        activeTarget = null;
        activePoint = null;
    };
    const show = (target, point = null) => {
        if (!target)
            return;
        const text = String(target.getAttribute('data-pf-tooltip-text') || '').trim();
        if (!text)
            return;
        if (activeTarget !== target) {
            hide();
            activeTarget = target;
            setDescription(target);
        }
        activePoint = point;
        tooltip.textContent = text;
        if (showTimer)
            clearTimeout(showTimer);
        showTimer = window.setTimeout(() => {
            showTimer = 0;
            if (activeTarget !== target)
                return;
            tooltip.setAttribute('aria-hidden', 'false');
            tooltip.classList.add('is-visible');
            requestPlace();
        }, 90);
    };
    const onPointerOver = (event) => {
        if (event.pointerType === 'touch')
            return;
        const target = tooltipTarget(event.target);
        if (!target)
            return;
        show(target, { x: event.clientX, y: event.clientY });
    };
    const onPointerMove = (event) => {
        if (event.pointerType === 'touch')
            return;
        if (!activeTarget) {
            const target = tooltipTarget(event.target);
            if (target)
                show(target, { x: event.clientX, y: event.clientY });
            return;
        }
        activePoint = { x: event.clientX, y: event.clientY };
        requestPlace();
    };
    const onPointerOut = (event) => {
        if (!activeTarget)
            return;
        if (event.relatedTarget && activeTarget.contains(event.relatedTarget))
            return;
        const source = tooltipTarget(event.target);
        if (source === activeTarget)
            hide();
    };
    const onFocusIn = (event) => {
        const target = tooltipTarget(event.target);
        if (!target)
            return;
        let focusVisible = keyboardMode;
        try {
            focusVisible = focusVisible || event.target.matches(':focus-visible');
        }
        catch (_) { }
        if (focusVisible)
            show(target, null);
    };
    const onFocusOut = (event) => {
        if (!activeTarget)
            return;
        if (event.relatedTarget && activeTarget.contains(event.relatedTarget))
            return;
        hide();
    };
    const onKeyDown = (event) => {
        keyboardMode = true;
        if (event.key === 'Escape')
            hide();
    };
    const onPointerDown = () => {
        keyboardMode = false;
        hide();
    };
    const onViewportChange = () => hide();
    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onViewportChange, true);
    window.addEventListener('resize', onViewportChange);
    const destroy = () => {
        hide();
        if (titleObserver)
            titleObserver.disconnect();
        document.removeEventListener('pointerover', onPointerOver, true);
        document.removeEventListener('pointermove', onPointerMove, true);
        document.removeEventListener('pointerout', onPointerOut, true);
        document.removeEventListener('pointerdown', onPointerDown, true);
        document.removeEventListener('focusin', onFocusIn, true);
        document.removeEventListener('focusout', onFocusOut, true);
        document.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('scroll', onViewportChange, true);
        window.removeEventListener('resize', onViewportChange);
        document.querySelectorAll('[data-pf-tooltip-text]').forEach((element) => {
            if (!element.hasAttribute('title'))
                element.setAttribute('title', element.getAttribute('data-pf-tooltip-text') || '');
            element.removeAttribute('data-pf-tooltip-text');
        });
        tooltip.remove();
        delete window.__pfTooltipController;
    };
    window.__pfTooltipController = Object.freeze({ hide, destroy, element: tooltip });
    return window.__pfTooltipController;
}
