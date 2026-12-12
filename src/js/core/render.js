'use strict';
function rebuildCache() {
    if (cacheCanvas.width !== D.canvas.width || cacheCanvas.height !== D.canvas.height) {
        cacheCanvas.width = D.canvas.width;
        cacheCanvas.height = D.canvas.height;
        inkCanvas.width = D.canvas.width;
        inkCanvas.height = D.canvas.height;
        cacheValid = false;
    }
    var c = cacheCtx, ic = inkCtx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cacheCanvas.width, cacheCanvas.height);
    ic.setTransform(1, 0, 0, 1, 0, 0);
    ic.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
    /* 内容层 = 图片 / 图形 / 遮罩；笔迹层 = 笔迹 + 橡皮 + 正在写的笔迹 */
    var els = (getElements() || []).slice();
    S.touches.forEach(function (rec) { if (rec && rec.el)
        els.push(rec.el); });
    if (!els.length) {
        cacheValid = true;
        return;
    }
    inkTransform(c);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    inkTransform(ic);
    ic.lineJoin = 'round';
    ic.lineCap = 'round';
    for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el)
            continue;
        if (el.type === 'pen' || el.type === 'eraser') {
            ic.save();
            ic.globalCompositeOperation = (el.type === 'eraser') ? 'destination-out' : 'source-over';
            paintOne(ic, el);
            ic.restore();
        }
        else {
            c.save();
            c.globalCompositeOperation = (el.type === 'mask') ? 'destination-out' : 'source-over';
            paintOne(c, el);
            c.restore();
        }
    }
    /* 笔迹整体压在内容之上，橡皮只影响这一层 */
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(inkCanvas, 0, 0);
    cacheValid = true;
}
function redraw(reuseCache) {
    scheduleBarCheck();
    if (!D.canvas.width || !D.canvas.height)
        return;
    /* 实时橡皮必须重建缓存：直接往主画布 destination-out 会挖穿内容层 */
    /* 注意 S.touches 是 Map，没有 some() */
    var liveEraser = false;
    S.touches.forEach(function (rec) { if (rec && rec.el && rec.el.type === 'eraser')
        liveEraser = true; });
    if (liveEraser)
        reuseCache = false;
    var rebuilt = false;
    if (!cacheValid || reuseCache !== true) {
        rebuildCache();
        rebuilt = true;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, D.canvas.width, D.canvas.height);
    ctx.drawImage(cacheCanvas, 0, 0);
    inkTransform(ctx);
    /* 复用缓存时，正在书写的笔迹单独叠加；重建时已并入缓存，不能再画一遍 */
    if (!rebuilt) {
        S.touches.forEach(function (rec) {
            if (rec && rec.el) {
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                paintOne(ctx, rec.el);
                ctx.restore();
            }
        });
    }
    if (S.selection.lassoPoints && S.selection.lassoPoints.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(S.selection.lassoPoints[0].x, S.selection.lassoPoints[0].y);
        for (var k = 1; k < S.selection.lassoPoints.length; k++)
            ctx.lineTo(S.selection.lassoPoints[k].x, S.selection.lassoPoints[k].y);
        ctx.strokeStyle = '#2DC360';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.restore();
    }
    drawSelectionOverlay();
}
