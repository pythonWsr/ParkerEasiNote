'use strict';
function insertImageFile(f) {
    var reader = new FileReader();
    reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
            if (S.mode === 'prep') {
                var maxW = S.prep.w * 0.6, maxH = S.prep.h * 0.6;
                var fitScale = Math.min(maxW / img.width, maxH / img.height, 1);
                var pw = img.width * fitScale, ph = img.height * fitScale;
                addPrepElement({
                    type: 'image', src: ev.target.result, name: f.name || '图片',
                    x: (S.prep.w - pw) / 2, y: (S.prep.h - ph) / 2, w: pw, h: ph
                });
                toast('图片已插入', 'fa-check');
                return;
            }
            const scale = Math.min(CW * 0.6 / img.width, CH * 0.6 / img.height, 1);
            const w = img.width * scale, h = img.height * scale;
            var arr = getElements();
            if (!arr)
                return;
            arr.push({
                type: 'image', img: img, src: ev.target.result,
                x: (CW - w) / 2, y: (CH - h) / 2, w: w, h: h
            });
            pushHistory();
            redraw();
            toast('图片已插入', 'fa-check');
        };
        img.onerror = function () { toast('该图片格式暂不支持或文件已损坏', 'fa-exclamation-triangle'); };
        img.src = String(ev.target.result);
    };
    reader.readAsDataURL(f);
}
D.fileImage.onchange = function (e) {
    const f = e.target.files[0];
    D.fileImage.value = '';
    if (!f)
        return;
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    if (ext === 'pdf') {
        importPDF(f);
        return;
    }
    if (ext === 'txt' || ext === 'md') {
        var fr = new FileReader();
        fr.onload = function (ev) {
            var text = String(ev.target.result || '');
            openModal({ title: f.name, content: '<div style="text-align:left;max-height:65vh;overflow:auto;">' + renderMarkdown(text) + '</div>', actions: [{ id: 'close', label: '关闭', type: 'confirm' }] });
        };
        fr.readAsText(f, 'UTF-8');
        return;
    }
    insertImageFile(f);
};
function importPDF(file) {
    if (typeof pdfjsLib === 'undefined') {
        openModal({
            title: '导入 PDF',
            content: '<div style="color:#444;font-size:13px;line-height:1.7">PDF 需要 PDF.js 组件。请确认 vendor 目录完整后重试，或将 PDF 转为图片后导入。</div>',
            actions: [{ id: 'close', label: '知道了', type: 'confirm' }]
        });
        return;
    }
    toast('正在读取 PDF…', 'fa-spinner');
    var reader = new FileReader();
    reader.onload = function () {
        pdfjsLib.getDocument({ data: new Uint8Array(reader.result) }).promise.then(async function (pdf) {
            var pages = [];
            for (var n = 1; n <= pdf.numPages; n++) {
                var page = await pdf.getPage(n);
                var base = page.getViewport({ scale: 1 });
                var scale = Math.min(3, Math.max(1.6, 1600 / base.width));
                var viewport = page.getViewport({ scale: scale });
                var cv = document.createElement('canvas');
                cv.width = Math.ceil(viewport.width);
                cv.height = Math.ceil(viewport.height);
                await page.render({ canvasContext: cv.getContext('2d'), viewport: viewport }).promise;
                pages.push({ src: cv.toDataURL('image/jpeg', 0.92), w: cv.width, h: cv.height, ink: [] });
            }
            if (!pages.length) {
                toast('这份 PDF 没有可用页面', 'fa-exclamation-triangle');
                return;
            }
            exitPrepSilent();
            exitFileMode(true);
            S.doc = {
                kind: 'pdf', name: file.name || 'PDF',
                w: pages[0].w, h: pages[0].h, pages: pages,
                view: { s: 1, x: 0, y: 0 }
            };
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
            syncDocZoomBar();
            toast('PDF 已打开：' + pages.length + ' 页 · 滚轮缩放 · 中键拖动', 'fa-check');
        }).catch(function (err) { toast('PDF 读取失败：' + (err.message || '未知错误'), 'fa-exclamation-triangle'); });
    };
    reader.readAsArrayBuffer(file);
}
/* ---- 统一下载/打开入口 ---- */
function openFileDialog(kind) {
    /* 课件和文档共用一个选择器，accept 已经列全；kind 只用来提示 */
    if (kind === 'doc')
        toast('选择要打开的 Word / PDF / 文本', 'fa-file-invoice');
    D.filePpt.value = '';
    D.filePpt.click();
}
