'use strict';
function createSelectionFromLasso(points) {
    var els = getElements().filter(function (el) {
        return el && el.type !== 'mask' && elTouchesLasso(el, points);
    });
    if (!els.length) {
        toast('套索没有碰到任何内容，试着把笔迹圈进去', 'fa-info-circle');
        return;
    }
    var box = null;
    els.forEach(function (el) {
        var b = elBounds(el);
        if (!b)
            return;
        if (!box)
            box = { l: b.x, t: b.y, r: b.x + b.w, b: b.y + b.h };
        else {
            box.l = Math.min(box.l, b.x);
            box.t = Math.min(box.t, b.y);
            box.r = Math.max(box.r, b.x + b.w);
            box.b = Math.max(box.b, b.y + b.h);
        }
    });
    if (!box)
        return;
    S.selection.object = {
        x: box.l, y: box.t, w: Math.max(1, box.r - box.l), h: Math.max(1, box.b - box.t),
        els: els, base: els.map(snapGeom), lasso: true, moved: false
    };
    S.selection.mask = null;
    S.selection.dragMode = null;
    redraw();
    requestAnimationFrame(function () { redraw(); });
    D.selBar.classList.add('open');
}
function refreshSelBarExtra() {
    var btn = $('sel-solid');
    if (!btn)
        return;
    var obj = S.selection.object;
    var has = !!(obj && obj.els && obj.els.some(function (e) { return e && e.type === 'solid'; }));
    if (btn.__hasSolid === has)
        return;
    btn.__hasSolid = has;
    btn.style.display = has ? 'flex' : 'none';
}
function drawSelectionOverlay() {
    refreshSelBarExtra();
    var cur = S.selection.object;
    if (cur && cur.els && cur.els.length) {
        var list = getElements();
        if (!list || cur.els.some(function (e) { return list.indexOf(e) < 0; })) {
            S.selection.object = null;
            S.selection.dragMode = null;
            S.selection.lassoPoints = [];
            D.selBar.classList.remove('open');
            refreshSelBarExtra();
            return;
        }
    }
    const obj = S.selection.object;
    if (!obj)
        return;
    ctx.save();
    var locked = !!(obj.direct && obj.el && obj.el.locked);
    var accent = locked ? '#9AA5B1' : '#2DC360';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
    ctx.setLineDash([]);
    const hs = 6;
    const corners = [
        [obj.x, obj.y],
        [obj.x + obj.w, obj.y],
        [obj.x, obj.y + obj.h],
        [obj.x + obj.w, obj.y + obj.h]
    ];
    corners.forEach(function (c) {
        var hx = c[0], hy = c[1];
        ctx.beginPath();
        ctx.arc(hx, hy, hs, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
    });
    if (obj.direct && obj.el && obj.el.type === 'solid' && !locked) {
        var rcx = obj.x + obj.w / 2, rcy = obj.y - 26;
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.moveTo(rcx, obj.y);
        ctx.lineTo(rcx, rcy + 7);
        ctx.strokeStyle = 'rgba(45,195,96,.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(rcx, rcy, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#2DC360';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rcx, rcy, 3.2, -0.5, Math.PI * 1.25);
        ctx.strokeStyle = '#2DC360';
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }
    ctx.restore();
}
function commitSelection() {
    const obj = S.selection.object;
    if (!obj)
        return;
    /* 直接选中的图片：只把新位置/尺寸写回原元素，不再生成新图片 */
    if (obj.direct && obj.el) {
        var el = obj.el;
        var moved = (Math.abs(el.x - obj.x) > 0.5 || Math.abs(el.y - obj.y) > 0.5 ||
            Math.abs(el.w - obj.w) > 0.5 || Math.abs(el.h - obj.h) > 0.5);
        el.x = obj.x;
        el.y = obj.y;
        el.w = Math.max(16, obj.w);
        el.h = Math.max(16, obj.h);
        S.selection.object = null;
        S.selection.dragMode = null;
        S.selection.lassoPoints = [];
        S.selection.isLassoing = false;
        D.selBar.classList.remove('open');
        if (moved)
            pushHistory();
        invalidateInk();
        redraw();
        return;
    }
    /* 套索选区：元素已经被实时平移，这里只需要收尾，不再生成图片 */
    var changed = !!obj.moved;
    S.selection.object = null;
    S.selection.dragMode = null;
    S.selection.lassoPoints = [];
    S.selection.isLassoing = false;
    D.selBar.classList.remove('open');
    if (changed && !obj.histDone)
        pushHistory();
    invalidateInk();
    redraw();
}
function copySelection() {
    const obj = S.selection.object;
    if (!obj)
        return;
    /* 直接选中的图片：复制一份原图，偏移一点，原图位置不变 */
    if (obj.direct && obj.el) {
        var src = obj.el;
        if (src.type === 'solid') {
            var dupSolid = {};
            Object.keys(src).forEach(function (k) { dupSolid[k] = src[k]; });
            dupSolid.x = src.x + 22;
            dupSolid.y = src.y + 22;
            getElements().push(dupSolid);
            S.selection.object = null;
            S.selection.dragMode = null;
            D.selBar.classList.remove('open');
            invalidateInk();
            redraw();
            pushHistory();
            toast('已复制立体图形', 'fa-copy');
            return;
        }
        var dup = new Image();
        dup.src = src.src || src.img.src;
        getElements().push({
            type: 'image', img: dup, src: dup.src,
            x: src.x + 22, y: src.y + 22, w: src.w, h: src.h
        });
        dup.onload = function () { invalidateInk(); redraw(); };
        S.selection.object = null;
        S.selection.dragMode = null;
        D.selBar.classList.remove('open');
        redraw();
        pushHistory();
        toast('已复制图片', 'fa-copy');
        return;
    }
    /* 笔迹选区：克隆元素本身并偏移，粘贴出来还是笔迹 */
    if (obj.els && obj.els.length) {
        var clones = obj.els.map(function (el) {
            var c = {};
            Object.keys(el).forEach(function (k) { c[k] = el[k]; });
            if (el.points)
                c.points = el.points.map(function (p) { return { x: p.x + 22, y: p.y + 22 }; });
            if (el.x !== undefined) {
                c.x = el.x + 22;
                c.y = el.y + 22;
            }
            if (el.startX !== undefined) {
                c.startX = el.startX + 22;
                c.startY = el.startY + 22;
                c.endX = el.endX + 22;
                c.endY = el.endY + 22;
            }
            return c;
        });
        getElements().push.apply(getElements(), clones);
        S.selection.object = null;
        S.selection.dragMode = null;
        D.selBar.classList.remove('open');
        invalidateInk();
        redraw();
        pushHistory();
        toast('已复制 ' + clones.length + ' 个元素', 'fa-copy');
        return;
    }
    redraw();
}
$('sel-copy').onclick = function () { copySelection(); };
/* 圈选后「问 AI」：把选区位图交给 AI，不打断原来的复制/取消流程 */
$('sel-ask').onclick = function () {
    var obj = S.selection.object;
    if (!obj) {
        return;
    }
    if (!window.EN10AskAI) {
        toast('AI 模块未加载', 'fa-exclamation-triangle');
        return;
    }
    var shot = obj.canvas || snapshotRect(obj.x, obj.y, obj.w, obj.h);
    var dataUrl = shot.toDataURL('image/png');
    /* 提问不改变板书：把遮罩撤掉，相当于「取消」后再问 */
    if (S.selection.mask) {
        var mi = getElements().indexOf(S.selection.mask);
        if (mi > -1)
            getElements().splice(mi, 1);
        S.selection.mask = null;
    }
    S.selection.object = null;
    S.selection.dragMode = null;
    S.selection.lassoPoints = [];
    D.selBar.classList.remove('open');
    redraw();
    window.EN10AskAI.ask(dataUrl);
};
$('sel-delete').onclick = function () { deleteSelection(); };
/* ---- 选中后改色：笔迹、形状、立体图形都可以改，图片保持原样 ---- */
$('sel-color').onclick = function (e) {
    e.stopPropagation();
    var obj = S.selection.object;
    if (!obj || !obj.els || !obj.els.length)
        return;
    function paintable(el) { return el && (el.type === 'pen' || el.type === 'shape' || el.type === 'solid'); }
    var hasPaint = obj.els.some(paintable);
    if (!hasPaint) {
        toast('选中的内容里没有可改色的对象，图片请直接删除', 'fa-palette');
        return;
    }
    var colors = ['#ffffff', '#111111', '#2DC360', '#2C6BE0', '#FF9500', '#D9362B', '#AF52DE'];
    var html = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:4px 2px">' +
        colors.map(function (c) {
            return '<button class="sel-sw" data-c="' + c + '" title="' + c + '" ' +
                'style="width:34px;height:34px;border-radius:50%;border:2px solid rgba(0,0,0,.12);background:' + c +
                ';cursor:pointer;padding:0"></button>';
        }).join('') + '</div>';
    openSubmenu(this, html);
    D.submenu.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function (ev) {
            ev.stopPropagation();
            var c = b.getAttribute('data-c');
            var n = 0;
            obj.els.forEach(function (el) { if (paintable(el)) {
                el.color = c;
                n++;
            } });
            closeSubmenu();
            invalidateInk();
            pushHistory();
            redraw();
            toast('已把 ' + n + ' 项内容改成这个颜色', 'fa-palette');
        };
    });
};
function deleteSelection() {
    var obj = S.selection.object;
    if (!obj)
        return;
    var els = obj.els && obj.els.length ? obj.els : (obj.el ? [obj.el] : []);
    if (!els.length)
        return;
    var arr = getElements();
    els.forEach(function (el) {
        var i = arr.indexOf(el);
        if (i > -1)
            arr.splice(i, 1);
    });
    S.selection.object = null;
    S.selection.mask = null;
    S.selection.dragMode = null;
    S.selection.lassoPoints = [];
    D.selBar.classList.remove('open');
    invalidateInk();
    redraw();
    pushHistory();
    toast('已删除', 'fa-trash');
}
$('sel-cancel').onclick = function () {
    if (S.selection.mask) {
        const maskIdx = getElements().findIndex(function (e) { return e === S.selection.mask; });
        if (maskIdx > -1)
            getElements().splice(maskIdx, 1);
    }
    S.selection.object = null;
    S.selection.mask = null;
    S.selection.dragMode = null;
    D.selBar.classList.remove('open');
    redraw();
};
