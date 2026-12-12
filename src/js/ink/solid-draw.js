'use strict';
function drawSolidWire(c, el, proj, mesh) {
    var vis = proj.faces.map(function (f) { return f.nz > 0.001; });
    c.save();
    c.strokeStyle = el.color;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.globalAlpha = 0.42;
    c.setLineDash([4, 4]);
    c.lineWidth = Math.max(1, el.thickness * 0.8);
    mesh.edges.forEach(function (e) {
        var shown = e.f.some(function (fi) { return vis[fi]; });
        if (shown)
            return;
        c.beginPath();
        c.moveTo(proj.flat[e.a].x, proj.flat[e.a].y);
        c.lineTo(proj.flat[e.b].x, proj.flat[e.b].y);
        c.stroke();
    });
    c.globalAlpha = 1;
    c.setLineDash([]);
    c.lineWidth = el.thickness;
    mesh.edges.forEach(function (e) {
        var shown = e.f.some(function (fi) { return vis[fi]; });
        if (!shown)
            return;
        c.beginPath();
        c.moveTo(proj.flat[e.a].x, proj.flat[e.a].y);
        c.lineTo(proj.flat[e.b].x, proj.flat[e.b].y);
        c.stroke();
    });
    c.restore();
}
function drawSolidShade(c, el, proj, mesh) {
    var curved = /^(cylinder|cone|frustum|sphere|hemisphere|ring|cap)$/.test(el.kind || '');
    var order = [];
    proj.faces.forEach(function (f, i) {
        if (f.nz > 0.02)
            order.push({ i: i, z: f.z, nz: f.nz, nx: f.nx, ny: f.ny });
    });
    order.sort(function (a, b) { return a.z - b.z; });
    c.save();
    c.lineJoin = 'round';
    order.forEach(function (o) {
        var f = mesh.faces[o.i];
        if (!f || f.length < 3)
            return;
        var light = Math.max(0, o.nx * 0.22 + o.ny * -0.3 + o.nz * 0.92);
        c.beginPath();
        for (var i = 0; i < f.length; i++) {
            var p = proj.flat[f[i]];
            if (i === 0)
                c.moveTo(p.x, p.y);
            else
                c.lineTo(p.x, p.y);
        }
        c.closePath();
        c.fillStyle = solidShadeColor(el.color, 0.3 + light * 0.7);
        c.globalAlpha = 0.94;
        c.fill();
        c.globalAlpha = 1;
        if (!curved) {
            c.strokeStyle = el.color;
            c.lineWidth = Math.max(1, el.thickness * 0.7);
            c.stroke();
        }
    });
    if (curved) {
        var vis = proj.faces.map(function (f) { return f.nz > 0; });
        c.beginPath();
        mesh.edges.forEach(function (e) {
            if (e.f.length > 1 && vis[e.f[0]] === vis[e.f[1]])
                return;
            c.moveTo(proj.flat[e.a].x, proj.flat[e.a].y);
            c.lineTo(proj.flat[e.b].x, proj.flat[e.b].y);
        });
        c.strokeStyle = el.color;
        c.lineWidth = Math.max(1, el.thickness * 0.8);
        c.stroke();
    }
    c.restore();
}
function solidDimsText(el) {
    var k = el.kind;
    var w = Math.round(el.w), h = Math.round(el.h);
    var vals = !!el.dimValues;
    if (k === 'cylinder' || k === 'cone' || k === 'frustum') {
        var r = Math.round(el.w / 2);
        if (!vals)
            return k === 'frustum' ? 'R·r·h' : 'r·h';
        return (k === 'frustum' ? 'R=' + r + ' · r=' + Math.round(r * 0.56) : 'r=' + r) + ' · h=' + h;
    }
    if (k === 'sphere' || k === 'hemisphere' || k === 'cap') {
        var R = Math.round(Math.min(el.w, el.h) / 2);
        return vals ? 'R=' + R : 'R';
    }
    if (k === 'ring') {
        var Rr = Math.round(el.w / 2);
        return vals ? 'R=' + Rr : 'R·r';
    }
    if (k === 'cuboid')
        return vals ? 'a=' + w + ' · h=' + h : 'a·b·h';
    return vals ? 'a=' + w + ' · h=' + h : 'a';
}
function drawSolidDims(c, el) {
    var text = solidDimsText(el);
    if (!text)
        return;
    c.save();
    c.fillStyle = el.color;
    c.globalAlpha = 0.72;
    c.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.fillText(text, el.x + el.w / 2, el.y + el.h + 7);
    c.restore();
}
function drawSolidGuides(c, el) {
    if (!el.guides)
        return;
    var cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    c.save();
    c.strokeStyle = el.color;
    c.globalAlpha = 0.48;
    c.lineWidth = Math.max(1, el.thickness * 0.7);
    c.setLineDash([6, 5]);
    c.beginPath();
    if (/^(cylinder|cone|frustum|sphere|hemisphere|cap|ring)$/.test(el.kind)) {
        c.moveTo(cx, cy);
        c.lineTo(el.x + el.w, cy);
    }
    c.moveTo(cx, el.y);
    c.lineTo(cx, el.y + el.h);
    c.stroke();
    c.restore();
}
function drawSolidLabels(c, el, proj, mesh) {
    if (!el.vlabels)
        return;
    if (!/^(cube|cuboid|prism3|pyramid4)$/.test(el.kind))
        return;
    var cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    var seen = {}, idx = 0;
    var letters = 'ABCDEFGHIJKL';
    c.save();
    c.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = el.color;
    mesh.verts.forEach(function (v, i) {
        var p = proj.flat[i];
        var key = Math.round(p.x / 6) + '_' + Math.round(p.y / 6);
        if (seen[key])
            return;
        seen[key] = 1;
        var dx = p.x - cx, dy = p.y - cy;
        var len = Math.hypot(dx, dy) || 1;
        c.globalAlpha = p.z > 0 ? 0.95 : 0.42;
        c.fillText(letters[idx] || '', p.x + dx / len * 14, p.y + dy / len * 14);
        idx++;
    });
    c.restore();
}
function drawSolidSection(c, el, proj, mesh) {
    if (!el.cut)
        return;
    var pts = [];
    mesh.faces.forEach(function (f) {
        for (var i = 0; i < f.length; i++) {
            var a = mesh.verts[f[i]], b = mesh.verts[f[(i + 1) % f.length]];
            if ((a[1] > 0) === (b[1] > 0))
                continue;
            var t = a[1] / (a[1] - b[1]);
            pts.push([a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]);
        }
    });
    if (pts.length < 3)
        return;
    var seen = {}, scr = [];
    pts.forEach(function (p) {
        var q = proj.map(proj.rot(p));
        var key = Math.round(q.x) + '_' + Math.round(q.y);
        if (seen[key])
            return;
        seen[key] = 1;
        scr.push(q);
    });
    if (scr.length < 3)
        return;
    var mx = 0, my = 0;
    scr.forEach(function (p) { mx += p.x; my += p.y; });
    mx /= scr.length;
    my /= scr.length;
    scr.sort(function (a, b) { return Math.atan2(a.y - my, a.x - mx) - Math.atan2(b.y - my, b.x - mx); });
    c.save();
    c.beginPath();
    scr.forEach(function (p, i) { if (i === 0)
        c.moveTo(p.x, p.y);
    else
        c.lineTo(p.x, p.y); });
    c.closePath();
    c.globalAlpha = 0.26;
    c.fillStyle = el.color;
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = el.color;
    c.lineWidth = Math.max(1, el.thickness * 0.9);
    c.setLineDash([5, 4]);
    c.stroke();
    c.restore();
}
function drawSolidEl(c, el, preview) {
    var mesh = solidMesh(el.kind || 'cube');
    var proj = solidProject(el, mesh);
    if (el.style === 'shade')
        drawSolidShade(c, el, proj, mesh);
    else
        drawSolidWire(c, el, proj, mesh);
    if (preview)
        return;
    drawSolidSection(c, el, proj, mesh);
    drawSolidGuides(c, el);
    drawSolidLabels(c, el, proj, mesh);
    if (el.dims)
        drawSolidDims(c, el);
}
