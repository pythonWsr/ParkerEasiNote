'use strict';
function coords(e) {
    const z = S.zoom || 1;
    /* 展台画面与笔迹共用一套 transform，落点必须先按同一变换反算，
       否则缩放/移动之后笔迹会固定在屏幕上、和画面错位。 */
    if (S.mode === 'camera' && e && typeof e.clientX === 'number') {
        var v = S.camView || { x: 0, y: 0, s: 1 };
        var s = v.s || 1;
        var cx = CW / 2, cy = CH / 2;
        var dx = e.clientX / z - cx - v.x;
        var dy = e.clientY / z - cy - v.y;
        var rad = -(S.camRot || 0) * Math.PI / 180;
        var cs = Math.cos(rad), sn = Math.sin(rad);
        return { x: cx + (dx * cs - dy * sn) / s, y: cy + (dx * sn + dy * cs) / s };
    }
    /* 文档模式：屏幕点先换算成页面坐标，缩放/平移后笔迹才能跟着文档走 */
    if (S.mode === 'doc' && e && typeof e.clientX === 'number') {
        var dsc = docStageScale();
        if (dsc)
            return { x: (e.clientX - dsc.r.left) / dsc.sc, y: (e.clientY - dsc.r.top) / dsc.sc };
    }
    /* offsetX/Y 是浏览器已经算好的“元素内坐标”，transform 缩放与 DPR 都由它处理。
       大屏一体机（150% 缩放 + 触摸驱动）下，clientX - rect.left 会整体偏移，
       手指落点和笔迹能差出好几厘米。优先走 offsetX。 */
    if (e && e.target === D.canvas && typeof e.offsetX === 'number') {
        return { x: e.offsetX, y: e.offsetY };
    }
    const r = D.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
}
/* 自绘光标跟屏幕走，不跟页面坐标，否则文档缩放后会错位、闪烁 */
function cursorPt(e) {
    var r = D.canvas.getBoundingClientRect();
    var z = S.zoom || 1;
    return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
}
/* ===== 接触面积 → 手势橡皮 =====
   触屏 PointerEvent 的 width/height 是接触椭圆尺寸，手指明显比笔大。
   以用户自己平时的接触面积做基线自适应，换设备/换姿势都不用重新调阈值。 */
