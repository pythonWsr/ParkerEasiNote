'use strict';
function xlocal(node) { return (node.localName || node.nodeName.split(':').pop() || '').toLowerCase(); }
function xattr(node, name) {
    if (!node || !node.getAttribute)
        return null;
    var v = node.getAttribute(name);
    if (v !== null)
        return v;
    var local = name.split(':').pop().toLowerCase();
    for (var i = 0; i < node.attributes.length; i++) {
        if ((node.attributes[i].localName || '').toLowerCase() === local)
            return node.attributes[i].value;
    }
    return null;
}
function xchild(node, name) {
    if (!node)
        return null;
    var ln = name.toLowerCase();
    for (var i = 0; i < node.childNodes.length; i++) {
        var c = node.childNodes[i];
        if (c.nodeType === 1 && xlocal(c) === ln)
            return c;
    }
    return null;
}
function xchildren(node, name) {
    var out = [], ln = name.toLowerCase();
    if (!node)
        return out;
    for (var i = 0; i < node.childNodes.length; i++) {
        var c = node.childNodes[i];
        if (c.nodeType === 1 && xlocal(c) === ln)
            out.push(c);
    }
    return out;
}
function xfind(node, name) {
    var ln = name.toLowerCase();
    var all = node.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++)
        if (xlocal(all[i]) === ln)
            return all[i];
    return null;
}
function importDocx(file) {
    toast('正在解析 Word 文档…', 'fa-spinner');
    var t0 = Date.now();
    ZipKit.read(file).then(function (z) {
        var docPath = null, relsPath = null;
        z.names.forEach(function (n) {
            var l = n.toLowerCase();
            if (l === 'word/document.xml')
                docPath = n;
            if (l === 'word/_rels/document.xml.rels')
                relsPath = n;
        });
        if (!docPath)
            throw new Error('不是有效的 .docx 文件');
        var mediaNames = z.names.filter(function (n) { return /^word\/media\//i.test(n); }).slice(0, 80);
        return Promise.all([
            z.text(docPath),
            relsPath ? z.text(relsPath) : Promise.resolve(''),
            Promise.all(mediaNames.map(function (n) {
                return z.base64(n).then(function (b64) { return { name: n, b64: b64 }; });
            }))
        ]).then(function (res) {
            var xml = res[0], relsXml = res[1], mediaList = res[2];
            var mediaByPath = {};
            mediaList.forEach(function (m) {
                mediaByPath[m.name.toLowerCase()] = 'data:' + mimeOf(m.name) + ';base64,' + m.b64;
            });
            var relMap = {};
            if (relsXml) {
                var rdoc = new DOMParser().parseFromString(relsXml, 'application/xml');
                var rels = rdoc.getElementsByTagName('*');
                for (var i = 0; i < rels.length; i++) {
                    if (xlocal(rels[i]) !== 'relationship')
                        continue;
                    var id = xattr(rels[i], 'Id');
                    var target = xattr(rels[i], 'Target') || '';
                    if (id && target && /media\//i.test(target))
                        relMap[id] = target.replace(/^\.?\//, '');
                }
            }
            var blocks = parseDocxBlocks(xml, mediaByPath, relMap);
            var W = 794, H = 1123;
            var pagesHtml = paginateDoc(blocks, W, H);
            var doc = {
                w: W, h: H,
                pages: pagesHtml.map(function (html, i) {
                    return { html: html, name: '第 ' + (i + 1) + ' 页' };
                })
            };
            exitPrepSilent();
            exitFileMode(true);
            S.doc = doc;
            S.docIdx = 0;
            S.mode = 'doc';
            applyDocInkColor(true);
            S.selection.object = null;
            document.body.classList.add('doc-mode');
            document.body.classList.remove('prep-mode', 'ppt-mode');
            var bibD = $('tool-bib');
            if (bibD)
                bibD.style.display = 'flex';
            var exD = $('btn-exit-file');
            if (exD)
                exD.style.display = 'flex';
            $('menu-exit-ppt').classList.remove('hidden');
            updateBg();
            updatePageInd();
            updatePageThumbnails();
            toast('Word 已打开：' + doc.pages.length + ' 页（' + (Date.now() - t0) + 'ms）', 'fa-check');
        });
    }).catch(function (err) {
        console.error(err);
        toast('Word 解析失败：' + (err.message || '未知错误'), 'fa-exclamation-triangle');
    });
}
function parseDocxBlocks(xml, mediaByPath, relMap) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    var body = xfind(doc, 'body') || doc.documentElement;
    var blocks = [];
    function runInfo(r) {
        var rPr = xchild(r, 'rPr');
        var info = { bold: false, italic: false, underline: false, size: 0, color: '' };
        if (rPr) {
            var b = xchild(rPr, 'b');
            if (b && xattr(b, 'w:val') !== '0' && xattr(b, 'val') !== '0')
                info.bold = true;
            if (xchild(rPr, 'i'))
                info.italic = true;
            if (xchild(rPr, 'u'))
                info.underline = true;
            var sz = xchild(rPr, 'sz');
            if (sz) {
                var sv = parseFloat(xattr(sz, 'w:val') || xattr(sz, 'val') || '0');
                if (sv > 0)
                    info.size = sv / 2;
            }
            var c = xchild(rPr, 'color');
            if (c) {
                var cv = xattr(c, 'w:val') || xattr(c, 'val');
                if (cv && cv !== 'auto')
                    info.color = '#' + cv;
            }
        }
        return info;
    }
    function wrap(text, info) {
        if (!text)
            return '';
        var t = escapeHtml(text).replace(/\n/g, '<br>');
        var st = [];
        if (info.size)
            st.push('font-size:' + info.size + 'px');
        if (info.color)
            st.push('color:' + info.color);
        if (info.bold)
            t = '<strong>' + t + '</strong>';
        if (info.italic)
            t = '<em>' + t + '</em>';
        if (info.underline)
            t = '<span style="text-decoration:underline">' + t + '</span>';
        return st.length ? '<span style="' + st.join(';') + '">' + t + '</span>' : t;
    }
    function imgFromDrawing(node) {
        var blip = xfind(node, 'blip');
        if (!blip)
            return '';
        var rid = xattr(blip, 'r:embed') || xattr(blip, 'embed');
        var target = rid ? relMap[rid] : '';
        if (!target)
            return '';
        var url = mediaByPath[target.toLowerCase()] || mediaByPath[('word/' + target).toLowerCase()];
        if (!url)
            return '';
        return '<img src="' + url + '" alt="">';
    }
    function paraHtml(p) {
        var pPr = xchild(p, 'pPr');
        var tag = 'p', styleParts = [], bullet = false;
        if (pPr) {
            var st = xchild(pPr, 'pStyle');
            var stv = st ? (xattr(st, 'w:val') || xattr(st, 'val') || '') : '';
            if (/ListBullet|List Paragraph|ListBullet2/i.test(stv) || xchild(pPr, 'numPr'))
                bullet = true;
            if (/^(heading|标题)\s*1$/i.test(stv) || /^Heading1$/.test(stv))
                tag = 'h1';
            else if (/Heading2$/i.test(stv))
                tag = 'h2';
            else if (/Heading3$/i.test(stv))
                tag = 'h3';
            else if (/Title$/i.test(stv))
                tag = 'h1';
            var jc = xchild(pPr, 'jc');
            if (jc) {
                var jv = xattr(jc, 'w:val') || xattr(jc, 'val');
                if (jv === 'center')
                    styleParts.push('text-align:center');
                else if (jv === 'right')
                    styleParts.push('text-align:right');
                else if (jv === 'both')
                    styleParts.push('text-align:justify');
            }
            if (xchild(pPr, 'numPr')) {
                // 简单列表前缀
            }
        }
        var inner = '';
        var hasImg = false;
        (function walk(node) {
            var kids = node.childNodes;
            for (var i = 0; i < kids.length; i++) {
                var c = kids[i];
                if (c.nodeType !== 1)
                    continue;
                var ln = xlocal(c);
                if (ln === 'r') {
                    var info = runInfo(c);
                    var buf = '';
                    for (var k = 0; k < c.childNodes.length; k++) {
                        var cc = c.childNodes[k];
                        if (cc.nodeType !== 1)
                            continue;
                        var cl = xlocal(cc);
                        if (cl === 't')
                            buf += cc.textContent || '';
                        else if (cl === 'br')
                            buf += '\n';
                        else if (cl === 'tab')
                            buf += ' ';
                        else if (cl === 'drawing' || cl === 'pict') {
                            var im = imgFromDrawing(cc);
                            if (im) {
                                inner += im;
                                hasImg = true;
                            }
                        }
                    }
                    inner += wrap(buf, info);
                }
                else if (ln === 'hyperlink' || ln === 'smartTag' || ln === 'ins' || ln === 'del') {
                    walk(c);
                }
                else if (ln === 'drawing' || ln === 'pict') {
                    var im2 = imgFromDrawing(c);
                    if (im2) {
                        inner += im2;
                        hasImg = true;
                    }
                }
            }
        })(p);
        if (!inner.trim() && !hasImg)
            return { html: '', text: '' };
        if (bullet)
            inner = '<span style="color:#2DC360;margin-right:6px">●</span>' + inner;
        var style = styleParts.length ? ' style="' + styleParts.join(';') + '"' : '';
        if (bullet)
            style = ' style="' + styleParts.concat(['padding-left:18px', 'text-indent:-14px']).join(';') + '"';
        return { html: '<' + tag + style + '>' + inner + '</' + tag + '>', text: p.textContent || '', tag: tag, hasImg: hasImg };
    }
    function tableHtml(tbl) {
        var rows = [], trs = tbl.getElementsByTagName('*');
        var out = '<table>';
        for (var i = 0; i < trs.length; i++) {
            if (xlocal(trs[i]) !== 'tr')
                continue;
            var cells = xchildren(trs[i], 'tc');
            var tr = '<tr>';
            for (var j = 0; j < cells.length; j++) {
                var ps = xchildren(cells[j], 'p');
                var txt = '';
                for (var k = 0; k < ps.length; k++) {
                    var ph = paraHtml(ps[k]);
                    txt += ph.html || '';
                }
                var span = xchild(cells[j], 'tcPr');
                var spanV = 1;
                if (span) {
                    var gs = xchild(span, 'gridSpan');
                    if (gs)
                        spanV = parseInt(xattr(gs, 'w:val') || xattr(gs, 'val') || '1', 10) || 1;
                }
                tr += '<td' + (spanV > 1 ? ' colspan="' + spanV + '"' : '') + '>' + (txt || '&nbsp;') + '</td>';
            }
            tr += '</tr>';
            rows.push(tr);
        }
        out += rows.join('') + '</table>';
        return out;
    }
    (function collect(parent) {
        var kids = parent.childNodes;
        for (var i = 0; i < kids.length; i++) {
            var n = kids[i];
            if (n.nodeType !== 1)
                continue;
            var ln = xlocal(n);
            if (ln === 'p') {
                var ph = paraHtml(n);
                if (!ph.html)
                    continue;
                blocks.push({
                    html: ph.html,
                    text: ph.text,
                    tag: ph.tag,
                    hasImg: ph.hasImg
                });
            }
            else if (ln === 'tbl') {
                blocks.push({ html: tableHtml(n), text: '', tag: 'table', hasImg: true });
            }
            else if (ln === 'sdt') {
                var content = xchild(n, 'sdtContent');
                if (content)
                    collect(content);
            }
        }
    })(body);
    return blocks;
}
function paginateDoc(blocks, W, H) {
    var padX = 54, padY = 48;
    var box = document.createElement('div');
    box.className = 'doc-page';
    box.style.cssText = 'position:fixed;left:-30000px;top:0;width:' + W + 'px;height:auto;padding:' + padY + 'px ' + padX + 'px;box-sizing:border-box;visibility:hidden;';
    document.body.appendChild(box);
    function measure(html) {
        box.innerHTML = '<div style="display:flow-root">' + html + '</div>';
        return box.firstChild ? box.firstChild.offsetHeight : 0;
    }
    var avail = H - padY * 2;
    var pages = [], cur = '', curH = 0;
    function flush() { if (cur) {
        pages.push(cur);
    } cur = ''; curH = 0; }
    function textBlockHtml(b, text) {
        var style = '';
        return '<' + b.tag + style + '>' + escapeHtml(text).replace(/\n/g, '<br>') + '</' + b.tag + '>';
    }
    function splitBlock(b, text) {
        var lo = 1, hi = text.length, best = 0;
        while (lo <= hi) {
            var mid = (lo + hi) >> 1;
            if (measure(textBlockHtml(b, text.slice(0, mid))) <= avail) {
                best = mid;
                lo = mid + 1;
            }
            else
                hi = mid - 1;
        }
        return best;
    }
    blocks.forEach(function (b) {
        var h = measure(b.html);
        if (curH + h <= avail) {
            cur += b.html;
            curH += h;
            return;
        }
        if (h > avail) {
            flush();
            var splittable = (b.tag === 'p' || b.tag === 'h1' || b.tag === 'h2' || b.tag === 'h3') && !b.hasImg && b.text;
            if (!splittable) {
                cur = '<div style="max-height:' + avail + 'px;overflow:hidden">' + b.html + '</div>';
                flush();
                return;
            }
            var text = b.text;
            while (text) {
                var n = splitBlock(b, text);
                if (n < 1) {
                    cur = '<div style="max-height:' + avail + 'px;overflow:hidden">' + textBlockHtml(b, text) + '</div>';
                    flush();
                    break;
                }
                cur = textBlockHtml(b, text.slice(0, n));
                flush();
                text = text.slice(n).replace(/^\s+/, '');
            }
            return;
        }
        flush();
        cur = b.html;
        curH = h;
        if (curH >= avail) {
            flush();
        }
    });
    flush();
    document.body.removeChild(box);
    return pages.length ? pages : [''];
}
