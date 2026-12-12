'use strict';
var SHAPE_LIB = [
    { k: 'rect', name: '矩形' },
    { k: 'square', name: '正方形' },
    { k: 'roundRect', name: '圆角矩形' },
    { k: 'circle', name: '圆形' },
    { k: 'ellipse', name: '椭圆' },
    { k: 'triangle', name: '三角形' },
    { k: 'rtTriangle', name: '直角三角' },
    { k: 'diamond', name: '菱形' },
    { k: 'trapezoid', name: '梯形' },
    { k: 'parallelogram', name: '平行四边形' },
    { k: 'pentagon', name: '五边形' },
    { k: 'hexagon', name: '六边形' },
    { k: 'heptagon', name: '七边形' },
    { k: 'octagon', name: '八边形' },
    { k: 'decagon', name: '十边形' },
    { k: 'star4', name: '四角星' },
    { k: 'star5', name: '五角星' },
    { k: 'star6', name: '六角星' },
    { k: 'star8', name: '八角星' },
    { k: 'rightArrow', name: '右箭头' },
    { k: 'arrowLeft', name: '左箭头' },
    { k: 'arrowUp', name: '上箭头' },
    { k: 'arrowDown', name: '下箭头' },
    { k: 'arrowBoth', name: '双向箭头' },
    { k: 'chevron', name: '折角' },
    { k: 'cross', name: '十字' },
    { k: 'heart', name: '心形' },
    { k: 'line', name: '直线' }
];
/* 用真实几何生成预览：和画布上画出来的完全一致，也免得依赖 Font Awesome 里缺字形的图标 */
function shapePreviewSVG(kind) {
    var W = 34, H = 26, pad = 3, w = W - pad * 2, h = H - pad * 2;
    var body;
    if (kind === 'line') {
        body = '<line x1="0" y1="' + (h / 2) + '" x2="' + w + '" y2="' + (h / 2) + '"/>';
    }
    else if (kind === 'circle') {
        body = '<circle cx="' + (w / 2) + '" cy="' + (h / 2) + '" r="' + (Math.min(w, h) / 2) + '"/>';
    }
    else if (kind === 'ellipse') {
        body = '<ellipse cx="' + (w / 2) + '" cy="' + (h / 2) + '" rx="' + (w / 2) + '" ry="' + (h / 2) + '"/>';
    }
    else if (kind === 'rect') {
        body = '<rect width="' + w + '" height="' + h + '"/>';
    }
    else if (kind === 'square') {
        var sd = Math.min(w, h);
        body = '<rect x="' + ((w - sd) / 2) + '" y="' + ((h - sd) / 2) + '" width="' + sd + '" height="' + sd + '"/>';
    }
    else if (kind === 'roundRect') {
        body = '<rect width="' + w + '" height="' + h + '" rx="' + (Math.min(w, h) * 0.18) + '"/>';
    }
    else {
        var pts = shapePolygon(kind, w, h), d = '';
        for (var i = 0; i < pts.length; i++) {
            d += (i ? 'L' : 'M') + (Math.round(pts[i][0] * 10) / 10) + ' ' + (Math.round(pts[i][1] * 10) / 10) + ' ';
        }
        body = '<path d="' + d + 'Z"/>';
    }
    return '<svg class="tp-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
        '<g transform="translate(' + pad + ',' + pad + ')" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">' + body + '</g></svg>';
}
function tpColorsHTML() {
    return '<div class="tp-colors">' + TP_COLORS.map(function (c) {
        return '<button class="tp-sw' + (c === S.penColor ? ' on' : '') + '" data-c="' + c + '" ' +
            'title="' + c + '" style="--c:' + c + '"></button>';
    }).join('') + '</div>';
}
function tpSizeHTML() {
    return '<div class="tp-size"><span>粗细</span>' +
        '<input type="range" min="1" max="24" value="' + S.penThickness + '" data-tp="size">' +
        '<b>' + S.penThickness + '</b><em>px</em></div>';
}
/* 面板宽度：390 宽 + 125% 缩放时布局宽度只有 312，固定 352 会顶出右边。
   这里按“布局宽度”实时收窄，格子自己挤一挤。 */
