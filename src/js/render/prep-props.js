'use strict';
function ensurePrepProps() {
    var p = document.getElementById('prep-props');
    if (p)
        return p;
    p = document.createElement('div');
    p.id = 'prep-props';
    document.getElementById('app').appendChild(p);
    return p;
}
function renderPrepProps() {
    var p = ensurePrepProps();
    var el = S.prepSel;
    if (S.mode !== 'prep' || !el) {
        p.classList.remove('open');
        p.innerHTML = '';
        return;
    }
    var html = '';
    if (el.type === 'shape') {
        html += '<span class="pp-label">' + prepShapeName(el.kind) + '</span>' +
            '<button class="prep-mini-btn" data-p="kind">换形状</button>' +
            '<button class="prep-mini-btn" data-p="fill">填充</button>' +
            '<button class="prep-mini-btn" data-p="stroke">边框</button>';
    }
    else if (el.type === 'text') {
        html += '<span class="pp-label">文字</span>' +
            '<button class="prep-mini-btn" data-p="edit">编辑</button>' +
            '<button class="prep-mini-btn" data-p="bold">' + (el.bold ? '取消加粗' : '加粗') + '</button>' +
            '<button class="prep-mini-btn" data-p="fontsize">字号</button>' +
            '<button class="prep-mini-btn" data-p="align">' + (el.align === 'center' ? '居中' : (el.align === 'right' ? '右对齐' : '左对齐')) + '</button>';
    }
    else if (el.type === 'image') {
        html += '<span class="pp-label">图片</span>' +
            '<button class="prep-mini-btn" data-p="replace">替换</button>';
    }
    html += '<button class="prep-mini-btn" data-p="order">顺序' + (el.order > 0 ? (' ' + el.order) : '') + '</button>' +
        '<button class="prep-mini-btn" data-p="dup">复制</button>' +
        '<button class="prep-mini-btn pp-danger" data-p="del">删除</button>';
    p.innerHTML = html;
    p.classList.add('open');
    p.querySelectorAll('[data-p]').forEach(function (b) {
        b.onclick = function (e) { e.stopPropagation(); onPrepPropAction(b.dataset.p, b); };
    });
}
function onPrepPropAction(act, btn) {
    var el = S.prepSel;
    if (!el)
        return;
    if (act === 'del') {
        var pg = prepPage();
        var idx = pg.elements.indexOf(el);
        if (idx > -1)
            pg.elements.splice(idx, 1);
        S.prepSel = null;
        renderPrep();
        return;
    }
    if (act === 'dup') {
        var copy = JSON.parse(JSON.stringify(el));
        delete copy.id;
        copy.x += 24;
        copy.y += 24;
        addPrepElement(copy);
        return;
    }
    if (act === 'order') {
        openOrderPanel();
        return;
    }
    if (act === 'kind') {
        openPrepShapeMenu(btn, true);
        return;
    }
    if (act === 'edit') {
        editPrepText(el);
        return;
    }
    if (act === 'bold') {
        el.bold = !el.bold;
        renderPrep();
        selectPrep(el);
        return;
    }
    if (act === 'align') {
        el.align = el.align === 'center' ? 'right' : (el.align === 'right' ? 'left' : 'center');
        renderPrep();
        selectPrep(el);
        return;
    }
    if (act === 'fontsize') {
        if (!btn)
            return;
        openSubmenu(btn, '<div class="prep-panel-title">字号 <span id="pp-fs-val">' + (el.fontSize || 28) + '</span> px</div>' +
            '<input type="range" class="pen-slider" id="pp-fs" min="8" max="160" value="' + (el.fontSize || 28) + '">');
        var sl = D.submenu.querySelector('#pp-fs');
        if (sl)
            sl.oninput = function () {
                el.fontSize = +sl.value;
                D.submenu.querySelector('#pp-fs-val').textContent = sl.value;
                var node = document.querySelector('.prep-el[data-id="' + el.id + '"]');
                if (node)
                    node.style.fontSize = el.fontSize + 'px';
                updatePrepSelection();
            };
        return;
    }
    if (act === 'replace') {
        D.filePrepImage.value = '';
        D.prepReplaceTarget = el;
        D.filePrepImage.click();
        return;
    }
    if (act === 'fill') {
        if (!btn)
            return;
        openSubmenu(btn, prepFillPanelHtml());
        bindPrepFillPanel(D.submenu);
        return;
    }
    if (act === 'stroke') {
        if (!btn)
            return;
        openSubmenu(btn, prepStrokePanelHtml());
        bindPrepStrokePanel(D.submenu);
        return;
    }
}
/* ---- 出现顺序 ---- */
function openOrderPanel() {
    var pg = prepPage();
    if (!pg)
        return;
    if (!pg.elements.length) {
        toast('当前页还没有元素', 'fa-exclamation-triangle');
        return;
    }
    var ov = openModal({
        title: '元素出现顺序',
        content: '<div id="ord-box"></div>',
        actions: [{ id: 'close', label: '完成', type: 'confirm', callback: function (o) { closeModal(o); renderPrep(); } }]
    });
    var box = ov.querySelector('#ord-box');
    /* 显示顺序：已设顺序的按 order 升序在前，未设的按图层顺序排后面 */
    function seqList() {
        var withO = pg.elements.filter(function (e) { return e.order > 0; })
            .sort(function (a, b) { return a.order - b.order; });
        var noO = pg.elements.filter(function (e) { return !(e.order > 0); });
        return withO.concat(noO);
    }
    function renumber(list) { list.forEach(function (el, i) { el.order = i + 1; }); }
    function render() {
        var list = seqList();
        var html = '<div class="ord-tip">从上到下就是放映时的出现先后。点 ↑ ↓ 直接调顺序；不设置则全部直接显示。</div>' +
            '<div class="prep-list">';
        list.forEach(function (el, i) {
            var nm = el.type === 'text' ? ('文字：' + (el.text || '（空）').replace(/\n/g, ' ').slice(0, 12)) :
                (el.type === 'image' ? '图片' : (prepShapeName(el.kind) + '图形'));
            html += '<div class="prep-item" data-id="' + el.id + '">' +
                '<span class="ord ' + (el.order > 0 ? 'on' : '') + '">' + (el.order > 0 ? el.order : '–') + '</span>' +
                '<span class="nm">' + escapeHtml(nm) + '</span>' +
                '<button class="mv" data-act="up" ' + (i === 0 ? 'disabled' : '') + '><i class="fas fa-chevron-up"></i></button>' +
                '<button class="mv" data-act="down" ' + (i === list.length - 1 ? 'disabled' : '') + '><i class="fas fa-chevron-down"></i></button>' +
                '</div>';
        });
        html += '</div>' +
            '<div class="ord-actions">' +
            '<button class="prep-mini-btn" data-act="enable">按列表顺序编号</button>' +
            '<button class="prep-mini-btn" data-act="clear">全部常显</button>' +
            '</div>';
        box.innerHTML = html;
        box.querySelectorAll('.prep-item').forEach(function (row) {
            row.querySelectorAll('[data-act]').forEach(function (btn) {
                btn.onclick = function (e) {
                    e.stopPropagation();
                    var l = seqList();
                    var i = l.findIndex ? l.findIndex(function (x) { return x.id === row.dataset.id; })
                        : (function () { for (var k = 0; k < l.length; k++)
                            if (l[k].id === row.dataset.id)
                                return k; return -1; })();
                    if (i < 0)
                        return;
                    var j = btn.dataset.act === 'up' ? i - 1 : i + 1;
                    if (j < 0 || j >= l.length)
                        return;
                    var tmp = l[i];
                    l[i] = l[j];
                    l[j] = tmp;
                    renumber(l); /* 手动调整后统一从 1 连续编号，避免出现重复/空号 */
                    render();
                };
            });
        });
        var en = box.querySelector('[data-act="enable"]');
        if (en)
            en.onclick = function () { renumber(seqList()); render(); };
        var cl = box.querySelector('[data-act="clear"]');
        if (cl)
            cl.onclick = function () { pg.elements.forEach(function (e) { e.order = 0; }); render(); };
    }
    render();
}