function contactSize(t) {
    if (!t)
        return 0;
    var w = t.width || t.radiusX || 0, h = t.height || t.radiusY || 0;
    return Math.max(w, h) || 0;
}
function gestureThreshold() {
    var base = S.contactBase || 24;
    var sens = Math.max(0, Math.min(100, S.gestureSens));
    var f = 2.55 - (sens / 100) * 1.35; /* 灵敏度越高，阈值越接近常规笔迹 */
    return Math.max(14, base * f);
}
function shouldGestureErase(t) {
    if (!S.gestureEraser || !t)
        return false;
    if (S.gestureSens <= 0)
        return false;
    if (t.pointerType === 'mouse')
        return false;
    var cs = contactSize(t);
    return cs > 0 && cs >= gestureThreshold();
}
function noteContact(cs) {
    if (!(cs > 0))
        return;
    S.contactBase = S.contactBase ? (S.contactBase * 0.82 + cs * 0.18) : cs;
}
function anyGestureEraser() {
    var hit = null;
    S.touches.forEach(function (r) { if (r && r.gesture && !hit)
        hit = r; });
    return hit;
}
/* 丢掉所有“还在写”的笔迹（切页 / 失焦 / 指针事件丢失时兜底，避免一笔永远糊在画布上） */
function abortTouches() {
    if (S.touches && S.touches.size) {
        S.touches.clear();
        D.cursor.style.display = 'none';
        S.selection.lassoPoints = [];
        S.selection.isLassoing = false;
        redraw();
    }
    if (S.activePtrs)
        S.activePtrs.clear();
}
/* 把失去 up 事件的笔迹正常收笔，避免“加页/橡皮都失效”的假死观感 */
function flushTouches() {
    if (!S.touches || !S.touches.size)
        return;
    var committed = false;
    S.touches.forEach(function (rec) { if (commitTouchRec(rec, null))
        committed = true; });
    S.touches.clear();
    if (S.activePtrs)
        S.activePtrs.clear();
    D.cursor.style.display = 'none';
    if (committed) {
        invalidateInk();
        pushHistory();
    }
    redraw();
}
function onDown(e) {
    if (S.narrow) {
        showNarrow();
        return;
    }
    closeSubmenu();
    if (S.selection.object && S.tool !== 'select') {
        commitSelection();
    }
    if (S.tool === 'select') {
        const p = coords(e);
        var sid = (e.pointerId != null) ? e.pointerId : 'mouse';
        selPtrs().set(sid, { x: e.clientX, y: e.clientY });
        if (S.selPtrs.size === 1)
            S.selMainId = sid;
        /* 第二根手指落下：已有选中框就直接进入捏合缩放，不再重选、也不开始套索 */
        if (S.selPtrs.size >= 2) {
            if (S.selection.object)
                startSelPinch();
            return;
        }
        /* 双击带配置的图像（函数图像等）：回到对应工具里继续改 */
        var tapEl = hitImageAt(p.x, p.y);
        var tapNow = Date.now();
        if (tapEl && tapEl.fx && S.lastFxTap && S.lastFxTap.el === tapEl &&
            (tapNow - S.lastFxTap.t) < 450 &&
            Math.hypot(p.x - S.lastFxTap.x, p.y - S.lastFxTap.y) < 26) {
            S.lastFxTap = null;
            if (window.EN10Subjects && EN10Subjects.func) {
                setTimeout(function () { EN10Subjects.func(tapEl); }, 0);
            }
            return;
        }
        S.lastFxTap = (tapEl && tapEl.fx) ? { el: tapEl, t: tapNow, x: p.x, y: p.y } : null;
        handleSelectStart(p.x, p.y);
        return;
    }
    if (S.tool === 'shape')
        return;
    /* 文档模式第二根手指落下：改判为缩放/平移手势，丢掉刚起笔的那一小段 */
    if (S.mode === 'doc' && S.activePtrs && S.activePtrs.size >= 2) {
        abortTouches();
        return;
    }
    const list = e.touches ? Array.from(e.touches) : [e];
    for (var i = 0; i < list.length; i++) {
        var t = list[i];
        var id = t.identifier !== undefined ? t.identifier : (t.pointerId !== undefined ? t.pointerId : 'mouse');
        var p = inkCoord(t);
        var isEraser = (S.tool === 'eraser');
        var cs = contactSize(t);
        var gesture = false;
        /* 笔模式下手掌/拇指侧面这类大接触面积直接当橡皮用，抬手自然回到笔 */
        /* 已经有一根手指在写的时候，第二根落下不判手掌——否则多指书写会被当成橡皮 */
        var multi = S.touches && S.touches.size > 0;
        if (!isEraser && !multi && S.tool === 'pen' && shouldGestureErase(t)) {
            isEraser = true;
            gesture = true;
        }
        if (!isEraser && S.tool === 'pen')
            noteContact(cs);
        /* 只有压感笔才用压力；手指/鼠标一律固定 0.5。
           触屏的 pressure 在部分设备上是 1.0、多指时又各不一样，
           采信它会让你两根手指画出的线一粗一细。 */
        var pr = 0.5;
        if (!isEraser && t.pointerType === 'pen' && t.pressure !== undefined && t.pressure > 0)
            pr = t.pressure;
        /* 批注态存页面坐标，线宽同步换算成页面单位 */
        var unit = 1;
        if (S.mode === 'prep') {
            var _si = prepStageScale();
            if (_si)
                unit = _si.sc || 1;
        }
        else if (S.mode === 'doc') {
            var _ds = docStageScale();
            if (_ds)
                unit = _ds.sc || 1;
        }
        var eraserW = gesture ? Math.max(S.eraserSize, Math.min(S.eraserSize * 1.5, cs * 1.6)) : S.eraserSize;
        var stroke = {
            type: isEraser ? 'eraser' : 'pen',
            color: isEraser ? '#000' : S.penColor,
            thickness: (isEraser ? eraserW : S.penThickness) / unit,
            points: [{ x: p.x, y: p.y, pressure: pr }]
        };
        /* 不再立即入栈：配合静态层缓存，抬手时才提交 */
        S.touches.set(id, {
            el: stroke, sx: p.x, sy: p.y, lastX: p.x, lastY: p.y,
            lastT: (window.performance && performance.now) ? performance.now() : Date.now(),
            lastV: 0.72, moved: false, gesture: gesture, eraseW: eraserW
        });
        if (gesture) {
            var gp = cursorPt(t);
            D.cursor.style.display = 'block';
            D.cursor.style.left = gp.x + 'px';
            D.cursor.style.top = gp.y + 'px';
            D.cursor.style.width = eraserW + 'px';
            D.cursor.style.height = eraserW + 'px';
        }
    }
    redraw(true);
}
function onMove(e) {
    if (S.narrow)
        return;
    const touch = (e.touches && e.touches[0]) || e;
    var gRec = anyGestureEraser();
    if (S.tool === 'eraser' || gRec) {
        const p = cursorPt(touch);
        var ew = gRec ? (gRec.eraseW || S.eraserSize) : S.eraserSize;
        D.cursor.style.display = 'block';
        D.cursor.style.left = p.x + 'px';
        D.cursor.style.top = p.y + 'px';
        D.cursor.style.width = ew + 'px';
        D.cursor.style.height = ew + 'px';
    }
    else {
        D.cursor.style.display = 'none';
    }
    if (S.tool === 'select') {
        if (S.selPtrs && S.selPtrs.has(e.pointerId))
            S.selPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (S.selPinch) {
            moveSelPinch();
            return;
        }
        /* 两根手指都在按：单指逻辑先让位，避免第二根手指把选中框拖走 */
        if (S.selPtrs && S.selPtrs.size > 1)
            return;
        const p = coords(e);
        handleSelectMove(p.x, p.y);
        return;
    }
    if (S.tool === 'shape')
        return;
    var list;
    if (e.touches)
        list = Array.from(e.touches);
    else if (e.changedTouches)
        list = Array.from(e.changedTouches);
    else if (typeof e.getCoalescedEvents === 'function') {
        var samples = e.getCoalescedEvents();
        list = (samples && samples.length) ? samples : [e];
    }
    else
        list = [e];
    var dirty = false;
    for (var i = 0; i < list.length; i++) {
        var t = list[i];
        var id = t.identifier !== undefined ? t.identifier : (t.pointerId !== undefined ? t.pointerId : 'mouse');
        var rec = S.touches.get(id);
        if (!rec)
            continue;
        var p = inkCoord(t);
        var el = rec.el;
        var isEraser = (el.type === 'eraser');
        /* 指数平滑：慢写过滤抖动，快写自动跟手（避免快速连笔时点稀、看着像断墨） */
        var rawDx = p.x - rec.sx, rawDy = p.y - rec.sy;
        var rawDist = Math.sqrt(rawDx * rawDx + rawDy * rawDy);
        var k = isEraser ? 0.92 : Math.min(0.94, 0.62 + rawDist * 0.055);
        rec.sx += rawDx * k;
        rec.sy += rawDy * k;
        if (!isEraser && rawDist > 80) {
            rec.sx = p.x;
            rec.sy = p.y;
        }
        var sx = rec.sx, sy = rec.sy;
        var dx = sx - rec.lastX, dy = sy - rec.lastY;
        var dist2 = dx * dx + dy * dy;
        if (dist2 < 0.16)
            continue;
        /* 采样间隔过大时线性补点，保证轮廓连续不断墨 */
        if (dist2 > 900 && !isEraser) {
            var steps = Math.min(6, Math.floor(Math.sqrt(dist2) / 24));
            for (var s1 = 1; s1 < steps; s1++) {
                var tt = s1 / steps;
                el.points.push({
                    x: rec.lastX + dx * tt,
                    y: rec.lastY + dy * tt,
                    pressure: (el.points[el.points.length - 1] || { pressure: 0.6 }).pressure
                });
            }
            sx = rec.sx;
            sy = rec.sy;
        }
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        var dt = Math.max(now - rec.lastT, 1);
        var speed = Math.sqrt(dist2) / dt; /* px/ms */
        rec.lastV = rec.lastV * 0.72 + speed * 0.28;
        var pressure;
        var native = (t.pressure !== undefined && t.pressure !== null) ? t.pressure : t.force;
        if (native !== undefined && native !== null && native > 0 && native !== 0.5 && native < 1) {
            pressure = native;
        }
        else {
            /* 无压感设备用速度模拟：写快变细，写慢变粗 */
            pressure = Math.max(0.42, Math.min(0.94, 0.94 - rec.lastV * 0.46));
        }
        var prev = el.points[el.points.length - 1];
        if (prev && !isEraser) {
            pressure = prev.pressure * 0.72 + pressure * 0.28; /* 压力平滑，避免粗细跳变 */
        }
        el.points.push({ x: sx, y: sy, pressure: pressure });
        rec.lastX = sx;
        rec.lastY = sy;
        rec.lastT = now;
        rec.moved = true;
        dirty = true;
    }
    if (dirty)
        redraw(true);
}
function onUp(e) {
    D.cursor.style.display = 'none';
    if (S.tool === 'select') {
        var sid = (e.pointerId != null) ? e.pointerId : 'mouse';
        if (S.selPtrs)
            S.selPtrs.delete(sid);
        if (S.selPinch) {
            /* 手指少于两根就结束这次捏合：把新尺寸写回元素并记一步撤销 */
            if (!S.selPtrs || S.selPtrs.size < 2)
                endSelPinch();
            return;
        }
        /* 还有别的手指按着，这次 up 不当作手势结束 */
        if (S.selPtrs && S.selPtrs.size > 0)
            return;
        handleSelectEnd();
        return;
    }
    if (S.tool === 'shape')
        return;
    const list = e.changedTouches ? Array.from(e.changedTouches) : (e.touches ? Array.from(e.touches) : [e]);
    var committed = false;
    for (var i = 0; i < list.length; i++) {
        var t = list[i];
        var id = t.identifier !== undefined ? t.identifier : (t.pointerId !== undefined ? t.pointerId : 'mouse');
        var rec = S.touches.get(id);
        if (rec) {
            if (commitTouchRec(rec, t))
                committed = true;
            S.touches.delete(id);
        }
        if (S.activePtrs)
            S.activePtrs.delete(id);
    }
    if (committed) {
        invalidateInk();
        pushHistory();
    }
    redraw();
}
/* 收尾一笔：补末端采样点 + 入到当前页元素里 */
function commitTouchRec(rec, t) {
    if (!rec || !rec.el)
        return false;
    /* 抬手坐标补进最后一个采样点：快速书写时 pointermove 常常漏掉末端，容易看着“断墨” */
    if (t && t.clientX !== undefined && rec.el.points && rec.el.points.length) {
        var pu = inkCoord(t);
        var lp = rec.el.points[rec.el.points.length - 1];
        var ddx = pu.x - lp.x, ddy = pu.y - lp.y;
        if (ddx * ddx + ddy * ddy > 1) {
            rec.el.points.push({ x: pu.x, y: pu.y, pressure: lp.pressure });
        }
    }
    var arr = getElements();
    if (arr && rec.el.points && rec.el.points.length > 0) {
        arr.push(rec.el);
        return true;
    }
    return false;
}