function tpWidth(kind) {
    var z = S.zoom || 1;
    var vw = window.innerWidth / z;
    var base = kind === 'shape' ? 352 : 300;
    return Math.round(Math.min(base, Math.max(212, vw - 16)));
}
function tpPanelHTML(kind, pinned) {
    var body = tpColorsHTML() + tpSizeHTML();
    if (kind === 'shape') {
        body += '<div class="tp-grid">' + SHAPE_LIB.map(function (s) {
            return '<button class="tp-shape" data-s="' + s.k + '" title="' + s.name + '">' +
                shapePreviewSVG(s.k) + '<span>' + s.name + '</span></button>';
        }).join('') + '</div>';
        body += '<div class="tp-sect"><span>立体图形</span>' +
            '<button type="button" class="tp-mini" data-solid="style" title="线框 / 明暗切换">' +
            (S.solidStyle === 'shade' ? '明暗' : '线框') + '</button>' +
            '<button type="button" class="tp-mini" data-solid="dims" title="尺寸标注开关">' +
            (S.solidDims === false ? '标注关' : '标注开') + '</button>' +
            '</div>' +
            '<div class="tp-grid tp-grid-solid">' + SOLID_LIB.map(function (s) {
            return '<button class="tp-shape" data-s="' + s.k + '" title="' + s.name + '">' +
                '<canvas class="tp-cv"></canvas><span>' + s.name + '</span></button>';
        }).join('') + '</div>';
    }
    return '<div class="tp" data-kind="' + kind + '" style="width:' + tpWidth(kind) + 'px">' +
        '<div class="tp-head">' +
        (pinned ? '<span class="tp-grip" title="按住拖动"></span>' : '') +
        '<span class="tp-title">' + (kind === 'pen' ? '画笔' : '形状') + '</span>' +
        '<button class="tp-pin' + (pinned ? ' on' : '') + '" data-tp="pin" title="' +
        (pinned ? '取消固定' : '固定到画布') + '"><i class="fas fa-thumbtack"></i></button>' +
        (pinned ? '<button class="tp-x" data-tp="close" title="关闭"><i class="fas fa-times"></i></button>' : '') +
        '</div>' +
        '<div class="tp-body">' + body + '</div>' +
        '</div>';
}
function tpBind(root, kind, pinned) {
    if (!root)
        return;
    root.querySelectorAll('.tp-sw').forEach(function (b) {
        b.onclick = function (e) {
            e.stopPropagation();
            S.penColor = b.dataset.c;
            root.querySelectorAll('.tp-sw').forEach(function (o) { o.classList.toggle('on', o === b); });
        };
    });
    var sl = root.querySelector('[data-tp="size"]');
    if (sl) {
        sl.oninput = function () {
            S.penThickness = +sl.value;
            var v = root.querySelector('.tp-size b');
            if (v)
                v.textContent = sl.value;
        };
    }
    root.querySelectorAll('.tp-shape').forEach(function (b) {
        b.onclick = function (e) {
            e.stopPropagation();
            if (!pinned)
                closeSubmenu();
            startShapeDraw(b.dataset.s);
        };
    });
    root.querySelectorAll('.tp-grid-solid .tp-shape').forEach(function (b) {
        var cv = b.querySelector('.tp-cv');
        if (!cv)
            return;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(34 * dpr);
        cv.height = Math.round(26 * dpr);
        cv.style.width = '34px';
        cv.style.height = '26px';
        var cc = cv.getContext('2d');
        cc.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawSolidEl(cc, {
            type: 'solid', kind: b.dataset.s, x: 3, y: 2, w: 28, h: 20,
            rotX: -16, rotY: 34, style: 'wire', color: '#E9F4EE', thickness: 1.1
        }, true);
    });
    root.querySelectorAll('[data-solid]').forEach(function (b) {
        b.onclick = function (e) {
            e.stopPropagation();
            if (b.dataset.solid === 'style') {
                S.solidStyle = (S.solidStyle === 'shade') ? 'wire' : 'shade';
                b.textContent = S.solidStyle === 'shade' ? '明暗' : '线框';
            }
            else {
                S.solidDims = (S.solidDims === false);
                b.textContent = S.solidDims === false ? '标注关' : '标注开';
            }
        };
    });
    var pin = root.querySelector('[data-tp="pin"]');
    if (pin)
        pin.onclick = function (e) {
            e.stopPropagation();
            if (pinned)
                unpinToolPanel();
            else
                pinToolPanel(kind);
        };
    var cls = root.querySelector('[data-tp="close"]');
    if (cls)
        cls.onclick = function (e) { e.stopPropagation(); closeFloat(); };
    if (pinned) {
        var head = root.querySelector('.tp-head');
        if (head)
            head.addEventListener('pointerdown', tpDragStart);
    }
}
function openToolPanel(kind, anchor) {
    /* 已经钉在画布上：点工具只切换面板内容，不再弹底栏菜单 */
    if (tpKind) {
        setFloatKind(kind);
        return;
    }
    if (S.submenuTarget === anchor && !D.submenu.classList.contains('hide')) {
        closeSubmenu();
        return;
    }
    openSubmenu(anchor || D.toolbar, tpPanelHTML(kind, false), { host: true });
    tpBind(D.submenu.querySelector('.tp'), kind, false);
    tpFitDocked();
}
/* 面板比屏幕还高时（横屏手机 540×250）：先压内容区高度让它内部滚动，
   再保证顶边不出屏。以前只夹了左右，矮屏上整块会从上面顶出去。 */
