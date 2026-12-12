'use strict';
window.EN10 = {
    S: S, D: D, ctx: ctx, CW: CW, CH: CH,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    redraw: redraw,
    updateBg: updateBg,
    pushHistory: pushHistory,
    resetHistory: resetHistory,
    invalidateInk: invalidateInk,
    getElements: getElements,
    setElements: setElements,
    inkScale: inkScale,
    coords: coords,
    escapeHtml: escapeHtml,
    renderMarkdown: renderMarkdown,
    insertImage: insertImageEl,
    updateImage: updateImageEl,
    /* 新增白板页（视频展台拍照后落到新页用）；PPT / 文档模式没有页的概念，返回 -1 */
    addPage: function (bg) {
        if (S.mode === 'ppt' || S.mode === 'doc') {
            toast('当前模式无法加页', 'fa-exclamation-triangle');
            return -1;
        }
        if (S.mode === 'prep') {
            S.prep.pages.splice(S.prepIdx + 1, 0, { bg: '#ffffff', elements: [], ink: [], name: '第' + (S.prep.pages.length + 1) + '页' });
            S.prepIdx++;
            S.prepSel = null;
            renderPrep();
            return S.prepIdx;
        }
        S.pages.push({ bg: bg || '#0F261E', elements: [] });
        S.pageIdx = S.pages.length - 1;
        S.selection.object = null;
        updateBg();
        redraw();
        updatePageInd();
        updatePageThumbnails();
        return S.pageIdx;
    },
    aiChat: aiChatRequest,
    aiCfg: aiCfg,
    aiEndpoint: aiEndpoint,
    applyCamView: applyCamView,
    resetCamView: resetCamView,
    stopCamera: stopCamera,
    /* 丢弃还没抬手的笔迹：视频展台落下第二根手指、判定为双指缩放时调用，
       避免第一根手指已经起的那个小点在拍照时被一起收进画面 */
    cancelInk: abortTouches,
    currentBg: function () { return getBg(); },
    openImage: function () { D.fileImage.value = ''; D.fileImage.click(); },
    newBoard: newBoard,
    loadBoard: loadBoard,
    openFileDialog: openFileDialog,
    openSettings: showSettings,
    shapePicker: shapePicker,
    setTheme: setTheme,
    deleteSelection: deleteSelection,
    openWeb: function () { openWebExtModal(); },
    openLocalHtml: function () {
        if (!openHtmlFlow()) {
            toast(htmlOpenEnabled() ? '当前环境不支持打开本地网页' : '已在设置中禁止打开本地网页', 'fa-exclamation-triangle');
        }
    },
    openEmbed: function (url, title) { openEmbedModal(url, title); },
    startShape: function (t) { startShapeDraw(t); },
    shapes: SHAPE_LIB.map(function (s) { return s.k; }),
    openAIChat: openAIChat,
    askImage: askImage,
    setActiveTool: function (t) { clearSelectionAndSwitch(t); },
    closeSubmenu: closeSubmenu,
    cameraMode: function () { return S.mode === 'camera'; },
    setApiKey: function (k) {
        S.apiKey = k || '';
        try {
            if (k)
                localStorage.setItem('easinote_api_key', k);
            else
                localStorage.removeItem('easinote_api_key');
        }
        catch (e) { }
    },
    saveSnapshot: function () {
        var tmp = document.createElement('canvas');
        tmp.width = D.canvas.width;
        tmp.height = D.canvas.height;
        var tc = tmp.getContext('2d');
        tc.fillStyle = getBg();
        tc.fillRect(0, 0, tmp.width, tmp.height);
        tc.drawImage(D.canvas, 0, 0);
        return tmp;
    }
};
function init() {
    applyZoom();
    resizeCanvas();
    updateBg();
    updatePageInd();
    resetHistory();
    /* 调试入口（不影响功能） */
    window.__EASI = { S: S, D: D, undo: undo, pushHistory: pushHistory, resetHistory: resetHistory, redraw: redraw,
        applyZoom: applyZoom, resizeCanvas: resizeCanvas, invalidateInk: invalidateInk,
        inkScale: inkScale, getElements: getElements, startAI: startAI, openAIChat: openAIChat };
    setActiveToolUI();
    /* 窄屏提示里的白底小按钮：直接打开设置，滑到「界面缩放」 */
    var nzBtn = document.getElementById('narrow-zoom');
    if (nzBtn)
        nzBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            D.narrow.style.display = 'none';
            showSettings();
        });
    checkNarrow();
    /* 自绘笔光标：小圆点，提笔/行笔形态不变，避免数位笔书写时闪烁 */
    (function initPenCursor() {
        var pc = document.getElementById('pen-cursor');
        if (!pc)
            return;
        function hide() { pc.style.display = 'none'; }
        D.canvas.addEventListener('pointermove', function (e) {
            if (S.cursorStyle === 'cross' || e.pointerType === 'touch' || S.tool === 'eraser' || S.tool === 'select') {
                hide();
                return;
            }
            pc.style.display = 'block';
            pc.style.left = e.clientX + 'px';
            pc.style.top = e.clientY + 'px';
            pc.style.borderColor = S.penColor;
        }, { passive: true });
        D.canvas.addEventListener('pointerenter', function (e) {
            if (S.cursorStyle === 'cross' || e.pointerType === 'touch')
                return;
            if (S.tool === 'eraser' || S.tool === 'select')
                return;
            pc.style.display = 'block';
        });
        D.canvas.addEventListener('pointerleave', hide);
        window.addEventListener('pointerup', function (e) {
            if (e && e.pointerType === 'touch')
                hide();
        });
        window.addEventListener('blur', hide);
    })();
    tick();
    S.clockTimer = setInterval(tick, 1000);
    // Pointer Events 统一鼠标、触控笔和触屏输入，并利用浏览器合并采样点提升笔迹细腻度
    function pointerEnd(e) {
        if (!e || e.__easiEnded)
            return;
        e.__easiEnded = true;
        /* 先收笔再释放捕获：释放可能触发 lostpointercapture，那时已没有待收的记录 */
        if (S.tool === 'shape')
            shapeUp();
        else
            onUp(e);
        if (S.activePtrs)
            S.activePtrs.delete(e.pointerId);
        try {
            D.canvas.releasePointerCapture(e.pointerId);
        }
        catch (err) { }
    }
    /* 文档（PDF / Word）视图：滚轮缩放、中键拖动、双指捏合 */
    D.canvas.addEventListener('wheel', function (e) {
        if (S.mode !== 'doc' || !S.doc)
            return;
        e.preventDefault();
        docZoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1 / 1.12 : 1.12);
    }, { passive: false });
    D.canvas.addEventListener('contextmenu', function (e) {
        if (S.mode === 'doc' && S.doc)
            e.preventDefault();
    });
    var docPan = null;
    D.canvas.addEventListener('pointerdown', function (e) {
        if (S.mode !== 'doc' || !S.doc)
            return;
        if (e.button !== 1 && e.button !== 2)
            return;
        e.preventDefault();
        var dv0 = docView();
        docPan = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: (dv0 && dv0.x) || 0, vy: (dv0 && dv0.y) || 0 };
        try {
            D.canvas.setPointerCapture(e.pointerId);
        }
        catch (err) { }
    });
    D.canvas.addEventListener('pointermove', function (e) {
        if (!docPan || e.pointerId !== docPan.id)
            return;
        var dv1 = docView();
        if (!dv1)
            return;
        dv1.x = docPan.vx + (e.clientX - docPan.x);
        dv1.y = docPan.vy + (e.clientY - docPan.y);
        scaleStage();
        redraw();
    });
    D.canvas.addEventListener('pointerup', function (e) {
        if (!docPan || e.pointerId !== docPan.id)
            return;
        docPan = null;
        try {
            D.canvas.releasePointerCapture(e.pointerId);
        }
        catch (err) { }
    });
    var docPinch = null;
    window.addEventListener('touchstart', function (e) {
        if (S.mode !== 'doc' || !S.doc || e.touches.length !== 2)
            return;
        var a = e.touches[0], b = e.touches[1];
        var dv2 = docView();
        docPinch = {
            d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
            mx: (a.clientX + b.clientX) / 2,
            my: (a.clientY + b.clientY) / 2,
            s: (dv2 && dv2.s) || 1,
            vx: (dv2 && dv2.x) || 0,
            vy: (dv2 && dv2.y) || 0
        };
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
        if (!docPinch || S.mode !== 'doc' || !S.doc)
            return;
        if (e.touches.length !== 2) {
            docPinch = null;
            return;
        }
        e.preventDefault();
        var a = e.touches[0], b = e.touches[1];
        var dv3 = docView();
        if (!dv3)
            return;
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
        dv3.s = Math.max(0.3, Math.min(6, docPinch.s * (d / docPinch.d)));
        dv3.x = docPinch.vx + ((a.clientX + b.clientX) / 2 - docPinch.mx);
        dv3.y = docPinch.vy + ((a.clientY + b.clientY) / 2 - docPinch.my);
        scaleStage();
        redraw();
    }, { passive: false });
    window.addEventListener('touchend', function (e) {
        if (!e.touches || e.touches.length < 2)
            docPinch = null;
    }, { passive: true });
    D.canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0)
            return;
        e.preventDefault();
        if (S.activePtrs)
            S.activePtrs.add(e.pointerId);
        /* 同一个 pointerId 上次没收到 up：先丢掉残影再重开，避免新笔迹接在旧记录上 */
        if (S.touches.has(e.pointerId))
            S.touches.delete(e.pointerId);
        try {
            D.canvas.setPointerCapture(e.pointerId);
        }
        catch (err) { }
        if (S.tool === 'shape')
            shapeDown(e);
        else
            onDown(e);
    });
    D.canvas.addEventListener('pointermove', function (e) {
        /* 鼠标/触控笔已经离开但 up 事件丢了（个别 WebView）：这里补收笔，避免一笔永远糊在画布上。
           触摸不在这里判断：个别内核在触摸移动时把 buttons 报成 0，误判会把正常笔迹截断。 */
        if (S.touches.has(e.pointerId) && e.buttons === 0 && (e.pointerType === 'mouse' || e.pointerType === 'pen')) {
            pointerEnd(e);
            return;
        }
        if (S.tool === 'shape')
            shapeMove(e);
        else
            onMove(e);
    });
    D.canvas.addEventListener('pointerup', pointerEnd);
    D.canvas.addEventListener('pointercancel', pointerEnd);
    D.canvas.addEventListener('lostpointercapture', pointerEnd);
    /* 捕获失效或指针在画布外抬起时的兜底（capture 阶段只会触发一次） */
    window.addEventListener('pointerup', function (e) {
        if (e.target !== D.canvas && S.touches.has(e.pointerId)) {
            onUp({ identifier: e.pointerId, clientX: e.clientX, clientY: e.clientY, pressure: e.pressure });
            if (S.activePtrs)
                S.activePtrs.delete(e.pointerId);
        }
    }, true);
    window.addEventListener('pointercancel', function (e) {
        if (e.target !== D.canvas && S.touches.has(e.pointerId)) {
            onUp({ identifier: e.pointerId, clientX: e.clientX, clientY: e.clientY, pressure: e.pressure });
            if (S.activePtrs)
                S.activePtrs.delete(e.pointerId);
        }
    }, true);
    /* 只投递 touch 事件的老内核：所有手指都离开时清空在写的笔迹 */
    window.addEventListener('touchend', function (e) {
        if (e.touches && e.touches.length === 0 && S.touches.size)
            setTimeout(flushTouches, 60);
    }, { passive: true });
    window.addEventListener('touchcancel', function () {
        if (S.touches.size)
            flushTouches();
    }, { passive: true });
    window.addEventListener('blur', abortTouches);
    document.addEventListener('visibilitychange', function () { if (document.hidden)
        abortTouches(); });
    /* 看门狗：6 秒没有采样更新说明 up 事件彻底丢了，收笔止损 */
    setInterval(function () {
        if (!S.touches.size)
            return;
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        var stale = [];
        S.touches.forEach(function (rec, id) { if (rec && (now - (rec.lastT || 0)) > 6000)
            stale.push(id); });
        if (!stale.length)
            return;
        var committed = false;
        stale.forEach(function (id) {
            var rec = S.touches.get(id);
            if (rec && commitTouchRec(rec, null))
                committed = true;
            S.touches.delete(id);
            if (S.activePtrs)
                S.activePtrs.delete(id);
        });
        if (committed) {
            invalidateInk();
            pushHistory();
        }
        D.cursor.style.display = 'none';
        redraw();
    }, 1000);
    window.addEventListener('resize', function () {
        resizeCanvas();
        checkNarrow();
        setActiveToolUI();
        positionIndicator();
        if (S.present)
            renderPresentPage();
    });
    window.addEventListener('orientationchange', function () {
        setTimeout(function () { resizeCanvas(); checkNarrow(); positionIndicator(); if (S.present)
            renderPresentPage(); }, 260);
    });
    /* 工具栏缩放动画结束后重新对齐胶囊，避免过渡期间的中间态被当成最终位置 */
    D.toolbar.addEventListener('transitionend', positionIndicator);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { setTimeout(positionIndicator, 60); });
    }
    window.addEventListener('keydown', function (e) {
        if (S.present) {
            if (e.key === 'Escape') {
                exitPresent();
                return;
            }
            if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                presentNext();
                return;
            }
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                presentPrev();
                return;
            }
            return;
        }
        if (e.key === 'Escape') {
            var activeModal = D.modalRoot.querySelector('.modal-overlay.open');
            if (activeModal) {
                closeModal(activeModal);
                return;
            }
            if (D.leftMenu.classList.contains('open'))
                D.leftMenu.classList.remove('open');
            if (D.drawer.classList.contains('open'))
                closeDrawer();
            if (S.mode === 'prep' && S.prepSel)
                selectPrep(null);
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && S.mode === 'prep' && S.prepSel) {
            if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))
                return;
            e.preventDefault();
            onPrepPropAction('del');
            return;
        }
        if (S.mode === 'ppt' && (e.key === 'ArrowRight' || e.key === 'PageDown')) {
            e.preventDefault();
            $('btn-next-page').click();
        }
        if (S.mode === 'ppt' && (e.key === 'ArrowLeft' || e.key === 'PageUp')) {
            e.preventDefault();
            $('btn-prev-page').click();
        }
        if (S.mode === 'prep' && !S.prepSel) {
            if (e.key === 'ArrowRight' || e.key === 'PageDown') {
                e.preventDefault();
                $('btn-next-page').click();
            }
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                $('btn-prev-page').click();
            }
        }
    });
    setTimeout(function () { if (window.EN10Update)
        window.EN10Update.checkSilently(); }, 1400);
}
init();
