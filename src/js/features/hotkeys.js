/* ============================================================
   常用工具快捷键（可在设置里改）
   · 数位板/笔的侧键通常映射成键盘，所以走页面级 keydown 就够
   · 弹窗打开、正在输入、放映态时不抢按键
   ============================================================ */
(function () {
    var STORE = 'en10_hotkeys';
    var DEF = {
        pen: 'p',
        eraser: 'e',
        select: 's',
        undo: 'ctrl+z',
        thinner: '[',
        thicker: ']'
    };
    var LABEL = {
        pen: '画笔', eraser: '橡皮', select: '选择',
        undo: '撤销', thinner: '笔变细', thicker: '笔变粗'
    };
    var ORDER = ['pen', 'eraser', 'select', 'undo', 'thinner', 'thicker'];
    function load() {
        var m = {};
        for (var k in DEF)
            m[k] = DEF[k];
        try {
            var o = JSON.parse(localStorage.getItem(STORE) || 'null');
            if (o && typeof o === 'object') {
                for (var i = 0; i < ORDER.length; i++) {
                    var a = ORDER[i];
                    if (typeof o[a] === 'string' && o[a])
                        m[a] = o[a];
                }
            }
        }
        catch (e) { }
        return m;
    }
    function save(m) {
        try {
            localStorage.setItem(STORE, JSON.stringify(m));
        }
        catch (e) { }
    }
    var map = load();
    function combo(e) {
        var p = [];
        if (e.ctrlKey || e.metaKey)
            p.push('ctrl');
        if (e.altKey)
            p.push('alt');
        if (e.shiftKey)
            p.push('shift');
        var k = String(e.key || '').toLowerCase();
        if (k === ' ')
            k = 'space';
        if (k === 'control' || k === 'shift' || k === 'alt' || k === 'meta')
            return '';
        p.push(k);
        return p.join('+');
    }
    function pretty(c) {
        if (!c)
            return '—';
        return c.split('+').map(function (x) {
            if (x === 'ctrl')
                return 'Ctrl';
            if (x === 'shift')
                return 'Shift';
            if (x === 'alt')
                return 'Alt';
            if (x === 'space')
                return 'Space';
            return x.toUpperCase();
        }).join(' + ');
    }
    function isTyping(e) {
        var t = e.target;
        if (!t)
            return false;
        var tag = (t.tagName || '').toLowerCase();
        return tag === 'input' || tag === 'textarea' || t.isContentEditable;
    }
    function modalOpen() {
        return !!document.querySelector('.modal-overlay.open');
    }
    function run(action) {
        var EN = window.EN10;
        if (!EN)
            return;
        if (action === 'pen' || action === 'eraser' || action === 'select') {
            EN.setActiveTool(action);
            return;
        }
        if (action === 'undo') {
            var u = document.getElementById('tool-undo');
            if (u)
                u.click();
            return;
        }
        if (action === 'thinner' || action === 'thicker') {
            var S = EN.S;
            var step = S.penThickness > 12 ? 4 : 1;
            var next = S.penThickness + (action === 'thicker' ? step : -step);
            S.penThickness = Math.max(1, Math.min(24, next));
            try {
                localStorage.setItem('easinote_pen_thickness', String(S.penThickness));
            }
            catch (e) { }
            if (EN.toast)
                EN.toast('笔粗 ' + Math.round(S.penThickness) + ' px', 'fa-pen');
        }
    }
    document.addEventListener('keydown', function (e) {
        if (isTyping(e))
            return;
        if (modalOpen())
            return;
        if (window.EN10 && EN10.S && EN10.S.present)
            return;
        if (e.ctrlKey && !e.shiftKey && !e.altKey) {
            /* 只接管登记过的组合键，其余（如 Ctrl+S）交回页面 */
        }
        else if (e.ctrlKey || e.altKey || e.metaKey) {
            return;
        }
        var c = combo(e);
        if (!c)
            return;
        for (var a in map) {
            if (map[a] === c) {
                e.preventDefault();
                e.stopPropagation();
                run(a);
                return;
            }
        }
    }, true);
    /* ---------------- 设置面板 ---------------- */
    function open() {
        var EN = window.EN10;
        if (!EN)
            return;
        function body() {
            return '<div class="hk-list">' + ORDER.map(function (a) {
                return '<div class="hk-row"><span class="hk-name">' + LABEL[a] + '</span>' +
                    '<button class="hk-key" data-a="' + a + '">' + pretty(map[a]) + '</button></div>';
            }).join('') + '</div>' +
                '<div class="hk-tip">点一下右侧键位，再按下新的按键即可替换。数位笔的侧键按笔的驱动映射成键盘后同样生效。</div>';
        }
        var ov = EN.openModal({
            title: '快捷键',
            cls: 'hotkey-modal',
            content: body(),
            actions: [
                { id: 'reset', label: '恢复默认', type: 'cancel', callback: function (o) {
                        map = {};
                        for (var k in DEF)
                            map[k] = DEF[k];
                        save(map);
                        EN.closeModal(o);
                        open();
                    } },
                { id: 'ok', label: '完成', type: 'confirm', callback: function (o) { EN.closeModal(o); } }
            ]
        });
        ov.querySelectorAll('.hk-key').forEach(function (btn) {
            btn.onclick = function (ev) {
                ev.stopPropagation();
                if (document.body.dataset.hkRec === '1')
                    return;
                document.body.dataset.hkRec = '1';
                btn.textContent = '请按键…';
                btn.classList.add('rec');
                function once(e2) {
                    e2.preventDefault();
                    e2.stopPropagation();
                    if (e2.key === 'Escape') {
                        cleanup();
                        return;
                    }
                    var c = combo(e2);
                    if (!c || c === 'ctrl' || c === 'shift' || c === 'alt')
                        return;
                    /* 同一个键不能绑两个动作 */
                    for (var a in map) {
                        if (a !== btn.getAttribute('data-a') && map[a] === c)
                            delete map[a];
                    }
                    map[btn.getAttribute('data-a')] = c;
                    save(map);
                    cleanup();
                    btn.textContent = pretty(c);
                }
                function cleanup() {
                    document.removeEventListener('keydown', once, true);
                    btn.classList.remove('rec');
                    delete document.body.dataset.hkRec;
                    if (!btn.textContent || btn.textContent === '请按键…')
                        btn.textContent = pretty(map[btn.getAttribute('data-a')]);
                }
                document.addEventListener('keydown', once, true);
            };
        });
    }
    window.EN10Hotkeys = {
        open: open,
        map: function () { var o = {}; for (var k in map)
            o[k] = map[k]; return o; },
        reset: function () { map = {}; for (var k in DEF)
            map[k] = DEF[k]; save(map); }
    };
})();
