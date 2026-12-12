'use strict';
function saveBlob(blob, filename) {
    try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
        return true;
    }
    catch (e) {
        return false;
    }
}
/* ---- 内置 ZIP（store 模式），JSZip 不可用时兜底，保证离线也能导出/打开课件 ---- */
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}
function escapeXml(s) {
    return String(s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
$('btn-stop-ai').onclick = function () {
    if (S.abortAI)
        S.abortAI.abort();
};
