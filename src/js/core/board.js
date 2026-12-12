'use strict';
function resizeCanvas() {
    const r = D.app.getBoundingClientRect();
    const z = S.zoom || 1;
    var dpr = window.devicePixelRatio || 1;
    var visW = Math.max(1, r.width), visH = Math.max(1, r.height);
    /* 超大画布会被 GPU 降采样，反而更糊；这里限制总像素并保底 2x */
    var maxPixels = 5.4e6;
    if (visW * visH * dpr * dpr > maxPixels) {
        dpr = Math.max(2, Math.min(dpr, Math.sqrt(maxPixels / (visW * visH))));
    }
    DPR = dpr;
    /* rect 是缩放后的视觉尺寸，除以 z 得到逻辑尺寸 */
    CW = visW / z;
    CH = visH / z;
    var pw = Math.max(1, Math.round(CW * z * DPR));
    var ph = Math.max(1, Math.round(CH * z * DPR));
    D.canvas.style.width = CW + 'px';
    D.canvas.style.height = CH + 'px';
    if (D.canvas.width !== pw || D.canvas.height !== ph) {
        D.canvas.width = pw;
        D.canvas.height = ph;
    }
    syncBaseTransform();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    redraw();
    scaleStage();
}
/* 用真实像素尺寸反推变换，使 1 逻辑单位严格落在整数设备像素上，避免半像素发虚 */
function syncBaseTransform(k) {
    if (k === undefined)
        k = D.canvas.width / Math.max(1, CW);
    ctx.setTransform(k || 1, 0, 0, k || 1, 0, 0);
    return k;
}
function getElements() {
    if (S.mode === 'ppt' && S.ppt && S.ppt.slides[S.slideIdx])
        return S.ppt.slides[S.slideIdx].elements;
    if (S.mode === 'prep') {
        var pg = S.prep && S.prep.pages[S.prepIdx];
        if (!pg)
            return null;
        if (!pg.ink)
            pg.ink = [];
        return pg.ink;
    }
    if (S.mode === 'doc') {
        var dp = S.doc && S.doc.pages && S.doc.pages[S.docIdx];
        if (!dp)
            return null;
        if (!dp.ink)
            dp.ink = [];
        return dp.ink;
    }
    if (S.mode === 'present')
        return null;
    return (S.pages[S.pageIdx] || { elements: [] }).elements;
}
function setElements(arr) {
    if (S.mode === 'ppt' && S.ppt && S.ppt.slides[S.slideIdx])
        S.ppt.slides[S.slideIdx].elements = arr;
    else if (S.mode === 'prep' && S.prep && S.prep.pages[S.prepIdx])
        S.prep.pages[S.prepIdx].ink = arr;
    else if (S.mode === 'doc' && S.doc && S.doc.pages[S.docIdx])
        S.doc.pages[S.docIdx].ink = arr;
    else if (S.mode === 'whiteboard' || S.mode === 'camera')
        S.pages[S.pageIdx].elements = arr;
}
var THEME_BG = { 'default': '#0F261E', black: '#000000', white: '#FFFFFF' };
function themeBg() { return THEME_BG[S.theme] || THEME_BG['default']; }
function getBg() {
    if (S.mode === 'ppt' || S.mode === 'prep' || S.mode === 'doc' || S.mode === 'present')
        return '#ffffff';
    if (S.mode === 'camera')
        return '#000000';
    return S.pages[S.pageIdx].bg;
}
/* ===== 静态层缓存：落笔时只重绘当前这一笔，避免整页重绘卡顿 ===== */
var cacheCanvas = document.createElement('canvas');
var cacheCtx = cacheCanvas.getContext('2d');
/* 笔迹独立一层：橡皮的 destination-out 只在这一层挖洞，
   图片 / 图形 / 文档插图永远不会被擦掉（需求 16、22） */
