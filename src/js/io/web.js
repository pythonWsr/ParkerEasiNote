'use strict';
function openWebExtModal() {
    const saved = localStorage.getItem('easinote_web_url') || '';
    const ov = openModal({
        title: '添加网页扩展',
        content: '<div class="api-field">' +
            '<input type="text" id="web-url" class="api-input" style="letter-spacing:0;text-align:left;font-size:14px;" placeholder="https://example.com" value="' + escapeHtml(saved) + '">' +
            '</div>' +
            '<div class="api-hint">下次点击将直接打开此网页</div>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'ok', label: '打开', type: 'confirm', callback: function (o) {
                    const url = o.querySelector('#web-url').value.trim();
                    if (!url) {
                        toast('请输入网址', 'fa-exclamation-triangle');
                        return;
                    }
                    localStorage.setItem('easinote_web_url', url);
                    closeModal(o);
                    openEmbedModal(url, '网页扩展');
                } }
        ]
    });
}
function openEmbedModal(url, title) {
    var ov = openModal({
        title: title,
        cls: 'embed-modal',
        content: '<iframe src="' + escapeHtml(url) + '" allow="fullscreen; autoplay; clipboard-read; clipboard-write; microphone; camera" allowfullscreen webkitallowfullscreen></iframe>',
        actions: [{ id: 'close', label: '关闭', type: 'confirm' }]
    });
    var modal = ov.querySelector('.modal');
    var head = ov.querySelector('.modal-head');
    var frame = ov.querySelector('iframe');
    var expandBtn = document.createElement('button');
    expandBtn.type = 'button';
    expandBtn.className = 'embed-expand-btn';
    expandBtn.title = '全屏（保留关闭按钮）';
    expandBtn.setAttribute('aria-label', '全屏');
    expandBtn.innerHTML = '<i class="fas fa-expand"></i>';
    head.appendChild(expandBtn);
    var floatClose = document.createElement('button');
    floatClose.type = 'button';
    floatClose.className = 'embed-float-close';
    floatClose.innerHTML = '<i class="fas fa-times"></i><span>关闭</span>';
    modal.appendChild(floatClose);
    var FULL_PROPS = ['position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'min-width', 'min-height',
        'max-width', 'max-height', 'margin', 'padding', 'border-radius', 'transform', 'border', 'box-shadow', 'background'];
    function setFull(on) {
        modal.classList.toggle('embed-full', on);
        var st = modal.style;
        if (on) {
            /* 内联 !important：绕开任何样式表冲突，也绕开老内核不支持 inset 的问题 */
            var v = {
                'position': 'fixed', 'top': '0px', 'left': '0px', 'right': '0px', 'bottom': '0px',
                'width': '100vw', 'height': '100vh', 'min-width': '100vw', 'min-height': '100vh',
                'max-width': 'none', 'max-height': 'none', 'margin': '0', 'padding': '0',
                'border-radius': '0', 'transform': 'none', 'border': '0', 'box-shadow': 'none', 'background': '#0b0f14'
            };
            Object.keys(v).forEach(function (k) { st.setProperty(k, v[k], 'important'); });
            /* 100vw/100vh 在部分内核对不上可视区（尤其带缩放、移动端地址栏），
               会出现“放大后只占半屏”。这里直接用像素铺满，并跟随 resize 重算。 */
            var z = (S.zoom || 1);
            var fw = Math.round(window.innerWidth / z), fh = Math.round(window.innerHeight / z);
            st.setProperty('width', fw + 'px', 'important');
            st.setProperty('height', fh + 'px', 'important');
            st.setProperty('min-width', fw + 'px', 'important');
            st.setProperty('min-height', fh + 'px', 'important');
            var ovEl = modal.parentElement;
            if (ovEl) {
                ovEl.style.setProperty('padding', '0', 'important');
                ovEl.style.setProperty('background', '#000', 'important');
            }
            if (frame) {
                frame.style.setProperty('width', '100%', 'important');
                frame.style.setProperty('height', '100%', 'important');
                frame.style.setProperty('min-height', '0', 'important');
                frame.style.setProperty('border-radius', '0', 'important');
            }
        }
        else {
            FULL_PROPS.forEach(function (k) { st.removeProperty(k); });
            var ov2 = modal.parentElement;
            if (ov2) {
                ov2.style.removeProperty('padding');
                ov2.style.removeProperty('background');
            }
            if (frame) {
                frame.style.removeProperty('width');
                frame.style.removeProperty('height');
            }
        }
        expandBtn.innerHTML = on ? '<i class="fas fa-compress"></i>' : '<i class="fas fa-expand"></i>';
        expandBtn.title = on ? '退出全屏' : '全屏（保留关闭按钮）';
        /* 全屏时网页优先拿到焦点，方便直接操作实验 */
        if (on && frame) {
            setTimeout(function () { try {
                frame.focus();
            }
            catch (e) { } }, 260);
        }
    }
    function onResizeFull() {
        if (!modal.classList.contains('embed-full'))
            return;
        var z = (S.zoom || 1);
        modal.style.setProperty('width', Math.round(window.innerWidth / z) + 'px', 'important');
        modal.style.setProperty('height', Math.round(window.innerHeight / z) + 'px', 'important');
        modal.style.setProperty('min-width', Math.round(window.innerWidth / z) + 'px', 'important');
        modal.style.setProperty('min-height', Math.round(window.innerHeight / z) + 'px', 'important');
    }
    window.addEventListener('resize', onResizeFull);
    expandBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setFull(!modal.classList.contains('embed-full'));
    });
    floatClose.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        closeModal(ov);
    });
    /* 全屏时按 Esc 先退出全屏，再按一次才关闭 */
    function onKey(e) {
        if (e.key !== 'Escape')
            return;
        if (modal.classList.contains('embed-full')) {
            e.stopPropagation();
            setFull(false);
        }
    }
    document.addEventListener('keydown', onKey, true);
    var cleanup = function () {
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', onResizeFull);
    };
    ov.addEventListener('click', function (e) { if (e.target === ov)
        cleanup(); });
    return ov;
}
function htmlOpenEnabled() {
    try {
        return localStorage.getItem('easinote_html_open') !== '0';
    }
    catch (e) {
        return true;
    }
}
function scanHtmlRisk(text, size) {
    var src = String(text || '');
    var hits = [];
    var seen = {};
    function add(name, level) {
        if (seen[name])
            return;
        seen[name] = true;
        hits.push({ name: name, level: level });
    }
    var doc = null;
    try {
        doc = new DOMParser().parseFromString(src, 'text/html');
    }
    catch (e) {
        doc = null;
    }
    var broken = (src.match(/\uFFFD/g) || []).length;
    var unreadable = src.replace(/\s+/g, '') === '' || (broken > 20 && broken / src.length > 0.005);
    if (!doc || !doc.body || unreadable) {
        return { level: 'medium', hits: [{ name: '无法识别页面内容', level: 'medium' }], unknown: true };
    }
    function isRemote(v) { return /^(https?:)?\/\//i.test(String(v || '').trim()); }
    function qsa(sel) {
        try {
            return Array.prototype.slice.call(doc.querySelectorAll(sel));
        }
        catch (e) {
            return [];
        }
    }
    if (qsa('script[src]').some(function (el) { return isRemote(el.getAttribute('src')); }))
        add('外链脚本', 'medium');
    var remoteRes = ['link[href]', 'img[src]', 'video[src]', 'audio[src]', 'source[src]', 'track[src]'].some(function (sel) {
        return qsa(sel).some(function (el) { return isRemote(el.getAttribute('href') || el.getAttribute('src')); });
    });
    if (remoteRes)
        add('外链资源', 'low');
    var inline = qsa('script').filter(function (el) { return !el.getAttribute('src'); })
        .map(function (el) { return el.textContent || ''; }).join('\n');
    if (/\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(|setTimeout\s*\(\s*["']/.test(inline))
        add('动态执行', 'medium');
    if (qsa('a[href]').some(function (el) { return /^\s*javascript:/i.test(el.getAttribute('href') || ''); }))
        add('脚本化链接', 'medium');
    if (qsa('form[action]').some(function (el) { return isRemote(el.getAttribute('action')); }))
        add('外发表单', 'medium');
    if (/fetch\s*\(\s*["'`]https?:|XMLHttpRequest|WebSocket\s*\(\s*["'`]wss?:|EventSource\s*\(\s*["'`]https?:/.test(inline))
        add('网络调用', 'medium');
    var remoteFrame = ['iframe[src]', 'object[data]', 'embed[src]'].some(function (sel) {
        return qsa(sel).some(function (el) { return isRemote(el.getAttribute('src') || el.getAttribute('data')); });
    });
    if (remoteFrame)
        add('外部框架', 'low');
    if (qsa('a[download]').length || /showSaveFilePicker|msSaveBlob/.test(src))
        add('文件落地', 'low');
    var lines = src.split(/\r?\n/);
    var longLine = false;
    for (var i = 0; i < lines.length; i++) {
        if (lines[i].length > 5000) {
            longLine = true;
            break;
        }
    }
    var fromChar = (src.match(/fromCharCode/g) || []).length;
    if (longLine || fromChar > 20 || /[A-Za-z0-9+/]{20000,}={0,2}/.test(src))
        add('混淆特征', 'medium');
    var elems = 0;
    try {
        elems = doc.querySelectorAll('*').length;
    }
    catch (e) {
        elems = 0;
    }
    if ((size || 0) > 5 * 1024 * 1024 || elems > 20000)
        add('规模异常', 'low');
    var medium = hits.filter(function (h) { return h.level === 'medium'; }).length;
    var level = 'low';
    if ((seen['外链脚本'] && seen['动态执行']) || medium >= 2)
        level = 'high';
    else if (hits.length)
        level = 'medium';
    return { level: level, hits: hits };
}
function confirmHtmlRisk(res, scan) {
    var level = scan.level;
    var color = level === 'high' ? '#ff3b30' : (level === 'medium' ? '#d19a2a' : '#2fa25a');
    var label = level === 'high' ? '发现较高风险'
        : (level === 'medium' ? ('发现 ' + scan.hits.length + ' 项提示') : '未发现明显风险');
    var ov = openModal({
        title: '打开本地网页',
        cls: 'localdoc-risk-modal',
        content: '<div class="lr-head">' +
            '<span class="lr-badge" id="lr-badge"></span>' +
            '<span class="lr-name" id="lr-name"></span>' +
            '</div>' +
            '<ul class="lr-list" id="lr-list"></ul>' +
            '<div class="lr-tip"></div>' +
            '<div class="lr-scan" id="lr-scan"></div>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'open', label: '请阅读（3）', type: 'confirm' }
        ]
    });
    var badge = ov.querySelector('#lr-badge');
    badge.textContent = label;
    badge.style.background = color;
    ov.querySelector('#lr-name').textContent = res.name || '';
    var list = ov.querySelector('#lr-list');
    var shown = scan.hits.slice(0, 6);
    if (!shown.length) {
        var liOk = document.createElement('li');
        liOk.className = 'ok';
        liOk.textContent = '未发现外链脚本、动态执行等常见特征';
        list.appendChild(liOk);
    }
    else {
        shown.forEach(function (h) {
            var li = document.createElement('li');
            li.className = h.level === 'medium' ? 'mid' : 'low';
            li.textContent = h.name;
            list.appendChild(li);
        });
        if (scan.hits.length > shown.length) {
            var liMore = document.createElement('li');
            liMore.className = 'low';
            liMore.textContent = '另有 ' + (scan.hits.length - shown.length) + ' 项未列出';
            list.appendChild(liMore);
        }
    }
    ov.querySelector('.lr-tip').textContent =
        '本地网页可能包含脚本；虽然运行在隔离沙箱中，仍可能出现界面伪装、卡顿或崩溃；请只打开来源可信的文件';
    if (res.truncated)
        ov.querySelector('#lr-scan').textContent = '文件较大，仅扫描了前 1 MB';
    var okBtn = ov.querySelector('[data-act="open"]');
    var startAt = performance.now();
    var timer = null;
    var keep = false;
    okBtn.disabled = true;
    timer = setInterval(function () {
        var left = 3000 - (performance.now() - startAt);
        if (left <= 0) {
            clearInterval(timer);
            timer = null;
            okBtn.disabled = false;
            okBtn.textContent = level === 'high' ? '仍要打开' : '我已了解，继续';
            return;
        }
        okBtn.textContent = '请阅读（' + Math.ceil(left / 1000) + '）';
    }, 100);
    okBtn.onclick = function (e) {
        e.stopPropagation();
        if (okBtn.disabled)
            return;
        keep = true;
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        closeModal(ov);
        enterWebDoc(res);
    };
    var released = false;
    var mo = new MutationObserver(function () {
        if (ov.isConnected)
            return;
        mo.disconnect();
        if (keep || released)
            return;
        released = true;
        try {
            window.easinote.releaseHtml(res.sessionId);
        }
        catch (e) { }
    });
    mo.observe(D.modalRoot, { childList: true, subtree: true });
}
var webDocSession = '';
function dropWebDoc() {
    if (!webDocSession)
        return;
    var id = webDocSession;
    webDocSession = '';
    document.body.classList.remove('web-mode');
    try {
        if (window.easinote && window.easinote.releaseHtml)
            window.easinote.releaseHtml(id);
    }
    catch (e) { }
}
function enterWebDoc(res) {
    if (!res || !res.url)
        return;
    dropWebDoc();
    exitPrepSilent();
    exitFileMode(true);
    var w = Math.max(320, Math.round(CW || window.innerWidth || 1024));
    var h = Math.max(240, Math.round(CH || window.innerHeight || 768));
    S.doc = {
        kind: 'web',
        name: res.name || '本地网页',
        w: w, h: h,
        pages: [{ ink: [] }],
        web: { url: res.url, name: res.name || '', sessionId: res.sessionId || '' },
        view: { s: 1, x: 0, y: 0 }
    };
    S.docIdx = 0;
    S.mode = 'doc';
    webDocSession = res.sessionId || '';
    applyDocInkColor(true);
    S.selection.object = null;
    S.selection.mask = null;
    document.body.classList.add('doc-mode', 'web-mode');
    document.body.classList.remove('prep-mode', 'ppt-mode');
    var exD = $('btn-exit-file');
    if (exD)
        exD.style.display = 'flex';
    $('menu-exit-ppt').classList.remove('hidden');
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
    syncDocZoomBar();
    toast('网页已铺为板书背景：画笔直接批注，选择工具可操作网页', 'fa-check');
}
function openHtmlFlow() {
    if (!htmlOpenEnabled())
        return false;
    var api = window.easinote;
    if (!api || typeof api.pickHtml !== 'function')
        return false;
    api.pickHtml().then(function (res) {
        if (!res || !res.ok) {
            var err = res && res.error;
            if (err === 'limit')
                toast('请先关闭已打开的本地网页', 'fa-exclamation-triangle');
            else if (err === 'size')
                toast('文件过大，无法打开', 'fa-exclamation-triangle');
            else if (err === 'missing')
                toast('文件无法读取', 'fa-exclamation-triangle');
            else if (err === 'type')
                toast('只能打开 .html / .htm 文件', 'fa-exclamation-triangle');
            else if (err === 'busy')
                toast('请先完成当前的文件选择', 'fa-info-circle');
            else if (err !== 'cancel')
                toast('打开本地网页失败', 'fa-exclamation-triangle');
            return;
        }
        confirmHtmlRisk(res, scanHtmlRisk(res.text, res.size));
    }).catch(function () {
        toast('打开本地网页失败', 'fa-exclamation-triangle');
    });
    return true;
}
