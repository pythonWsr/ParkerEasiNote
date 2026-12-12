'use strict';
function updatePptUi(isPpt) {
    var exitBtn = $('btn-exit-file');
    var bib = $('tool-bib');
    if (bib)
        bib.style.display = (isPpt || S.mode === 'doc') ? 'flex' : 'none';
    if (isPpt) {
        document.body.classList.add('ppt-mode');
        if (exitBtn)
            exitBtn.style.display = 'flex';
    }
    else {
        document.body.classList.remove('ppt-mode');
        if (exitBtn)
            exitBtn.style.display = 'none';
    }
    requestAnimationFrame(function () { setActiveToolUI(); });
}
/* 视频展台：画面层自己的位移/缩放（不与墨迹同步） */
function applyCamView() {
    var v = S.camView || (S.camView = { x: 0, y: 0, s: 1 });
    var deg = S.camRot || 0;
    var tf = 'translate3d(' + v.x + 'px,' + v.y + 'px,0) scale(' + v.s + ')' +
        (deg ? ' rotate(' + deg + 'deg)' : '');
    var el = document.getElementById('vp-media');
    if (el)
        el.style.transform = tf;
    if (S.mode === 'camera') {
        D.canvas.style.transformOrigin = '50% 50%';
        D.canvas.style.transform = tf;
    }
    else if (D.canvas.style.transform) {
        D.canvas.style.transform = '';
        D.canvas.style.transformOrigin = '';
    }
}
function resetCamView() {
    S.camView = { x: 0, y: 0, s: 1 };
    applyCamView();
}
/* ===== 底栏对比度自适应 =====
   底栏是半透明白玻璃，压在白底幻灯片上几乎看不见按钮。
   实时采样底栏覆盖区域，白色占比超过 65% 就换成深色蒙层；回到白板自动恢复。 */
var barSampleCv = null, barCheckTimer = 0, barDarkOn = false;
function sampleBarWhiteness() {
    var r = D.toolbar.getBoundingClientRect();
    if (!r.width || !CW)
        return null;
    var kx = CW / (D.canvas.getBoundingClientRect().width || 1);
    var ky = CH / (D.canvas.getBoundingClientRect().height || 1);
    /* 取底栏本身覆盖的一条带 + 下方 28px：这才是“透过玻璃看到的东西” */
    var x = Math.max(0, Math.round(r.left * kx));
    var y = Math.max(0, Math.round((r.top - 12) * ky));
    var w = Math.min(CW - x, Math.round(r.width * kx));
    var h = Math.min(CH - y, Math.round((r.height + 32) * ky));
    if (w < 4 || h < 4)
        return null;
    if (!barSampleCv) {
        barSampleCv = document.createElement('canvas');
        barSampleCv.width = 24;
        barSampleCv.height = 10;
    }
    var sc = barSampleCv.getContext('2d');
    sc.clearRect(0, 0, 24, 10);
    var hx = String(getBg() || '#000').replace('#', '');
    if (hx.length === 3)
        hx = hx.split('').map(function (c) { return c + c; }).join('');
    var br = parseInt(hx.substr(0, 2), 16) || 0;
    var bgc2 = parseInt(hx.substr(2, 2), 16) || 0;
    var bb = parseInt(hx.substr(4, 2), 16) || 0;
    sc.fillStyle = 'rgb(' + br + ',' + bgc2 + ',' + bb + ')';
    sc.fillRect(0, 0, 24, 10);
    try {
        sc.drawImage(D.canvas, x, y, w, h, 0, 0, 24, 10);
    }
    catch (e) {
        return null;
    }
    var data;
    try {
        data = sc.getImageData(0, 0, 24, 10).data;
    }
    catch (e) {
        return null;
    }
    var white = 0, total = 24 * 10;
    for (var i = 0; i < data.length; i += 4) {
        if (data[i] > 232 && data[i + 1] > 232 && data[i + 2] > 232)
            white++;
    }
    return white / total;
}
function applyBarDark(on) {
    if (on === barDarkOn)
        return;
    barDarkOn = on;
    document.body.classList.toggle('bar-dark', on);
}
function checkBar() {
    /* 文件预览默认白底：直接按白底处理，省一次像素采样 */
    if (S.mode === 'ppt' || S.mode === 'doc') {
        var el = D.bg.querySelector('img, canvas, .ppt-slide, .doc-page');
        var isWhite = true;
        if (el) {
            var bgc = getComputedStyle(el).backgroundColor || '';
            var m = bgc.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (m)
                isWhite = (+m[1] > 232 && +m[2] > 232 && +m[3] > 232);
        }
        applyBarDark(isWhite);
        return;
    }
    if (S.mode === 'camera') {
        applyBarDark(false);
        return;
    }
    var ratio = sampleBarWhiteness();
    if (ratio === null)
        return;
    applyBarDark(ratio > 0.65);
}
function scheduleBarCheck() {
    if (barCheckTimer)
        return;
    barCheckTimer = setTimeout(function () { barCheckTimer = 0; checkBar(); }, 300);
}
function updateBg() {
    if (webDocSession && !(S.mode === 'doc' && S.doc && S.doc.kind === 'web'))
        dropWebDoc();
    if (S.mode === 'doc' && S.doc && S.doc.kind === 'web' && D.bg.querySelector('.doc-stage')) {
        scaleStage();
        syncDocZoomBar();
        redraw();
        return;
    }
    D.bg.innerHTML = '';
    if (S.mode === 'ppt' || S.mode === 'doc' || S.mode === 'prep') {
        D.toolbar.classList.add('dark-glass');
        D.right.classList.add('dark-glass');
        D.left.querySelectorAll('.left-fab').forEach(function (el) { el.classList.add('dark-glass'); });
        var pb = document.getElementById('prep-toolbar');
        if (pb)
            pb.classList.add('dark-glass');
    }
    else {
        D.toolbar.classList.remove('dark-glass');
        D.right.classList.remove('dark-glass');
        D.left.querySelectorAll('.left-fab').forEach(function (el) { el.classList.remove('dark-glass'); });
    }
    if (S.mode === 'ppt') {
        buildPptSlide();
    }
    else if (S.mode === 'prep') {
        buildPrepStage();
    }
    else if (S.mode === 'doc') {
        buildDocStage();
    }
    else if (S.mode === 'whiteboard') {
        D.bg.style.background = S.pages[S.pageIdx].bg;
    }
    else if (S.mode === 'camera') {
        D.bg.style.background = '#000';
        /* 视频画面独立一层，可缩放/平移；笔迹在另一张 canvas 上，不跟着动 */
        var wrap = document.createElement('div');
        wrap.className = 'vp-media';
        wrap.id = 'vp-media';
        if (S.cameraFrozen && S.cameraFreezeSrc) {
            var fi = document.createElement('img');
            fi.className = 'freeze-frame';
            fi.src = S.cameraFreezeSrc;
            wrap.appendChild(fi);
        }
        else if (S.cameraStream) {
            var v = document.createElement('video');
            v.srcObject = S.cameraStream;
            v.autoplay = true;
            v.playsInline = true;
            v.muted = true;
            wrap.appendChild(v);
            v.onloadedmetadata = function () { try {
                v.play();
            }
            catch (e) { } };
        }
        D.bg.appendChild(wrap);
        applyCamView();
    }
    document.body.classList.toggle('camera-mode', S.mode === 'camera');
    if (S.mode !== 'camera')
        applyCamView();
    syncDocZoomBar();
    var fz = $('btn-freeze');
    if (fz)
        fz.classList.toggle('on', !!S.cameraFrozen && S.mode === 'camera');
    scheduleBarCheck();
    redraw();
}
