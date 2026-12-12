'use strict';
function syncMenu() {
    var lbl = $('menu-prep-label');
    if (lbl) {
        if (S.mode === 'prep')
            lbl.textContent = S.prepAnnotate ? '返回备课（编辑）' : '退出备课';
        else
            lbl.textContent = '返回备课';
    }
    var ex = $('menu-exit-ppt');
    if (ex)
        ex.classList.toggle('hidden', !(S.mode === 'ppt' || S.mode === 'doc'));
}
$('btn-menu').onclick = function (e) {
    e.stopPropagation();
    syncMenu();
    D.leftMenu.classList.toggle('open');
};
D.leftMenu.querySelectorAll('.menu-item').forEach(function (item) {
    item.onclick = function (e) {
        e.stopPropagation();
        var m = item.dataset.m;
        D.leftMenu.classList.remove('open');
        if (m === 'about')
            showAbout();
        else if (m === 'load') {
            if (window.EN10Startup)
                EN10Startup.open({ pickOnly: true });
            else
                showLoadList();
        }
        else if (m === 'export') {
            if (S.mode === 'prep')
                exportCourseware();
            else
                exportImage();
        }
        else if (m === 'prep') {
            if (S.mode === 'prep' && S.prepAnnotate)
                setPrepAnnotate(false);
            else
                enterPrep();
        }
        else if (m === 'ppt')
            openFileDialog();
        else if (m === 'exit-ppt')
            exitFileMode(false);
        else if (m === 'settings')
            showSettings();
        else if (m === 'exit-app')
            confirmExitApp();
    };
});
document.addEventListener('click', function (e) {
    if (!D.leftMenu.contains(e.target) && e.target !== $('btn-menu'))
        D.leftMenu.classList.remove('open');
    if (D.submenu.contains(e.target) || (e.target.closest && e.target.closest('.tool-btn')))
        return;
    closeSubmenu();
});
/* ===== 桌面批注：桌面版里最小化程序，唤起悬浮批注层 ===== */
var annotateBtn = $('btn-annotate');
if (annotateBtn)
    annotateBtn.onclick = function (e) {
        e.stopPropagation();
        startDesktopAnnotate();
    };
if (annotateBtn)
    annotateBtn.oncontextmenu = function (e) {
        e.preventDefault();
        startDesktopAnnotate();
    };
function startDesktopAnnotate() {
    var bridge = window.easinote;
    if (bridge && typeof bridge.startAnnotation === 'function') {
        try {
            var r = bridge.startAnnotation();
            if (r && r.catch)
                r.catch(function () { });
        }
        catch (err) { }
        return true;
    }
    toast('桌面批注需在桌面版（EXE）中使用', 'fa-desktop');
    return false;
}
window.startDesktopAnnotate = startDesktopAnnotate;
var exitFileBtn = $('btn-exit-file');
if (exitFileBtn)
    exitFileBtn.onclick = function () {
        if (S.mode === 'ppt' || S.mode === 'doc')
            exitFileMode(false);
    };
function showAbout() {
    if (window.EN10About) {
        window.EN10About.open();
        return;
    }
    var C = window.EN10_CONFIG || {};
    openModal({
        title: '',
        cls: 'about-modal',
        content: '<div class="about-name">EasiNote10</div>' +
            '<div style="font-size:13px;color:#555;line-height:1.75;">' +
            (C.cnName || '快捷白板') + ' ' + (C.version || '') + ' <br>' +
            '已开源，交流群：' + (C.qq || '') + '<br>' +
            '©ParkerStudio<br>' +
            '<a class="about-link" href="' + (C.website || '#') + '" target="_blank" rel="noopener">官方网站 ' + (C.website || '') + '</a>' +
            '</div>' +
            '<div class="about-footer">' +
            '<span>版本 ' + (C.version || '—') + '</span>' +
            '<span>内核 ' + (C.kernel || C.version || '—') + '</span>' +
            '<span>ParkerStudio</span>' +
            '</div>',
        actions: [{ id: 'close', label: '确定', type: 'confirm' }]
    });
}
