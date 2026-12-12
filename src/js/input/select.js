'use strict';
function hitImageAt(x, y) {
    var els = getElements();
    if (!els)
        return null;
    /* 从数组末尾往前找：后画的在上层，点到重叠区域时应该选中“看得见的那张” */
    for (var i = els.length - 1; i >= 0; i--) {
        var el = els[i];
        if (!el || (el.type !== 'image' && el.type !== 'solid'))
            continue;
        if (el.type === 'image' && !el.img)
            continue;
        if (el.hidden || el.visible === false)
            continue;
        var x1 = Math.min(el.x, el.x + el.w), x2 = Math.max(el.x, el.x + el.w);
        var y1 = Math.min(el.y, el.y + el.h), y2 = Math.max(el.y, el.y + el.h);
        if (x2 - x1 < 2 || y2 - y1 < 2)
            continue;
        if (x >= x1 && x <= x2 && y >= y1 && y <= y2)
            return el;
    }
    return null;
}
function beginImageSelection(el, x, y) {
    /* 橡皮只作用于笔迹层，图片不再携带“擦痕”，移动时只动它自己 */
    var group = [el];
    S.selection.object = {
        x: el.x, y: el.y, w: el.w, h: el.h, el: el, direct: true,
        els: group, base: group.map(snapGeom), moved: false
    };
    S.selection.mask = null;
    S.selection.dragMode = 'move';
    S.selection.dragStart = { x: x, y: y };
    S.selection.startRect = { x: el.x, y: el.y, w: el.w, h: el.h };
    D.selBar.classList.add('open');
    redraw();
}
function handleSelectStart(x, y) {
    const obj = S.selection.object;
    function startMove() {
        S.selection.dragMode = 'move';
        S.selection.dragStart = { x: x, y: y };
        S.selection.startRect = { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
        obj.base = obj.els.map(snapGeom);
    }
    function insideObj() {
        var x1 = Math.min(obj.x, obj.x + obj.w), x2 = Math.max(obj.x, obj.x + obj.w);
        var y1 = Math.min(obj.y, obj.y + obj.h), y2 = Math.max(obj.y, obj.y + obj.h);
        return x >= x1 && x <= x2 && y >= y1 && y <= y2;
    }
    function pointInRect(el) {
        var x1 = Math.min(el.x, el.x + el.w), x2 = Math.max(el.x, el.x + el.w);
        var y1 = Math.min(el.y, el.y + el.h), y2 = Math.max(el.y, el.y + el.h);
        return x >= x1 && x <= x2 && y >= y1 && y <= y2;
    }
    if (obj && obj.direct && obj.el && obj.el.type === 'solid') {
        var rcx = obj.x + obj.w / 2, rcy = obj.y - 26;
        if (Math.hypot(x - rcx, y - rcy) <= 18) {
            S.selection.dragMode = 'rotate';
            S.selection.dragStart = { x: x, y: y };
            S.selection.startRot = { x: obj.el.rotX || 0, y: obj.el.rotY || 0 };
            return;
        }
    }
    /* ① 选中框的四角手柄：优先级最高，避免手柄压在图片上时又去重选图片 */
    if (obj) {
        const handleR = 30;
        const corners = [
            { name: 'nw', x: obj.x, y: obj.y },
            { name: 'ne', x: obj.x + obj.w, y: obj.y },
            { name: 'sw', x: obj.x, y: obj.y + obj.h },
            { name: 'se', x: obj.x + obj.w, y: obj.y + obj.h }
        ];
        for (var i = 0; i < corners.length; i++) {
            var c = corners[i];
            if (Math.hypot(x - c.x, y - c.y) <= handleR) {
                S.selection.dragMode = c.name;
                S.selection.dragStart = { x: x, y: y };
                S.selection.startRect = { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
                obj.base = obj.els.map(snapGeom);
                return;
            }
        }
    }
    /* ② 已经有一个选中框：
          · 套索组合 → 点框内移动整组，内部图片不抢焦点
          · 单张图片 → 点到它自己才移动；若上面压了更新的图片，改选上层那张 */
    if (obj && insideObj()) {
        if (!obj.direct) {
            startMove();
            return;
        }
        var topAtPoint = hitImageAt(x, y);
        if (!topAtPoint || topAtPoint === obj.el) {
            startMove();
            return;
        }
    }
    /* ③ 图片：从最上层往下命中，点中即进入可拖动/缩放状态 */
    var imgEl = hitImageAt(x, y);
    if (imgEl) {
        if (obj)
            commitSelection();
        beginImageSelection(imgEl, x, y);
        return;
    }
    /* ④ 空白处：提交旧选区，开始套索 */
    if (obj)
        commitSelection();
    S.selection.isLassoing = true;
    S.selection.lassoPoints = [{ x: x, y: y }];
}
function handleSelectMove(x, y) {
    const obj = S.selection.object;
    if (S.selection.dragMode && obj) {
        if (obj.direct && obj.el && obj.el.locked)
            return;
        const dx = x - S.selection.dragStart.x;
        const dy = y - S.selection.dragStart.y;
        const r = S.selection.startRect;
        if (S.selection.dragMode === 'rotate' && obj.direct && obj.el) {
            var sr = S.selection.startRot || { x: obj.el.rotX || 0, y: obj.el.rotY || 0 };
            obj.el.rotY = sr.y + dx * 0.45;
            obj.el.rotX = Math.max(-85, Math.min(85, sr.x - dy * 0.45));
            obj.moved = true;
            if (!S.rotRaf) {
                S.rotRaf = requestAnimationFrame(function () {
                    S.rotRaf = 0;
                    invalidateInk();
                    redraw();
                });
            }
            return;
        }
        if (S.selection.dragMode === 'move') {
            obj.x = r.x + dx;
            obj.y = r.y + dy;
            applyElsRect(obj, r);
        }
        else {
            /* 缩放：原点与宽高必须同步钳制。以前只把宽高钳到 20、原点照走，
               拖过对角就会出现负比例 —— 元素被镜像压扁，看起来像“抽搐着拉伸”。 */
            var MIN = 24, nx = r.x, ny = r.y, nw = r.w, nh = r.h;
            if (S.selection.dragMode === 'nw') {
                nx = Math.min(r.x + dx, r.x + r.w - MIN);
                ny = Math.min(r.y + dy, r.y + r.h - MIN);
                nw = r.x + r.w - nx;
                nh = r.y + r.h - ny;
            }
            else if (S.selection.dragMode === 'ne') {
                ny = Math.min(r.y + dy, r.y + r.h - MIN);
                nw = Math.max(MIN, r.w + dx);
                nh = r.y + r.h - ny;
            }
            else if (S.selection.dragMode === 'sw') {
                nx = Math.min(r.x + dx, r.x + r.w - MIN);
                nw = r.x + r.w - nx;
                nh = Math.max(MIN, r.h + dy);
            }
            else {
                nw = Math.max(MIN, r.w + dx);
                nh = Math.max(MIN, r.h + dy);
            }
            var solidEl = obj.direct ? obj.el : null;
            if (solidEl && solidEl.type === 'solid' && solidEl.lockRatio !== false) {
                var sc = Math.max(nw / (r.w || 1), nh / (r.h || 1));
                sc = Math.max(sc, MIN / Math.min(r.w || MIN, r.h || MIN));
                nw = Math.max(MIN, r.w * sc);
                nh = Math.max(MIN, r.h * sc);
                if (S.selection.dragMode === 'nw') {
                    nx = r.x + r.w - nw;
                    ny = r.y + r.h - nh;
                }
                else if (S.selection.dragMode === 'ne') {
                    ny = r.y + r.h - nh;
                }
                else if (S.selection.dragMode === 'sw') {
                    nx = r.x + r.w - nw;
                }
            }
            obj.x = nx;
            obj.y = ny;
            obj.w = nw;
            obj.h = nh;
            applyElsRect(obj, r);
        }
        redraw();
        return;
    }
    if (S.selection.isLassoing) {
        S.selection.lassoPoints.push({ x: x, y: y });
        redraw();
    }
}
function handleSelectEnd() {
    if (S.selection.dragMode) {
        var mode = S.selection.dragMode;
        S.selection.dragMode = null;
        var so = S.selection.object;
        if (so && so.els && so.moved) {
            pushHistory();
            so.histDone = true;
            so.moved = false;
            invalidateInk();
        }
        /* 直接选中的图片：松手即写回原元素，不必再点一次才生效；
           选框留着，方便连续微调位置和大小 */
        var obj = S.selection.object;
        if (obj && obj.direct && obj.el) {
            var el = obj.el;
            var changed = (Math.abs(el.x - obj.x) > 0.5 || Math.abs(el.y - obj.y) > 0.5 ||
                Math.abs(el.w - obj.w) > 0.5 || Math.abs(el.h - obj.h) > 0.5);
            el.x = obj.x;
            el.y = obj.y;
            el.w = Math.max(16, obj.w);
            el.h = Math.max(16, obj.h);
            if (changed)
                pushHistory();
            invalidateInk();
            redraw();
        }
        return;
    }
    if (S.selection.isLassoing) {
        S.selection.isLassoing = false;
        var pts = S.selection.lassoPoints;
        S.selection.lassoPoints = [];
        redraw();
        /* 快速划一圈往往只有 3~5 个采样点，门槛定太高会出现“圈了却没反应” */
        if (pts && pts.length > 2) {
            createSelectionFromLasso(pts);
        }
    }
}
/* ===== 选中内容：双指直接缩放 =====
   选中一张图片（或套索选区）后，两指在画布上捏合即可缩放，不必去找四角手柄——
   手柄只有 30 px 的命中区，触屏上本来就难对准，双指才是本能动作。
   尺寸用「初始距离 → 目标尺寸」的绝对映射，不累积每帧增量，所以不会越捏越偏；
   两指中点同时参与定位，捏合时内容稳稳停在手指之间，不会从画面里跑掉。 */
function selPtrs() {
    if (!S.selPtrs)
        S.selPtrs = new Map();
    return S.selPtrs;
}
function selPtrList() {
    var out = [];
    if (S.selPtrs)
        S.selPtrs.forEach(function (v) { out.push(v); });
    return out;
}
function selPinchMid() {
    var pr = selPtrList();
    if (pr.length < 2)
        return null;
    return { x: (pr[0].x + pr[1].x) / 2, y: (pr[0].y + pr[1].y) / 2 };
}
function startSelPinch() {
    var obj = S.selection.object, pr = selPtrList();
    if (!obj || pr.length < 2)
        return false;
    if (obj.direct && obj.el && obj.el.locked)
        return false;
    var d0 = Math.hypot(pr[0].x - pr[1].x, pr[0].y - pr[1].y);
    /* 两指几乎并拢时 d/d0 的分母太小，轻微抖动就会翻倍：先要求张开一点再接管 */
    if (d0 < 40)
        return false;
    var m0 = selPinchMid();
    var c0 = coords({ clientX: m0.x, clientY: m0.y });
    obj.base = obj.els.map(snapGeom);
    S.selPinch = {
        d0: d0,
        angle0: Math.atan2(pr[1].y - pr[0].y, pr[1].x - pr[0].x),
        rot0: (obj.direct && obj.el) ? (obj.el.rotY || 0) : 0,
        rect: { x: obj.x, y: obj.y, w: obj.w, h: obj.h },
        /* 中点落在选框内的相对位置（0~1）：缩放时这个点固定在两指之间 */
        fx: (c0.x - obj.x) / (obj.w || 1),
        fy: (c0.y - obj.y) / (obj.h || 1)
    };
    S.selection.dragMode = null;
    S.selection.isLassoing = false;
    S.selection.lassoPoints = [];
    return true;
}
function moveSelPinch() {
    var p = S.selPinch, obj = S.selection.object, pr = selPtrList();
    if (!p || !obj || pr.length < 2)
        return;
    var d = Math.hypot(pr[0].x - pr[1].x, pr[0].y - pr[1].y);
    if (d < 8)
        return;
    /* 0.85 次方压一下灵敏度：大屏上两指本来就张得开，线性倍数轻轻一动就翻倍 */
    var k = Math.pow(d / p.d0, 0.85);
    var w = Math.max(24, Math.min(12000, p.rect.w * k));
    var h = Math.max(24, Math.min(12000, p.rect.h * k));
    var m = selPinchMid();
    var c = coords({ clientX: m.x, clientY: m.y });
    obj.x = c.x - w * p.fx;
    obj.y = c.y - h * p.fy;
    obj.w = w;
    obj.h = h;
    if (obj.direct && obj.el && obj.el.type === 'solid' && obj.el.lockRatio !== false) {
        var sc = Math.max(w / (p.rect.w || 1), h / (p.rect.h || 1));
        obj.w = Math.max(24, p.rect.w * sc);
        obj.h = Math.max(24, p.rect.h * sc);
        obj.x = c.x - obj.w * p.fx;
        obj.y = c.y - obj.h * p.fy;
    }
    if (obj.direct && obj.el && obj.el.type === 'solid') {
        var a1 = Math.atan2(pr[1].y - pr[0].y, pr[1].x - pr[0].x);
        obj.el.rotY = p.rot0 + (a1 - p.angle0) * 180 / Math.PI;
        obj.moved = true;
    }
    applyElsRect(obj, p.rect);
    redraw();
}
function endSelPinch() {
    S.selPinch = null;
    var obj = S.selection.object;
    if (obj && obj.direct && obj.el) {
        var el = obj.el;
        var changed = (Math.abs(el.x - obj.x) > 0.5 || Math.abs(el.y - obj.y) > 0.5 ||
            Math.abs(el.w - obj.w) > 0.5 || Math.abs(el.h - obj.h) > 0.5 || !!obj.moved);
        el.x = obj.x;
        el.y = obj.y;
        el.w = Math.max(16, obj.w);
        el.h = Math.max(16, obj.h);
        if (changed)
            pushHistory();
        obj.moved = false;
        invalidateInk();
    }
    else if (obj && obj.els) {
        pushHistory();
        obj.moved = false;
        obj.histDone = true;
        invalidateInk();
    }
    redraw();
}
