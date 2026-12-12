'use strict';
function thumbPoly(tc, kind, w, h) {
    if (kind === 'ellipse' || kind === 'circle') {
        tc.beginPath();
        tc.ellipse(w / 2, h / 2, Math.max(0.3, w / 2), Math.max(0.3, h / 2), 0, 0, Math.PI * 2);
        return;
    }
    if (kind === 'square') {
        var sd = Math.min(w, h);
        tc.beginPath();
        tc.rect((w - sd) / 2, (h - sd) / 2, sd, sd);
        return;
    }
    if (kind === 'roundRect') {
        var r = Math.min(w, h) * 0.16;
        tc.beginPath();
        if (tc.roundRect)
            tc.roundRect(0, 0, w, h, r);
        else
            tc.rect(0, 0, w, h);
        return;
    }
    if (kind === 'line') {
        tc.beginPath();
        tc.moveTo(0, h / 2);
        tc.lineTo(w, h / 2);
        return;
    }
    var pts = shapePolygon(kind, w, h);
    tc.beginPath();
    for (var i = 0; i < pts.length; i++) {
        if (i === 0)
            tc.moveTo(pts[i][0], pts[i][1]);
        else
            tc.lineTo(pts[i][0], pts[i][1]);
    }
    tc.closePath();
}
function thumbText(tc, text, x, y, maxW, lineH, maxLines) {
    var lines = String(text || '').split('\n');
    var out = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (!line) {
            out.push('');
            continue;
        }
        var cur = '';
        for (var c = 0; c < line.length; c++) {
            var test = cur + line.charAt(c);
            if (tc.measureText(test).width > maxW && cur) {
                out.push(cur);
                cur = line.charAt(c);
            }
            else
                cur = test;
        }
        out.push(cur);
    }
    var shown = out.slice(0, maxLines || 3);
    shown.forEach(function (l, i) { tc.fillText(l, x, y + i * lineH); });
}
/* ===== 目录缩略图 =====
   1) 页面参数只在打开时算一次，按页比例占位，先出列表再逐帧画内容，长课件不卡；
   2) 关闭状态下的刷新只置脏标记，等下次打开再画，避免每加一页就全量重绘；
   3) 图片未解码时先占位，解码完成后单独重绘这一张，不会出现“加载异常”的空白缩略图。 */
