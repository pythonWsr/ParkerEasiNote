'use strict';
function setTheme(t) {
    if (t !== 'black' && t !== 'white')
        t = 'default';
    S.theme = t;
    try {
        localStorage.setItem('easinote_theme', t);
    }
    catch (e) { }
    var bg = themeBg();
    (S.pages || []).forEach(function (p) { p.bg = bg; });
    document.body.classList.toggle('theme-light', t === 'white');
    /* 白底上白笔看不见，黑底上黑笔看不见：只在“撞色”时自动换，别覆盖用户手选的颜色 */
    if (t === 'white' && S.penColor === '#ffffff')
        S.penColor = '#1b1b1b';
    else if (t !== 'white' && S.penColor === '#1b1b1b')
        S.penColor = '#ffffff';
    if (S.mode === 'whiteboard' || S.mode === 'camera') {
        updateBg();
        redraw();
    }
    updatePageThumbnails();
}
/* 文档是白底：进入时把白笔换成深色，退出时还原，避免批注写了看不见 */
function applyDocInkColor(on) {
    if (on) {
        if (S.penColor === '#ffffff') {
            S.penColor = '#1b1b1b';
            S._docInk = true;
        }
    }
    else if (S._docInk) {
        S.penColor = '#ffffff';
        S._docInk = false;
    }
}
/* ===== 新建 / 载入板书 ===== */
function resetBoardState(bg) {
    S.mode = 'whiteboard';
    S.pages = [{ bg: bg || themeBg(), elements: [] }];
    S.pageIdx = 0;
    S.history = [];
    S.hIndex = 0;
    clearHistStacks();
    S.selection.object = null;
    S.selection.mask = null;
    S.selection.dragMode = null;
    S.selection.lassoPoints = [];
    D.selBar.classList.remove('open');
    document.body.classList.remove('ppt-mode');
    updatePptUi(false);
}
function newBoard() {
    resetBoardState();
    S.docName = '';
    closeSubmenu();
    clearSelectionAndSwitch('pen');
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
    if (window.EN10Archive)
        EN10Archive.touch();
}
function loadBoard(pages, name) {
    resetBoardState();
    if (pages && pages.length) {
        S.pages = pages;
        /* 老存档可能没有 bg 字段，用当前主题补齐 */
        S.pages.forEach(function (p) { if (!p.bg)
            p.bg = themeBg(); p.elements = p.elements || []; });
    }
    S.docName = name || '';
    S.pageIdx = 0;
    clearSelectionAndSwitch('pen');
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
}
function openAnyFile(f) {
    if (!f)
        return;
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    if ((ext === 'html' || ext === 'htm') && htmlOpenEnabled() && openHtmlFlow())
        return;
    /* 先按“真的能打开”的白名单过滤，避免选到冷门格式后一路静默失败 */
    var known = /^(pptx|docx|pdf|zip|pnbx|course|ppt|doc|txt|md|png|jpg|jpeg|gif|webp|bmp|svg)$/i;
    var isImage = /^image\//i.test(f.type || '');
    if (!known.test(ext) && !isImage) {
        openModal({
            title: '暂不支持这种文件',
            content: '<div style="font-size:13px;line-height:1.8;color:#444;text-align:left">' +
                '“' + (f.name || '所选文件') + '” 无法在白板里打开。<br>' +
                '<b>支持：</b>PPT（.pptx）、Word（.docx）、PDF、图片（png / jpg / gif / webp / bmp / svg）、' +
                '文本（.txt / .md）以及白板课件（.pnbx / .zip）。</div>',
            actions: [{ id: 'close', label: '知道了', type: 'confirm' }]
        });
        return;
    }
    if (ext === 'pptx')
        return importPptx(f);
    if (ext === 'docx')
        return importDocx(f);
    if (ext === 'pdf')
        return importPDF(f);
    if (ext === 'zip' || ext === 'course' || ext === 'pnbx')
        return importCourseware(f);
    if (ext === 'ppt' || ext === 'doc') {
        toast('不支持旧版 .' + ext + ' 格式，请先另存为 .' + ext + 'x', 'fa-exclamation-triangle');
        return;
    }
    if (ext === 'txt' || ext === 'md') {
        var fr = new FileReader();
        fr.onload = function (ev) {
            openModal({ title: f.name, content: '<div style="text-align:left;max-height:65vh;overflow:auto;">' + renderMarkdown(String(ev.target.result || '')) + '</div>', actions: [{ id: 'close', label: '关闭', type: 'confirm' }] });
        };
        fr.readAsText(f, 'UTF-8');
        return;
    }
    if (/^image\//.test(f.type) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f.name))
        return insertImageFile(f);
    toast('无法识别的文件类型：' + (ext || f.type || '未知'), 'fa-exclamation-triangle');
}
