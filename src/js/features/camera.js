'use strict';
function openCameraStream() {
    var tries = [
        { video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
        { video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
        { video: true, audio: false }
    ];
    var i = 0;
    function next() {
        if (i >= tries.length)
            return Promise.reject(new Error('没有可用的摄像头'));
        var c = tries[i++];
        return navigator.mediaDevices.getUserMedia(c).catch(function (err) {
            if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'))
                throw err;
            return next();
        });
    }
    return next();
}
$('btn-minimize').onclick = function (e) {
    e.stopPropagation();
    try {
        if (window.easinote && window.easinote.minimize)
            window.easinote.minimize();
    }
    catch (err) { }
};
$('btn-camera').onclick = function () {
    if (S.mode === 'camera') {
        stopCamera();
        return;
    }
    // 兼容老版 WebView 的 API
    var nav = navigator;
    var getUserMedia = nav.getUserMedia || nav.webkitGetUserMedia || nav.mozGetUserMedia || nav.msGetUserMedia;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (getUserMedia) {
            getUserMedia.call(navigator, { video: true }, function (stream) {
                S.cameraStream = stream;
                try {
                    S.cameraDeviceId = stream.getVideoTracks()[0].getSettings().deviceId || '';
                }
                catch (e) { }
                S.mode = 'camera';
                resetCamView();
                updateBg();
                redraw();
                $('btn-camera').classList.add('on');
                toast('视频展台已开启', 'fa-camera');
            }, function (err) {
                toast('无法访问摄像头: ' + (err.name || err.message) + ' (WebView需原生授权)', 'fa-exclamation-triangle');
            });
            return;
        }
        toast('当前环境不支持摄像头。如果是在App的WebView中，请让开发者添加 CAMERA 权限并设置 WebChromeClient 授权。', 'fa-exclamation-triangle');
        return;
    }
    // 现代标准 API（桌面端没有 facingMode：失败就退回最宽松的约束，摄像头一定能开）
    openCameraStream().then(function (stream) {
        S.cameraStream = stream;
        try {
            S.cameraDeviceId = stream.getVideoTracks()[0].getSettings().deviceId || '';
        }
        catch (e) { }
        S.mode = 'camera';
        resetCamView();
        updateBg();
        redraw();
        $('btn-camera').classList.add('on');
        toast('视频展台已开启', 'fa-camera');
    }).catch(function (err) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            toast('摄像头权限被拒绝。请检查系统或WebView权限设置。', 'fa-exclamation-triangle');
        }
        else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            toast('未找到可用的摄像头设备', 'fa-exclamation-triangle');
        }
        else {
            toast('无法访问摄像头: ' + err.message, 'fa-exclamation-triangle');
        }
    });
};
$('btn-freeze').onclick = function (e) {
    e.stopPropagation();
    toggleFreeze();
};
function toggleFreeze() {
    if (S.mode !== 'camera') {
        toast('请先打开视频展台', 'fa-camera');
        return;
    }
    if (S.cameraFrozen) {
        S.cameraFrozen = false;
        S.cameraFreezeSrc = '';
        updateBg();
        redraw();
        toast('已恢复实时画面', 'fa-video');
        return;
    }
    var v = D.bg.querySelector('video');
    if (!v || !v.videoWidth) {
        toast('画面还没准备好，稍等一下再冻结', 'fa-hourglass-half');
        return;
    }
    var cv = document.createElement('canvas');
    cv.width = v.videoWidth;
    cv.height = v.videoHeight;
    cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
    try {
        S.cameraFreezeSrc = cv.toDataURL('image/jpeg', 0.92);
    }
    catch (err) {
        toast('冻结失败：' + (err.message || ''), 'fa-exclamation-triangle');
        return;
    }
    S.cameraFrozen = true;
    updateBg();
    redraw();
    toast('画面已冻结，可以直接在上面批注', 'fa-snowflake');
}
function stopCamera(silent) {
    if (S.cameraStream) {
        S.cameraStream.getTracks().forEach(function (t) { t.stop(); });
        S.cameraStream = null;
    }
    S.cameraFrozen = false;
    S.cameraFreezeSrc = '';
    S.camRot = 0;
    S.mode = 'whiteboard';
    updateBg();
    redraw();
    $('btn-camera').classList.remove('on');
    /* 拍照插入时调用方自己会提示结果，这里就别再叠一条 */
    if (!silent)
        toast('视频展台已关闭', 'fa-camera');
}
var narrowTimer = 0;
/* 窄屏提示：白板主页不做响应式收缩，屏幕窄时靠这里把用户送去设置调缩放。
   反复弹（每次 resize / 调缩放都会重算）是有意的：提示藏起来之后用户再落笔，
   onDown 会把它重新叫出来，否则「点了没反应」比看到红色提示更糟。 */
