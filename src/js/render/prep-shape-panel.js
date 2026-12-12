'use strict';
const PREP_SHAPES = [
    { k: 'rect', name: '矩形', icon: 'fa-square' },
    { k: 'roundRect', name: '圆角', icon: 'fa-square-full' },
    { k: 'ellipse', name: '圆形', icon: 'fa-circle' },
    { k: 'triangle', name: '三角', icon: 'fa-play' },
    { k: 'diamond', name: '菱形', icon: 'fa-square' },
    { k: 'pentagon', name: '五边形', icon: 'fa-caret-up' },
    { k: 'hexagon', name: '六边形', icon: 'fa-circle' },
    { k: 'star5', name: '五角星', icon: 'fa-star' },
    { k: 'rightArrow', name: '箭头', icon: 'fa-arrow-right' },
    { k: 'chevron', name: '折角', icon: 'fa-chevron-right' },
    { k: 'parallelogram', name: '平行四边形', icon: 'fa-slash' },
    { k: 'cross', name: '十字', icon: 'fa-plus' },
    { k: 'line', name: '直线', icon: 'fa-minus' }
];
const PREP_COLORS = ['#1b1b1b', '#ffffff', '#2DC360', '#007aff', '#ff3b30', '#ff9500', '#ffcc00', '#af52de', '#8e8e93', '#00c7be'];
function prepShapeName(k) {
    for (var i = 0; i < PREP_SHAPES.length; i++)
        if (PREP_SHAPES[i].k === k)
            return PREP_SHAPES[i].name;
    return '图形';
}
function prepFillPanelHtml() {
    return '<div class="prep-panel-title">填充</div><div class="prep-color">' +
        '<div class="prep-swatch-none" data-fill="none">无</div>' +
        PREP_COLORS.map(function (c) {
            return '<div class="swatch ' + (S.prepFillOn && c === S.prepFillColor ? 'active' : '') + '" data-fill="' + c + '" style="background:' + c + ';' + (c === '#ffffff' ? 'border:1px solid #bbb' : '') + '"></div>';
        }).join('') + '</div>';
}
function prepStrokePanelHtml() {
    return '<div class="prep-panel-title">边框</div><div class="prep-color">' +
        '<div class="prep-swatch-none" data-stroke="none">无</div>' +
        PREP_COLORS.map(function (c) {
            return '<div class="swatch ' + (S.prepStrokeColor === c ? 'active' : '') + '" data-stroke="' + c + '" style="background:' + c + ';' + (c === '#ffffff' ? 'border:1px solid #bbb' : '') + '"></div>';
        }).join('') + '</div>' +
        '<div class="pen-slider-wrap"><label>边框粗细: ' + S.prepStrokeWidth + 'px</label>' +
        '<input type="range" class="pen-slider" id="prep-stroke-w" min="0" max="14" value="' + S.prepStrokeWidth + '"></div>';
}
function refreshPrepShapeNode(el) {
    if (!el)
        return;
    var node = document.querySelector('.prep-el[data-id="' + el.id + '"] svg');
    if (!node)
        return;
    node.setAttribute('viewBox', '0 0 ' + Math.max(1, el.w) + ' ' + Math.max(1, el.h));
    var body = prepShapeBody(el);
    if (node.firstElementChild)
        node.removeChild(node.firstElementChild);
    node.insertAdjacentHTML('afterbegin', body);
}
function bindPrepFillPanel(scope) {
    scope.querySelectorAll('[data-fill]').forEach(function (it) {
        it.onclick = function (e) {
            e.stopPropagation();
            var v = it.dataset.fill;
            if (v === 'none') {
                S.prepFillOn = false;
            }
            else {
                S.prepFillOn = true;
                S.prepFillColor = v;
            }
            if (S.prepSel && S.prepSel.type === 'shape') {
                S.prepSel.fill = S.prepFillOn ? S.prepFillColor : 'none';
                refreshPrepShapeNode(S.prepSel);
            }
            scope.querySelectorAll('[data-fill]').forEach(function (o) { o.classList.remove('active'); });
            it.classList.add('active');
        };
    });
}
function bindPrepStrokePanel(scope) {
    scope.querySelectorAll('[data-stroke]').forEach(function (it) {
        it.onclick = function (e) {
            e.stopPropagation();
            var v = it.dataset.stroke;
            S.prepStrokeColor = (v === 'none') ? 'none' : v;
            if (S.prepSel && S.prepSel.type === 'shape') {
                S.prepSel.stroke = S.prepStrokeColor;
                S.prepSel.strokeWidth = S.prepStrokeWidth;
                refreshPrepShapeNode(S.prepSel);
            }
            scope.querySelectorAll('[data-stroke]').forEach(function (o) { o.classList.remove('active'); });
            it.classList.add('active');
        };
    });
    var sl = scope.querySelector('#prep-stroke-w');
    if (sl)
        sl.oninput = function () {
            S.prepStrokeWidth = +sl.value;
            sl.previousElementSibling.textContent = '边框粗细: ' + S.prepStrokeWidth + 'px';
            if (S.prepSel && S.prepSel.type === 'shape') {
                S.prepSel.strokeWidth = S.prepStrokeWidth;
                refreshPrepShapeNode(S.prepSel);
            }
        };
}
function openPrepShapeMenu(btn, applyToSel) {
    var applying = !!(applyToSel && S.prepSel && S.prepSel.type === 'shape');
    var html = '<div class="prep-panel-title">' + (applying ? '更换选中图形的形状' : '选择图形（选中后在页面上拖动绘制）') + '</div><div class="shape-grid">' +
        PREP_SHAPES.map(function (s) {
            return '<div class="shape-item" data-k="' + s.k + '" style="' + (s.k === S.prepShape ? 'outline:2px solid #2DC360;' : '') + '"><i class="fas ' + s.icon + '"></i>' + s.name + '</div>';
        }).join('') + '</div>' +
        prepFillPanelHtml() + prepStrokePanelHtml();
    openSubmenu(btn, html);
    D.submenu.querySelectorAll('[data-k]').forEach(function (it) {
        it.onclick = function (e) {
            e.stopPropagation();
            S.prepShape = it.dataset.k;
            D.submenu.querySelectorAll('[data-k]').forEach(function (o) { o.style.outline = 'none'; });
            it.style.outline = '2px solid #2DC360';
            if (applying) {
                applyPrepStyleToSelection();
                closeSubmenu();
                return;
            }
            setPrepTool('shape');
            closeSubmenu();
        };
    });
    bindPrepFillPanel(D.submenu);
    bindPrepStrokePanel(D.submenu);
}
function applyPrepStyleToSelection() {
    if (!S.prepSel || S.prepSel.type !== 'shape')
        return;
    S.prepSel.kind = S.prepShape;
    S.prepSel.fill = S.prepFillOn ? S.prepFillColor : 'none';
    S.prepSel.stroke = S.prepStrokeColor;
    S.prepSel.strokeWidth = S.prepStrokeWidth;
    renderPrep();
    selectPrep(S.prepSel);
}
