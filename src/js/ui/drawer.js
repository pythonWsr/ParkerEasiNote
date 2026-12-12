'use strict';
function openDrawer() {
    D.drawerOverlay.classList.add('open');
    D.drawer.classList.add('open');
    updatePageThumbnails();
    /* 打开时把当前页滚到中间，长课件不用手动找 */
    setTimeout(function () {
        var act = D.drawerBody.querySelector('.thumb.active');
        if (act) {
            var top = act.getBoundingClientRect().top - D.drawerBody.getBoundingClientRect().top + D.drawerBody.scrollTop;
            D.drawerBody.scrollTop = Math.max(0, top - (D.drawerBody.clientHeight - act.offsetHeight) / 2);
        }
        else {
            D.drawerBody.scrollTop = 0;
        }
    }, 80);
}
function closeDrawer() {
    D.drawerOverlay.classList.remove('open');
    D.drawer.classList.remove('open');
}
D.drawerOverlay.onclick = closeDrawer;
$('drawer-close').onclick = closeDrawer;
/* 目录滚动交给自定义滚动器，避免 WebView 里原生滚动被卡死 */
makeScrollable(D.drawerBody);
