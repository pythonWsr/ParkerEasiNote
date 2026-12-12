'use strict';
function scaleStage() {
    var stage = null, baseW = 0, baseH = 0;
    if (S.mode === 'ppt' && S.ppt) {
        stage = D.bg.querySelector('.ppt-stage');
        baseW = S.ppt.width;
        baseH = S.ppt.height;
    }
    else if (S.mode === 'doc' && S.doc) {
        stage = D.bg.querySelector('.doc-stage');
        baseW = S.doc.w;
        baseH = S.doc.h;
    }
    else if (S.mode === 'prep' && S.prep) {
        stage = D.bg.querySelector('.prep-stage');
        baseW = S.prep.w;
        baseH = S.prep.h;
    }
    if (!stage || !baseW || !baseH)
        return;
    var scale;
    if (S.mode === 'prep') {
        /* 编辑态留出边距，能看清页面边界，也避免被底栏压住 */
        scale = Math.min((CW - 56) / baseW, (CH - 140) / baseH);
    }
    else {
        scale = Math.min(CW / baseW, CH / baseH);
    }
    if (!(scale > 0))
        scale = 0.1;
    if (S.mode === 'doc' && S.doc && S.doc.view) {
        var dv = S.doc.view;
        scale *= (dv.s || 1);
        stage.style.transform = 'translate(-50%, -50%) translate(' + (dv.x || 0) + 'px,' + (dv.y || 0) + 'px) scale(' + scale + ')';
    }
    else {
        stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    }
    stage.dataset.scale = scale;
    var zv = document.getElementById('doc-zoom-val');
    if (zv)
        zv.textContent = Math.round(((S.doc && S.doc.view) ? (S.doc.view.s || 1) : 1) * 100) + '%';
}
function scalePPT() { scaleStage(); }
function renderPPT() {
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
}
function renderPrep() {
    updateBg();
    updatePageInd();
    updatePrepSelection();
}
function renderDoc() {
    updateBg();
    updatePageInd();
}
function updatePageInd() {
    if (S.mode === 'ppt' && S.ppt)
        D.pageInd.textContent = (S.slideIdx + 1) + '/' + S.ppt.slides.length;
    else if (S.mode === 'prep' && S.prep)
        D.pageInd.textContent = (S.prepIdx + 1) + '/' + S.prep.pages.length;
    else if (S.mode === 'doc' && S.doc)
        D.pageInd.textContent = (S.docIdx + 1) + '/' + S.doc.pages.length;
    else
        D.pageInd.textContent = (S.pageIdx + 1) + '/' + S.pages.length;
    /* 切页后重建撤销基线，避免撤销时莫名跳回上一页 */
    switchHistStack();
    /* 换页/撤销时把“还没抬手”的笔迹丢掉，避免残影糊在新页面上、后续橡皮也擦不掉 */
    if (S.touches && S.touches.size)
        abortTouches();
}
$('btn-add-page').onclick = function () {
    if (S.mode === 'ppt') {
        toast('PPT模式下无法加页', 'fa-exclamation-triangle');
        return;
    }
    if (S.mode === 'doc') {
        toast('文档模式下无法加页', 'fa-exclamation-triangle');
        return;
    }
    if (S.mode === 'prep') {
        S.prep.pages.splice(S.prepIdx + 1, 0, { bg: '#ffffff', elements: [], ink: [], name: '第' + (S.prep.pages.length + 1) + '页' });
        S.prepIdx++;
        S.prepSel = null;
        renderPrep();
        toast('已新增一页', 'fa-plus');
        return;
    }
    S.pages.push({ bg: '#0F261E', elements: [] });
    S.pageIdx = S.pages.length - 1;
    updateBg();
    redraw();
    updatePageInd();
    updatePageThumbnails();
};
$('btn-prev-page').onclick = function () {
    if (S.mode === 'ppt') {
        if (S.slideIdx > 0) {
            S.slideIdx--;
            renderPPT();
        }
    }
    else if (S.mode === 'prep') {
        if (S.prepIdx > 0) {
            S.prepIdx--;
            S.prepSel = null;
            renderPrep();
        }
    }
    else if (S.mode === 'doc') {
        if (S.docIdx > 0) {
            S.docIdx--;
            renderDoc();
        }
    }
    else {
        if (S.pageIdx > 0) {
            S.pageIdx--;
            updateBg();
            redraw();
            updatePageInd();
        }
    }
};
$('btn-next-page').onclick = function () {
    if (S.mode === 'ppt') {
        var slide = S.ppt.slides[S.slideIdx];
        if (slide) {
            var visibleShapes = D.bg.querySelectorAll('.shape.visible');
            var visibleIds = Array.prototype.map.call(visibleShapes, function (el) { return el.dataset.shapeId; });
            var nextStep = slide.anim.steps.find(function (step) { return step.shapeIds.some(function (id) { return visibleIds.indexOf(id) === -1; }); });
            if (nextStep) {
                var ef = nextStep.effect || 'fade';
                nextStep.shapeIds.forEach(function (id) {
                    var el = D.bg.querySelector('.shape[data-shape-id="' + id + '"]');
                    if (!el)
                        return;
                    if (ef !== 'none')
                        el.classList.add('ef-' + ef);
                    el.classList.add('visible');
                });
            }
            else if (S.slideIdx < S.ppt.slides.length - 1) {
                S.slideIdx++;
                renderPPT();
            }
        }
    }
    else if (S.mode === 'prep') {
        if (S.prepIdx < S.prep.pages.length - 1) {
            S.prepIdx++;
            S.prepSel = null;
            renderPrep();
        }
    }
    else if (S.mode === 'doc') {
        if (S.docIdx < S.doc.pages.length - 1) {
            S.docIdx++;
            renderDoc();
        }
    }
    else {
        if (S.pageIdx < S.pages.length - 1) {
            S.pageIdx++;
            updateBg();
            redraw();
            updatePageInd();
        }
    }
};
$('btn-catalog').onclick = function () { openDrawer(); };