function showNarrow() {
    D.narrow.style.display = 'flex';
    clearTimeout(narrowTimer);
    narrowTimer = setTimeout(function () { D.narrow.style.display = 'none'; }, 8000);
}
function checkNarrow() {
    var effW = window.innerWidth / (S.zoom || 1);
    /* 紧凑底栏按“等效宽度”判断：缩放调大后自动恢复完整尺寸，而不是被视口宽度永久锁死 */
    document.body.classList.toggle('compact-ui', effW < 820);
    /* 只有“竖着拿”才算窄屏；横屏手机宽度 540 也能正常用，不必弹提示 */
    var portrait = window.innerHeight > window.innerWidth;
    var tooNarrow = effW < 560 && portrait;
    if (tooNarrow) {
        S.narrow = true;
        showNarrow();
    }
    else if (S.narrow) {
        S.narrow = false;
        clearTimeout(narrowTimer);
        D.narrow.style.display = 'none';
    }
}
function showUpdate() {
    if (localStorage.getItem('easinote_no_update') === 'true')
        return;
    var ov = openModal({
        title: '已更新至 快捷白板10 备课版',
        content: '<img class="update-icon" src="src/easinote.png" onerror="this.style.display=\'none\'">' +
            '<div class="update-log">' +
            '<h4>欢迎使用快捷白板10</h4>' +
            '<ul>' +
            '<li>作者 ParkerStudio</li>' +
            '<li>有任何问题欢迎反馈</li>' +
            '<li>交流群：1129349388</li>' +
            '</ul>' +
            '<h4>主要更新</h4>' +
            '<ul>' +
            '<li><b>课件格式</b>：导出为自有格式 <b>.pnbx</b>，可直接打开并批注，返回备课才能编辑</li>' +
            '<li><b>笔迹</b>：起笔不再出现小圆点，快速连笔不断墨</li>' +
            '<li><b>撤销</b>：重写为快照栈，连续撤销后继续书写不再卡住</li>' +
            '<li><b>备课</b>：双击文字即可编辑、文本框拖动更跟手、出现顺序面板重做</li>' +
            '<li><b>视频展台</b>：新增「冻结画面」，冻结后可直接批注</li>' +
            '<li><b>实验 / 网页</b>：修复全屏只占左上角的问题，兼容旧内核</li>' +
            '<li><b>AI 总结</b>：彩光向内渐染，冷却时间改为 10 秒，结果支持 Markdown</li>' +
            '<li>修复菜单状态不同步、颜色光边硬切等问题</li>' +
            '</ul>' +
            '</div>' +
            '<label class="checkbox" style="justify-content:center;color:#555;">' +
            '<input type="checkbox" id="no-tip">' +
            '<span class="checkbox-box"><i class="fas fa-check"></i></span>' +
            '<span style="font-size:13px;">不再提示</span>' +
            '</label>',
        actions: [
            { id: 'ok', label: '确定', type: 'confirm', callback: function (o) {
                    if (o.querySelector('#no-tip').checked)
                        localStorage.setItem('easinote_no_update', 'true');
                    closeModal(o);
                } }
        ]
    });
}
