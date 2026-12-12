'use strict';
function shapePolygon(kind, w, h) {
    var p = [];
    var i, ang, r;
    if (kind === 'triangle')
        return [[w / 2, 0], [w, h], [0, h]];
    if (kind === 'rtTriangle')
        return [[0, 0], [0, h], [w, h]];
    if (kind === 'diamond')
        return [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]];
    if (kind === 'pentagon' || kind === 'hexagon' || kind === 'heptagon' || kind === 'octagon' || kind === 'decagon' ||
        kind === 'star4' || kind === 'star5' || kind === 'star6' || kind === 'star8') {
        var sides = { pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8, decagon: 10,
            star4: 4, star5: 5, star6: 6, star8: 8 }[kind];
        var star = kind.indexOf('star') === 0;
        var cx = w / 2, cy = h / 2, rx = w / 2, ry = h / 2;
        var total = star ? sides * 2 : sides;
        for (i = 0; i < total; i++) {
            ang = -Math.PI / 2 + i * (Math.PI * 2 / total);
            r = star && (i % 2) ? 0.46 : 1;
            p.push([cx + Math.cos(ang) * rx * r, cy + Math.sin(ang) * ry * r]);
        }
        return p;
    }
    if (kind === 'rightArrow') {
        return [[0, h * 0.28], [w * 0.62, h * 0.28], [w * 0.62, 0], [w, h / 2], [w * 0.62, h], [w * 0.62, h * 0.72], [0, h * 0.72]];
    }
    if (kind === 'arrowLeft') {
        return [[w, h * 0.28], [w * 0.38, h * 0.28], [w * 0.38, 0], [0, h / 2], [w * 0.38, h], [w * 0.38, h * 0.72], [w, h * 0.72]];
    }
    if (kind === 'arrowUp') {
        return [[w * 0.28, h], [w * 0.28, h * 0.62], [0, h * 0.62], [w / 2, 0], [w, h * 0.62], [w * 0.72, h * 0.62], [w * 0.72, h]];
    }
    if (kind === 'arrowDown') {
        return [[w * 0.28, 0], [w * 0.28, h * 0.38], [0, h * 0.38], [w / 2, h], [w, h * 0.38], [w * 0.72, h * 0.38], [w * 0.72, 0]];
    }
    if (kind === 'arrowBoth') {
        return [[0, h / 2], [w * 0.2, 0], [w * 0.2, h * 0.3], [w * 0.8, h * 0.3], [w * 0.8, 0], [w, h / 2],
            [w * 0.8, h], [w * 0.8, h * 0.7], [w * 0.2, h * 0.7], [w * 0.2, h]];
    }
    if (kind === 'chevron') {
        return [[0, 0], [w * 0.72, 0], [w, h / 2], [w * 0.72, h], [0, h], [w * 0.28, h / 2]];
    }
    if (kind === 'parallelogram') {
        return [[w * 0.22, 0], [w, 0], [w * 0.78, h], [0, h]];
    }
    if (kind === 'trapezoid') {
        return [[w * 0.2, 0], [w * 0.8, 0], [w, h], [0, h]];
    }
    if (kind === 'cross') {
        return [[w * 0.34, 0], [w * 0.66, 0], [w * 0.66, h * 0.34], [w, h * 0.34], [w, h * 0.66], [w * 0.66, h * 0.66], [w * 0.66, h], [w * 0.34, h], [w * 0.34, h * 0.66], [0, h * 0.66], [0, h * 0.34], [w * 0.34, h * 0.34]];
    }
    if (kind === 'heart') {
        /* 心形不能用多边形拼，直接采样参数方程；64 个点足够平滑 */
        var N = 64;
        for (i = 0; i < N; i++) {
            var t = i / N * Math.PI * 2;
            var hx = 16 * Math.pow(Math.sin(t), 3);
            var hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            p.push([(hx + 16) / 32 * w, (12 - hy) / 29 * h]);
        }
        return p;
    }
    return [[0, 0], [w, 0], [w, h], [0, h]];
}
function polygonPath(points, dx, dy, scale) {
    var d = '';
    for (var i = 0; i < points.length; i++) {
        var x = (points[i][0] * (scale || 1)) + (dx || 0);
        var y = (points[i][1] * (scale || 1)) + (dy || 0);
        d += (i ? 'L' : 'M') + (Math.round(x * 100) / 100) + ' ' + (Math.round(y * 100) / 100) + ' ';
    }
    return d + 'Z';
}
