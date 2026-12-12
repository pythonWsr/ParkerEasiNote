'use strict';
function drawShapeEl(c, el) {
    var x1 = el.startX, y1 = el.startY, x2 = el.endX, y2 = el.endY;
    var w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
    var l = Math.min(x1, x2), t = Math.min(y1, y2);
    var kind = el.shapeType || 'rect';
    c.save();
    c.beginPath();
    if (kind === 'line') {
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
    }
    else if (kind === 'rect') {
        c.rect(l, t, w, h);
    }
    else if (kind === 'roundRect') {
        var r = Math.min(w, h) * 0.16;
        if (c.roundRect)
            c.roundRect(l, t, w, h, r);
        else
            c.rect(l, t, w, h);
    }
    else if (kind === 'circle' || kind === 'ellipse') {
        c.ellipse(l + w / 2, t + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
    }
    else if (kind === 'sector') {
        var scx = l + w / 2, scy = t + h;
        var sr = Math.max(1, Math.min(w / 2, h));
        c.moveTo(scx, scy);
        c.arc(scx, scy, sr, -Math.PI * 0.9, -Math.PI * 0.1);
        c.closePath();
    }
    else {
        /* 其余图形直接复用课件编辑器的多边形定义，保证两处手感一致 */
        var pts = shapePolygon(kind, w, h);
        if (!pts || !pts.length) {
            c.rect(l, t, w, h);
        }
        else {
            pts.forEach(function (pt, i) {
                if (i === 0)
                    c.moveTo(l + pt[0], t + pt[1]);
                else
                    c.lineTo(l + pt[0], t + pt[1]);
            });
            c.closePath();
        }
    }
    c.strokeStyle = el.color;
    c.lineWidth = el.thickness;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
    c.restore();
}