var thumbRaf = 0;
var thumbToken = 0;
function pageSetNow() {
    var isPpt = (S.mode === 'ppt' && S.ppt);
    var isPrep = (S.mode === 'prep' && S.prep);
    var isDoc = (S.mode === 'doc' && S.doc);
    var list = isPpt ? S.ppt.slides : (isPrep ? S.prep.pages : (isDoc ? S.doc.pages : S.pages));
    var cur = isPpt ? S.slideIdx : (isPrep ? S.prepIdx : (isDoc ? S.docIdx : S.pageIdx));
    var baseW = isPpt ? S.ppt.width : (isPrep ? S.prep.w : (isDoc ? S.doc.w : CW));
    var baseH = isPpt ? S.ppt.height : (isPrep ? S.prep.h : (isDoc ? S.doc.h : CH));
    if (!baseW || !baseH) {
        baseW = 16;
        baseH = 9;
    }
    return {
        kind: isPpt ? 'ppt' : (isPrep ? 'prep' : (isDoc ? 'doc' : 'wb')),
        list: list || [], cur: cur, baseW: baseW, baseH: baseH
    };
}
function updatePageThumbnails() {
    if (!D.drawerBody)
        return;
    /* 抽屉关着就不用画，记个标记，等打开时统一生成 */
    if (!D.drawer.classList.contains('open')) {
        S.thumbDirty = true;
        return;
    }
    buildThumbList();
}
function buildThumbList() {
    var token = ++thumbToken;
    if (thumbRaf) {
        cancelAnimationFrame(thumbRaf);
        thumbRaf = 0;
    }
    S.thumbDirty = false;
    var set = pageSetNow();
    D.drawerBody.innerHTML = '';
    D.drawerBody.scrollTop = 0;
    if (!set.list.length)
        return;
    var ratio = set.baseH / Math.max(1, set.baseW);
    var padTop = Math.max(38, Math.min(135, ratio * 100));
    var frag = document.createDocumentFragment();
    var items = [];
    set.list.forEach(function (pg, i) {
        var div = document.createElement('div');
        div.className = 'thumb' + (i === set.cur ? ' active' : '');
        div.style.paddingTop = padTop + '%';
        var c = document.createElement('canvas');
        div.appendChild(c);
        div.onclick = function () {
            closeDrawer();
            if (set.kind === 'ppt') {
                S.slideIdx = i;
                renderPPT();
            }
            else if (set.kind === 'prep') {
                S.prepIdx = i;
                S.prepSel = null;
                renderPrep();
            }
            else if (set.kind === 'doc') {
                S.docIdx = i;
                renderDoc();
            }
            else {
                S.pageIdx = i;
                updateBg();
                redraw();
                updatePageInd();
            }
        };
        frag.appendChild(div);
        items.push({ div: div, canvas: c, pg: pg, repaint: 0 });
    });
    D.drawerBody.appendChild(frag);
    var idx = 0;
    var now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };
    function step() {
        if (token !== thumbToken)
            return;
        /* 中途关掉抽屉就不再继续画，省下算力 */
        if (!D.drawer.classList.contains('open')) {
            thumbRaf = 0;
            return;
        }
        var t0 = now();
        while (idx < items.length) {
            paintThumb(items[idx], set, token);
            idx++;
            if (now() - t0 > 10)
                break; /* 每帧最多画 10ms，滚动不会被抢 */
        }
        if (idx < items.length)
            thumbRaf = requestAnimationFrame(step);
        else
            thumbRaf = 0;
    }
    step();
}
/* 画一张缩略图；图片异步解码完成后再补画一次 */
function paintThumb(item, set, token) {
    var div = item.div, c = item.canvas;
    if (!div || div.isConnected === false)
        return;
    var cw = Math.max(1, Math.round(div.clientWidth || 240));
    var ch = Math.max(1, Math.round(div.clientHeight || 135));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
    if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
    }
    var tc = c.getContext('2d');
    tc.setTransform(dpr, 0, 0, dpr, 0, 0);
    tc.clearRect(0, 0, cw, ch);
    var pg = item.pg || {};
    var baseW = set.baseW, baseH = set.baseH;
    var fit = Math.min(cw / baseW, ch / baseH);
    var dw = Math.max(1, baseW * fit), dh = Math.max(1, baseH * fit);
    var ox = (cw - dw) / 2, oy = (ch - dh) / 2;
    var repaint = function () {
        if (item.repaint >= 3)
            return;
        item.repaint++;
        if (token === thumbToken)
            paintThumb(item, set, token);
    };
    var drawImg = function (src, x, y, w, h) {
        if (!src)
            return;
        var im = new Image();
        var used = false;
        im.onload = function () {
            if (used)
                return;
            used = true;
            try {
                tc.drawImage(im, x, y, w, h);
            }
            catch (e) { }
            repaint();
        };
        im.onerror = function () { used = true; };
        im.src = src;
        if (im.complete && im.naturalWidth) {
            try {
                tc.drawImage(im, x, y, w, h);
            }
            catch (e) { }
            used = true;
        }
    };
    /* 页面底色铺满整块，避免出现刺眼的黑边 */
    var bgColor = set.kind === 'ppt' ? ((pg.bg && pg.bg.color) || '#ffffff')
        : set.kind === 'prep' ? (pg.bg || '#ffffff')
            : set.kind === 'doc' ? '#ffffff'
                : (pg.bg || '#0F261E');
    tc.fillStyle = bgColor;
    tc.fillRect(0, 0, cw, ch);
    if (set.kind === 'doc' && pg && pg.src) {
        drawImg(pg.src, ox, oy, dw, dh);
        return;
    }
    if (set.kind === 'ppt') {
        /* 幻灯片图片是按需从压缩包里解码的：缩略图要主动触发一次，解完再补画，
           否则没翻到过的页面会一直是空白缩略图 */
        var needBg = !!(pg.bg && pg.bg.imagePath && !pg.bg.image);
        if (needBg)
            ensureSlideImages(pg);
        (pg.shapes || []).forEach(function (s) {
            if (s && s.type === 'image' && !s.src && s.imgPath) {
                resolveShapeImage(s).then(function (src) { if (src)
                    repaint(); }).catch(function () { });
            }
        });
        if (needBg) {
            var tries = 0;
            (function pollBg() {
                if (token !== thumbToken)
                    return;
                if (pg.bg && pg.bg.image) {
                    repaint();
                    return;
                }
                if (++tries < 12)
                    setTimeout(pollBg, 220);
            })();
        }
        if (pg.bg && pg.bg.image)
            drawImg(pg.bg.image, ox, oy, dw, dh);
        (pg.shapes || []).forEach(function (s) {
            tc.save();
            tc.translate(ox + (s.x + s.w / 2) * fit, oy + (s.y + s.h / 2) * fit);
            if (s.rot)
                tc.rotate(s.rot * Math.PI / 180);
            tc.translate(-(s.w / 2) * fit, -(s.h / 2) * fit);
            var w = Math.max(1, s.w * fit), h = Math.max(1, s.h * fit);
            thumbPoly(tc, s.shapeType || 'rect', w, h);
            if (s.type === 'image') {
                if (s.src)
                    drawImg(s.src, 0, 0, w, h);
                else {
                    tc.fillStyle = 'rgba(150,163,175,.4)';
                    tc.fill();
                }
            }
            else if (s.type === 'table' && s.rows) {
                /* 缩略图只勾格子骨架，够看清版式即可 */
                tc.fillStyle = '#fff';
                tc.fillRect(0, 0, w, h);
                tc.strokeStyle = 'rgba(0,0,0,.35)';
                tc.lineWidth = Math.max(0.4, fit);
                var ty = 0, totH = 0;
                s.rows.forEach(function (r) { totH += Math.max(8, r.h); });
                s.rows.forEach(function (r) {
                    var rh = Math.max(8, r.h) / (totH || 1) * h;
                    tc.beginPath();
                    tc.moveTo(0, ty);
                    tc.lineTo(w, ty);
                    tc.stroke();
                    ty += rh;
                });
                tc.beginPath();
                tc.moveTo(0, h);
                tc.lineTo(w, h);
                tc.stroke();
                if (s.colW && s.colW.length) {
                    var totW = s.colW.reduce(function (a, b) { return a + b; }, 0) || 1, cx2 = 0;
                    s.colW.slice(0, -1).forEach(function (cw) {
                        cx2 += cw / totW * w;
                        tc.beginPath();
                        tc.moveTo(cx2, 0);
                        tc.lineTo(cx2, h);
                        tc.stroke();
                    });
                }
            }
            else if (s.type === 'smartart' && s.nodes) {
                tc.fillStyle = '#4472C4';
                s.nodes.forEach(function (nd) {
                    tc.fillStyle = ['#4472C4', '#5B9BD5', '#8FAADC', '#B4C7E7'][nd.depth % 4];
                    tc.fillRect(nd.x / s.w * w, nd.y / s.h * h, Math.max(1, nd.w / s.w * w), Math.max(1, nd.h / s.h * h));
                });
            }
            else if (s.type === 'chart' && s.series) {
                tc.fillStyle = '#fff';
                tc.fillRect(0, 0, w, h);
                var mx = 0;
                s.series.forEach(function (se) { se.values.forEach(function (v) { mx = Math.max(mx, v); }); });
                mx = mx || 1;
                if (s.chartKind === 'pie' || s.chartKind === 'doughnut') {
                    tc.fillStyle = '#4472C4';
                    tc.beginPath();
                    tc.moveTo(w / 2, h / 2);
                    tc.arc(w / 2, h / 2, Math.min(w, h) / 2 - 1, 0, Math.PI * 1.5);
                    tc.closePath();
                    tc.fill();
                }
                else {
                    var vals = (s.series[0] && s.series[0].values) || [];
                    var slot = w / Math.max(1, vals.length);
                    tc.fillStyle = '#4472C4';
                    vals.forEach(function (v, i) {
                        var bh = Math.max(0, v) / mx * (h * 0.8);
                        tc.fillRect(i * slot + slot * 0.2, h - bh, Math.max(0.6, slot * 0.6), bh);
                    });
                }
            }
            else if (s.fillColor) {
                tc.fillStyle = s.fillColor;
                tc.fill();
            }
            if (s.borderColor && s.borderWidth > 0) {
                tc.strokeStyle = s.borderColor;
                tc.lineWidth = Math.max(0.5, s.borderWidth * fit);
                tc.stroke();
            }
            if (s.type === 'text') {
                var paras = s.paragraphs && s.paragraphs.length ? s.paragraphs : [{ text: s.text }];
                var phh = Math.max(3, (paras[0].fontSize || 18) * fit);
                var yy = Math.max(phh, h * 0.28);
                paras.slice(0, 6).forEach(function (pp) {
                    tc.fillStyle = pp.color || '#333';
                    tc.font = (pp.bold ? 'bold ' : '') + phh + 'px sans-serif';
                    tc.textBaseline = 'alphabetic';
                    thumbText(tc, pp.text, 2, yy, Math.max(4, w - 4), phh * 1.25, 2);
                    yy += phh * 1.35 * 2;
                });
            }
            tc.restore();
        });
    }
    else if (set.kind === 'prep') {
        (pg.elements || []).forEach(function (el) {
            tc.save();
            tc.translate(ox, oy);
            var x = el.x * fit, y = el.y * fit, w = Math.max(1, el.w * fit), h = Math.max(1, el.h * fit);
            if (el.type === 'shape') {
                tc.translate(x + w / 2, y + h / 2);
                tc.translate(-w / 2, -h / 2);
                thumbPoly(tc, el.kind, w, h);
                if (el.fill && el.fill !== 'none') {
                    tc.fillStyle = el.fill;
                    tc.fill();
                }
                if (el.stroke && el.stroke !== 'none') {
                    tc.strokeStyle = el.stroke;
                    tc.lineWidth = Math.max(0.4, (el.strokeWidth || 1) * fit);
                    tc.stroke();
                }
            }
            else if (el.type === 'text') {
                var fs = Math.max(2.5, (el.fontSize || 28) * fit);
                tc.fillStyle = el.color || '#1b1b1b';
                tc.font = (el.bold ? 'bold ' : '') + fs + 'px sans-serif';
                thumbText(tc, el.text, x + 1, y + fs, Math.max(4, w - 2), fs * 1.3, Math.max(1, Math.floor(h / (fs * 1.3))));
            }
            else if (el.type === 'image' && el.src) {
                drawImg(el.src, x, y, w, h);
            }
            tc.restore();
        });
        /* 批注笔迹 */
        if (pg.ink && pg.ink.length) {
            pg.ink.forEach(function (st) {
                tc.save();
                tc.translate(ox, oy);
                tc.scale(fit, fit);
                tc.globalCompositeOperation = (st.type === 'eraser') ? 'destination-out' : 'source-over';
                paintOne(tc, st);
                tc.restore();
            });
        }
    }
    else if (set.kind === 'doc') {
        var tmp = document.createElement('div');
        tmp.innerHTML = pg.html || '';
        var txt = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
        tc.fillStyle = '#dbe3ea';
        for (var li = 0; li < 12; li++) {
            var ly = oy + dh * 0.12 + li * (dh * 0.072);
            if (ly > oy + dh - 4)
                break;
            var lw = dw * (li === 0 ? 0.55 : 0.78) * (0.7 + (li % 3) * 0.1);
            tc.fillRect(ox + dw * 0.08, ly, lw, 1.6);
        }
        if (txt) {
            tc.fillStyle = '#9aa7b3';
            tc.font = '5px sans-serif';
            thumbText(tc, txt.slice(0, 60), ox + dw * 0.08, oy + dh * 0.08, dw * 0.84, 7, 1);
        }
    }
    else {
        var sx = dw / Math.max(1, baseW), sy = dh / Math.max(1, baseH);
        var inkCv = null, inkTc = null;
        var inkLayer = function () {
            if (inkTc)
                return inkTc;
            inkCv = document.createElement('canvas');
            inkCv.width = Math.max(1, Math.round(dw * dpr));
            inkCv.height = Math.max(1, Math.round(dh * dpr));
            inkTc = inkCv.getContext('2d');
            inkTc.setTransform(dpr, 0, 0, dpr, 0, 0);
            return inkTc;
        };
        (pg.elements || []).forEach(function (el) {
            if (el.type === 'image') {
                var src = el.src || (el.img && el.img.src) || '';
                if (src)
                    drawImg(src, ox + el.x * sx, oy + el.y * sy, el.w * sx, el.h * sy);
            }
            else if (el.type === 'shape') {
                /* 形状全走 thumbPoly：以前只认矩形/圆/三角，其余形状在缩略图里是空的 */
                tc.save();
                var l = Math.min(el.startX, el.endX) * sx, t2 = Math.min(el.startY, el.endY) * sy;
                var ww = Math.abs(el.endX - el.startX) * sx, hh = Math.abs(el.endY - el.startY) * sy;
                tc.translate(ox + l, oy + t2);
                thumbPoly(tc, el.shapeType || 'rect', Math.max(0.6, ww), Math.max(0.6, hh));
                tc.strokeStyle = el.color;
                tc.lineWidth = Math.max(0.6, el.thickness * sx * 0.8);
                tc.stroke();
                tc.restore();
            }
            else if (el.type === 'pen' || el.type === 'eraser' || el.type === 'solid' || el.type === 'mask') {
                var ic2 = inkLayer();
                ic2.save();
                ic2.setTransform(dpr * sx, 0, 0, dpr * sy, 0, 0);
                ic2.globalCompositeOperation = (el.type === 'eraser' || el.type === 'mask') ? 'destination-out' : 'source-over';
                paintOne(ic2, el);
                ic2.restore();
            }
        });
        if (inkCv) {
            tc.save();
            tc.setTransform(dpr, 0, 0, dpr, 0, 0);
            tc.drawImage(inkCv, ox, oy, dw, dh);
            tc.restore();
        }
    }
    /* 页面边界：白底页面在深色抽屉里也能看清范围 */
    tc.setTransform(dpr, 0, 0, dpr, 0, 0);
    tc.strokeStyle = 'rgba(128,148,166,.35)';
    tc.lineWidth = 1;
    tc.strokeRect(ox + 0.5, oy + 0.5, Math.max(1, dw - 1), Math.max(1, dh - 1));
}
