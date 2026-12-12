'use strict';
const S = {
    mode: 'whiteboard',
    pages: [{ bg: (function () {
                var t = localStorage.getItem('easinote_theme');
                return t === 'black' ? '#000000' : (t === 'white' ? '#FFFFFF' : '#0F261E');
            })(), elements: [] }],
    pageIdx: 0,
    tool: 'pen',
    penColor: '#ffffff',
    penThickness: 4,
    eraserSize: 64,
    /* 手势橡皮：笔模式下用较大接触面积（手掌/拇指侧面）擦除，抬手自动回到笔 */
    gestureEraser: localStorage.getItem('easinote_gesture_eraser') !== '0',
    gestureSens: (function () {
        var v = parseFloat(localStorage.getItem('easinote_gesture_sens'));
        if (isNaN(v))
            v = 50;
        return Math.max(0, Math.min(100, v));
    })(),
    contactBase: 0, /* 用户常规接触面积基线（自适应） */
    activePtrs: new Set(),
    thumbDirty: true,
    apiKey: localStorage.getItem('easinote_api_key') || '',
    lastSummary: 0,
    summarizing: false,
    abortAI: null,
    ppt: null,
    slideIdx: 0,
    touches: new Map(),
    history: [],
    hIndex: 0,
    selection: {
        object: null,
        mask: null,
        lassoPoints: [],
        isLassoing: false,
        dragMode: null,
        dragStart: { x: 0, y: 0 },
        startRect: null
    },
    cameraStream: null,
    camView: { x: 0, y: 0, s: 1 },
    cameraFrozen: false,
    cameraFreezeSrc: '',
    submenuTarget: null,
    narrow: false,
    clockTimer: null,
    prep: null,
    prepIdx: 0,
    prepSel: null,
    prepTool: 'select',
    prepShape: 'rect',
    prepTextColor: '#1b1b1b',
    prepFillColor: '#2DC360',
    prepFillOn: true,
    prepStrokeColor: '#1b1b1b',
    prepStrokeWidth: 2,
    prepFontSize: 28,
    prepBold: false,
    prepDrag: null,
    prepAnnotate: false,
    prepLastTap: null,
    doc: null,
    docIdx: 0,
    cursorStyle: (function () {
        return localStorage.getItem('easinote_cursor') === 'cross' ? 'cross' : 'dot';
    })(),
    present: null,
    theme: (function () {
        var t = localStorage.getItem('easinote_theme');
        return (t === 'black' || t === 'white') ? t : 'default';
    })(),
    docName: '',
    zoom: (function () {
        var v = parseFloat(localStorage.getItem('easinote_zoom'));
        if (isNaN(v) || v < 0.25 || v > 2)
            v = 1;
        return v;
    })()
};
const $ = (id) => document.getElementById(id);
const D = {
    app: $('app'), bg: $('bg-layer'), canvas: $('drawing-board'), cursor: $('eraser-cursor'),
    clock: $('clock'), pageInd: $('page-indicator'),
    toolbar: $('bottom-toolbar'), indicator: $('tool-indicator'), left: $('bottom-left'), right: $('bottom-right'),
    leftMenu: $('left-menu-panel'), submenu: $('submenu'), selBar: $('selection-bar'),
    toast: $('toast-container'), narrow: $('narrow-warning'),
    bigTime: $('big-time'), bigVal: $('big-time-val'), bigDate: $('big-time-date'),
    drawerOverlay: $('drawer-overlay'), drawer: $('drawer'), drawerBody: $('drawer-body'),
    modalRoot: $('modal-root'), fileImage: $('file-image'), filePpt: $('file-ppt'),
    fileAny: $('file-any'), filePrepImage: $('file-prep-image'),
    presentLayer: $('present-layer'), presentStage: $('present-stage'), presentInd: $('present-ind'),
    aiAura: $('ai-aura'),
    aiLoading: $('ai-loading')
};
const ctx = D.canvas.getContext('2d');
let DPR = window.devicePixelRatio || 1;
let CW = 0, CH = 0;
/* ===== 界面缩放 ===== */
function applyZoom() {
    var z = S.zoom;
    if (!z || isNaN(z) || z <= 0)
        z = 1;
    var html = document.documentElement;
    if (Math.abs(z - 1) < 0.001) {
        html.style.transform = '';
        html.style.transformOrigin = '';
        html.style.width = '';
        html.style.height = '';
    }
    else {
        html.style.transformOrigin = '0 0';
        html.style.transform = 'scale(' + z + ')';
        html.style.width = (100 / z) + '%';
        html.style.height = (100 / z) + '%';
    }
    /* 启动页是 fixed + 自己的等比缩放，html 缩放后它不会收到 resize，需要单独通知 */
    try {
        window.dispatchEvent(new Event('easinote-zoom'));
    }
    catch (e) { }
}
/* ===== 缩放确认：先应用，给 10 秒反悔时间，超时自动还原 ===== */
var zoomTimer = null, zoomPrev = 1;
function askZoomApply(prev) {
    var el = document.getElementById('zoom-confirm');
    if (!el) {
        return;
    }
    zoomPrev = (typeof prev === 'number' && prev > 0) ? prev : 1;
    el.classList.add('open');
    var secEl = el.querySelector('.zc-sec');
    var sec = 10;
    secEl.textContent = String(sec);
    if (zoomTimer)
        clearInterval(zoomTimer);
    zoomTimer = setInterval(function () {
        sec--;
        if (sec <= 0) {
            clearInterval(zoomTimer);
            zoomTimer = null;
            el.classList.remove('open');
            revertZoom();
            return;
        }
        secEl.textContent = String(sec);
    }, 1000);
    el.querySelector('#zc-ok').onclick = function () {
        if (zoomTimer) {
            clearInterval(zoomTimer);
            zoomTimer = null;
        }
        el.classList.remove('open');
    };
    el.querySelector('#zc-back').onclick = function () {
        if (zoomTimer) {
            clearInterval(zoomTimer);
            zoomTimer = null;
        }
        el.classList.remove('open');
        revertZoom();
    };
}
function revertZoom() {
    S.zoom = zoomPrev;
    try {
        localStorage.setItem('easinote_zoom', String(S.zoom));
    }
    catch (e) { }
    applyZoom();
    resizeCanvas();
    checkNarrow();
    setActiveToolUI();
    if (S.mode === 'prep')
        scaleStage();
    toast('已恢复原缩放', 'fa-rotate-left');
}
