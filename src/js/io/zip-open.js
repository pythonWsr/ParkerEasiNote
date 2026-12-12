'use strict';
function openZipLike(file) {
    return ZipKit.read(file).then(function (z) {
        var nameMap = {};
        z.names.forEach(function (n) { nameMap[n] = true; });
        return {
            files: nameMap,
            names: z.names,
            _reader: z,
            file: function (path) {
                if (!path)
                    return null;
                var p = String(path).replace(/^\/+/, '');
                var hit = nameMap[p] ? p : null;
                if (!hit) {
                    var lower = p.toLowerCase();
                    for (var i = 0; i < z.names.length; i++) {
                        if (z.names[i].toLowerCase() === lower) {
                            hit = z.names[i];
                            break;
                        }
                    }
                }
                if (!hit)
                    return null;
                return {
                    async: function (type) {
                        if (type === 'base64')
                            return z.base64(hit);
                        if (type === 'uint8array')
                            return z.bytes(hit);
                        return z.text(hit);
                    }
                };
            }
        };
    });
}
function mimeOf(path) {
    var ext = (String(path).split('.').pop() || '').toLowerCase();
    var map = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp',
        svg: 'image/svg+xml', webp: 'image/webp', emf: 'image/emf', wmf: 'image/wmf', tif: 'image/tiff', tiff: 'image/tiff',
        mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime',
        avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', mpg: 'video/mpeg', mpeg: 'video/mpeg',
        mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', aac: 'audio/aac', wma: 'audio/x-ms-wma' };
    return map[ext] || 'image/png';
}
