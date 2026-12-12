'use strict';
function parseXml(text) {
    if (!text)
        return null;
    try {
        return new DOMParser().parseFromString(text, 'text/xml');
    }
    catch (e) {
        return null;
    }
}
function getLocalName(node) { return node.localName || node.nodeName.split(':').pop(); }
function getAttr(node, name) {
    var v = node.getAttribute(name);
    if (v)
        return v;
    return node.getAttribute(name.split(':').pop()) || '';
}
function directChildren(parent, localName) {
    var r = [];
    if (!parent || !parent.childNodes)
        return r;
    for (var i = 0; i < parent.childNodes.length; i++) {
        var n = parent.childNodes[i];
        if (n.nodeType === 1 && (!localName || getLocalName(n) === localName))
            r.push(n);
    }
    return r;
}
function firstDirect(parent, localName) {
    var c = directChildren(parent, localName);
    return c.length ? c[0] : null;
}
function allByLocalName(parent, localName) {
    var r = [], ch = parent ? parent.getElementsByTagName('*') : [];
    for (var i = 0; i < ch.length; i++)
        if (getLocalName(ch[i]) === localName)
            r.push(ch[i]);
    return r;
}
function firstByLocalName(parent, localName) {
    var c = allByLocalName(parent, localName);
    return c.length ? c[0] : null;
}
function emuToPx(emu) { return (parseInt(emu, 10) || 0) / 914400 * 96; }
function resolveRel(relsDoc, rId) {
    if (!relsDoc || !rId)
        return '';
    var rels = allByLocalName(relsDoc, 'Relationship');
    for (var i = 0; i < rels.length; i++)
        if (getAttr(rels[i], 'Id') === rId)
            return getAttr(rels[i], 'Target');
    return '';
}
function normalizePath(base, target) {
    if (!target)
        return '';
    try {
        target = decodeURIComponent(target);
    }
    catch (e) { }
    if (target.charAt(0) === '/')
        return target.substring(1);
    var b = base.split('/');
    b.pop();
    var t = target.split('/');
    for (var i = 0; i < t.length; i++) {
        var p = t[i];
        if (p === '..')
            b.pop();
        else if (p !== '.' && p !== '')
            b.push(p);
    }
    return b.join('/');
}
function findZipFile(zip, path) {
    if (!path)
        return null;
    var f = zip.file(path);
    if (f)
        return f;
    var lower = path.toLowerCase(), files = zip.files;
    for (var n in files)
        if (files.hasOwnProperty(n) && n.toLowerCase() === lower)
            return files[n];
    if (path.charAt(0) === '/')
        return findZipFile(zip, path.substring(1));
    return null;
}
function readZipText(zip, path) { var f = findZipFile(zip, path); return f ? f.async('string') : Promise.resolve(''); }
function readZipDataUrl(zip, path, mime) {
    var f = findZipFile(zip, path);
    if (!f)
        return Promise.resolve('');
    return f.async('base64').then(function (b64) { return 'data:' + (mime || 'image/png') + ';base64,' + b64; });
}
function guessMime(path) {
    var ext = (path.split('.').pop() || '').toLowerCase();
    var map = {
        png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml',
        mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime',
        avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', mpg: 'video/mpeg', mpeg: 'video/mpeg',
        mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', aac: 'audio/aac', wma: 'audio/x-ms-wma'
    };
    return map[ext] || 'application/octet-stream';
}
