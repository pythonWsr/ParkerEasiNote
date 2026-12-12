'use strict';
function buildPrepToolbar() {
    var old = document.getElementById('prep-toolbar');
    if (old)
        old.remove();
    var bar = document.createElement('div');
    bar.id = 'prep-toolbar';
    bar.className = 'glass prep-toolbar';
    if (S.prepAnnotate) {
        bar.innerHTML =
            '<div class="tool-indicator" id="prep-indicator"></div>' +
                '<button class="tool-btn active" data-tool="pen"><i class="fas fa-pen"></i><span>批注</span></button>' +
                '<button class="tool-btn" data-tool="eraser"><i class="fas fa-eraser"></i><span>橡皮</span></button>' +
                '<button class="tool-btn" data-tool="undo"><i class="fas fa-undo"></i><span>撤销</span></button>' +
                '<button class="tool-btn" data-tool="clear-ink"><i class="fas fa-trash-alt"></i><span>清空</span></button>' +
                '<button class="tool-btn" data-tool="present"><i class="fas fa-play"></i><span>放映</span></button>' +
                '<button class="tool-btn" data-tool="export"><i class="fas fa-file-export"></i><span>导出</span></button>' +
                '<button class="tool-btn" data-tool="edit"><i class="fas fa-edit"></i><span>返回备课</span></button>' +
                '<button class="tool-btn" data-tool="back"><i class="fas fa-times"></i><span>关闭</span></button>';
    }
    else {
        bar.innerHTML =
            '<div class="tool-indicator" id="prep-indicator"></div>' +
                '<button class="tool-btn active" data-tool="select"><i class="fas fa-arrow-pointer"></i><span>选择</span></button>' +
                '<button class="tool-btn" data-tool="shape"><i class="fas fa-shapes"></i><span>形状</span></button>' +
                '<button class="tool-btn" data-tool="text"><i class="fas fa-font"></i><span>文字</span></button>' +
                '<button class="tool-btn" data-tool="image"><i class="fas fa-image"></i><span>图片</span></button>' +
                '<button class="tool-btn" data-tool="order"><i class="fas fa-layer-group"></i><span>顺序</span></button>' +
                '<button class="tool-btn" data-tool="present"><i class="fas fa-play"></i><span>放映</span></button>' +
                '<button class="tool-btn" data-tool="export"><i class="fas fa-file-export"></i><span>导出</span></button>' +
                '<button class="tool-btn" data-tool="back"><i class="fas fa-rotate-left"></i><span>返回</span></button>';
    }
    document.getElementById('app').appendChild(bar);
    bar.querySelectorAll('.tool-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) { e.stopPropagation(); onPrepToolBtn(btn.dataset.tool, btn); });
    });
    D.prepToolbar = bar;
    D.prepIndicator = bar.querySelector('#prep-indicator');
    requestAnimationFrame(positionIndicator);
}
function onPrepToolBtn(tool, btn) {
    if (tool === 'pen') {
        if (S.prepTool === 'pen') {
            openSubmenu(btn, penSubmenuHTML());
            bindPenSubmenu();
        }
        else {
            closeSubmenu();
            setPrepTool('pen');
        }
        return;
    }
    if (tool === 'eraser') {
        if (S.prepTool === 'eraser') {
            openSubmenu(btn, '<div class="pen-slider-wrap"><label>橡皮大小: ' + S.eraserSize + 'px</label>' +
                '<input type="range" class="pen-slider" id="prep-eraser" min="12" max="180" value="' + S.eraserSize + '"></div>');
            var sl = D.submenu.querySelector('#prep-eraser');
            if (sl)
                sl.oninput = function () { S.eraserSize = +sl.value; sl.previousElementSibling.textContent = '橡皮大小: ' + S.eraserSize + 'px'; };
        }
        else {
            closeSubmenu();
            setPrepTool('eraser');
        }
        return;
    }
    if (tool === 'undo') {
        undo();
        return;
    }
    if (tool === 'clear-ink') {
        var pg2 = prepPage();
        if (!pg2 || !(pg2.ink && pg2.ink.length)) {
            toast('这一页还没有批注', 'fa-eraser');
            return;
        }
        openModal({
            title: '清除本页批注',
            content: '<div style="font-size:14px;color:#666;text-align:left">将删除这一页的所有批注笔迹，课件内容不受影响。</div>',
            actions: [
                { id: 'cancel', label: '取消', type: 'cancel' },
                { id: 'ok', label: '清除', type: 'confirm', callback: function (ov) {
                        closeModal(ov);
                        pg2.ink = [];
                        resetHistory();
                        redraw();
                        updatePageThumbnails();
                        toast('已清除本页批注', 'fa-check');
                    } }
            ]
        });
        return;
    }
    if (tool === 'select') {
        setPrepTool('select');
        return;
    }
    if (tool === 'shape') {
        openPrepShapeMenu(btn);
        return;
    }
    if (tool === 'text') {
        setPrepTool('text');
        openPrepTextMenu(btn);
        return;
    }
    if (tool === 'image') {
        D.filePrepImage.value = '';
        D.filePrepImage.click();
        return;
    }
    if (tool === 'order') {
        openOrderPanel();
        return;
    }
    if (tool === 'present') {
        startPresent(S.prepIdx);
        return;
    }
    if (tool === 'export') {
        exportCourseware();
        return;
    }
    if (tool === 'edit') {
        setPrepAnnotate(false);
        return;
    }
    if (tool === 'back') {
        if (S.prepAnnotate) {
            confirmCloseCourseware();
        }
        else
            exitPrep();
        return;
    }
}
function confirmCloseCourseware() {
    openModal({
        title: '关闭课件',
        content: '<div style="font-size:14px;color:#666;text-align:left">关闭后回到白板。批注不会自动保存，需要保留请先「导出」。</div>',
        actions: [
            { id: 'cancel', label: '继续批注', type: 'cancel' },
            { id: 'ok', label: '关闭', type: 'confirm', callback: function (ov) {
                    closeModal(ov);
                    S.prepAnnotate = false;
                    document.body.classList.remove('prep-annotate');
                    exitPrep();
                } }
        ]
    });
}
/* 在“只读批注”和“可编辑备课”之间切换 */
function inkColorForBg(bg) {
    var hex = String(bg || '#ffffff').replace('#', '');
    if (hex.length === 3)
        hex = hex.split('').map(function (c) { return c + c; }).join('');
    var r = parseInt(hex.substr(0, 2), 16) || 0;
    var g = parseInt(hex.substr(2, 2), 16) || 0;
    var b = parseInt(hex.substr(4, 2), 16) || 0;
    var lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum > 140 ? '#1b1b1b' : '#ffffff';
}
function autoInkColor() {
    var pg = prepPage();
    if (!pg)
        return;
    if (S.penColor === '#ffffff' || S.penColor === '#1b1b1b') {
        S.penColor = inkColorForBg(pg.bg);
    }
}
function setPrepAnnotate(on) {
    S.prepAnnotate = !!on;
    document.body.classList.toggle('prep-annotate', S.prepAnnotate);
    if (S.prepAnnotate) {
        autoInkColor();
        S.prepSel = null;
        setPrepTool('pen');
        document.body.classList.remove('prep-placing');
        var pr = document.getElementById('prep-sel');
        if (pr)
            pr.style.display = 'none';
        var pp = document.getElementById('prep-props');
        if (pp)
            pp.classList.remove('open');
    }
    else {
        S.tool = 'pen';
        resetHistory();
        toast('已进入编辑模式，可以修改课件内容', 'fa-edit');
    }
    buildPrepToolbar();
    setPrepTool(S.prepAnnotate ? 'pen' : 'select');
    var lbl = $('menu-prep-label');
    if (lbl)
        lbl.textContent = S.prepAnnotate ? '返回备课（编辑）' : '退出备课';
    positionIndicator();
    updateBg();
    redraw();
    updatePageThumbnails();
}
function setPrepTool(tool) {
    if (S.touches && S.touches.size && S.tool !== tool)
        abortTouches();
    S.prepTool = tool;
    var bar = D.prepToolbar;
    if (bar) {
        bar.querySelectorAll('.tool-btn').forEach(function (b) {
            b.classList.toggle('active', b.dataset.tool === tool);
        });
    }
    /* 批注态下，笔/橡皮接管画布手势 */
    if (S.prepAnnotate && (tool === 'pen' || tool === 'eraser'))
        S.tool = tool;
    if (!S.prepAnnotate && S.mode === 'prep')
        S.tool = 'pen';
    var canvasOn = (tool === 'shape' || tool === 'text');
    document.body.classList.toggle('prep-placing', canvasOn);
    if (tool === 'shape')
        toast('在页面上拖动绘制' + prepShapeName(S.prepShape), 'fa-shapes');
    if (tool === 'text')
        toast('点击页面任意位置输入文字', 'fa-font');
    positionIndicator();
    requestAnimationFrame(positionIndicator);
}
