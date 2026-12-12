'use strict';
function insertImageEl(src, w, h, opts) {
    opts = opts || {};
    var maxW = CW * 0.78, maxH = CH * 0.78;
    var scale = opts.exact ? 1 : Math.min(maxW / (w || 1), maxH / (h || 1), 1);
    if (opts.scale)
        scale *= opts.scale;
    var iw = Math.max(40, (w || 400) * scale);
    var ih = Math.max(40, (h || 300) * scale);
    var nw = (typeof w === 'number' && w > 0) ? iw : CW * 0.5;
    var nh = (typeof h === 'number' && h > 0) ? ih : CH * 0.5;
    var img = new Image();
    img.onload = function () { redraw(); };
    img.src = src;
    var el = {
        type: 'image', img: img, src: src,
        x: opts.x != null ? opts.x : (CW - nw) / 2,
        y: opts.y != null ? opts.y : (CH - nh) / 2,
        w: nw, h: nh
    };
    if (opts.fx)
        el.fx = opts.fx;
    getElements().push(el);
    redraw();
    pushHistory();
    if (!opts.silent)
        toast('已插入白板', 'fa-check');
    return el;
}
/* 学科工具再次编辑：只换画面与配置，保留原位置、尺寸和层级 */
function updateImageEl(el, src, fx) {
    if (!el || el.type !== 'image')
        return false;
    el.src = src;
    var img = new Image();
    img.onload = function () { redraw(); };
    img.src = src;
    el.img = img;
    if (fx)
        el.fx = fx;
    redraw();
    pushHistory();
    toast('图像已更新', 'fa-check');
    return true;
}
