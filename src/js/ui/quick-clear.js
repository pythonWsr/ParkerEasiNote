'use strict';
function clearAllNow() {
    setElements([]);
    resetHistory();
    S.selection.object = null;
    S.selection.mask = null;
    S.selection.dragMode = null;
    D.selBar.classList.remove('open');
    redraw();
    updatePageThumbnails();
    /* 清空是“一次性动作”：留在橡皮上没有意义，直接回到画笔继续写 */
    clearSelectionAndSwitch('pen');
    toast('已清除全部笔迹', 'fa-check');
}
function doClearAll() {
    if (localStorage.getItem('easinote_clear_noconfirm') === '1') {
        clearAllNow();
        return;
    }
    openModal({
        title: '是否清除全部内容',
        content: '<div style="font-size:14px;color:#666;">此操作将会去除当前页面的所有笔迹</div>' +
            '<label class="clear-again"><input type="checkbox" id="clear-never"><span>不再提示</span></label>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'ok', label: '确定', type: 'confirm', callback: function (ov) {
                    var cb = ov.querySelector('#clear-never');
                    if (cb && cb.checked)
                        localStorage.setItem('easinote_clear_noconfirm', '1');
                    closeModal(ov);
                    clearAllNow();
                } }
        ]
    });
}
/* ---- 长按橡皮 / 撤销：快速清屏 ----
   不用弹确认框（用户要的就是“快”）：清屏前后各记一帧历史，
   手滑清掉也能按一次撤销原样找回。 */
function quickClearAll() {
    var els = getElements() || [];
    if (!els.length) {
        toast('这一页已经是空白', 'fa-eraser');
        return;
    }
    if (S.mode === 'present')
        return;
    if (S.touches && S.touches.size)
        abortTouches();
    pushHistory(); /* 记下清屏前的画面 */
    setElements([]);
    S.selection.object = null;
    S.selection.mask = null;
    S.selection.dragMode = null;
    D.selBar.classList.remove('open');
    invalidateInk();
    redraw();
    updatePageThumbnails();
    pushHistory(); /* 记下空白帧：撤销一次就回到清屏前 */
    toast('已快速清屏 · 点撤销可恢复', 'fa-bolt');
}
var LP_MS = 620;
function bindLongPress(el, fn) {
    if (!el)
        return;
    var timer = 0, sx = 0, sy = 0, fired = false;
    function stopArm() {
        if (timer) {
            clearTimeout(timer);
            timer = 0;
        }
        el.classList.remove('lp-arming');
    }
    el.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0)
            return;
        fired = false;
        sx = e.clientX;
        sy = e.clientY;
        stopArm();
        el.classList.add('lp-arming');
        timer = setTimeout(function () {
            timer = 0;
            fired = true;
            el.classList.remove('lp-arming');
            el.classList.add('lp-fired');
            setTimeout(function () { el.classList.remove('lp-fired'); }, 300);
            try {
                if (navigator.vibrate)
                    navigator.vibrate(22);
            }
            catch (err) { }
            fn();
            /* 触屏上 click 不一定来，别让 fired 一直挂着把下一次点击吃掉 */
            setTimeout(function () { fired = false; }, 700);
        }, LP_MS);
    });
    /* 同样挂 window：鼠标一移出按钮，el 上就收不到 pointermove 了 */
    window.addEventListener('pointermove', function (e) {
        if (!timer)
            return;
        if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) {
            stopArm();
            fired = false;
        }
    });
    /* 监听 window：手指按住后滑出按钮再松开，元素上的 pointerup 不会来，
       计时器却还在跑，会在抬手后莫名其妙清屏 */
    window.addEventListener('pointerup', stopArm);
    window.addEventListener('pointercancel', stopArm);
    el.addEventListener('click', function (e) {
        if (fired) {
            fired = false;
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);
}
$('tool-eraser').onclick = function (e) {
    e.stopPropagation();
    if (S.tool === 'eraser') {
        openSubmenu(e.currentTarget, '<button class="sub-btn danger" id="sub-clear"><i class="fas fa-trash"></i>全部擦除</button>' +
            '<label class="toggle">' +
            '<input type="checkbox" id="sub-gesture" ' + (S.gestureEraser ? 'checked' : '') + '>' +
            '<span class="toggle-track"><span class="toggle-thumb"></span></span>' +
            '<span>手势橡皮（笔模式可用）</span>' +
            '</label>');
        D.submenu.querySelector('#sub-clear').onclick = function (e) {
            e.stopPropagation();
            closeSubmenu();
            doClearAll();
        };
        D.submenu.querySelector('#sub-gesture').onchange = function (ev) {
            S.gestureEraser = ev.target.checked;
            localStorage.setItem('easinote_gesture_eraser', S.gestureEraser ? '1' : '0');
            toast(S.gestureEraser ? '手势橡皮已开启（笔模式下也生效）' : '手势橡皮已关闭', 'fa-hand-paper');
        };
    }
    else {
        closeSubmenu();
        clearSelectionAndSwitch('eraser');
    }
};
