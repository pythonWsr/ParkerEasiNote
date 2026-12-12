'use strict';
function startPresent(startIdx) {
    if (!S.prep || !S.prep.pages.length)
        return;
    if (S.mode === 'prep') {
        S.prepSel = null;
        updatePrepSelection();
    }
    S.present = { pg: startIdx || 0, step: 0, maxStep: 0 };
    D.presentLayer.classList.add('on');
    renderPresentPage();
}
function renderPresentPage() {
    if (!S.present)
        return;
    var st = D.presentStage;
    var pg = S.prep.pages[S.present.pg];
    if (!pg)
        return;
    st.innerHTML = '';
    st.style.width = S.prep.w + 'px';
    st.style.height = S.prep.h + 'px';
    st.style.background = pg.bg || '#ffffff';
    var maxOrder = 0;
    pg.elements.forEach(function (el) {
        var node = mkPrepNode(el);
        node.classList.add('present-el');
        node.classList.remove('prep-el');
        var chip = node.querySelector('.prep-order-chip');
        if (chip)
            chip.remove();
        if (el.order > 0 && el.order > S.present.step)
            node.classList.add('hiddenstep');
        st.appendChild(node);
        if (el.order > maxOrder)
            maxOrder = el.order;
    });
    /* 叠加批注笔迹 */
    if (pg.ink && pg.ink.length) {
        var icv = document.createElement('canvas');
        icv.width = Math.max(1, Math.round(S.prep.w));
        icv.height = Math.max(1, Math.round(S.prep.h));
        icv.className = 'present-ink';
        var ic = icv.getContext('2d');
        ic.setTransform(1, 0, 0, 1, 0, 0);
        ic.lineJoin = 'round';
        ic.lineCap = 'round';
        pg.ink.forEach(function (st) {
            ic.save();
            ic.globalCompositeOperation = (st.type === 'eraser') ? 'destination-out' : 'source-over';
            paintOne(ic, st);
            ic.restore();
        });
        st.appendChild(icv);
    }
    S.present.maxStep = maxOrder;
    var sc = Math.min(CW / S.prep.w, CH / S.prep.h);
    st.style.transform = 'translate(-50%,-50%) scale(' + sc + ')';
    D.presentInd.textContent = (S.present.pg + 1) + ' / ' + S.prep.pages.length + (maxOrder ? ('  ·  ' + Math.min(S.present.step, maxOrder) + '/' + maxOrder) : '');
}
function presentNext() {
    if (!S.present)
        return;
    if (S.present.step < S.present.maxStep) {
        S.present.step++;
        renderPresentPage();
        return;
    }
    if (S.present.pg < S.prep.pages.length - 1) {
        S.present.pg++;
        S.present.step = 0;
        renderPresentPage();
    }
    else {
        toast('已经是最后一页', 'fa-flag-checkered');
    }
}
function presentPrev() {
    if (!S.present)
        return;
    if (S.present.step > 0) {
        S.present.step--;
        renderPresentPage();
        return;
    }
    if (S.present.pg > 0) {
        S.present.pg--;
        S.present.step = 0;
        var pg = S.prep.pages[S.present.pg];
        var mx = 0;
        pg.elements.forEach(function (el) { if (el.order > mx)
            mx = el.order; });
        S.present.step = mx;
        renderPresentPage();
    }
}
function exitPresent() {
    D.presentLayer.classList.remove('on');
    S.present = null;
    if (S.mode === 'prep')
        updatePrepSelection();
}
D.presentLayer.addEventListener('click', function (e) {
    if (e.target.closest('.present-hud'))
        return;
    presentNext();
});
$('present-next').onclick = function (e) { e.stopPropagation(); presentNext(); };
$('present-prev').onclick = function (e) { e.stopPropagation(); presentPrev(); };
$('present-exit').onclick = function (e) { e.stopPropagation(); exitPresent(); };
