'use strict';
function openPrepTextMenu(btn) {
    var html = '<div class="prep-panel-title">字号 ' + S.prepFontSize + 'px</div>' +
        '<input type="range" class="pen-slider" id="prep-font" min="10" max="140" value="' + S.prepFontSize + '">' +
        '<div class="prep-color" style="margin-top:8px">' +
        PREP_COLORS.map(function (c) { return '<div class="swatch ' + (S.prepTextColor === c ? 'active' : '') + '" data-tc="' + c + '" style="background:' + c + ';' + (c === '#ffffff' ? 'border:1px solid #bbb' : '') + '"></div>'; }).join('') +
        '</div>' +
        '<div class="prep-row">' +
        '<button class="prep-mini-btn ' + (S.prepBold ? 'on' : '') + '" id="prep-bold">加粗</button>' +
        '<button class="prep-mini-btn" id="prep-newtext">在页面添加文字</button>' +
        '</div>' +
        (S.prepSel && S.prepSel.type === 'text' ? '<div class="prep-row"><button class="prep-mini-btn" id="prep-edittext">编辑选中文字</button></div>' : '');
    openSubmenu(btn, html);
    var fs = D.submenu.querySelector('#prep-font');
    if (fs)
        fs.oninput = function () {
            S.prepFontSize = +fs.value;
            fs.previousElementSibling.textContent = '字号 ' + S.prepFontSize + 'px';
            if (S.prepSel && S.prepSel.type === 'text') {
                S.prepSel.fontSize = S.prepFontSize;
                var node = document.querySelector('.prep-el[data-id="' + S.prepSel.id + '"]');
                if (node)
                    node.style.fontSize = S.prepFontSize + 'px';
                updatePrepSelection();
            }
        };
    D.submenu.querySelectorAll('[data-tc]').forEach(function (it) {
        it.onclick = function (e) {
            e.stopPropagation();
            S.prepTextColor = it.dataset.tc;
            if (S.prepSel && S.prepSel.type === 'text') {
                S.prepSel.color = S.prepTextColor;
                var node = document.querySelector('.prep-el[data-id="' + S.prepSel.id + '"]');
                if (node)
                    node.style.color = S.prepTextColor;
            }
            D.submenu.querySelectorAll('[data-tc]').forEach(function (o) { o.classList.remove('active'); });
            it.classList.add('active');
        };
    });
    var b = D.submenu.querySelector('#prep-bold');
    if (b)
        b.onclick = function (e) {
            e.stopPropagation();
            S.prepBold = !S.prepBold;
            b.classList.toggle('on', S.prepBold);
            if (S.prepSel && S.prepSel.type === 'text') {
                S.prepSel.bold = S.prepBold;
                var node = document.querySelector('.prep-el[data-id="' + S.prepSel.id + '"]');
                if (node)
                    node.style.fontWeight = S.prepBold ? '800' : '400';
            }
        };
    var nt = D.submenu.querySelector('#prep-newtext');
    if (nt)
        nt.onclick = function (e) {
            e.stopPropagation();
            closeSubmenu();
            setPrepTool('text');
        };
    var et = D.submenu.querySelector('#prep-edittext');
    if (et)
        et.onclick = function (e) { e.stopPropagation(); closeSubmenu(); editPrepText(S.prepSel); };
}
function editPrepText(el) {
    if (!el)
        return;
    var ov = openModal({
        title: '编辑文字',
        content: '<div style="text-align:left">' +
            '<textarea id="prep-text-input" style="width:100%;height:150px;border:1.5px solid #e0e4e8;border-radius:12px;padding:12px;font-size:15px;line-height:1.6;font-family:inherit;outline:none;resize:none;color:#222;box-sizing:border-box;">' + escapeHtml(el.text || '') + '</textarea>' +
            '<div style="font-size:11px;color:#999;margin-top:8px;">支持换行，字号与颜色可在底栏「文字」中调整</div>' +
            '</div>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'ok', label: '确定', type: 'confirm', callback: function (o) {
                    var v = o.querySelector('#prep-text-input').value;
                    el.text = v;
                    closeModal(o);
                    renderPrep();
                    selectPrep(el);
                } }
        ]
    });
    var ta = ov.querySelector('#prep-text-input');
    if (ta) {
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
    }
}