var inkCanvas = document.createElement('canvas');
var inkCtx = inkCanvas.getContext('2d');
var cacheValid = false;
function invalidateInk() { cacheValid = false; }
/* 图片统一圆角：半径跟随尺寸，小图不会被切掉太多 */
function imageRadiusOf(w, h) {
    var m = Math.min(Math.abs(w || 0), Math.abs(h || 0));
    if (!m)
        return 0;
    return Math.max(0, Math.min(18, m * 0.08));
}
function roundedRectPath(c, x, y, w, h, r) {
    if (r <= 0) {
        c.rect(x, y, w, h);
        return;
    }
    if (c.roundRect) {
        c.roundRect(x, y, w, h, r);
        return;
    }
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
}
function drawRoundedImage(c, img, x, y, w, h) {
    var r = imageRadiusOf(w, h);
    if (r <= 0) {
        c.drawImage(img, x, y, w, h);
        return;
    }
    c.save();
    c.beginPath();
    roundedRectPath(c, x, y, w, h, r);
    c.closePath();
    c.clip();
    c.drawImage(img, x, y, w, h);
    c.restore();
}
function paintOne(c, el) {
    if (!el)
        return;
    if (el.type === 'eraser') {
        drawEraserStroke(c, el);
    }
    else if (el.type === 'pen') {
        drawInkStroke(c, el);
    }
    else if (el.type === 'image' && el.img && el.img.complete && el.img.naturalWidth) {
        drawRoundedImage(c, el.img, el.x, el.y, el.w, el.h);
    }
    else if (el.type === 'shape') {
        drawShapeEl(c, el);
    }
    else if (el.type === 'solid') {
        drawSolidEl(c, el, false);
    }
    else if (el.type === 'mask') {
        if (!el.points || el.points.length < 3)
            return;
        c.beginPath();
        c.moveTo(el.points[0].x, el.points[0].y);
        for (var j = 1; j < el.points.length; j++)
            c.lineTo(el.points[j].x, el.points[j].y);
        c.closePath();
        /* 由调用方设置 destination-out，这里的颜色不参与混色，只需不透明 */
        c.fillStyle = '#000';
        c.fill();
    }
}
/* 批注笔迹统一存“页面坐标”，这样换设备/换分辨率打开都不会错位 */
function prepStageScale() {
    var st = document.getElementById('prep-stage');
    if (!st)
        return null;
    var r = st.getBoundingClientRect();
    if (!r.width)
        return null;
    return { r: r, sc: r.width / Math.max(1, S.prep ? S.prep.w : 1) };
}
function docStageScale() {
    if (S.mode !== 'doc' || !S.doc)
        return null;
    var st = D.bg && D.bg.querySelector ? D.bg.querySelector('.doc-stage') : null;
    if (!st)
        return null;
    var r = st.getBoundingClientRect();
    if (!r.width)
        return null;
    return { r: r, sc: r.width / Math.max(1, S.doc.w) };
}
function docView() {
    if (!S.doc)
        return null;
    if (!S.doc.view)
        S.doc.view = { s: 1, x: 0, y: 0 };
    return S.doc.view;
}
function docZoomAt(px, py, k) {
    var v = docView();
    if (!v)
        return;
    var s0 = v.s || 1;
    var s1 = Math.max(0.3, Math.min(6, s0 * k));
    if (Math.abs(s1 - s0) < 1e-4)
        return;
    var r = D.canvas.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var rx = px - cx, ry = py - cy;
    v.x = rx + ((v.x || 0) - rx) * (s1 / s0);
    v.y = ry + ((v.y || 0) - ry) * (s1 / s0);
    v.s = s1;
    scaleStage();
    redraw();
}
function ensureDocZoomBar() {
    if (document.getElementById('doc-zoom'))
        return;
    var bar = document.createElement('div');
    bar.id = 'doc-zoom';
    bar.className = 'doc-zoom';
    bar.innerHTML = '<button type="button" data-z="out" title="缩小">−</button>' +
        '<button type="button" data-z="reset" id="doc-zoom-val" title="恢复适应窗口">100%</button>' +
        '<button type="button" data-z="in" title="放大">+</button>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-z]');
        if (!b || S.mode !== 'doc' || !S.doc)
            return;
        e.stopPropagation();
        var a = b.getAttribute('data-z');
        if (a === 'reset') {
            S.doc.view = { s: 1, x: 0, y: 0 };
            scaleStage();
            redraw();
            return;
        }
        docZoomAt(window.innerWidth / 2, window.innerHeight / 2, a === 'in' ? 1.2 : 1 / 1.2);
    });
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
}
function syncDocZoomBar() {
    ensureDocZoomBar();
    var bar = document.getElementById('doc-zoom');
    if (!bar)
        return;
    bar.style.display = (S.mode === 'doc' && S.doc) ? 'flex' : 'none';
    var zv = document.getElementById('doc-zoom-val');
    if (zv)
        zv.textContent = Math.round(((S.doc && S.doc.view) ? (S.doc.view.s || 1) : 1) * 100) + '%';
}
function inkCoord(t) {
    if (S.mode === 'prep') {
        var info = prepStageScale();
        if (info) {
            return { x: (t.clientX - info.r.left) / info.sc, y: (t.clientY - info.r.top) / info.sc };
        }
    }
    return coords(t);
}
function inkTransform(c) {
    var base = (D.canvas.width / Math.max(1, CW));
    var baseY = (D.canvas.height / Math.max(1, CH));
    if (S.mode === 'prep') {
        var info = prepStageScale();
        if (info) {
            c.setTransform(base * info.sc, 0, 0, baseY * info.sc, base * info.r.left, baseY * info.r.top);
            return;
        }
    }
    if (S.mode === 'doc') {
        var ds = docStageScale();
        if (ds) {
            c.setTransform(base * ds.sc, 0, 0, baseY * ds.sc, base * ds.r.left, baseY * ds.r.top);
            return;
        }
    }
    c.setTransform(base, 0, 0, baseY, 0, 0);
}
/* 画布设备像素 / 逻辑像素的真实倍率（含界面缩放与 DPR 取整）。
   选区截图、遮罩都必须用它：只乘 DPR 的话，界面缩放不是 100% 时整块选区会错位。 */
function inkScale() {
    return {
        x: D.canvas.width / Math.max(1, CW),
        y: D.canvas.height / Math.max(1, CH)
    };
}
