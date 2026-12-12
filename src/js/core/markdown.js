'use strict';
function mathify(root) {
    if (!root || !window.MathJax || typeof MathJax.tex2svg !== 'function')
        return;
    var RE = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]{1,600}?)\$/g;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) {
        var v = n.nodeValue || '';
        if (v.indexOf('$') < 0 && v.indexOf('\\(') < 0 && v.indexOf('\\[') < 0)
            continue;
        var p = n.parentNode;
        if (p && (p.tagName === 'CODE' || p.tagName === 'PRE'))
            continue;
        nodes.push(n);
    }
    nodes.forEach(function (node) {
        var text = node.nodeValue;
        RE.lastIndex = 0;
        if (!RE.test(text))
            return;
        RE.lastIndex = 0;
        var frag = document.createDocumentFragment();
        var last = 0, m;
        while ((m = RE.exec(text))) {
            if (m.index > last)
                frag.appendChild(document.createTextNode(text.slice(last, m.index)));
            var tex = m[1] || m[2] || m[3] || m[4] || '';
            var display = !!(m[1] || m[2]);
            var span = document.createElement('span');
            span.className = 'md-math' + (display ? ' block' : '');
            var out = texToSvg(tex, display);
            if (out)
                span.appendChild(out);
            else
                span.textContent = m[0];
            frag.appendChild(span);
            last = m.index + m[0].length;
        }
        if (last < text.length)
            frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
    });
}
/* ---- 轻量 Markdown ---- */
function renderMarkdown(src) {
    var text = String(src == null ? '' : src).replace(/\r\n?/g, '\n');
    var lines = text.split('\n');
    var out = [], i = 0;
    function inline(s) {
        var t = escapeHtml(s);
        t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
        t = t.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
        t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        t = t.replace(/__([^_]+)__/g, '<strong>$1</strong>');
        t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
        t = t.replace(/~~([^~]+)~~/g, '<del>$1</del>');
        t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
        return t;
    }
    function isTableSep(s) {
        return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(s);
    }
    function splitRow(s) {
        var t = s.trim();
        if (t.charAt(0) === '|')
            t = t.substring(1);
        if (t.charAt(t.length - 1) === '|')
            t = t.substring(0, t.length - 1);
        return t.split('|').map(function (c) { return c.trim(); });
    }
    while (i < lines.length) {
        var line = lines[i];
        if (/^\s*```/.test(line)) {
            var lang = line.replace(/^\s*```\s*/, '').trim();
            var buf = [];
            i++;
            while (i < lines.length && !/^\s*```/.test(lines[i])) {
                buf.push(lines[i]);
                i++;
            }
            i++;
            out.push('<pre><code>' + escapeHtml(buf.join('\n')) + '</code></pre>');
            continue;
        }
        if (/^\s*$/.test(line)) {
            i++;
            continue;
        }
        var h = /^(#{1,6})\s+(.*)$/.exec(line);
        if (h) {
            var lv = h[1].length;
            out.push('<h' + lv + '>' + inline(h[2].replace(/\s+#+\s*$/, '')) + '</h' + lv + '>');
            i++;
            continue;
        }
        if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
            out.push('<hr>');
            i++;
            continue;
        }
        if (/^\s*\|/.test(line) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
            var head = splitRow(line);
            i += 2;
            var rows = [];
            while (i < lines.length && /^\s*\|/.test(lines[i])) {
                rows.push(splitRow(lines[i]));
                i++;
            }
            var th = '<tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr>';
            var tb = rows.map(function (r) {
                return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
            }).join('');
            out.push('<div class="md-table-wrap"><table><thead>' + th + '</thead><tbody>' + tb + '</tbody></table></div>');
            continue;
        }
        if (/^\s*>\s?/.test(line)) {
            var q = [];
            while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
                q.push(lines[i].replace(/^\s*>\s?/, ''));
                i++;
            }
            var paras = q.join('\n').split(/\n{2,}/).map(function (p) {
                return '<p>' + inline(p).replace(/\n/g, '<br>') + '</p>';
            }).join('');
            out.push('<blockquote>' + paras + '</blockquote>');
            continue;
        }
        if (/^\s*[-*+]\s+/.test(line)) {
            var items = [];
            while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
                items.push('<li>' + inline(lines[i].replace(/^\s*[-*+]\s+/, '')) + '</li>');
                i++;
            }
            out.push('<ul>' + items.join('') + '</ul>');
            continue;
        }
        if (/^\s*\d+[.)]\s+/.test(line)) {
            var oitems = [];
            while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
                oitems.push('<li>' + inline(lines[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>');
                i++;
            }
            out.push('<ol>' + oitems.join('') + '</ol>');
            continue;
        }
        var para = [];
        while (i < lines.length && !/^\s*$/.test(lines[i]) &&
            !/^\s*(#{1,6})\s+/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i]) &&
            !/^\s*\d+[.)]\s+/.test(lines[i]) && !/^\s*>\s?/.test(lines[i]) &&
            !/^\s*\|/.test(lines[i]) && !/^\s*```/.test(lines[i])) {
            para.push(lines[i]);
            i++;
        }
        if (!para.length) {
            i++;
            continue;
        }
        out.push('<p>' + inline(para.join('\n')).replace(/\n/g, '<br>') + '</p>');
    }
    return '<div class="md-body">' + out.join('') + '</div>';
}
