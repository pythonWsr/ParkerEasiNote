'use strict';
function confirmExitApp() {
    openModal({
        title: '退出白板',
        content: '<div style="color:#333;font-size:14px;line-height:1.8;text-align:left">' +
            '确定要关闭白板吗？关闭后程序会直接退出。<br>' +
            '<span style="color:#999;font-size:12.5px">未保存的板书会丢失，建议先「保存」或导出课件。</span></div>',
        actions: [
            { id: 'cancel', label: '继续使用', type: 'cancel' },
            { id: 'exit', label: '退出程序', type: 'confirm', callback: function (ov) {
                    closeModal(ov);
                    doExitApp();
                } }
        ]
    });
}
function doExitApp() {
    if (S.cameraStream) {
        try {
            stopCamera();
        }
        catch (e) { }
    }
    try {
        localStorage.removeItem('easinote_login');
        localStorage.removeItem('easinote_token');
        localStorage.removeItem('easinote_user');
        localStorage.removeItem('easinote_userinfo');
    }
    catch (e) { }
    /* 有原生壳（EXE / APK）时交给它关；没有就老老实实关标签页 */
    try {
        if (callNativeExit())
            return;
    }
    catch (e) { }
    try {
        window.open('', '_self');
    }
    catch (e) { }
    try {
        window.close();
    }
    catch (e) { }
    /* 浏览器不允许脚本关闭非脚本打开的标签页：离开到空白页，效果等同关掉 */
    setTimeout(function () {
        if (!window.closed) {
            try {
                location.replace('about:blank');
            }
            catch (e) { }
        }
    }, 200);
}
/* 尽力调用宿主提供的“关闭/退出”能力；成功返回 true */
function callNativeExit() {
    var names = ['AndroidBridge', 'Android', 'NativeBridge', 'JSBridge', 'easinote', 'EasiNote', 'EasiNoteApp', 'app', 'App', 'ReactNativeWebView'];
    var meths = ['closeApp', 'exitApp', 'finishApp', 'finish', 'logout', 'exit', 'close', 'killApp', 'shutdown'];
    for (var i = 0; i < names.length; i++) {
        var obj = null;
        try {
            obj = window[names[i]];
        }
        catch (e) {
            continue;
        }
        if (!obj)
            continue;
        for (var j = 0; j < meths.length; j++) {
            try {
                if (typeof obj[meths[j]] === 'function') {
                    obj[meths[j]]();
                    return true;
                }
            }
            catch (e) { }
        }
        /* WKWebView / 通用 postMessage 桥 */
        try {
            if (obj.messageHandlers) {
                var hs = ['close', 'exit', 'logout', 'finish'];
                for (var k = 0; k < hs.length; k++) {
                    if (obj.messageHandlers[hs[k]]) {
                        obj.messageHandlers[hs[k]].postMessage({ action: 'exit' });
                        return true;
                    }
                }
            }
        }
        catch (e) { }
    }
    /* React Native WebView */
    try {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
            window.ReactNativeWebView.postMessage(JSON.stringify({ action: 'exit', type: 'close' }));
            return true;
        }
    }
    catch (e) { }
    /* URL Scheme 兜底（部分壳监听这些 scheme 自行关闭页面） */
    try {
        if (/EasiNote|easinote/i.test(navigator.userAgent)) {
            location.href = 'easinote://exit';
            return true;
        }
    }
    catch (e) { }
    return false;
}
function showExitedScreen(mode) {
    var old = document.getElementById('exit-screen');
    if (old)
        old.remove();
    mode = mode || 'manual';
    var closing = (mode === 'closing');
    var el = document.createElement('div');
    el.id = 'exit-screen';
    el.innerHTML = '<div class="exit-card">' +
        '<div class="exit-ic"><i class="fas ' + (closing ? 'fa-spinner fa-spin' : 'fa-power-off') + '"></i></div>' +
        '<div class="exit-title">' + (closing ? '正在退出…' : '已退出登录') + '</div>' +
        '<div class="exit-sub">' + (closing ? '正在通知宿主关闭窗口' : '当前运行环境（EXE / APK 壳）不允许网页自行关闭窗口') +
        '<br>' + (closing ? '如果窗口没有自动关闭，请稍候…' : '请点击窗口右上角关闭，或按 Alt + F4 结束程序') + '</div>' +
        '<div class="exit-actions">' +
        (closing ? '' : '<button class="exit-btn ghost" id="exit-retry">再次尝试关闭</button>') +
        '<button class="exit-btn" id="exit-back">返回白板</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(el);
    var b = el.querySelector('#exit-back');
    if (b)
        b.onclick = function () { el.remove(); };
    var rt = el.querySelector('#exit-retry');
    if (rt)
        rt.onclick = function () {
            el.remove();
            doExitApp();
        };
}
