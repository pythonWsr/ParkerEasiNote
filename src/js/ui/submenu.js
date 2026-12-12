'use strict';
function closeSubmenu() {
    if (!S.submenuTarget)
        return;
    D.submenu.classList.add('hide');
    if (submenuTimer)
        clearTimeout(submenuTimer);
    submenuTimer = setTimeout(function () {
        submenuTimer = null;
        D.submenu.style.display = 'none';
        D.submenu.classList.remove('hide');
        D.submenu.classList.remove('tp-host');
        D.submenu.innerHTML = '';
        S.submenuTarget = null;
    }, 200);
}
function openSubmenu(target, html, opts) {
    if (S.submenuTarget === target) {
        closeSubmenu();
        return;
    }
    if (S.submenuTarget)
        closeSubmenu();
    /* 取消上一个菜单的收起定时器，否则快速切换时新菜单会被清空 */
    if (submenuTimer) {
        clearTimeout(submenuTimer);
        submenuTimer = null;
    }
    /* .tp-host 会去掉 #submenu 的底色和内边距：只有工具面板能带，
       否则「橡皮 / 更多」这些普通菜单会变成透明无内边距的一堆按钮 */
    D.submenu.classList.toggle('tp-host', !!(opts && opts.host));
    D.submenu.style.display = 'flex';
    D.submenu.innerHTML = html;
    D.submenu.classList.remove('hide');
    var barEl = (S.mode === 'prep' && D.prepToolbar) ? D.prepToolbar : D.toolbar;
    var anchor = (target && target.getBoundingClientRect) ? target.getBoundingClientRect() : barEl.getBoundingClientRect();
    if (anchor.width === 0 || anchor.height === 0)
        anchor = barEl.getBoundingClientRect();
    const sr = D.submenu.getBoundingClientRect();
    const z = S.zoom || 1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    /* 视觉坐标系下计算，再除以 z 转成布局坐标 */
    var left = anchor.left + anchor.width / 2 - sr.width / 2;
    left = Math.max(12, Math.min(vw - sr.width - 12, left));
    var bottom = vh - anchor.top + 10;
    D.submenu.style.left = (left / z) + 'px';
    D.submenu.style.bottom = (bottom / z) + 'px';
    S.submenuTarget = target;
}
function positionIndicator() {
    var isPrep = (S.mode === 'prep');
    var bar = isPrep ? (D.prepToolbar || document.getElementById('prep-toolbar')) : D.toolbar;
    var ind = isPrep ? (D.prepIndicator || document.getElementById('prep-indicator')) : D.indicator;
    if (!bar || !ind) {
        return;
    }
    var act = bar.querySelector('.tool-btn.active');
    if (!act || !act.offsetWidth) {
        ind.style.opacity = '0';
        return;
    }
    /* 全部用布局坐标计算：offsetLeft 与绝对定位的 padding 基准完全一致，
       不受 transform:scale()、边框和 DPR 取整影响，彻底消除几 px 的错位 */
    var x = act.offsetLeft;
    var w = act.offsetWidth;
    ind.style.width = w + 'px';
    ind.style.transform = 'translateX(' + x + 'px)';
    ind.style.opacity = '1';
}
function setActiveToolUI() {
    if (S.mode === 'prep') {
        positionIndicator();
        return;
    }
    document.querySelectorAll('#bottom-toolbar .tool-btn').forEach(function (b) { b.classList.remove('active'); });
    if (S.tool === 'pen') {
        var p = $('tool-pen');
        if (p)
            p.classList.add('active');
    }
    else if (S.tool === 'eraser') {
        var e = $('tool-eraser');
        if (e)
            e.classList.add('active');
    }
    else if (S.tool === 'select') {
        var s = $('tool-select');
        if (s)
            s.classList.add('active');
    }
    else if (S.tool === 'more') {
        var m = $('tool-more');
        if (m)
            m.classList.add('active');
    }
    else {
        var byTool = document.querySelector('.tool-btn[data-tool="' + S.tool + '"]');
        if (byTool)
            byTool.classList.add('active');
    }
    positionIndicator();
    requestAnimationFrame(positionIndicator);
    /* 圈选/橡皮：自定义光标负责“看得见”，桌面端不能再把系统指针一起关掉（旧版圈选看不到鼠标） */
    var touchOnly = matchMedia('(hover:none) and (pointer:coarse)').matches;
    /* 笔/橡皮默认不显示系统光标：系统光标在落笔瞬间会切换形态，
       数位笔书写时看起来就是“闪”。改用自绘圆点（#pen-cursor），
       也可以在设置里切回系统十字。 */
    D.canvas.style.cursor = (S.tool === 'select')
        ? (touchOnly ? 'none' : 'default')
        : (S.cursorStyle === 'cross' ? 'crosshair' : 'none');
    var pcEl = document.getElementById('pen-cursor');
    if (pcEl && (S.cursorStyle === 'cross' || S.tool === 'select' || S.tool === 'eraser'))
        pcEl.style.display = 'none';
    document.body.classList.toggle('tool-select-mode', S.tool === 'select');
}
function clearSelectionAndSwitch(toolName) {
    if (S.selection.object)
        commitSelection();
    /* 换工具时把还没抬手的笔迹收掉，避免旧笔迹继续跟着手指画 */
    if (S.touches && S.touches.size)
        abortTouches();
    /* 双指缩放的中间状态不能跨工具残留，否则换个工具第一笔就被当成第二根手指 */
    S.selPtrs = null;
    S.selPinch = null;
    S.selMainId = null;
    S.tool = toolName;
    setActiveToolUI();
    /* 面板已经钉在画布上时，换到画笔 / 形状就顺手把面板内容切过去 */
    if (tpKind && (toolName === 'pen' || toolName === 'shape'))
        setFloatKind(toolName);
}
/* 底栏快捷位增删后，绿色指示块要重新对齐 */
document.addEventListener('slots-changed', function () {
    if (typeof positionIndicator === 'function') {
        positionIndicator();
        requestAnimationFrame(positionIndicator);
    }
});
$('tool-pen').onclick = function (e) {
    e.stopPropagation();
    if (S.tool === 'pen') {
        openToolPanel('pen', e.currentTarget);
    }
    else {
        closeSubmenu();
        clearSelectionAndSwitch('pen');
    }
};
/* ============================================================
   画笔 / 形状二级面板（统一样式）
   · 两套菜单共用同一个 .tp 版式：标题 + 图钉 + 调色板 + 粗细 + 内容
   · 点右上角图钉变绿 → 面板从底栏“拔”出来钉在画布上，拖动顶部横条可移动
   ============================================================ */
var TP_COLORS = ['#000000', '#ffffff', '#2DC360', '#ff0000', '#ffff00', '#0000ff', '#800080', '#ffa500'];
