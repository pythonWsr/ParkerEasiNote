'use strict';
function importPptx(f) {
    toast('正在解析 PPT，请稍候…', 'fa-spinner');
    var t0 = Date.now();
    parsePPTX(f).then(function (data) {
        if (!data.slides.length) {
            toast('未解析到幻灯片', 'fa-exclamation-triangle');
            return;
        }
        exitPrepSilent();
        S.ppt = data;
        S.mode = 'ppt';
        S.slideIdx = 0;
        S.tool = 'pen';
        clearHistStacks();
        resetHistory();
        S.selection.object = null;
        document.body.classList.add('ppt-mode');
        document.body.classList.remove('prep-mode', 'doc-mode');
        $('menu-exit-ppt').classList.remove('hidden');
        updatePptUi(true);
        renderPPT();
        toast('PPT 加载成功（' + data.slides.length + ' 页，' + (Date.now() - t0) + 'ms）', 'fa-check');
    }).catch(function (err) {
        console.error(err);
        toast('PPT 解析失败：' + err.message, 'fa-exclamation-triangle');
    });
}
D.filePpt.onchange = function (e) {
    var f = e.target.files[0];
    D.filePpt.value = '';
    openAnyFile(f);
};
D.fileAny.onchange = function (e) {
    var f = e.target.files[0];
    D.fileAny.value = '';
    openAnyFile(f);
};
D.filePrepImage.onchange = function (e) {
    var f = e.target.files[0];
    D.filePrepImage.value = '';
    if (f)
        insertImageFile(f);
};
/* 把 ZipKit 适配成和 JSZip 一致的 file()/async() 接口，PPT 解析可脱离 JSZip 运行 */
function parsePPTX(file) {
    return openZipLike(file).then(function (zip) {
        PPT_THEME_COLORS = {};
        return readZipText(zip, 'ppt/theme/theme1.xml').then(function (themeXml) {
            if (themeXml) {
                var doc = parseXml(themeXml), clrScheme = doc ? firstByLocalName(doc, 'clrScheme') : null;
                if (clrScheme) {
                    var names = directChildren(clrScheme);
                    for (var i = 0; i < names.length; i++) {
                        var key = getLocalName(names[i]), srgb = firstDirect(names[i], 'srgbClr');
                        if (srgb) {
                            var v = getAttr(srgb, 'val');
                            if (v)
                                PPT_THEME_COLORS[key] = '#' + v;
                            continue;
                        }
                        var sys = firstDirect(names[i], 'sysClr');
                        if (sys) {
                            var last = getAttr(sys, 'lastClr');
                            if (last)
                                PPT_THEME_COLORS[key] = '#' + last;
                        }
                    }
                }
            }
            return readZipText(zip, 'ppt/presentation.xml');
        }).then(function (presXml) {
            var presDoc = parseXml(presXml);
            var sldSz = presDoc ? firstByLocalName(presDoc, 'sldSz') : null;
            var slideW = sldSz ? emuToPx(getAttr(sldSz, 'cx')) : 960;
            var slideH = sldSz ? emuToPx(getAttr(sldSz, 'cy')) : 540;
            if (slideW < 10)
                slideW = 960;
            if (slideH < 10)
                slideH = 540;
            return readZipText(zip, 'ppt/_rels/presentation.xml.rels').then(function (presRelsXml) {
                var presRelsDoc = parseXml(presRelsXml);
                var sldIdLst = presDoc ? firstByLocalName(presDoc, 'sldIdLst') : null;
                var sldIds = sldIdLst ? allByLocalName(sldIdLst, 'sldId') : [];
                var slidePaths = [];
                for (var i = 0; i < sldIds.length; i++) {
                    var rId = getAttr(sldIds[i], 'r:id') || getAttr(sldIds[i], 'id');
                    var target = resolveRel(presRelsDoc, rId);
                    if (target)
                        slidePaths.push(normalizePath('ppt/presentation.xml', target));
                }
                return Promise.all(slidePaths.map(function (slidePath, index) {
                    return readZipText(zip, slidePath).then(function (slideXml) {
                        var slideDoc = parseXml(slideXml);
                        if (!slideDoc)
                            return { index: index, shapes: [], elements: [] };
                        var slideDir = slidePath.substring(0, slidePath.lastIndexOf('/'));
                        var slideName = slidePath.substring(slidePath.lastIndexOf('/') + 1);
                        var relsPath = slideDir + '/_rels/' + slideName + '.rels';
                        return readZipText(zip, relsPath).then(function (relsXml) {
                            var relsDoc = parseXml(relsXml);
                            var spTree = firstByLocalName(slideDoc, 'spTree');
                            if (!spTree)
                                return { index: index, shapes: [], elements: [], bg: { color: '#fff' } };
                            var bgNode = firstByLocalName(slideDoc, 'bg');
                            return extractBgColorOrImg(bgNode, slideDir, relsDoc).then(function (bgData) {
                                var items = [];
                                collectShapeItems(spTree, 0, 0, items);
                                return Promise.all(items.map(function (item, idx) { return parseShapeItem(zip, item, relsDoc, slideDir, idx, slideW, slideH); })).then(function (parsed) {
                                    var shapes = parsed.filter(Boolean);
                                    var anim = parseAnimation(slideDoc, shapes);
                                    return { index: index, shapes: shapes, anim: anim, bg: bgData, elements: [] };
                                });
                            });
                        });
                    });
                })).then(function (slides) {
                    slides.sort(function (a, b) { return a.index - b.index; });
                    return { width: slideW, height: slideH, slides: slides, zip: zip };
                });
            });
        });
    });
}
