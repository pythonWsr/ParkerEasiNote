'use strict';
var PRST_MAP = {
    rect: 'rect', roundRect: 'roundRect', flowChartProcess: 'rect',
    ellipse: 'ellipse', circle: 'ellipse', donut: 'ellipse',
    triangle: 'triangle', rtTriangle: 'rtTriangle',
    diamond: 'diamond', pentagon: 'pentagon', hexagon: 'hexagon', octagon: 'octagon',
    star4: 'star5', star5: 'star5', star6: 'star6', star8: 'star6',
    rightArrow: 'rightArrow', leftArrow: 'leftArrow', upArrow: 'upArrow', downArrow: 'downArrow',
    chevron: 'chevron', parallelogram: 'parallelogram', trapezoid: 'trapezoid',
    plus: 'cross', mathPlus: 'cross', line: 'line', straightConnector1: 'line',
    bentConnector3: 'line', curvedConnector3: 'line'
};
var ANIM_EFFECT = {
    1: 'none', 2: 'fly', 3: 'wipe', 4: 'zoom', 5: 'fade', 6: 'zoom', 7: 'fly', 8: 'zoom',
    9: 'fade', 10: 'fade', 11: 'fade', 12: 'fly', 13: 'wipe', 14: 'wipe', 15: 'zoom',
    16: 'wipe', 17: 'zoom', 18: 'wipe', 19: 'zoom', 20: 'zoom', 21: 'zoom', 22: 'wipe',
    23: 'zoom', 24: 'fade', 25: 'fly', 26: 'zoom'
};
function isRoundRect(prstGeom) {
    if (getAttr(prstGeom, 'prst') !== 'roundRect')
        return false;
    var avLst = firstDirect(prstGeom, 'avLst');
    if (!avLst)
        return true;
    var gds = directChildren(avLst, 'gd');
    for (var i = 0; i < gds.length; i++) {
        if (getAttr(gds[i], 'name') === 'adj') {
            var fmla = getAttr(gds[i], 'fmla'), val = parseInt(fmla.replace('val ', ''), 10);
            if (val === 0)
                return false;
        }
    }
    return true;
}
function mapPrst(prst, prstGeom) {
    if (!prst)
        return '';
    if (prst === 'roundRect')
        return isRoundRect(prstGeom) ? 'roundRect' : 'rect';
    return PRST_MAP[prst] || 'rect';
}
function applyRunProps(rPr, target, defaultColor) {
    var sz = parseInt(getAttr(rPr, 'sz'), 10);
    if (sz > 0)
        target.fontSize = sz / 100 * 96 / 72;
    var b = getAttr(rPr, 'b');
    if (b === '1' || b === 'true')
        target.bold = true;
    else if (b === '0' || b === 'false')
        target.bold = false;
    var it = getAttr(rPr, 'i');
    if (it === '1' || it === 'true')
        target.italic = true;
    else if (it === '0' || it === 'false')
        target.italic = false;
    var u = getAttr(rPr, 'u');
    if (u && u !== 'none')
        target.underline = true;
    var latin = firstDirect(rPr, 'latin');
    if (latin) {
        var tf = getAttr(latin, 'typeface');
        if (tf)
            target.fontFamily = tf;
    }
    var sf = firstDirect(rPr, 'solidFill');
    if (sf) {
        var c = colorFromSolidFill(sf);
        if (c)
            target.color = c;
    }
}
function parseTextBody(txBody, style) {
    var result = { text: '', paragraphs: [], defaultColor: '#000000', defaultFontSize: 18, anchor: 'top', wrap: true };
    if (!txBody)
        return result;
    var fc = colorFromStyleRef(style, 'fontRef');
    if (fc && fc !== null)
        result.defaultColor = fc;
    var bodyPr = firstDirect(txBody, 'bodyPr');
    if (bodyPr) {
        var anc = getAttr(bodyPr, 'anchor');
        if (anc === 'ctr')
            result.anchor = 'middle';
        else if (anc === 'b')
            result.anchor = 'bottom';
        var wrapAttr = getAttr(bodyPr, 'wrap');
        if (wrapAttr === 'none')
            result.wrap = false;
    }
    var paras = directChildren(txBody, 'p'), allText = [];
    for (var i = 0; i < paras.length; i++) {
        var p = paras[i], pPr = firstDirect(p, 'pPr');
        var para = { text: '', fontSize: result.defaultFontSize, color: result.defaultColor, bold: false, italic: false, underline: false, fontFamily: '', align: 'left' };
        if (pPr) {
            var defRPr = firstDirect(pPr, 'defRPr');
            if (defRPr)
                applyRunProps(defRPr, para, result.defaultColor);
            var algn = getAttr(pPr, 'algn');
            if (algn === 'ctr')
                para.align = 'center';
            else if (algn === 'r')
                para.align = 'right';
            else if (algn === 'just')
                para.align = 'justify';
        }
        var kids = directChildren(p), paraText = '', firstRunStyleSet = false, segs = [], pending = '';
        function flushPending() { if (pending) {
            segs.push({ t: pending });
            pending = '';
        } }
        for (var k = 0; k < kids.length; k++) {
            var kn = kids[k], kln = getLocalName(kn);
            if (kln === 'r') {
                var rPr = firstDirect(kn, 'rPr');
                var runStyle = { fontSize: para.fontSize, color: para.color, bold: para.bold, italic: para.italic, underline: para.underline, fontFamily: para.fontFamily };
                if (rPr)
                    applyRunProps(rPr, runStyle, result.defaultColor);
                var t = firstDirect(kn, 't'), txt = t ? (t.textContent || '') : '';
                if (txt) {
                    paraText += txt;
                    pending += txt;
                    if (!firstRunStyleSet) {
                        para.fontSize = runStyle.fontSize;
                        para.color = runStyle.color;
                        para.bold = runStyle.bold;
                        para.italic = runStyle.italic;
                        para.underline = runStyle.underline;
                        para.fontFamily = runStyle.fontFamily;
                        firstRunStyleSet = true;
                    }
                }
            }
            else if (kln === 'br') {
                paraText += '\n';
                pending += '\n';
            }
            else if (kln === 'fld') {
                var ft = firstDirect(kn, 't');
                if (ft) {
                    paraText += (ft.textContent || '');
                    pending += (ft.textContent || '');
                }
            }
            else if (kln === 'AlternateContent' || kln === 'oMath' || kln === 'oMathPara') {
                /* Office 公式（OMML）：转成 LaTeX，后面交给本地 MathJax 画成 SVG */
                var om = (kln === 'oMath') ? kn : firstByLocalName(kn, 'oMath');
                if (om && window.PPTExt) {
                    var tex = PPTExt.ommlToTex(om);
                    if (tex) {
                        flushPending();
                        segs.push({ tex: tex });
                    }
                }
            }
        }
        flushPending();
        if (segs.length && segs.some(function (sg) { return !!sg.tex; }))
            para.segs = segs;
        para.text = paraText;
        allText.push(para);
    }
    var full = '';
    for (var m = 0; m < allText.length; m++) {
        if (m > 0)
            full += '\n';
        full += allText[m].text;
    }
    result.text = full;
    result.paragraphs = allText;
    if (allText.length > 0) {
        result.defaultFontSize = allText[0].fontSize;
        result.defaultColor = allText[0].color;
    }
    return result;
}
function collectShapeItems(parent, baseX, baseY, items) {
    var ch = parent.childNodes;
    for (var i = 0; i < ch.length; i++) {
        var n = ch[i];
        if (n.nodeType !== 1)
            continue;
        var ln = getLocalName(n);
        if (ln === 'sp' || ln === 'pic' || ln === 'cxnSp' || ln === 'graphicFrame') {
            items.push({ type: ln, node: n, offsetX: baseX, offsetY: baseY });
        }
        else if (ln === 'grpSp') {
            var grpSpPr = firstDirect(n, 'grpSpPr'), xfrm = grpSpPr ? firstDirect(grpSpPr, 'xfrm') : null;
            var off = xfrm ? firstDirect(xfrm, 'off') : null;
            var gx = off ? emuToPx(getAttr(off, 'x')) : 0, gy = off ? emuToPx(getAttr(off, 'y')) : 0;
            collectShapeItems(n, baseX + gx, baseY + gy, items);
        }
    }
}
function parseGraphicFrame(zip, item, relsDoc, slideDir, docIndex) {
    var node = item.node;
    try {
        var xfrm = firstDirect(node, 'xfrm') || firstByLocalName(node, 'xfrm');
        var off = xfrm ? firstDirect(xfrm, 'off') : null;
        var ext = xfrm ? firstDirect(xfrm, 'ext') : null;
        var x = (off ? emuToPx(getAttr(off, 'x')) : 0) + item.offsetX;
        var y = (off ? emuToPx(getAttr(off, 'y')) : 0) + item.offsetY;
        var w = ext ? emuToPx(getAttr(ext, 'cx')) : 0;
        var h = ext ? emuToPx(getAttr(ext, 'cy')) : 0;
        if (!(w > 0))
            w = 400;
        if (!(h > 0))
            h = 200;
        var cNvPr = firstByLocalName(node, 'cNvPr');
        var id = (cNvPr && getAttr(cNvPr, 'id')) || ('gf_' + docIndex);
        var base = { id: id, x: x, y: y, w: w, h: h, rot: 0, borderWidth: 0, borderColor: 'none',
            fillColor: null, fillGradient: null, shapeType: '' };
        if (!window.PPTExt)
            return Promise.resolve(null);
        var gd = firstByLocalName(node, 'graphicData');
        var uri = gd ? getAttr(gd, 'uri') : '';
        if (/table/i.test(uri)) {
            var tbl = gd ? firstByLocalName(gd, 'tbl') : null;
            return tbl ? Promise.resolve(PPTExt.tableShape(tbl, base)) : Promise.resolve(null);
        }
        if (/diagram/i.test(uri)) {
            var relIds = gd ? firstByLocalName(gd, 'relIds') : null;
            var dmId = relIds ? getAttr(relIds, 'r:dm') : '';
            var target = dmId ? resolveRel(relsDoc, dmId) : '';
            if (!target)
                return Promise.resolve(null);
            var dpath = normalizePath(slideDir + '/x', target);
            return readZipText(zip, dpath).then(function (xml) { return PPTExt.smartartShape(xml, base); })
                .catch(function () { return null; });
        }
        if (/chart/i.test(uri)) {
            var chNode = gd ? firstByLocalName(gd, 'chart') : null;
            var cRid = chNode ? getAttr(chNode, 'r:id') : '';
            var cTgt = cRid ? resolveRel(relsDoc, cRid) : '';
            if (!cTgt)
                return Promise.resolve(null);
            var cpath = normalizePath(slideDir + '/x', cTgt);
            return readZipText(zip, cpath).then(function (xml) { return PPTExt.chartShape(xml, base); })
                .catch(function () { return null; });
        }
        return Promise.resolve(null);
    }
    catch (e) {
        console.warn('graphicFrame parse error:', e);
        return Promise.resolve(null);
    }
}
function parseShapeItem(zip, item, relsDoc, slideDir, docIndex, slideW, slideH) {
    if (item.type === 'graphicFrame')
        return parseGraphicFrame(zip, item, relsDoc, slideDir, docIndex);
    try {
        var node = item.node, isPic = item.type === 'pic', isCxn = item.type === 'cxnSp';
        var spPr = firstDirect(node, 'spPr'), xfrm = spPr ? firstDirect(spPr, 'xfrm') : null;
        var off = xfrm ? firstDirect(xfrm, 'off') : null, ext = xfrm ? firstDirect(xfrm, 'ext') : null;
        var x = (off ? emuToPx(getAttr(off, 'x')) : 0) + item.offsetX;
        var y = (off ? emuToPx(getAttr(off, 'y')) : 0) + item.offsetY;
        var w = ext ? emuToPx(getAttr(ext, 'cx')) : 0, h = ext ? emuToPx(getAttr(ext, 'cy')) : 0;
        if (isCxn && h < 2)
            h = 2;
        if (isCxn && w < 2)
            w = 2;
        var nvSpPr = firstDirect(node, 'nvSpPr') || firstDirect(node, 'nvPicPr') || firstDirect(node, 'nvCxnSpPr');
        var cNvPr = nvSpPr ? firstDirect(nvSpPr, 'cNvPr') : null;
        var shapeId = cNvPr ? getAttr(cNvPr, 'id') : '';
        if (!shapeId)
            shapeId = 'shape_' + docIndex;
        var style = firstDirect(node, 'style'), fillInfo = resolveFill(spPr, style), lineInfo = resolveLine(spPr, style);
        if (lineInfo.width > 5)
            lineInfo.width = 5;
        var shapeType = '', prstGeom = spPr ? firstDirect(spPr, 'prstGeom') : null;
        if (prstGeom) {
            var prst = getAttr(prstGeom, 'prst');
            shapeType = mapPrst(prst, prstGeom);
        }
        var rotDeg = 0;
        if (xfrm) {
            var rotVal = parseInt(getAttr(xfrm, 'rot'), 10);
            if (!isNaN(rotVal))
                rotDeg = rotVal / 60000;
        }
        var base = {
            id: shapeId, x: x, y: y, w: w, h: h,
            fillColor: fillInfo.color || null, fillGradient: fillInfo.gradient || null,
            borderColor: lineInfo.color, borderWidth: lineInfo.width, dash: lineInfo.dash,
            rot: rotDeg, shapeType: shapeType
        };
        if (isPic) {
            var blipFill = firstDirect(node, 'blipFill');
            var blip = blipFill ? firstDirect(blipFill, 'blip') : firstDirect(node, 'blip');
            var rId = blip ? (getAttr(blip, 'r:embed') || getAttr(blip, 'embed')) : '';
            var target = rId ? resolveRel(relsDoc, rId) : '';
            var posterPath = target ? normalizePath(slideDir + '/x', target) : '';
            /* 视频 / 音频：p:pic 里挂 a:videoFile 或 a:audioFile，真正的媒体在 rels 里 */
            var nvPicPr = firstDirect(node, 'nvPicPr');
            var nvPr = nvPicPr ? firstDirect(nvPicPr, 'nvPr') : null;
            var mediaNode = nvPr ? (firstDirect(nvPr, 'videoFile') || firstDirect(nvPr, 'audioFile')) : null;
            if (mediaNode) {
                var isVideo = getLocalName(mediaNode) === 'videoFile';
                var mRid = getAttr(mediaNode, 'r:link') || getAttr(mediaNode, 'link') || getAttr(mediaNode, 'r:embed');
                var mTarget = mRid ? resolveRel(relsDoc, mRid) : '';
                if (!mTarget)
                    return Promise.resolve(null);
                var mediaPath = normalizePath(slideDir + '/x', mTarget);
                return Promise.resolve(Object.assign({}, base, {
                    type: 'media', mediaKind: isVideo ? 'video' : 'audio',
                    mediaPath: mediaPath, mime: guessMime(mediaPath),
                    imgPath: posterPath, posterMime: posterPath ? guessMime(posterPath) : ''
                }));
            }
            if (!posterPath)
                return Promise.resolve(Object.assign({}, base, { type: 'shape', text: '', paragraphs: [] }));
            /* 图片延后解码：先出结构，滑到这一页时再读 zip，避免一次性解析全部图片 */
            return Promise.resolve(Object.assign({}, base, { type: 'image', imgPath: posterPath, mime: guessMime(posterPath) }));
        }
        var txBody = firstDirect(node, 'txBody'), textInfo = parseTextBody(txBody, style);
        if (w <= 0 || h <= 0) {
            if (textInfo.text && textInfo.text.trim()) {
                w = w > 0 ? w : 600;
                h = h > 0 ? h : 100;
                var ph = firstByLocalName(node, 'ph');
                var phType = ph ? getAttr(ph, 'type') : '';
                if (phType === 'title' || phType === 'ctrTitle') {
                    x = x > 0 ? x : (slideW - w) / 2;
                    y = y > 0 ? y : slideH * 0.07;
                }
                else if (phType === 'subTitle') {
                    x = x > 0 ? x : (slideW - w) / 2;
                    y = y > 0 ? y : slideH * 0.2;
                }
                else {
                    x = x > 0 ? x : (slideW - w) / 2;
                    y = y > 0 ? y : slideH * 0.5;
                }
            }
            else {
                return Promise.resolve(null);
            }
        }
        var hasMath = (textInfo.paragraphs || []).some(function (pp) { return !!(pp.segs && pp.segs.length); });
        if (!textInfo.text && !hasMath && !fillInfo.color && !fillInfo.gradient && !lineInfo.color && !isCxn)
            return Promise.resolve(null);
        return Promise.resolve(Object.assign({}, base, {
            type: (textInfo.text || hasMath) ? 'text' : 'shape',
            x: x, y: y, w: w, h: h,
            text: textInfo.text, paragraphs: textInfo.paragraphs,
            anchor: textInfo.anchor, wrap: textInfo.wrap
        }));
    }
    catch (e) {
        console.warn('Shape parse error:', e);
        return Promise.resolve(null);
    }
}
function animEffectOf(par) {
    try {
        var cTns = allByLocalName(par, 'cTn');
        for (var i = 0; i < cTns.length; i++) {
            if (getAttr(cTns[i], 'presetClass') !== 'entr')
                continue;
            var pid = parseInt(getAttr(cTns[i], 'presetID'), 10);
            var name = ANIM_EFFECT[pid];
            if (name)
                return name;
        }
        if (firstByLocalName(par, 'animEffect'))
            return 'fade';
        if (firstByLocalName(par, 'animRot'))
            return 'zoom';
        if (firstByLocalName(par, 'anim'))
            return 'fly';
    }
    catch (e) { }
    return 'fade';
}
function parseAnimation(slideDoc, shapes) {
    var steps = [], animatedIds = {};
    try {
        var timing = firstByLocalName(slideDoc, 'timing');
        if (timing) {
            var allSpTgts = allByLocalName(timing, 'spTgt');
            for (var i = 0; i < allSpTgts.length; i++) {
                var spid = getAttr(allSpTgts[i], 'spid');
                if (spid)
                    animatedIds[spid] = true;
            }
            var mainSeq = null, allCTn = allByLocalName(timing, 'cTn');
            for (var j = 0; j < allCTn.length; j++) {
                if (getAttr(allCTn[j], 'nodeType') === 'mainSeq') {
                    mainSeq = allCTn[j];
                    break;
                }
            }
            if (mainSeq) {
                var childTnLst = firstDirect(mainSeq, 'childTnLst');
                if (childTnLst) {
                    var clickPars = directChildren(childTnLst, 'par');
                    for (var p = 0; p < clickPars.length; p++) {
                        var stepIds = [], innerSpTgts = allByLocalName(clickPars[p], 'spTgt');
                        for (var t = 0; t < innerSpTgts.length; t++) {
                            var pid = getAttr(innerSpTgts[t], 'spid');
                            if (pid)
                                stepIds.push(pid);
                        }
                        if (stepIds.length > 0)
                            steps.push({ shapeIds: stepIds, effect: animEffectOf(clickPars[p]) });
                    }
                }
            }
        }
    }
    catch (e) {
        console.warn('Anim parse error', e);
    }
    var immediateIds = [];
    for (var s = 0; s < shapes.length; s++) {
        if (!animatedIds[shapes[s].id])
            immediateIds.push(shapes[s].id);
    }
    if (steps.length === 0 && shapes.length > 0 && Object.keys(animatedIds).length > 0) {
        immediateIds = shapes.map(function (s) { return s.id; });
    }
    return { steps: steps, immediateIds: immediateIds };
}
function extractBgColorOrImg(bgNode, slideDir, relsDoc) {
    var bgData = { color: '#ffffff', image: null, imagePath: null };
    if (!bgNode)
        return Promise.resolve(bgData);
    var bgPr = firstDirect(bgNode, 'bgPr');
    if (!bgPr)
        return Promise.resolve(bgData);
    var sf = firstDirect(bgPr, 'solidFill');
    if (sf) {
        var c = colorFromSolidFill(sf);
        if (c)
            bgData.color = c;
    }
    var bf = firstDirect(bgPr, 'blipFill');
    if (bf) {
        var blip = firstDirect(bf, 'blip');
        var rId = blip ? (getAttr(blip, 'r:embed') || getAttr(blip, 'embed')) : '';
        if (rId && relsDoc) {
            var target = resolveRel(relsDoc, rId);
            if (target)
                bgData.imagePath = normalizePath(slideDir + '/x', target);
        }
    }
    return Promise.resolve(bgData);
}
