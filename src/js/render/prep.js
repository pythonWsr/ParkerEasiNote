'use strict';
function prepPage() { return (S.prep && S.prep.pages[S.prepIdx]) || null; }
function prepElById(id) {
    var pg = prepPage();
    if (!pg)
        return null;
    for (var i = 0; i < pg.elements.length; i++)
        if (pg.elements[i].id === id)
            return pg.elements[i];
    return null;
}
function newPrepDoc(w, h) {
    return {
        title: '未命名课件',
        w: Math.max(320, Math.round(w || 1280)),
        h: Math.max(240, Math.round(h || 800)),
        pages: [{ bg: '#ffffff', elements: [], ink: [], name: '第 1 页' }],
        nextId: 1
    };
}
function prepNextId() {
    if (!S.prep.nextId)
        S.prep.nextId = 1;
    return 'e' + (S.prep.nextId++);
}
function addPrepElement(el) {
    var pg = prepPage();
    if (!pg)
        return null;
    el.id = prepNextId();
    if (el.order === undefined)
        el.order = 0;
    pg.elements.push(el);
    renderPrep();
    selectPrep(el);
    return el;
}
function prepShapeBody(el) {
    var w = Math.max(1, el.w), h = Math.max(1, el.h);
    var sw = Math.max(0, el.strokeWidth || 0);
    var fill = el.fill || 'none';
    var stroke = el.stroke || 'none';
    var common = 'fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"';
    if (el.kind === 'line') {
        return '<line x1="0" y1="' + h / 2 + '" x2="' + w + '" y2="' + h / 2 + '" stroke="' + (el.stroke || '#1b1b1b') + '" stroke-width="' + Math.max(1, sw) + '" stroke-linecap="round"/>';
    }
    if (el.kind === 'ellipse') {
        return '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + Math.max(0.5, (w - sw) / 2) + '" ry="' + Math.max(0.5, (h - sw) / 2) + '" ' + common + '/>';
    }
    if (el.kind === 'rect' || el.kind === 'roundRect') {
        var rx = el.kind === 'roundRect' ? Math.min(w, h) * 0.16 : 0;
        return '<rect x="' + sw / 2 + '" y="' + sw / 2 + '" width="' + Math.max(0.5, w - sw) + '" height="' + Math.max(0.5, h - sw) + '" rx="' + rx + '" ' + common + '/>';
    }
    return '<path d="' + polygonPath(shapePolygon(el.kind, w, h), 0, 0) + '" ' + common + '/>';
}
function mkPrepNode(el) {
    var d = document.createElement('div');
    d.className = 'prep-el prep-' + el.type;
    d.dataset.id = el.id;
    d.style.left = el.x + 'px';
    d.style.top = el.y + 'px';
    d.style.width = Math.max(1, el.w) + 'px';
    d.style.height = Math.max(1, el.h) + 'px';
    if (el.type === 'shape') {
        d.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 ' + Math.max(1, el.w) + ' ' + Math.max(1, el.h) + '" preserveAspectRatio="none" style="display:block;overflow:visible">' + prepShapeBody(el) + '</svg>';
    }
    else if (el.type === 'text') {
        d.style.color = el.color || '#1b1b1b';
        d.style.fontSize = (el.fontSize || 28) + 'px';
        d.style.fontWeight = el.bold ? '800' : '400';
        d.style.fontStyle = el.italic ? 'italic' : 'normal';
        d.style.textAlign = el.align || 'left';
        d.style.lineHeight = (el.lineHeight || 1.35);
        d.style.justifyContent = el.anchor === 'middle' ? 'center' : (el.anchor === 'bottom' ? 'flex-end' : 'flex-start');
        d.style.padding = '2px 4px';
        d.textContent = el.text || '';
        if (!el.text)
            d.innerHTML = '<span style="opacity:.32">双击输入文字</span>';
    }
    else if (el.type === 'image') {
        var img = document.createElement('img');
        img.src = el.src || '';
        img.draggable = false;
        d.appendChild(img);
    }
    if (el.order > 0) {
        var chip = document.createElement('div');
        chip.className = 'prep-order-chip';
        chip.textContent = el.order;
        d.appendChild(chip);
    }
    return d;
}
function buildPrepStage() {
    var pg = prepPage();
    var vp = document.createElement('div');
    vp.className = 'prep-viewport';
    var stage = document.createElement('div');
    stage.className = 'prep-stage';
    stage.id = 'prep-stage';
    stage.style.width = S.prep.w + 'px';
    stage.style.height = S.prep.h + 'px';
    stage.style.background = (pg && pg.bg) || '#ffffff';
    if (pg) {
        pg.elements.forEach(function (el) { stage.appendChild(mkPrepNode(el)); });
        if (!pg.elements.length) {
            var tip = document.createElement('div');
            tip.className = 'prep-tip';
            tip.innerHTML = '点击下方工具插入形状 / 文字 / 图片<br>选中元素后可直接拖动、缩放';
            stage.appendChild(tip);
        }
    }
    var sel = document.createElement('div');
    sel.className = 'prep-sel';
    sel.id = 'prep-sel';
    sel.style.display = 'none';
    ['nw', 'ne', 'sw', 'se'].forEach(function (c) {
        var hd = document.createElement('div');
        hd.className = 'prep-handle';
        hd.dataset.corner = c;
        sel.appendChild(hd);
    });
    stage.appendChild(sel);
    vp.appendChild(stage);
    D.bg.innerHTML = '';
    D.bg.appendChild(vp);
    stage.addEventListener('pointerdown', prepPointerDown);
    scaleStage();
    updatePrepSelection();
}
function prepStageEl() { return document.getElementById('prep-stage'); }
