'use strict';
function moreSubmenuHTML() {
    return '<button class="sub-btn" data-m="image"><i class="fas fa-image"></i>插入图片</button>' +
        '<button class="sub-btn" data-m="shape"><i class="fas fa-shapes"></i>绘制图形</button>' +
        '<button class="sub-btn" data-m="web"><i class="fas fa-globe"></i>添加网页扩展</button>' +
        '<button class="sub-btn" data-m="html"><i class="fas fa-window-maximize"></i>打开本地网页</button>' +
        '<button class="sub-btn" data-m="physics"><i class="fas fa-atom"></i>物理实验</button>' +
        '<button class="sub-btn" data-m="chem"><i class="fas fa-flask"></i>化学实验</button>';
}
function bindMoreSubmenu() {
    D.submenu.querySelectorAll('[data-m]').forEach(function (el) {
        el.onclick = function (e) {
            e.stopPropagation();
            var m = el.dataset.m;
            if (m === 'image') {
                closeSubmenu();
                D.fileImage.value = '';
                D.fileImage.click();
            }
            else if (m === 'shape') {
                closeSubmenu();
                shapePicker($('tool-more'));
            }
            else if (m === 'web') {
                closeSubmenu();
                openWebExtModal();
            }
            else if (m === 'html') {
                closeSubmenu();
                if (!openHtmlFlow()) {
                    toast(htmlOpenEnabled() ? '当前环境不支持打开本地网页' : '已在设置中禁止打开本地网页', 'fa-exclamation-triangle');
                }
            }
            else if (m === 'physics') {
                closeSubmenu();
                openEmbedModal('https://wl.nobook.com/physics/new?moduleId=1', '物理实验');
            }
            else if (m === 'chem') {
                closeSubmenu();
                openEmbedModal('https://hx.nobook.com/chemical/new?moduleId=9', '化学实验');
            }
        };
    });
}
$('tool-ai').onclick = function (e) {
    e.stopPropagation();
    if (S.selection.object)
        commitSelection();
    openSubmenu(this, aiMenuHTML());
    bindAIMenu();
};
/* ---- AI 二级菜单 ---- */
function aiMenuHTML() {
    return '<div class="ai-menu">' +
        '<div class="ai-menu-item" data-ai="chat">' +
        '<i class="fas fa-comments"></i>' +
        '<div><b>问 AI</b><span>直接对话提问</span></div>' +
        '</div>' +
        '<div class="ai-menu-item" data-ai="ocr">' +
        '<i class="fas fa-crop-simple"></i>' +
        '<div><b>智慧识屏</b><span>识别白板内容并总结</span></div>' +
        '</div>' +
        '</div>';
}
function bindAIMenu() {
    if (!D.submenu)
        return;
    var items = D.submenu.querySelectorAll('.ai-menu-item');
    for (var i = 0; i < items.length; i++) {
        items[i].onclick = function (ev) {
            ev.stopPropagation();
            var kind = this.dataset.ai;
            closeSubmenu();
            if (kind === 'chat')
                openAIChat();
            else
                startAI();
        };
    }
}