function tpBodyCap(tp, availTotal) {
    var body = tp.querySelector('.tp-body');
    if (!body)
        return;
    body.style.maxHeight = '';
    if (tp.offsetHeight <= availTotal)
        return;
    var overhead = tp.offsetHeight - body.offsetHeight;
    body.style.maxHeight = Math.max(40, Math.ceil(availTotal - overhead)) + 'px';
}
function tpFitDocked() {
    var tp = D.submenu.querySelector('.tp');
    if (!tp)
        return;
    var z = S.zoom || 1;
    var vh = window.innerHeight / z;
    tpBodyCap(tp, vh - 24);
    var r = D.submenu.getBoundingClientRect();
    if (r.top < 8) {
        D.submenu.style.bottom = 'auto';
        D.submenu.style.top = (8 / z) + 'px';
    }
}
var tpFloat = null, tpKind = null, tpPos = null, tpDrag = null;
function hideSubmenuNow() {
    if (submenuTimer) {
        clearTimeout(submenuTimer);
        submenuTimer = null;
    }
    D.submenu.classList.remove('hide');
    D.submenu.classList.remove('tp-host');
    D.submenu.style.display = 'none';
    D.submenu.innerHTML = '';
    S.submenuTarget = null;
}
function pinToolPanel(kind) {
    if (!tpFloat) {
        tpFloat = document.createElement('div');
        tpFloat.id = 'tp-float';
        document.body.appendChild(tpFloat);
    }
    /* 从当前菜单位置“拔”出来：视觉坐标 ÷ zoom 换成布局坐标，钉住时不跳位置 */
    var r = D.submenu.getBoundingClientRect();
    var z = S.zoom || 1;
    tpPos = { x: r.left / z, y: r.top / z };
    hideSubmenuNow();
    tpKind = kind;
    tpFloat.innerHTML = tpPanelHTML(kind, true);
    tpFloat.classList.add('on');
    tpBind(tpFloat.querySelector('.tp'), kind, true);
    placeFloat();
}
function setFloatKind(kind) {
    if (!tpFloat || !tpKind)
        return;
    tpKind = kind;
    tpFloat.innerHTML = tpPanelHTML(kind, true);
    tpBind(tpFloat.querySelector('.tp'), kind, true);
    placeFloat();
}
function unpinToolPanel() {
    var kind = tpKind || 'pen';
    closeFloat();
    openToolPanel(kind, D.toolbar);
}
function closeFloat() {
    tpKind = null;
    tpDrag = null;
    if (tpFloat) {
        tpFloat.classList.remove('on');
        tpFloat.innerHTML = '';
    }
}
function placeFloat() {
    if (!tpFloat || !tpPos)
        return;
    var z = S.zoom || 1;
    var vw = window.innerWidth / z, vh = window.innerHeight / z;
    var tp = tpFloat.querySelector('.tp');
    if (tp) {
        tp.style.width = tpWidth(tpKind) + 'px';
        tpBodyCap(tp, vh - 20);
    }
    var w = tpFloat.offsetWidth, h = tpFloat.offsetHeight;
    tpPos.x = Math.max(6, Math.min(Math.max(6, vw - w - 6), tpPos.x));
    tpPos.y = Math.max(6, Math.min(Math.max(6, vh - h - 6), tpPos.y));
    tpFloat.style.left = Math.round(tpPos.x) + 'px';
    tpFloat.style.top = Math.round(tpPos.y) + 'px';
}
window.addEventListener('resize', function () { if (tpKind)
    placeFloat(); });
