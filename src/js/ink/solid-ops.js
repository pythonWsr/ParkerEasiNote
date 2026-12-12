'use strict';
var solidSpinTimer = 0;
function solidSpinTick() {
    solidSpinTimer = 0;
    var els = getElements() || [];
    var any = false;
    els.forEach(function (el) {
        if (el && el.type === 'solid' && el.spin) {
            el.rotY = ((el.rotY || 0) + 0.9) % 360;
            any = true;
        }
    });
    if (!any)
        return;
    invalidateInk();
    redraw();
    solidSpinTimer = setTimeout(solidSpinTick, 40);
}
function ensureSolidSpin() {
    if (solidSpinTimer)
        return;
    solidSpinTimer = setTimeout(solidSpinTick, 40);
}
var SOLID_VIEWS = { iso: { rx: -18, ry: 32 }, front: { rx: 0, ry: 0 }, top: { rx: -85, ry: 0 } };
function reorderSelection(act) {
    var obj = S.selection.object;
    if (!obj || !obj.els || !obj.els.length)
        return;
    var arr = getElements();
    obj.els.slice().forEach(function (el) {
        var i = arr.indexOf(el);
        if (i < 0)
            return;
        arr.splice(i, 1);
        if (act === 'topmost')
            arr.push(el);
        else if (act === 'bottom')
            arr.unshift(el);
        else if (act === 'up')
            arr.splice(Math.min(arr.length, i + 1), 0, el);
        else
            arr.splice(Math.max(0, i - 1), 0, el);
    });
}
function generateSolidNet(el) {
    var arr = getElements();
    if (!arr)
        return;
    var s = Math.max(56, Math.min(el.w, el.h) * 0.32);
    var ox = el.x, oy = el.y + el.h + 54;
    var made = [];
    function rect(x, y, w, h) {
        made.push({ type: 'shape', shapeType: 'rect', startX: x, startY: y, endX: x + w, endY: y + h,
            color: el.color, thickness: Math.max(1, el.thickness * 0.9) });
    }
    function circle(x, y, d) {
        made.push({ type: 'shape', shapeType: 'circle', startX: x, startY: y, endX: x + d, endY: y + d,
            color: el.color, thickness: Math.max(1, el.thickness * 0.9) });
    }
    if (el.kind === 'cube' || el.kind === 'cuboid') {
        rect(ox + s, oy, s, s);
        rect(ox, oy + s, s, s);
        rect(ox + s, oy + s, s, s);
        rect(ox + s * 2, oy + s, s, s);
        rect(ox + s, oy + s * 2, s, s);
        rect(ox + s, oy + s * 3, s, s);
    }
    else if (el.kind === 'cylinder') {
        var r = s * 0.32;
        rect(ox, oy + r * 2, Math.PI * r * 2, s);
        circle(ox + Math.PI * r * 2 + 22, oy, r * 2);
        circle(ox + Math.PI * r * 2 + 22, oy + r * 2 + 10, r * 2);
    }
    else if (el.kind === 'cone') {
        var r2 = s * 0.4;
        made.push({ type: 'shape', shapeType: 'sector', startX: ox, startY: oy, endX: ox + r2 * 4, endY: oy + r2 * 2,
            color: el.color, thickness: Math.max(1, el.thickness * 0.9) });
        circle(ox + r2 * 4 + 22, oy + r2, r2 * 2);
    }
    else {
        toast('展开图目前支持正方体、长方体、圆柱、圆锥', 'fa-circle-info');
        return;
    }
    Array.prototype.push.apply(arr, made);
    invalidateInk();
    redraw();
    pushHistory();
    toast('已生成展开图（' + made.length + ' 个图形）', 'fa-check');
}
var solidPanelBtn = $('sel-solid');
if (solidPanelBtn)
    solidPanelBtn.onclick = function (e) {
        e.stopPropagation();
        var obj = S.selection.object;
        if (!obj || !obj.els)
            return;
        var solids = obj.els.filter(function (el) { return el && el.type === 'solid'; });
        if (!solids.length) {
            toast('先选中立体图形', 'fa-cube');
            return;
        }
        var el = solids[0];
        function dimsTxt() {
            if (!el.dims)
                return '标注：关';
            return el.dimValues ? '标注：数值' : '标注：字母';
        }
        var html = '<div class="ss-panel">' +
            '<div class="ss-row"><span>显示</span>' +
            '<button class="ss-btn" data-ss="style"><i class="fas fa-eye"></i>' + (el.style === 'shade' ? '明暗' : '线框') + '</button>' +
            '<button class="ss-btn" data-ss="dims"><i class="fas fa-ruler-combined"></i>' + dimsTxt() + '</button>' +
            '<button class="ss-btn' + (el.locked ? ' on' : '') + '" data-ss="locked"><i class="fas fa-lock"></i>锁定</button>' +
            '</div>' +
            '<div class="ss-row"><span>视角</span>' +
            '<button class="ss-btn" data-ss="iso"><i class="fas fa-cube"></i>斜二测</button>' +
            '<button class="ss-btn" data-ss="front"><i class="fas fa-border-all"></i>正视</button>' +
            '<button class="ss-btn" data-ss="top"><i class="fas fa-layer-group"></i>俯视</button>' +
            '</div>' +
            '<div class="ss-row"><span>辅助</span>' +
            '<button class="ss-btn' + (el.guides ? ' on' : '') + '" data-ss="guides"><i class="fas fa-arrows-left-right"></i>辅助线</button>' +
            '<button class="ss-btn' + (el.vlabels ? ' on' : '') + '" data-ss="vlabels"><i class="fas fa-font"></i>顶点字母</button>' +
            '<button class="ss-btn' + (el.cut ? ' on' : '') + '" data-ss="cut"><i class="fas fa-scissors"></i>剖面</button>' +
            '</div>' +
            '<div class="ss-row"><span>演示</span>' +
            '<button class="ss-btn' + (el.spin ? ' on' : '') + '" data-ss="spin"><i class="fas fa-rotate"></i>自转</button>' +
            '<button class="ss-btn" data-ss="net"><i class="fas fa-border-all"></i>展开图</button>' +
            '</div>' +
            '<div class="ss-row"><span>缩放</span>' +
            '<button class="ss-btn' + (el.lockRatio === false ? '' : ' on') + '" data-ss="ratio"><i class="fas fa-expand"></i>等比</button>' +
            '<button class="ss-btn" data-ss="thin"><i class="fas fa-minus"></i></button>' +
            '<button class="ss-btn" data-ss="thick"><i class="fas fa-plus"></i></button>' +
            '</div>' +
            '<div class="ss-row"><span>层级</span>' +
            '<button class="ss-btn" data-ss="up"><i class="fas fa-arrow-up"></i>上移</button>' +
            '<button class="ss-btn" data-ss="down"><i class="fas fa-arrow-down"></i>下移</button>' +
            '<button class="ss-btn" data-ss="topmost"><i class="fas fa-angles-up"></i>置顶</button>' +
            '<button class="ss-btn" data-ss="bottom"><i class="fas fa-angles-down"></i>置底</button>' +
            '</div>' +
            '</div>';
        openSubmenu(this, html);
        D.submenu.querySelectorAll('[data-ss]').forEach(function (b) {
            b.onclick = function (ev) {
                ev.stopPropagation();
                var act = b.getAttribute('data-ss');
                if (act === 'style') {
                    el.style = (el.style === 'shade') ? 'wire' : 'shade';
                    b.innerHTML = '<i class="fas fa-eye"></i>' + (el.style === 'shade' ? '明暗' : '线框');
                }
                else if (act === 'dims') {
                    if (!el.dims) {
                        el.dims = true;
                        el.dimValues = false;
                    }
                    else if (!el.dimValues) {
                        el.dimValues = true;
                    }
                    else {
                        el.dims = false;
                        el.dimValues = false;
                    }
                    b.innerHTML = '<i class="fas fa-ruler-combined"></i>' + dimsTxt();
                }
                else if (act === 'locked') {
                    el.locked = !el.locked;
                    b.classList.toggle('on', !!el.locked);
                }
                else if (act === 'guides') {
                    el.guides = !el.guides;
                    b.classList.toggle('on', !!el.guides);
                }
                else if (act === 'vlabels') {
                    el.vlabels = !el.vlabels;
                    b.classList.toggle('on', !!el.vlabels);
                }
                else if (act === 'cut') {
                    el.cut = !el.cut;
                    b.classList.toggle('on', !!el.cut);
                }
                else if (act === 'spin') {
                    el.spin = !el.spin;
                    b.classList.toggle('on', !!el.spin);
                    if (el.spin)
                        ensureSolidSpin();
                }
                else if (act === 'ratio') {
                    el.lockRatio = (el.lockRatio === false);
                    b.classList.toggle('on', el.lockRatio !== false);
                }
                else if (act === 'net') {
                    generateSolidNet(el);
                }
                else if (act === 'iso' || act === 'front' || act === 'top') {
                    var vp = SOLID_VIEWS[act];
                    el.rotX = vp.rx;
                    el.rotY = vp.ry;
                }
                else if (act === 'thin' || act === 'thick') {
                    el.thickness = Math.max(1, Math.min(24, (el.thickness || 2) + (act === 'thin' ? -1 : 1)));
                }
                else if (act === 'up' || act === 'down' || act === 'topmost' || act === 'bottom') {
                    reorderSelection(act);
                }
                invalidateInk();
                redraw();
                pushHistory();
            };
        });
    };
