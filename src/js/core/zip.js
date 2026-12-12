'use strict';
var MiniZip = (function () {
    var TABLE = (function () {
        var t = new Uint32Array(256);
        for (var n = 0; n < 256; n++) {
            var c = n;
            for (var k = 0; k < 8; k++)
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[n] = c >>> 0;
        }
        return t;
    })();
    function crc32(buf) {
        var c = 0xFFFFFFFF;
        for (var i = 0; i < buf.length; i++)
            c = TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
        return (c ^ 0xFFFFFFFF) >>> 0;
    }
    function utf8(str) {
        if (window.TextEncoder)
            return new TextEncoder().encode(str);
        var s = unescape(encodeURIComponent(str));
        var a = new Uint8Array(s.length);
        for (var i = 0; i < s.length; i++)
            a[i] = s.charCodeAt(i);
        return a;
    }
    function utf8Decode(u8) {
        if (window.TextDecoder)
            return new TextDecoder('utf-8').decode(u8);
        var s = '';
        for (var i = 0; i < u8.length; i++)
            s += String.fromCharCode(u8[i]);
        try {
            return decodeURIComponent(escape(s));
        }
        catch (e) {
            return s;
        }
    }
    function b64ToBytes(b64) {
        var bin = atob(String(b64).replace(/\s/g, ''));
        var a = new Uint8Array(bin.length);
        for (var i = 0; i < a.length; i++)
            a[i] = bin.charCodeAt(i);
        return a;
    }
    function bytesToB64(u8) {
        var s = '', CH = 0x8000;
        for (var i = 0; i < u8.length; i += CH)
            s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
        return btoa(s);
    }
    function toBytes(data) {
        if (typeof data === 'string')
            return utf8(data);
        if (data instanceof Uint8Array)
            return data;
        if (data && data.base64)
            return b64ToBytes(data.base64);
        if (data instanceof ArrayBuffer)
            return new Uint8Array(data);
        return utf8(String(data == null ? '' : data));
    }
    function create() {
        var entries = [];
        return {
            __mini: true,
            file: function (name, data) { entries.push({ name: name, data: toBytes(data) }); return this; },
            generate: function () {
                var now = new Date();
                var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
                var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
                var chunks = [], central = [], offset = 0;
                function u16(v) { return [v & 0xFF, (v >> 8) & 0xFF]; }
                function u32(v) { return [v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF, (v >> 24) & 0xFF]; }
                entries.forEach(function (en) {
                    var nameBytes = utf8(en.name);
                    var crc = crc32(en.data);
                    var local = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate), u32(crc), u32(en.data.length), u32(en.data.length), u16(nameBytes.length), u16(0));
                    chunks.push(new Uint8Array(local), nameBytes, en.data);
                    central.push({ name: nameBytes, crc: crc, size: en.data.length, offset: offset });
                    offset += local.length + nameBytes.length + en.data.length;
                });
                var cdChunks = [], cdSize = 0;
                central.forEach(function (e) {
                    var cd = [].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate), u32(e.crc), u32(e.size), u32(e.size), u16(e.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(e.offset));
                    cdChunks.push(new Uint8Array(cd), e.name);
                    cdSize += cd.length + e.name.length;
                });
                var eocd = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(cdSize), u32(offset), u16(0)));
                var all = chunks.concat(cdChunks, [eocd]);
                var total = 0;
                all.forEach(function (c) { total += c.length; });
                var out = new Uint8Array(total), p = 0;
                all.forEach(function (c) { out.set(c, p); p += c.length; });
                return out;
            }
        };
    }
    function inflateRaw(u8) {
        if (typeof DecompressionStream === 'undefined') {
            return Promise.reject(new Error('当前运行环境不支持解压缩，请联网后重试'));
        }
        try {
            var ds = new DecompressionStream('deflate-raw');
            var stream = new Blob([u8]).stream().pipeThrough(ds);
            return new Response(stream).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
        }
        catch (e) {
            return Promise.reject(e);
        }
    }
    function read(arrayBuffer) {
        return new Promise(function (resolve, reject) {
            try {
                var u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
                var view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
                var eocd = -1;
                for (var i = u8.length - 22; i >= 0 && i > u8.length - 70000; i--) {
                    if (view.getUint32(i, true) === 0x06054b50) {
                        eocd = i;
                        break;
                    }
                }
                if (eocd < 0) {
                    reject(new Error('不是有效的 ZIP 文件'));
                    return;
                }
                var count = view.getUint16(eocd + 10, true);
                var cdOffset = view.getUint32(eocd + 16, true);
                var entries = [];
                var p = cdOffset;
                for (var n = 0; n < count; n++) {
                    if (view.getUint32(p, true) !== 0x02014b50)
                        break;
                    var method = view.getUint16(p + 10, true);
                    var csize = view.getUint32(p + 20, true);
                    var nameLen = view.getUint16(p + 28, true);
                    var extraLen = view.getUint16(p + 30, true);
                    var cmtLen = view.getUint16(p + 32, true);
                    var localOff = view.getUint32(p + 42, true);
                    var name = utf8Decode(u8.subarray(p + 46, p + 46 + nameLen));
                    var lNameLen = view.getUint16(localOff + 26, true);
                    var lExtraLen = view.getUint16(localOff + 28, true);
                    var dataStart = localOff + 30 + lNameLen + lExtraLen;
                    entries.push({ name: name, method: method, raw: u8.subarray(dataStart, dataStart + csize) });
                    p += 46 + nameLen + extraLen + cmtLen;
                }
                Promise.all(entries.map(function (en) {
                    if (en.method === 0)
                        return Promise.resolve(en.raw);
                    if (en.method === 8)
                        return inflateRaw(en.raw);
                    return Promise.reject(new Error('不支持的压缩方式：' + en.method));
                })).then(function (list) {
                    var files = {};
                    entries.forEach(function (en, idx) { files[en.name] = list[idx]; });
                    resolve({
                        names: entries.map(function (e) { return e.name; }),
                        bytes: function (name) { return files[name] || null; },
                        text: function (name) { return files[name] ? utf8Decode(files[name]) : ''; },
                        base64: function (name) { return files[name] ? bytesToB64(files[name]) : ''; }
                    });
                }).catch(reject);
            }
            catch (e) {
                reject(e);
            }
        });
    }
    return { create: create, read: read, b64ToBytes: b64ToBytes, bytesToB64: bytesToB64 };
})();
/* 统一封装：优先使用 JSZip，缺失时用内置实现 */
var ZipKit = {
    available: true,
    create: function () {
        if (typeof JSZip !== 'undefined')
            return JSZip();
        return MiniZip.create();
    },
    writeBlob: function (zipObj, opts) {
        return new Promise(function (resolve, reject) {
            try {
                if (typeof zipObj.generateAsync === 'function') {
                    zipObj.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }).then(resolve, reject);
                }
                else {
                    resolve(new Blob([zipObj.generate()], { type: 'application/zip' }));
                }
            }
            catch (e) {
                reject(e);
            }
        });
    },
    read: function (file) {
        return new Promise(function (resolve, reject) {
            var fr = new FileReader();
            fr.onload = function () {
                var buf = fr.result;
                if (typeof JSZip !== 'undefined') {
                    JSZip.loadAsync(buf).then(function (zip) {
                        resolve({
                            zip: zip,
                            names: Object.keys(zip.files),
                            text: function (n) { var f = zip.file(n); return f ? f.async('string') : Promise.resolve(''); },
                            base64: function (n) { var f = zip.file(n); return f ? f.async('base64') : Promise.resolve(''); },
                            bytes: function (n) { var f = zip.file(n); return f ? f.async('uint8array') : Promise.resolve(null); }
                        });
                    }).catch(function () {
                        MiniZip.read(buf).then(function (z) { resolve(wrapMini(z)); }, reject);
                    });
                }
                else {
                    MiniZip.read(buf).then(function (z) { resolve(wrapMini(z)); }, reject);
                }
            };
            fr.onerror = function () { reject(new Error('读取文件失败')); };
            fr.readAsArrayBuffer(file);
        });
        function wrapMini(z) {
            return {
                zip: null,
                names: z.names,
                text: function (n) { return Promise.resolve(z.text(n)); },
                base64: function (n) { return Promise.resolve(z.base64(n)); },
                bytes: function (n) { return Promise.resolve(z.bytes(n)); }
            };
        }
    }
};
