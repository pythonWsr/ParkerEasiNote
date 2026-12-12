'use strict';
function saveBoard() {
    var key = 'easinote_save_' + Date.now();
    var data = {
        time: new Date().toLocaleString('zh-CN'),
        pages: S.pages.map(function (p) {
            return {
                bg: p.bg,
                elements: p.elements.map(function (e) {
                    if (e.type === 'image')
                        return { type: 'image', src: e.src || (e.img ? e.img.src : ''), x: e.x, y: e.y, w: e.w, h: e.h, fx: e.fx || null };
                    return JSON.parse(JSON.stringify(e));
                })
            };
        })
    };
    try {
        localStorage.setItem(key, JSON.stringify(data));
        openModal({
            title: '保存成功',
            content: '<div style="text-align:center;padding:12px 0;font-size:52px;color:#2DC360;"><i class="fas fa-check"></i></div>',
            actions: [{ id: 'close', label: '确定', type: 'confirm' }]
        });
    }
    catch (e) {
        toast('保存失败：' + e.message, 'fa-exclamation-triangle');
    }
}
function showLoadList() {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('easinote_save_') === 0)
            keys.push(k);
    }
    keys.sort().reverse();
    var html = '<div class="save-list">';
    if (!keys.length)
        html += '<div class="save-empty">暂无保存的文件</div>';
    else {
        keys.forEach(function (k) {
            var d = {};
            try {
                d = JSON.parse(localStorage.getItem(k));
            }
            catch (e) { }
            var t = d.time || k.replace('easinote_save_', '');
            html += '<div class="save-item" data-k="' + k + '">' +
                '<span class="name"><i class="fas fa-file-signature" style="color:#2DC360;"></i>' + t + '</span>' +
                '<span class="date">' + (d.pages ? d.pages.length : 0) + '页</span>' +
                '<button class="del" data-del="' + k + '"><i class="fas fa-trash"></i></button>' +
                '</div>';
        });
    }
    html += '</div>';
    var ov = openModal({
        title: '保存的文件',
        content: html,
        actions: [{ id: 'close', label: '关闭', type: 'cancel' }]
    });
    ov.querySelectorAll('.save-item').forEach(function (el) {
        el.onclick = function (e) {
            if (e.target.closest('.del'))
                return;
            var k = el.dataset.k;
            try {
                var d = JSON.parse(localStorage.getItem(k));
                if (d && d.pages) {
                    S.pages = d.pages.map(function (p) {
                        return {
                            bg: p.bg || '#0F261E',
                            elements: (p.elements || []).map(function (e) {
                                if (e.type === 'image' && e.src) {
                                    var img = new Image();
                                    img.src = e.src;
                                    return Object.assign({}, e, { img: img });
                                }
                                return e;
                            })
                        };
                    });
                    S.pageIdx = 0;
                    S.mode = 'whiteboard';
                    clearHistStacks();
                    resetHistory();
                    $('menu-exit-ppt').classList.add('hidden');
                    updatePptUi(false);
                    updateBg();
                    redraw();
                    updatePageInd();
                    updatePageThumbnails();
                    closeModal(ov);
                    toast('加载成功', 'fa-check');
                }
            }
            catch (err) {
                toast('加载失败', 'fa-exclamation-triangle');
            }
        };
    });
    ov.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.onclick = function (e) {
            e.stopPropagation();
            localStorage.removeItem(btn.dataset.del);
            closeModal(ov);
            showLoadList();
        };
    });
}
function exportImage() {
    var tmp = document.createElement('canvas');
    tmp.width = CW * DPR;
    tmp.height = CH * DPR;
    var tc = tmp.getContext('2d');
    tc.fillStyle = getBg();
    tc.fillRect(0, 0, tmp.width, tmp.height);
    tc.drawImage(D.canvas, 0, 0);
    var a = document.createElement('a');
    a.download = '白板_' + Date.now() + '.png';
    a.href = tmp.toDataURL('image/png');
    a.click();
    toast('已导出图片', 'fa-check');
}
