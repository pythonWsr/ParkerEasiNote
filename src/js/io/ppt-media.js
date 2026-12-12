'use strict';
function ensureSlideImages(slide) {
    if (!slide || !S.ppt || !S.ppt.zip)
        return;
    var bg = slide.bg || {};
    if (bg.imagePath && !bg.image && !bg._loading) {
        bg._loading = true;
        var bf = S.ppt.zip.file(bg.imagePath);
        if (bf) {
            bf.async('base64').then(function (b64) {
                bg.image = 'data:' + mimeOf(bg.imagePath) + ';base64,' + b64;
                var st = D.bg.querySelector('.ppt-stage');
                if (st && S.mode === 'ppt' && S.ppt.slides[S.slideIdx] === slide) {
                    st.style.backgroundImage = 'url(' + bg.image + ')';
                }
            }).catch(function () { });
        }
    }
    (slide.shapes || []).forEach(function (s) {
        if (s.type === 'image' && !s.src)
            resolveShapeImage(s);
        if (s.type === 'media') {
            if (s.imgPath && !s.src)
                resolveShapeImage(s);
            if (!s.mediaUrl)
                resolveShapeMedia(s);
        }
    });
}
function resolveShapeImage(s) {
    if (!s)
        return Promise.resolve('');
    if (s.src)
        return Promise.resolve(s.src);
    if (s._imgPromise)
        return s._imgPromise;
    if (!s.imgPath || !S.ppt || !S.ppt.zip) {
        s._imgPromise = Promise.resolve('');
        return s._imgPromise;
    }
    var f = S.ppt.zip.file(s.imgPath);
    if (!f) {
        s._imgPromise = Promise.resolve('');
        return s._imgPromise;
    }
    s._imgPromise = f.async('base64').then(function (b64) {
        s.src = 'data:' + (s.mime || mimeOf(s.imgPath)) + ';base64,' + b64;
        return s.src;
    }).catch(function () { return ''; });
    return s._imgPromise;
}
/* 幻灯片里的音视频：优先 blob URL（大文件也不占内存字符串），失败再退回 data URL */
function resolveShapeMedia(s) {
    if (!s)
        return Promise.resolve('');
    if (s.mediaUrl)
        return Promise.resolve(s.mediaUrl);
    if (s._mediaPromise)
        return s._mediaPromise;
    if (!s.mediaPath || !S.ppt || !S.ppt.zip) {
        s._mediaPromise = Promise.resolve('');
        return s._mediaPromise;
    }
    var f = S.ppt.zip.file(s.mediaPath);
    if (!f) {
        s._mediaPromise = Promise.resolve('');
        return s._mediaPromise;
    }
    var mime = s.mime || mimeOf(s.mediaPath);
    var readBytes = f.async('uint8array').then(function (bytes) {
        if (window.Blob && window.URL && URL.createObjectURL) {
            var blob = new Blob([bytes], { type: mime });
            s.mediaUrl = URL.createObjectURL(blob);
            return s.mediaUrl;
        }
        throw new Error('no blob');
    });
    s._mediaPromise = readBytes.catch(function () {
        return f.async('base64').then(function (b64) {
            s.mediaUrl = 'data:' + mime + ';base64,' + b64;
            return s.mediaUrl;
        });
    }).catch(function () { return ''; });
    return s._mediaPromise;
}
