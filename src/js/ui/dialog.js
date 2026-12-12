'use strict';
function toast(msg, icon) {
    if (!icon)
        icon = 'fa-info-circle';
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<i class="fas ' + icon + '"></i><span>' + msg + '</span>';
    D.toast.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 2200);
}
/* ===== 通用触摸滚动 =====
   某些 WebView（尤其页面根节点被 transform:scale 缩放后）原生 overflow 滚动会失效或半路卡死。
   这里接管单指上下拖动：直接改 scrollTop，带惯性与点击抑制，滑块/输入框区域不拦截。 */
function makeScrollable(el) {
    if (!el || el.__easiScroll)
        return;
    el.__easiScroll = true;
    var startY = 0, startTop = 0, lastY = 0, v = 0, moved = false, active = false, raf = 0;
    function stopMomentum() { if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
    } }
    el.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) {
            active = false;
            stopMomentum();
            return;
        }
        var t = e.touches[0];
        var tag = (t.target && t.target.tagName) || '';
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) {
            active = false;
            return;
        }
        active = true;
        moved = false;
        startY = lastY = t.clientY;
        startTop = el.scrollTop;
        v = 0;
        stopMomentum();
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
        if (!active || e.touches.length !== 1)
            return;
        var t = e.touches[0];
        var dy = t.clientY - startY;
        if (!moved && Math.abs(dy) < 4)
            return; /* 轻点不当作拖动，保证点击正常 */
        moved = true;
        if (e.cancelable)
            e.preventDefault();
        e.stopPropagation();
        /* 页面整体被 scale(zoom) 过：视口位移换算成布局位移 */
        var z = S.zoom || 1;
        el.scrollTop = startTop - dy / z;
        v = t.clientY - lastY;
        lastY = t.clientY;
    }, { passive: false });
    el.addEventListener('touchend', function () {
        if (!active)
            return;
        active = false;
        if (!moved)
            return;
        /* 拖动结束后吃掉紧随其后的 click，避免误选页面 */
        var kill = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
        el.addEventListener('click', kill, true);
        setTimeout(function () { el.removeEventListener('click', kill, true); }, 350);
        var speed = v / (S.zoom || 1);
        if (Math.abs(speed) < 0.6)
            return;
        (function glide() {
            speed *= 0.94;
            el.scrollTop -= speed;
            if (Math.abs(speed) > 0.5)
                raf = requestAnimationFrame(glide);
            else
                raf = 0;
        })();
    }, { passive: true });
    el.addEventListener('touchcancel', function () { active = false; stopMomentum(); }, { passive: true });
}
function openModal(opts) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const actions = opts.actions || [{ id: 'close', label: '确定', type: 'confirm' }];
    const actHtml = actions.map(function (a) {
        return '<button class="btn ' + (a.type === 'confirm' ? 'btn-confirm' : 'btn-cancel') + '" data-act="' + a.id + '">' + a.label + '</button>';
    }).join('');
    overlay.innerHTML =
        '<div class="modal ' + (opts.cls || '') + '">' +
            '<div class="modal-head">' +
            (opts.title ? '<h3 class="modal-title">' + opts.title + '</h3>' : '<h3 class="modal-title"></h3>') +
            (opts.noMax ? '' : '<button class="modal-maximize" type="button" title="最大化/还原" aria-label="最大化/还原"><i class="fas fa-expand"></i></button>') +
            '</div>' +
            '<div class="modal-body">' + (opts.content || '') + '</div>' +
            '<div class="modal-actions">' + actHtml + '</div>' +
            '</div>';
    D.modalRoot.appendChild(overlay);
    var modalBody = overlay.querySelector('.modal-body');
    if (modalBody)
        makeScrollable(modalBody);
    var maxBtn = overlay.querySelector('.modal-maximize');
    if (maxBtn)
        maxBtn.onclick = function (e) {
            e.stopPropagation();
            var isMax = overlay.classList.toggle('maximized');
            maxBtn.innerHTML = isMax ? '<i class="fas fa-compress"></i>' : '<i class="fas fa-expand"></i>';
            maxBtn.title = isMax ? '还原窗口' : '最大化窗口';
            requestAnimationFrame(function () { resizeCanvas(); });
        };
    requestAnimationFrame(function () { overlay.classList.add('open'); });
    overlay.querySelectorAll('[data-act]').forEach(function (btn) {
        btn.onclick = function (e) {
            e.stopPropagation();
            const act = actions.find(function (a) { return a.id === btn.dataset.act; }) || { id: 'close' };
            if (act.callback)
                act.callback(overlay);
            else
                closeModal(overlay);
        };
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay)
        closeModal(overlay); });
    return overlay;
}
function closeModal(overlay) {
    /* 允许不传参：关掉最上层仍打开的弹窗（外部脚本/快捷键调用更安全） */
    if (!overlay) {
        var opens = document.querySelectorAll('#modal-root .modal-overlay.open');
        overlay = opens.length ? opens[opens.length - 1] : null;
    }
    if (!overlay || !overlay.classList)
        return;
    overlay.classList.remove('open');
    setTimeout(function () { if (overlay.parentNode)
        overlay.remove(); }, 300);
}
/* 供外部/快捷键使用：关闭最上层弹窗，返回是否关掉了 */
window.EN10CloseTopModal = function () { closeModal(null); };
