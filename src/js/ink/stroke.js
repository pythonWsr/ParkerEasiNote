'use strict';
function pressureOf(p) {
    var v = (p && p.pressure != null && !isNaN(p.pressure)) ? p.pressure : 0.5;
    return Math.max(0.08, Math.min(1, v));
}
/* 变宽丝带笔迹：曲线中心线 + 两侧偏移 + 单次填充，边缘锐利无接缝 */
function drawInkStroke(c, el) {
    var pts = (el.pointsWithPressure && el.pointsWithPressure.length > 1) ? el.pointsWithPressure : el.points;
    if (!pts || !pts.length)
        return;
    var base = Math.max(0.8, el.thickness || 4);
    c.setLineDash([]);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = el.color;
    c.fillStyle = el.color;
    if (pts.length === 1) {
        var r0 = Math.max(0.7, base * (0.35 + pressureOf(pts[0]) * 0.55));
        c.beginPath();
        c.arc(pts[0].x, pts[0].y, r0, 0, Math.PI * 2);
        c.fill();
        return;
    }
    /* 1. 抽稀：去掉 0.4px 内的冗余采样，减轻计算量又不影响观感 */
    var q = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
        var pp = pts[i], last = q[q.length - 1];
        var dx = pp.x - last.x, dy = pp.y - last.y;
        if (dx * dx + dy * dy < 0.16) {
            last.pressure = pressureOf(pp); /* 保持末端压力更新 */
            continue;
        }
        q.push(pp);
    }
    if (q.length === 1) {
        q.push({ x: q[0].x + 0.01, y: q[0].y + 0.01, pressure: pressureOf(q[0]) });
    }
    var n = q.length;
    var half = new Array(n);
    for (var j = 0; j < n; j++) {
        var t = n > 1 ? j / (n - 1) : 0;
        /* 末端收锋；起笔从细到粗渐入（避免一落笔就鼓出一个圆点） */
        var taper = 1;
        if (t > 0.88)
            taper = 1 - ((t - 0.88) / 0.12) * 0.42;
        if (t < 0.08)
            taper *= 0.62 + (t / 0.08) * 0.38;
        var w = base * (0.42 + pressureOf(q[j]) * 0.78) * taper;
        half[j] = Math.max(0.62, w / 2);
    }
    /* 2. 法线（中心差分），保证转角处宽度连续 */
    var nx = new Array(n), ny = new Array(n);
    for (var m = 0; m < n; m++) {
        var a = q[Math.max(0, m - 1)], b = q[Math.min(n - 1, m + 1)];
        var vx = b.x - a.x, vy = b.y - a.y;
        var len = Math.sqrt(vx * vx + vy * vy) || 1;
        nx[m] = -vy / len;
        ny[m] = vx / len;
    }
    /* 3. 轮廓：左边正向 → 右端 → 右边反向 → 闭合，单次填充保证锐利无接缝 */
    c.beginPath();
    c.moveTo(q[0].x + nx[0] * half[0], q[0].y + ny[0] * half[0]);
    for (var k1 = 1; k1 < n - 1; k1++) {
        var cx1 = q[k1].x + nx[k1] * half[k1], cy1 = q[k1].y + ny[k1] * half[k1];
        var ex1 = q[k1 + 1].x + nx[k1 + 1] * half[k1 + 1], ey1 = q[k1 + 1].y + ny[k1 + 1] * half[k1 + 1];
        c.quadraticCurveTo(cx1, cy1, (cx1 + ex1) / 2, (cy1 + ey1) / 2);
    }
    c.lineTo(q[n - 1].x + nx[n - 1] * half[n - 1], q[n - 1].y + ny[n - 1] * half[n - 1]);
    c.lineTo(q[n - 1].x - nx[n - 1] * half[n - 1], q[n - 1].y - ny[n - 1] * half[n - 1]);
    for (var k2 = n - 2; k2 > 0; k2--) {
        var cx2 = q[k2].x - nx[k2] * half[k2], cy2 = q[k2].y - ny[k2] * half[k2];
        var ex2 = q[k2 - 1].x - nx[k2 - 1] * half[k2 - 1], ey2 = q[k2 - 1].y - ny[k2 - 1] * half[k2 - 1];
        c.quadraticCurveTo(cx2, cy2, (cx2 + ex2) / 2, (cy2 + ey2) / 2);
    }
    c.closePath();
    c.fill();
    /* 两端圆帽：起点帽取后一点半径，避免起笔突兀的小圆点 */
    var rStart = Math.min(half[0], (n > 1 ? half[1] : half[0]) * 1.05);
    c.beginPath();
    c.arc(q[0].x, q[0].y, rStart, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(q[n - 1].x, q[n - 1].y, half[n - 1], 0, Math.PI * 2);
    c.fill();
}
