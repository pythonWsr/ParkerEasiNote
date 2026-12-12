'use strict';
function enterPrep() {
    if (S.mode === 'prep') {
        exitPrep();
        return;
    }
    if (S.mode === 'present')
        exitPresent();
    if (S.mode === 'ppt' || S.mode === 'doc')
        exitFileMode(true);
    if (!S.prep)
        S.prep = newPrepDoc(CW, CH);
    S.mode = 'prep';
    S.prepIdx = Math.min(S.prepIdx || 0, S.prep.pages.length - 1);
    S.prepSel = null;
    S.prepTool = 'select';
    S.prepAnnotate = false;
    document.body.classList.remove('prep-annotate');
    document.body.classList.add('prep-mode');
    document.body.classList.remove('ppt-mode', 'doc-mode');
    document.body.classList.remove('prep-placing');
    $('menu-exit-ppt').classList.add('hidden');
    $('menu-prep-label').textContent = '退出备课';
    buildPrepToolbar();
    updateBg();
    updatePageInd();
    setPrepTool('select');
    updatePageThumbnails();
    toast('已进入备课模式', 'fa-archive');
}
function exitPrep() {
    if (S.mode !== 'prep')
        return;
    S.prepSel = null;
    S.prepDrag = null;
    S.prepAnnotate = false;
    document.body.classList.remove('prep-annotate');
    S.mode = 'whiteboard';
    S.tool = 'pen';
    document.body.classList.remove('prep-mode', 'prep-placing');
    var p = document.getElementById('prep-props');
    if (p)
        p.classList.remove('open');
    $('menu-prep-label').textContent = '返回备课';
    closeSubmenu();
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
    setActiveToolUI();
    toast('已返回白板', 'fa-check');
}
function exitPrepSilent() {
    S.prepSel = null;
    S.prepDrag = null;
    document.body.classList.remove('prep-mode', 'prep-placing', 'prep-annotate');
    var p = document.getElementById('prep-props');
    if (p)
        p.classList.remove('open');
    var lbl = $('menu-prep-label');
    if (lbl)
        lbl.textContent = '返回备课';
}
function exitFileMode(silent) {
    if (S.cameraStream)
        stopCamera();
    S.mode = 'whiteboard';
    S.ppt = null;
    S.doc = null;
    applyDocInkColor(false);
    document.body.classList.remove('ppt-mode', 'doc-mode');
    $('menu-exit-ppt').classList.add('hidden');
    updatePptUi(false);
    if (!silent) {
        updateBg();
        redraw();
        updatePageInd();
        updatePageThumbnails();
        toast('已返回白板', 'fa-check');
    }
}
function exitPPT() { exitFileMode(false); }
