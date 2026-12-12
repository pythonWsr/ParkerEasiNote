'use strict';
function elBounds(el) {
    if (!el)
        return null;
    if (el.type === 'pen' || el.type === 'eraser') {
        var pts = el.points || [];
        if (!pts.length)
            return null;
        var pad = (el.thickness || 4) / 2 + 2;
        var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        pts.forEach(function (p) {
            if (p.x < x1)
                x1 = p.x;
            if (p.y < y1)
                y1 = p.y;
            if (p.x > x2)
                x2 = p.x;
            if (p.y > y2)
                y2 = p.y;
        });
        return { x: x1 - pad, y: y1 - pad, w: (x2 - x1) + pad * 2, h: (y2 - y1) + pad * 2 };
    }
    if (el.type === 'image' || el.type === 'mask' || el.type === 'solid') {
        return { x: Math.min(el.x, el.x + el.w), y: Math.min(el.y, el.y + el.h),
            w: Math.abs(el.w), h: Math.abs(el.h) };
    }
    if (el.type === 'shape') {
        return { x: Math.min(el.startX, el.endX), y: Math.min(el.startY, el.endY),
            w: Math.abs(el.endX - el.startX), h: Math.abs(el.endY - el.startY) };
    }
    return null;
}
function selectAll() {
    var els = (getElements() || []).filter(function (el) { return el && el.type !== 'mask'; });
    if (!els.length) {
        toast('这一页还没有内容', 'fa-object-group');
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
    if (S.tool !== 'select')
        clearSelectionAndSwitch('select');
    S.selection.object = {
        x: box.l, y: box.t, w: Math.max(1, box.r - box.l), h: Math.max(1, box.b - box.t),
        els: els, base: els.map(snapGeom), moved: false
    };
    D.selBar.classList.add('open');
    redraw();
    toast('已全选 ' + els.length + ' 个元素，可直接改色或删除', 'fa-object-group');
}
$('tool-undo').onclick = function () {
    closeSubmenu();
    if (S.selection.object)
        commitSelection();
    undo();
};
/* 长按这两颗按钮 = 一键清屏（620ms，进度条走完即清） */
bindLongPress($('tool-eraser'), quickClearAll);
bindLongPress($('tool-undo'), quickClearAll);
$('tool-more').onclick = function (e) {
    e.stopPropagation();
    /* 更多：Win8 磁贴面板（3D 飞入 + 背景模糊） */
    if (window.EN10Tiles) {
        closeSubmenu();
        if (S.tool !== 'more')
            clearSelectionAndSwitch('more');
        window.EN10Tiles.toggle();
        return;
    }
    if (S.submenuTarget === e.currentTarget && !D.submenu.classList.contains('hide')) {
        closeSubmenu();
        return;
    }
    if (S.tool !== 'more')
        clearSelectionAndSwitch('more');
    openSubmenu(e.currentTarget, moreSubmenuHTML());
    bindMoreSubmenu();
};
