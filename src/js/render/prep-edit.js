'use strict';
function prepPoint(e) {
    var st = prepStageEl();
    if (!st)
        return { x: 0, y: 0 };
    var r = st.getBoundingClientRect();
    var sc = (r.width / (S.prep.w || 1)) || 1;
    return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
}
function selectPrep(el) {
    S.prepSel = el || null;
    updatePrepSelection();
    renderPrepProps();
}
function updatePrepSelection() {
    var sel = document.getElementById('prep-sel');
    var st = prepStageEl();
    if (!sel || !st)
        return;
    var el = S.prepSel;
    if (S.mode !== 'prep' || !el || !prepElById(el.id)) {
        sel.style.display = 'none';
        return;
    }
    var sc = parseFloat(st.dataset.scale || '1') || 1;
    var hs = 22 / sc;
    sel.style.display = 'block';
    sel.style.left = el.x + 'px';
    sel.style.top = el.y + 'px';
    sel.style.width = Math.max(1, el.w) + 'px';
    sel.style.height = Math.max(1, el.h) + 'px';
    sel.querySelectorAll('.prep-handle').forEach(function (hd) {
        hd.style.width = hs + 'px';
        hd.style.height = hs + 'px';
        hd.style.borderWidth = Math.max(1, 2 / sc) + 'px';
        var c = hd.dataset.corner;
        hd.style.left = (c === 'nw' || c === 'sw') ? (-hs / 2) + 'px' : 'auto';
        hd.style.right = (c === 'ne' || c === 'se') ? (-hs / 2) + 'px' : 'auto';
        hd.style.top = (c === 'nw' || c === 'ne') ? (-hs / 2) + 'px' : 'auto';
        hd.style.bottom = (c === 'sw' || c === 'se') ? (-hs / 2) + 'px' : 'auto';
        hd.style.cursor = (c === 'nw' || c === 'se') ? 'nwse-resize' : 'nesw-resize';
    });
    renderPrepProps();
}
function prepClamp(el) {
    el.x = Math.max(-el.w * 0.9, Math.min(S.prep.w - 20, el.x));
    el.y = Math.max(-el.h * 0.9, Math.min(S.prep.h - 20, el.y));
}
function prepPointerDown(e) {
    if (S.mode !== 'prep')
        return;
    if (e.button !== undefined && e.button !== 0)
        return;
    var t = e.target;
    if (t && t.classList && t.classList.contains('prep-handle')) {
        var el = S.prepSel;
        if (!el)
            return;
        S.prepDrag = { mode: 'resize', corner: t.dataset.corner, el: el,
            sx: prepPoint(e).x, sy: prepPoint(e).y, ox: el.x, oy: el.y, ow: el.w, oh: el.h };
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    var node = t && t.closest ? t.closest('.prep-el') : null;
    if (node) {
        var target = prepElById(node.dataset.id);
        if (!target)
            return;
        var nowTap = Date.now();
        var pt = prepPoint(e);
        /* 第二次按下的“双击候选”先记下来，等抬手确认没拖动才算双击 —— 这样不会抢掉拖动 */
        var isDbl = S.prepLastTap && S.prepLastTap.id === target.id &&
            (nowTap - S.prepLastTap.t) < 330 &&
            Math.abs(pt.x - S.prepLastTap.x) < 12 && Math.abs(pt.y - S.prepLastTap.y) < 12;
        S.prepDblPending = isDbl ? target : null;
        S.prepLastTap = { id: target.id, t: nowTap, x: pt.x, y: pt.y };
        selectPrep(target);
        S.prepDrag = { mode: 'move', el: target, sx: pt.x, sy: pt.y, ox: target.x, oy: target.y,
            px: e.clientX, py: e.clientY, started: false };
        try {
            if (e.pointerId !== undefined && e.currentTarget && e.currentTarget.setPointerCapture) {
                e.currentTarget.setPointerCapture(e.pointerId);
            }
        }
        catch (err) { }
        e.stopPropagation();
        return;
    }
    if (S.prepTool === 'shape') {
        var p2 = prepPoint(e);
        var shape = {
            type: 'shape', kind: S.prepShape,
            x: p2.x, y: p2.y, w: 1, h: 1,
            fill: S.prepFillOn ? S.prepFillColor : 'none',
            stroke: S.prepStrokeColor, strokeWidth: S.prepStrokeWidth,
            order: 0
        };
        var created = addPrepElement(shape);
        if (created) {
            S.prepDrag = { mode: 'draw', el: created, sx: p2.x, sy: p2.y };
        }
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    if (S.prepTool === 'text') {
        var p3 = prepPoint(e);
        var w = Math.min(420, S.prep.w * 0.5), h = Math.max(70, S.prepFontSize * 2.4);
        var txt = { type: 'text', x: Math.max(0, p3.x - w / 2), y: Math.max(0, p3.y - h / 2), w: w, h: h,
            text: '双击输入文字', color: S.prepTextColor, fontSize: S.prepFontSize,
            bold: S.prepBold, italic: false, align: 'left', order: 0 };
        var tEl = addPrepElement(txt);
        setPrepTool('select');
        if (tEl)
            setTimeout(function () { editPrepText(tEl); }, 60);
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    selectPrep(null);
}
function prepPointerMove(e) {
    if (S.mode !== 'prep' || !S.prepDrag)
        return;
    var d = S.prepDrag;
    var p = prepPoint(e);
    var el = d.el;
    if (!el)
        return;
    if (d.mode === 'move') {
        /* 3px 死区：点一下不跑位，拖起来才跟手 */
        if (!d.started) {
            if (Math.abs(e.clientX - d.px) < 3 && Math.abs(e.clientY - d.py) < 3)
                return;
            d.started = true;
        }
        el.x = d.ox + (p.x - d.sx);
        el.y = d.oy + (p.y - d.sy);
        prepClamp(el);
    }
    else if (d.mode === 'resize') {
        var dx = p.x - d.sx, dy = p.y - d.sy;
        var x = d.ox, y = d.oy, w = d.ow, h = d.oh;
        if (d.corner === 'nw') {
            x = d.ox + dx;
            y = d.oy + dy;
            w = d.ow - dx;
            h = d.oh - dy;
        }
        if (d.corner === 'ne') {
            y = d.oy + dy;
            w = d.ow + dx;
            h = d.oh - dy;
        }
        if (d.corner === 'sw') {
            x = d.ox + dx;
            w = d.ow - dx;
            h = d.oh + dy;
        }
        if (d.corner === 'se') {
            w = d.ow + dx;
            h = d.oh + dy;
        }
        if (w < 24) {
            w = 24;
            if (d.corner === 'nw' || d.corner === 'sw')
                x = d.ox + d.ow - 24;
        }
        if (h < 24) {
            h = 24;
            if (d.corner === 'nw' || d.corner === 'ne')
                y = d.oy + d.oh - 24;
        }
        el.x = x;
        el.y = y;
        el.w = w;
        el.h = h;
    }
    else if (d.mode === 'draw') {
        var x0 = Math.min(d.sx, p.x), y0 = Math.min(d.sy, p.y);
        var w2 = Math.max(6, Math.abs(p.x - d.sx)), h2 = Math.max(6, Math.abs(p.y - d.sy));
        el.x = x0;
        el.y = y0;
        el.w = w2;
        el.h = h2;
        if (el.kind === 'line') {
            el.h = Math.max(6, h2);
        }
    }
    var node = document.querySelector('.prep-el[data-id="' + el.id + '"]');
    if (node) {
        node.style.left = el.x + 'px';
        node.style.top = el.y + 'px';
        node.style.width = Math.max(1, el.w) + 'px';
        node.style.height = Math.max(1, el.h) + 'px';
        if (el.type === 'shape') {
            var svg = node.querySelector('svg');
            if (svg) {
                svg.setAttribute('viewBox', '0 0 ' + Math.max(1, el.w) + ' ' + Math.max(1, el.h));
                var body = prepShapeBody(el);
                if (svg.firstElementChild)
                    svg.removeChild(svg.firstElementChild);
                svg.insertAdjacentHTML('afterbegin', body);
            }
        }
    }
    updatePrepSelection();
}
function prepPointerUp(e) {
    if (S.mode !== 'prep')
        return;
    if (!S.prepDrag)
        return;
    var d = S.prepDrag;
    S.prepDrag = null;
    try {
        if (e && e.pointerId !== undefined && e.currentTarget && e.currentTarget.releasePointerCapture) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    }
    catch (err) { }
    /* 双击判定放在抬手：没移动 = 双击（文字则打开编辑框），移动过就当作拖动 */
    if (d.mode === 'move') {
        if (!d.started && S.prepDblPending) {
            var tgt = S.prepDblPending;
            S.prepDblPending = null;
            S.prepLastTap = null;
            if (tgt && tgt.type === 'text') {
                editPrepText(tgt);
                return;
            }
        }
        if (d.started)
            S.prepLastTap = null;
        S.prepDblPending = null;
    }
    if (d.mode === 'draw' && d.el && (d.el.w < 12 || d.el.h < 12)) {
        d.el.w = 140;
        d.el.h = 100;
        var node = document.querySelector('.prep-el[data-id="' + d.el.id + '"]');
        if (node) {
            node.style.width = '140px';
            node.style.height = '100px';
        }
    }
    if (d.mode === 'draw')
        setPrepTool('select');
    renderPrep();
    selectPrep(d.el);
}
document.addEventListener('pointermove', prepPointerMove, { passive: false });
document.addEventListener('pointerup', prepPointerUp);
document.addEventListener('pointercancel', prepPointerUp);