window.addEventListener('easinote-zoom', function () { if (tpKind)
    placeFloat(); });
function tpDragStart(e) {
    if (!tpKind || !tpFloat)
        return;
    if (e.target.closest && e.target.closest('button'))
        return;
    e.preventDefault();
    e.stopPropagation();
    var head = e.currentTarget;
    var z = S.zoom || 1;
    tpDrag = { sx: e.clientX, sy: e.clientY, ox: tpPos.x, oy: tpPos.y, z: z };
    try {
        head.setPointerCapture(e.pointerId);
    }
    catch (err) { }
    head.classList.add('dragging');
    function move(ev) {
        if (!tpDrag)
            return;
        tpPos.x = tpDrag.ox + (ev.clientX - tpDrag.sx) / tpDrag.z;
        tpPos.y = tpDrag.oy + (ev.clientY - tpDrag.sy) / tpDrag.z;
        placeFloat();
    }
    function up(ev) {
        tpDrag = null;
        head.classList.remove('dragging');
        try {
            head.releasePointerCapture(ev.pointerId);
        }
        catch (err) { }
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', up);
        head.removeEventListener('pointercancel', up);
    }
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
    head.addEventListener('pointercancel', up);
}
function penSubmenuHTML() {
    const colors = ['#000000', '#ffffff', '#2DC360', '#ff0000', '#ffff00', '#0000ff', '#800080', '#ffa500'];
    return '<div class="pen-colors">' + colors.map(function (c) { return '<div class="swatch ' + (c === S.penColor ? 'active' : '') + '" data-c="' + c + '" style="background:' + c + ';' + (c === '#ffffff' ? 'border:1px solid #999' : '') + '"></div>'; }).join('') + '</div>' +
        '<div class="pen-slider-wrap">' +
        '<label>笔触粗细: ' + S.penThickness + 'px</label>' +
        '<input type="range" class="pen-slider" id="pen-size" min="1" max="24" value="' + S.penThickness + '">' +
        '</div>';
}
function bindPenSubmenu() {
    D.submenu.querySelectorAll('.swatch').forEach(function (el) {
        el.onclick = function (e) {
            e.stopPropagation();
            S.penColor = el.dataset.c;
            D.submenu.querySelectorAll('.swatch').forEach(function (s) { s.classList.remove('active'); });
            el.classList.add('active');
        };
    });
    const slider = D.submenu.querySelector('#pen-size');
    if (slider) {
        slider.oninput = function (e) {
            e.stopPropagation();
            S.penThickness = +slider.value;
            slider.previousElementSibling.textContent = '笔触粗细: ' + S.penThickness + 'px';
        };
    }
}
