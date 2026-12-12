'use strict';
function snapElements() {
    var arr = getElements();
    if (!arr)
        return null;
    var out = [];
    for (var i = 0; i < arr.length; i++) {
        var e = arr[i];
        if (!e)
            continue;
        if (e.type === 'image') {
            out.push({ type: 'image', src: e.src || (e.img ? e.img.src : ''), x: e.x, y: e.y, w: e.w, h: e.h });
        }
        else if (e.type === 'pen' || e.type === 'eraser') {
            out.push({ type: e.type, color: e.color, thickness: e.thickness,
                points: (e.points || []).map(function (pt) { return { x: pt.x, y: pt.y, pressure: pt.pressure }; }) });
        }
        else if (e.type === 'shape') {
            out.push({ type: 'shape', shapeType: e.shapeType, color: e.color, thickness: e.thickness,
                startX: e.startX, startY: e.startY, endX: e.endX, endY: e.endY });
        }
        else {
            try {
                out.push(JSON.parse(JSON.stringify(e)));
            }
            catch (err) { }
        }
    }
    return out;
}
function makeSnap() {
    return { mode: S.mode, page: S.pageIdx, slide: S.slideIdx, prep: S.prepIdx, doc: S.docIdx, data: snapElements() };
}
function resetHistory() {
    S.history = [];
    S.hIndex = 0;
    var snap = makeSnap();
    if (snap.data)
        S.history = [snap];
}
/* 每页（每张幻灯片）各自一份撤销栈，切页回来还能继续撤销自己页面的内容 */
var histStacks = {};
function histKeyNow() {
    var i = S.pageIdx;
    if (S.mode === 'prep')
        i = S.prepIdx;
    else if (S.mode === 'ppt')
        i = S.slideIdx;
    else if (S.mode === 'doc')
        i = S.docIdx;
    return S.mode + ':' + i;
}
function switchHistStack() {
    var k = histKeyNow();
    if (S._histKey === k)
        return;
    if (S._histKey)
        histStacks[S._histKey] = { list: S.history, idx: S.hIndex };
    var saved = histStacks[k];
    S._histKey = k;
    if (saved) {
        S.history = saved.list;
        S.hIndex = saved.idx;
    }
    else {
        S.history = [];
        S.hIndex = 0;
        resetHistory();
    }
}
function clearHistStacks() {
    histStacks = {};
    S._histKey = null;
}
function pushHistory() {
    var snap = makeSnap();
    /* 任何一次可撤销的操作都视为“内容变了”，交给存档模块节流落盘 */
    if (window.EN10Archive)
        EN10Archive.touch();
    if (!snap.data)
        return;
    if (S.hIndex < S.history.length - 1)
        S.history = S.history.slice(0, S.hIndex + 1);
    S.history.push(snap);
    S.hIndex = S.history.length - 1;
    if (S.history.length > 60) {
        S.history.shift();
        S.hIndex--;
    }
}
function restoreSnap(h) {
    var data = (h.data || []).map(function (e) {
        if (e.type === 'image' && e.src) {
            var img = new Image();
            img.src = e.src;
            return Object.assign({}, e, { img: img });
        }
        return e;
    });
    if (h.mode === 'ppt' && S.ppt) {
        S.slideIdx = h.slide || 0;
        if (S.ppt.slides[S.slideIdx])
            S.ppt.slides[S.slideIdx].elements = data;
        renderPPT();
    }
    else if (h.mode === 'prep' && S.prep) {
        S.prepIdx = h.prep || 0;
        var pg0 = S.prep.pages[S.prepIdx];
        if (pg0)
            pg0.ink = data;
        redraw();
        updatePageInd();
        updatePageThumbnails();
    }
    else if (h.mode === 'doc' && S.doc) {
        S.docIdx = h.doc || 0;
        var dpg = S.doc.pages[S.docIdx];
        if (dpg)
            dpg.ink = data;
        updateBg();
        redraw();
        updatePageInd();
        updatePageThumbnails();
    }
    else {
        S.pageIdx = h.page || 0;
        if (!S.pages[S.pageIdx])
            S.pages[S.pageIdx] = { bg: '#0F261E', elements: [] };
        S.pages[S.pageIdx].elements = data;
        updateBg();
        redraw();
        updatePageInd();
    }
    invalidateInk();
    updatePageThumbnails();
}
function undo() {
    switchHistStack();
    if (!S.history || !S.history.length || S.hIndex <= 0) {
        toast('没有可撤销的操作', 'fa-undo');
        return;
    }
    var prev = S.history[S.hIndex - 1];
    if (!prev || prev.mode !== S.mode) {
        clearHistStacks();
        resetHistory();
        toast('撤销记录已按当前页面重建', 'fa-rotate-left');
        return;
    }
    S.hIndex--;
    restoreSnap(S.history[S.hIndex]);
    if (S._histKey && histStacks[S._histKey])
        histStacks[S._histKey].idx = S.hIndex;
}
var submenuTimer = null;
