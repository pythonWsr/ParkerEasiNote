'use strict';
function dataUrlToBase64(src) {
    var i = String(src).indexOf(',');
    return i > -1 ? String(src).slice(i + 1) : '';
}
function buildPageXml(pg, pageIndex, imgResolver) {
    var s = '<?xml version="1.0" encoding="UTF-8"?>\n';
    s += '<page index="' + (pageIndex + 1) + '" width="' + S.prep.w + '" height="' + S.prep.h + '" background="' + escapeXml(pg.bg || '#ffffff') + '">\n';
    (pg.elements || []).forEach(function (el) {
        var common = 'id="' + escapeXml(el.id) + '" type="' + el.type + '" x="' + Math.round(el.x) + '" y="' + Math.round(el.y) + '" w="' + Math.round(el.w) + '" h="' + Math.round(el.h) + '" order="' + (el.order || 0) + '"';
        if (el.type === 'shape') {
            s += '  <element ' + common + ' kind="' + escapeXml(el.kind || 'rect') + '" fill="' + escapeXml(el.fill || 'none') + '" stroke="' + escapeXml(el.stroke || 'none') + '" strokeWidth="' + (el.strokeWidth || 0) + '"' + (el.lineHeight ? (' lineHeight="' + el.lineHeight + '"') : '') + '/>\n';
        }
        else if (el.type === 'text') {
            s += '  <element ' + common + ' color="' + escapeXml(el.color || '#1b1b1b') + '" fontSize="' + (el.fontSize || 28) + '" bold="' + (el.bold ? 1 : 0) + '" italic="' + (el.italic ? 1 : 0) + '" align="' + escapeXml(el.align || 'left') + '" anchor="' + escapeXml(el.anchor || 'top') + '" lineHeight="' + (el.lineHeight || 1.35) + '"><text>' + escapeXml(el.text || '') + '</text></element>\n';
        }
        else if (el.type === 'image') {
            var src = imgResolver ? imgResolver(el) : '';
            s += '  <element ' + common + ' src="' + escapeXml(src) + '" name="' + escapeXml(el.name || '') + '"/>\n';
        }
    });
    var ink = pg.ink || [];
    if (ink.length) {
        s += '  <annotations>\n';
        ink.forEach(function (st) {
            s += '    <stroke type="' + escapeXml(st.type || 'pen') + '" color="' + escapeXml(st.color || '#ffffff') + '" thickness="' + (Math.round((st.thickness || 4) * 100) / 100) + '">';
            (st.points || []).forEach(function (pt) {
                var pr = (pt.pressure != null && !isNaN(pt.pressure)) ? Math.round(pt.pressure * 100) / 100 : 0.5;
                s += '<p x="' + (Math.round(pt.x * 10) / 10) + '" y="' + (Math.round(pt.y * 10) / 10) + '" pr="' + pr + '"/>';
            });
            s += '</stroke>\n';
        });
        s += '  </annotations>\n';
    }
    s += '</page>\n';
    return s;
}
function exportCourseware() {
    if (!S.prep) {
        toast('还没有可导出的课件', 'fa-exclamation-triangle');
        return;
    }
    var zip = ZipKit.create();
    var imgMap = {}, imgCount = 0, pagePaths = [];
    function imgResolver(el) {
        if (el.src && imgMap[el.src])
            return imgMap[el.src];
        imgCount++;
        var name = 'src/img_' + imgCount + '.png';
        var b64 = dataUrlToBase64(el.src);
        if (b64) {
            if (zip.__mini)
                zip.file(name, { base64: b64 }); // 内置 MiniZip
            else
                zip.file(name, b64, { base64: true }); // JSZip 三参写法
        }
        imgMap[el.src] = name;
        return name;
    }
    S.prep.pages.forEach(function (pg, i) {
        var path = 'pages/page' + (i + 1) + '.xml';
        zip.file(path, buildPageXml(pg, i, imgResolver));
        pagePaths.push({ path: path, name: pg.name || ('第 ' + (i + 1) + ' 页') });
    });
    var course = '<?xml version="1.0" encoding="UTF-8"?>\n';
    course += '<course version="1.0" width="' + S.prep.w + '" height="' + S.prep.h + '" pages="' + S.prep.pages.length + '" title="' + escapeXml(S.prep.title || '未命名课件') + '" created="' + new Date().toISOString() + '">\n';
    pagePaths.forEach(function (p, i) {
        course += '  <page file="' + escapeXml(p.path) + '" index="' + (i + 1) + '" name="' + escapeXml(p.name) + '"/>\n';
    });
    course += '</course>\n';
    zip.file('course.xml', course);
    var fname = (S.prep.title || '课件').replace(/[\\/:*?"<>|]/g, '_') + '.pnbx';
    ZipKit.writeBlob(zip).then(function (blob) {
        if (saveBlob(blob, fname)) {
            toast('课件已导出（' + S.prep.pages.length + ' 页）', 'fa-check');
        }
        else {
            openModal({ title: '导出失败', content: '当前环境不支持直接下载，请换用系统浏览器打开。', actions: [{ id: 'close', label: '知道了', type: 'confirm' }] });
        }
    }).catch(function (err) {
        toast('导出失败：' + (err.message || '未知错误'), 'fa-exclamation-triangle');
    });
}
function attrOf(node, name, def) {
    var v = node.getAttribute(name);
    return (v === null || v === undefined || v === '') ? def : v;
}
function importCourseware(file) {
    toast('正在打开课件…', 'fa-spinner');
    ZipKit.read(file).then(function (z) {
        var hasCourse = z.names.some(function (n) { return n.toLowerCase() === 'course.xml'; });
        if (!hasCourse) {
            throw new Error('缺少 course.xml，可能不是本程序导出的课件');
        }
        return z.text('course.xml').then(function (xml) {
            var doc = new DOMParser().parseFromString(xml, 'application/xml');
            if (doc.getElementsByTagName('parsererror').length)
                throw new Error('课件描述文件损坏');
            var root = doc.documentElement;
            var w = parseFloat(attrOf(root, 'width', '1280')) || 1280;
            var h = parseFloat(attrOf(root, 'height', '800')) || 800;
            var title = attrOf(root, 'title', '未命名课件');
            var pageNodes = Array.prototype.slice.call(root.getElementsByTagName('page'));
            var jobs = pageNodes.map(function (pn) {
                var p = attrOf(pn, 'file', '');
                return z.text(p).then(function (pageXml) { return { xml: pageXml, name: attrOf(pn, 'name', '') }; });
            });
            return Promise.all(jobs).then(function (pages) {
                var data = { title: title, w: w, h: h, pages: [], nextId: 1 };
                pages.forEach(function (item, idx) {
                    var pd = new DOMParser().parseFromString(item.xml, 'application/xml');
                    var proot = pd.documentElement;
                    var els = Array.prototype.slice.call(proot.getElementsByTagName('element'));
                    var out = [];
                    var imgJobs = [];
                    els.forEach(function (en) {
                        var type = attrOf(en, 'type', 'shape');
                        var el = {
                            id: attrOf(en, 'id', 'e' + (idx + 1) + '_' + out.length),
                            type: type,
                            x: parseFloat(attrOf(en, 'x', '0')) || 0,
                            y: parseFloat(attrOf(en, 'y', '0')) || 0,
                            w: parseFloat(attrOf(en, 'w', '100')) || 100,
                            h: parseFloat(attrOf(en, 'h', '100')) || 100,
                            order: parseInt(attrOf(en, 'order', '0'), 10) || 0
                        };
                        if (type === 'shape') {
                            el.kind = attrOf(en, 'kind', 'rect');
                            el.fill = attrOf(en, 'fill', 'none');
                            el.stroke = attrOf(en, 'stroke', 'none');
                            el.strokeWidth = parseFloat(attrOf(en, 'strokeWidth', '0')) || 0;
                        }
                        else if (type === 'text') {
                            el.color = attrOf(en, 'color', '#1b1b1b');
                            el.fontSize = parseFloat(attrOf(en, 'fontSize', '28')) || 28;
                            el.bold = attrOf(en, 'bold', '0') === '1';
                            el.italic = attrOf(en, 'italic', '0') === '1';
                            el.align = attrOf(en, 'align', 'left');
                            el.anchor = attrOf(en, 'anchor', 'top');
                            el.lineHeight = parseFloat(attrOf(en, 'lineHeight', '1.35')) || 1.35;
                            var tn = en.getElementsByTagName('text')[0];
                            el.text = tn ? tn.textContent : '';
                        }
                        else if (type === 'image') {
                            el.name = attrOf(en, 'name', '');
                            var srcPath = attrOf(en, 'src', '');
                            el.src = '';
                            if (srcPath) {
                                imgJobs.push(z.base64(srcPath).then(function (b64) {
                                    if (b64)
                                        el.src = 'data:' + mimeOf(srcPath) + ';base64,' + b64;
                                }));
                            }
                        }
                        out.push(el);
                    });
                    /* 批注笔迹 */
                    var inkArr = [];
                    var strokeNodes = proot.getElementsByTagName('stroke');
                    for (var si = 0; si < strokeNodes.length; si++) {
                        var sn = strokeNodes[si];
                        var pts = [];
                        var pNodes = sn.getElementsByTagName('p');
                        for (var pi = 0; pi < pNodes.length; pi++) {
                            pts.push({
                                x: parseFloat(attrOf(pNodes[pi], 'x', '0')) || 0,
                                y: parseFloat(attrOf(pNodes[pi], 'y', '0')) || 0,
                                pressure: parseFloat(attrOf(pNodes[pi], 'pr', '0.5'))
                            });
                        }
                        if (!pts.length)
                            continue;
                        inkArr.push({
                            type: attrOf(sn, 'type', 'pen'),
                            color: attrOf(sn, 'color', '#ffffff'),
                            thickness: parseFloat(attrOf(sn, 'thickness', '4')) || 4,
                            points: pts
                        });
                    }
                    data.pages.push({ bg: attrOf(proot, 'background', '#ffffff'), elements: out, ink: inkArr, name: item.name || ('第 ' + (idx + 1) + ' 页'), _jobs: imgJobs });
                });
                var allJobs = [];
                data.pages.forEach(function (p) { allJobs = allJobs.concat(p._jobs || []); });
                return Promise.all(allJobs).then(function () {
                    data.pages.forEach(function (p) { delete p._jobs; });
                    if (!data.pages.length)
                        data.pages = [{ bg: '#ffffff', elements: [], name: '第 1 页' }];
                    // 修正 nextId 防止新增元素 id 冲突
                    var maxId = 0;
                    data.pages.forEach(function (p) {
                        p.elements.forEach(function (el) {
                            var m = /^e(\d+)$/.exec(el.id || '');
                            if (m)
                                maxId = Math.max(maxId, parseInt(m[1], 10));
                        });
                    });
                    data.nextId = maxId + 1;
                    return data;
                });
            });
        });
    }).then(function (data) {
        exitPrepSilent();
        exitFileMode(true);
        S.prep = data;
        S.prepIdx = 0;
        S.prepSel = null;
        S.mode = 'prep';
        clearHistStacks();
        S.prepAnnotate = true;
        S.penColor = (function () {
            var bg0 = (data.pages[0] && data.pages[0].bg) || '#ffffff';
            var hex = String(bg0).replace('#', '');
            if (hex.length === 3)
                hex = hex.split('').map(function (c) { return c + c; }).join('');
            var r = parseInt(hex.substr(0, 2), 16) || 0, g = parseInt(hex.substr(2, 2), 16) || 0, b = parseInt(hex.substr(4, 2), 16) || 0;
            return (0.299 * r + 0.587 * g + 0.114 * b) > 140 ? '#1b1b1b' : '#ffffff';
        })();
        document.body.classList.add('prep-mode', 'prep-annotate');
        $('menu-prep-label').textContent = '返回备课（编辑）';
        buildPrepToolbar();
        updateBg();
        updatePageInd();
        setPrepTool('pen');
        updatePageThumbnails();
        resetHistory();
        redraw();
        toast('课件《' + data.title + '》已打开（' + (data.pages.length) + ' 页），可直接批注', 'fa-check');
    }).catch(function (err) {
        console.error(err);
        toast('打开课件失败：' + (err.message || '未知错误'), 'fa-exclamation-triangle');
    });
}
