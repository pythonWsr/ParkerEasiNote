'use strict';
var SOLID_LIB = [
    { k: 'cube', name: '正方体' },
    { k: 'cuboid', name: '长方体' },
    { k: 'prism3', name: '三棱柱' },
    { k: 'pyramid4', name: '四棱锥' },
    { k: 'cylinder', name: '圆柱' },
    { k: 'cone', name: '圆锥' },
    { k: 'frustum', name: '圆台' },
    { k: 'sphere', name: '球' },
    { k: 'hemisphere', name: '半球' },
    { k: 'ring', name: '圆环' },
    { k: 'cap', name: '球缺' }
];
function isSolidKind(k) {
    for (var i = 0; i < SOLID_LIB.length; i++) {
        if (SOLID_LIB[i].k === k)
            return true;
    }
    return false;
}
var solidMeshCache = {};
function solidMesh(kind) {
    if (solidMeshCache[kind])
        return solidMeshCache[kind];
    var verts = [], faces = [];
    function V(x, y, z) { verts.push([x, y, z]); return verts.length - 1; }
    function ring(n, r, y, ry) {
        var out = [];
        for (var i = 0; i < n; i++) {
            var a = i / n * Math.PI * 2;
            out.push(V(Math.cos(a) * r, y, Math.sin(a) * (ry == null ? r : ry)));
        }
        return out;
    }
    function quadFace(a, b, c, d) { faces.push([a, b, c, d]); }
    function triFace(a, b, c) { faces.push([a, b, c]); }
    function closeRing(list, y, flip) {
        var idx = list.slice();
        if (flip)
            idx.reverse();
        faces.push(idx);
    }
    if (kind === 'cube' || kind === 'cuboid') {
        var ax = kind === 'cube' ? 0.5 : 0.58, ay = 0.5, az = kind === 'cube' ? 0.5 : 0.38;
        var b0 = V(-ax, -ay, -az), b1 = V(ax, -ay, -az), b2 = V(ax, -ay, az), b3 = V(-ax, -ay, az);
        var t0 = V(-ax, ay, -az), t1 = V(ax, ay, -az), t2 = V(ax, ay, az), t3 = V(-ax, ay, az);
        faces.push([b0, b3, b2, b1]);
        faces.push([t0, t1, t2, t3]);
        quadFace(b3, b2, t2, t3);
        quadFace(b1, b0, t0, t1);
        quadFace(b0, b3, t3, t0);
        quadFace(b2, b1, t1, t2);
    }
    else if (kind === 'prism3') {
        var pr = [];
        for (var p = 0; p < 3; p++) {
            var pa = p / 3 * Math.PI * 2 + Math.PI / 2;
            pr.push(V(Math.cos(pa) * 0.5, -0.5, Math.sin(pa) * 0.5));
        }
        var pt = [];
        for (var q = 0; q < 3; q++) {
            var qa = q / 3 * Math.PI * 2 + Math.PI / 2;
            pt.push(V(Math.cos(qa) * 0.5, 0.5, Math.sin(qa) * 0.5));
        }
        closeRing(pr, -0.5, true);
        closeRing(pt, 0.5, false);
        for (var e = 0; e < 3; e++)
            quadFace(pr[e], pr[(e + 1) % 3], pt[(e + 1) % 3], pt[e]);
    }
    else if (kind === 'pyramid4') {
        var sq = [V(-0.5, -0.5, -0.5), V(0.5, -0.5, -0.5), V(0.5, -0.5, 0.5), V(-0.5, -0.5, 0.5)];
        var apex = V(0, 0.5, 0);
        faces.push([sq[0], sq[3], sq[2], sq[1]]);
        for (var s2 = 0; s2 < 4; s2++)
            triFace(sq[s2], sq[(s2 + 1) % 4], apex);
    }
    else if (kind === 'cylinder' || kind === 'cone' || kind === 'frustum') {
        var n = 26;
        var rb = 0.5, rt = kind === 'cone' ? 0.02 : (kind === 'frustum' ? 0.28 : 0.5);
        var bot = ring(n, rb, -0.5), top = kind === 'cone' ? null : ring(n, rt, 0.5);
        closeRing(bot, -0.5, true);
        if (top)
            closeRing(top, 0.5, false);
        if (kind === 'cone') {
            var tip = V(0, 0.5, 0);
            for (var c1 = 0; c1 < n; c1++)
                triFace(bot[c1], bot[(c1 + 1) % n], tip);
        }
        else {
            for (var c2 = 0; c2 < n; c2++)
                quadFace(bot[c2], bot[(c2 + 1) % n], top[(c2 + 1) % n], top[c2]);
        }
    }
    else if (kind === 'sphere' || kind === 'hemisphere' || kind === 'cap') {
        var lon = 16, lat = 8;
        var minTheta = kind === 'cap' ? Math.acos(0.35) : 0;
        var maxTheta = kind === 'hemisphere' ? Math.PI / 2 : Math.PI;
        var rings = [];
        for (var li = 0; li <= lat; li++) {
            var th = minTheta + (maxTheta - minTheta) * (li / lat);
            var rr = Math.sin(th) * 0.5, yy = Math.cos(th) * 0.5;
            if (rr < 0.0001) {
                rings.push([V(0, yy, 0)]);
                continue;
            }
            rings.push(ring(lon, rr, yy));
        }
        for (var ri = 0; ri < rings.length - 1; ri++) {
            var ra = rings[ri], rbk = rings[ri + 1];
            if (ra.length === 1) {
                for (var j = 0; j < lon; j++)
                    triFace(ra[0], rbk[(j + 1) % lon], rbk[j]);
            }
            else if (rbk.length === 1) {
                for (var j2 = 0; j2 < lon; j2++)
                    triFace(ra[j2], ra[(j2 + 1) % lon], rbk[0]);
            }
            else {
                for (var j3 = 0; j3 < lon; j3++)
                    quadFace(ra[j3], ra[(j3 + 1) % lon], rbk[(j3 + 1) % lon], rbk[j3]);
            }
        }
        if (kind !== 'sphere') {
            var baseRing = rings[rings.length - 1];
            if (baseRing.length > 2)
                closeRing(baseRing, 0, true);
        }
    }
    else if (kind === 'ring') {
        var uN = 20, vN = 8, grid = [];
        for (var ui = 0; ui < uN; ui++) {
            var ua = ui / uN * Math.PI * 2, row = [];
            for (var vi = 0; vi < vN; vi++) {
                var va = vi / vN * Math.PI * 2;
                var rad = 0.32 + Math.cos(va) * 0.15;
                row.push(V(Math.cos(ua) * rad, Math.sin(va) * 0.15, Math.sin(ua) * rad));
            }
            grid.push(row);
        }
        for (var gi = 0; gi < uN; gi++) {
            for (var gj = 0; gj < vN; gj++) {
                quadFace(grid[gi][gj], grid[gi][(gj + 1) % vN], grid[(gi + 1) % uN][(gj + 1) % vN], grid[(gi + 1) % uN][gj]);
            }
        }
    }
    else {
        var fb = [V(-0.5, -0.5, -0.5), V(0.5, -0.5, -0.5), V(0.5, 0.5, -0.5), V(-0.5, 0.5, -0.5)];
        faces.push([fb[0], fb[1], fb[2], fb[3]]);
    }
    var edgeMap = {};
    faces.forEach(function (f, fi) {
        for (var i = 0; i < f.length; i++) {
            var a = f[i], b = f[(i + 1) % f.length];
            var key = a < b ? a + '_' + b : b + '_' + a;
            (edgeMap[key] = edgeMap[key] || []).push(fi);
        }
    });
    var edges = Object.keys(edgeMap).map(function (key) {
        var ab = key.split('_');
        return { a: +ab[0], b: +ab[1], f: edgeMap[key] };
    });
    var mesh = { verts: verts, faces: faces, edges: edges };
    solidMeshCache[kind] = mesh;
    return mesh;
}
function solidProject(el, mesh) {
    var cx = el.x + el.w / 2, cy = el.y + el.h / 2;
    var rx = (el.rotX || 0) * Math.PI / 180, ry = (el.rotY || 0) * Math.PI / 180;
    var cyy = Math.cos(ry), syy = Math.sin(ry), cxx = Math.cos(rx), sxx = Math.sin(rx);
    function rotPoint(v) {
        var x1 = v[0] * cyy - v[2] * syy;
        var z1 = v[0] * syy + v[2] * cyy;
        var y1 = v[1] * cxx - z1 * sxx;
        var z2 = v[1] * sxx + z1 * cxx;
        return [x1, y1, z2];
    }
    var pts3 = mesh.verts.map(rotPoint);
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pts3.forEach(function (p) {
        if (p[0] < minX)
            minX = p[0];
        if (p[0] > maxX)
            maxX = p[0];
        if (p[1] < minY)
            minY = p[1];
        if (p[1] > maxY)
            maxY = p[1];
    });
    var spanX = (maxX - minX) || 1, spanY = (maxY - minY) || 1;
    var midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    function mapPoint(p) {
        return {
            x: cx + ((p[0] - midX) / spanX) * el.w,
            y: cy - ((p[1] - midY) / spanY) * el.h,
            z: p[2]
        };
    }
    var flat = pts3.map(mapPoint);
    var faces = mesh.faces.map(function (f) {
        var a = pts3[f[0]], b = pts3[f[1]], c = pts3[f[2]];
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        return { nx: nx / len, ny: ny / len, nz: nz / len, z: (a[2] + b[2] + c[2]) / 3 };
    });
    return { flat: flat, faces: faces, rot: rotPoint, map: mapPoint };
}
function solidShadeColor(hex, f) {
    var h = String(hex || '#2DC360').replace('#', '');
    if (h.length === 3)
        h = h.split('').map(function (x) { return x + x; }).join('');
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b))
        return hex;
    function cl(v) { return Math.max(0, Math.min(255, Math.round(v))); }
    var k = 0.4 + f * 0.95;
    return 'rgb(' + cl(r * k) + ',' + cl(g * k) + ',' + cl(b * k) + ')';
}
