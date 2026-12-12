'use strict';
function drawEraserStroke(c, el) {
    const pts = el.points;
    if (!pts || pts.length === 0)
        return;
    const size = el.thickness;
    c.setLineDash([]);
    c.strokeStyle = 'rgba(0,0,0,1)';
    c.fillStyle = 'rgba(0,0,0,1)';
    c.lineWidth = size;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (pts.length === 1) {
        c.beginPath();
        c.arc(pts[0].x, pts[0].y, size / 2, 0, Math.PI * 2);
        c.fill();
        return;
    }
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++)
        c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
}
