'use strict';
function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi))
            inside = !inside;
    }
    return inside;
}
function elFullyInside(el, poly) {
    if (!el)
        return false;
    if (el.type === 'pen' || el.type === 'eraser') {
        var pts = el.points || [];
        if (!pts.length)
            return false;
        for (var i = 0; i < pts.length; i++) {
            if (!pointInPoly(pts[i].x, pts[i].y, poly))
                return false;
        }
        return true;
    }
    if (el.type === 'shape') {
        var xs = [el.startX, el.endX], ys = [el.startY, el.endY];
        for (var a = 0; a < 2; a++) {
            for (var b = 0; b < 2; b++) {
                if (!pointInPoly(xs[a], ys[b], poly))
                    return false;
            }
        }
        return true;
    }
    if (el.type === 'image' || el.type === 'mask' || el.type === 'solid') {
        var x1 = Math.min(el.x, el.x + el.w), x2 = Math.max(el.x, el.x + el.w);
        var y1 = Math.min(el.y, el.y + el.h), y2 = Math.max(el.y, el.y + el.h);
        return pointInPoly(x1, y1, poly) && pointInPoly(x2, y1, poly) &&
            pointInPoly(x1, y2, poly) && pointInPoly(x2, y2, poly);
    }
    return false;
}
function segHitPoly(x1, y1, x2, y2, poly) {
    function cross(ax, ay, bx, by, cx, cy) {
        return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    }
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var x3 = poly[j].x, y3 = poly[j].y, x4 = poly[i].x, y4 = poly[i].y;
        var d1 = cross(x3, y3, x4, y4, x1, y1);
        var d2 = cross(x3, y3, x4, y4, x2, y2);
        var d3 = cross(x1, y1, x2, y2, x3, y3);
        var d4 = cross(x1, y1, x2, y2, x4, y4);
        if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
            ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0)))
            return true;
    }
    return false;
}
function elTouchesLasso(el, poly) {
    if (!el)
        return false;
    if (elFullyInside(el, poly))
        return true;
    if (el.type === 'pen' || el.type === 'eraser') {
        var pts = el.points || [];
        for (var i = 0; i < pts.length; i++) {
            if (pointInPoly(pts[i].x, pts[i].y, poly))
                return true;
            if (i && segHitPoly(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, poly))
                return true;
        }
        return false;
    }
    var rect = null;
    if (el.type === 'shape') {
        rect = {
            x1: Math.min(el.startX, el.endX), x2: Math.max(el.startX, el.endX),
            y1: Math.min(el.startY, el.endY), y2: Math.max(el.startY, el.endY)
        };
    }
    else if (el.type === 'image' || el.type === 'text' || el.type === 'mask' || el.type === 'solid') {
        rect = {
            x1: Math.min(el.x, el.x + el.w), x2: Math.max(el.x, el.x + el.w),
            y1: Math.min(el.y, el.y + el.h), y2: Math.max(el.y, el.y + el.h)
        };
    }
    if (!rect)
        return false;
    var corners = [
        { x: rect.x1, y: rect.y1 }, { x: rect.x2, y: rect.y1 },
        { x: rect.x2, y: rect.y2 }, { x: rect.x1, y: rect.y2 }
    ];
    for (var c = 0; c < 4; c++) {
        if (pointInPoly(corners[c].x, corners[c].y, poly))
            return true;
    }
    for (var m = 0; m < 4; m++) {
        var a = corners[m], b = corners[(m + 1) % 4];
        if (segHitPoly(a.x, a.y, b.x, b.y, poly))
            return true;
    }
    return false;
}
/* 几何快照：平移始终以“按下那一刻”为基准，避免每帧累积误差 */
function snapGeom(el) {
    if (el.points)
        return { pts: el.points.map(function (p) { return { x: p.x, y: p.y }; }) };
    return {
        x: el.x, y: el.y, w: el.w, h: el.h,
        startX: el.startX, startY: el.startY, endX: el.endX, endY: el.endY
    };
}
/* 统一变换：把元素从 from 矩形映射到 obj 当前矩形（移动 = 纯平移，缩放 = 比例变换） */
function applyElsRect(obj, from) {
    if (!obj || !obj.els || !from)
        return;
    var sx = (obj.w || 1) / (from.w || 1), sy = (obj.h || 1) / (from.h || 1);
    /* 比例一旦出现 0 / 负数 / NaN，整组元素会被压成一条线并剧烈跳动 */
    if (!isFinite(sx) || sx <= 0)
        sx = 1;
    if (!isFinite(sy) || sy <= 0)
        sy = 1;
    obj.els.forEach(function (el, i) {
        var b = obj.base[i];
        if (!b)
            return;
        if (b.pts) {
            el.points = b.pts.map(function (p) {
                return { x: obj.x + (p.x - from.x) * sx, y: obj.y + (p.y - from.y) * sy };
            });
        }
        else {
            if (b.x !== undefined) {
                el.x = obj.x + (b.x - from.x) * sx;
                el.y = obj.y + (b.y - from.y) * sy;
                el.w = b.w * sx;
                el.h = b.h * sy;
            }
            if (b.startX !== undefined) {
                el.startX = obj.x + (b.startX - from.x) * sx;
                el.startY = obj.y + (b.startY - from.y) * sy;
                el.endX = obj.x + (b.endX - from.x) * sx;
                el.endY = obj.y + (b.endY - from.y) * sy;
            }
        }
    });
    obj.moved = Math.abs(obj.x - from.x) > 0.5 || Math.abs(obj.y - from.y) > 0.5 ||
        Math.abs(obj.w - from.w) > 0.5 || Math.abs(obj.h - from.h) > 0.5;
}
function applyElsOffset(obj, dx, dy) {
    if (!obj || !obj.els)
        return;
    obj.els.forEach(function (el, i) {
        var b = obj.base[i];
        if (!b)
            return;
        if (b.pts) {
            el.points = b.pts.map(function (p) { return { x: p.x + dx, y: p.y + dy }; });
        }
        else {
            if (b.x !== undefined) {
                el.x = b.x + dx;
                el.y = b.y + dy;
            }
            if (b.startX !== undefined) {
                el.startX = b.startX + dx;
                el.startY = b.startY + dy;
                el.endX = b.endX + dx;
                el.endY = b.endY + dy;
            }
        }
    });
    obj.moved = Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5;
}
/* 与矩形相交的笔迹（图片拖动时带着它上面的擦痕一起走） */
function inkOverRect(x, y, w, h) {
    var x1 = Math.min(x, x + w), x2 = Math.max(x, x + w);
    var y1 = Math.min(y, y + h), y2 = Math.max(y, y + h);
    var pad = 8;
    return getElements().filter(function (el) {
        if (!el || (el.type !== 'pen' && el.type !== 'eraser'))
            return false;
        var pts = el.points || [];
        for (var i = 0; i < pts.length; i++) {
            if (pts[i].x >= x1 - pad && pts[i].x <= x2 + pad && pts[i].y >= y1 - pad && pts[i].y <= y2 + pad)
                return true;
        }
        return false;
    });
}
function snapshotRect(x, y, w, h) {
    var r = D.canvas.getBoundingClientRect();
    var kx = CW / (r.width || 1), ky = CH / (r.height || 1);
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(Math.abs(w) * kx));
    cv.height = Math.max(1, Math.round(Math.abs(h) * ky));
    var c = cv.getContext('2d');
    c.fillStyle = getBg();
    c.fillRect(0, 0, cv.width, cv.height);
    try {
        c.drawImage(D.canvas, Math.min(x, x + w) * kx, Math.min(y, y + h) * ky, cv.width, cv.height, 0, 0, cv.width, cv.height);
    }
    catch (e) { }
    return cv;
}
