'use strict';
function showSettings() {
    var zoomPct = Math.round((S.zoom || 1) * 100);
    var sensPct = Math.round(S.gestureSens);
    var planetQ = localStorage.getItem('easinote_planet_quality') || 'high';
    var sensLabel = function (v) {
        if (v >= 80)
            return '灵敏 ' + v;
        if (v >= 45)
            return '适中 ' + v;
        if (v > 0)
            return '迟钝 ' + v;
        return '关闭';
    };
    var ov = openModal({
        title: '设置',
        cls: 'settings-modal set-panel',
        content: '<div class="set-list">' +
            '<div class="set-group look">' +
            '<div class="set-group-title">外观</div>' +
            '<div class="set-row col">' +
            '<div class="set-row-top"><span>板书背景</span><b class="set-val" id="set-theme-val">' +
            ({ 'default': '默认', black: '黑', white: '白' }[S.theme] || '默认') + '</b></div>' +
            '<div class="theme-pick" id="set-theme">' +
            '<button data-t="default" class="tp' + (S.theme === 'default' ? ' on' : '') + '"><span class="tp-sw tp-def"></span>默认</button>' +
            '<button data-t="black" class="tp' + (S.theme === 'black' ? ' on' : '') + '"><span class="tp-sw tp-black"></span>黑</button>' +
            '<button data-t="white" class="tp' + (S.theme === 'white' ? ' on' : '') + '"><span class="tp-sw tp-white"></span>白</button>' +
            '</div>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>星球材质质量</span>' +
            '<span class="set-sub">仅客户端 3D 星球，重新打开生效</span>' +
            '</div>' +
            '<div class="chips" id="set-planet-q">' +
            '<button class="chip' + (planetQ === 'high' ? ' on' : '') + '" data-q="high">高</button>' +
            '<button class="chip' + (planetQ === 'medium' ? ' on' : '') + '" data-q="medium">中</button>' +
            '<button class="chip' + (planetQ === 'low' ? ' on' : '') + '" data-q="low">低</button>' +
            '</div>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>允许打开本地网页</span>' +
            '<span class="set-sub">.html / .htm 在隔离沙箱中渲染，不联网、不读取白板数据</span>' +
            '</div>' +
            '<label class="toggle"><input type="checkbox" id="set-html-open" ' +
            (localStorage.getItem('easinote_html_open') === '0' ? '' : 'checked') + '>' +
            '<span class="toggle-track"><span class="toggle-thumb"></span></span>' +
            '</label>' +
            '</div>' +
            '</div>' +
            '<div class="set-group keys">' +
            '<div class="set-group-title">快捷键与启动</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>工具快捷键</span>' +
            '<span class="set-sub">画笔 P · 橡皮 E · 选择 S · 撤销 Ctrl+Z · 笔粗 [ ]</span>' +
            '</div>' +
            '<button class="set-btn" id="set-hotkeys">修改</button>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>启动时默认新建板书</span>' +
            '<span class="set-sub">打开后跳过启动页，直接进入空白白板</span>' +
            '</div>' +
            '<label class="toggle"><input type="checkbox" id="set-autonew" ' +
            (localStorage.getItem('easinote_autonew') === '1' ? 'checked' : '') + '>' +
            '<span class="toggle-track"><span class="toggle-thumb"></span></span>' +
            '</label>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>全屏模式</span></div>' +
            '<button class="set-btn" id="set-full">切换</button>' +
            '</div>' +
            '</div>' +
            '<div class="set-group tools">' +
            '<div class="set-group-title">工具</div>' +
            '<div class="set-row col">' +
            '<div class="set-row-top"><span>底栏快捷功能</span><b class="set-val" id="set-slot-val">' +
            (window.EN10Toolbar ? EN10Toolbar.read().length : 0) + ' / 5</b></div>' +
            '<div class="slot-pick" id="set-slots"></div>' +
            '<div class="set-scale"><span>点一下加入底栏，最多 5 个</span><span>再点一次取消</span></div>' +
            '</div>' +
            '</div>' +
            '<div class="set-group ui">' +
            '<div class="set-group-title">界面与手势</div>' +
            '<div class="set-row col">' +
            '<div class="set-row-top"><span>界面缩放</span><b class="set-val" id="set-zoom-val">' + zoomPct + '%</b></div>' +
            '<input type="range" class="set-range" id="set-zoom" min="25" max="200" step="5" value="' + zoomPct + '">' +
            '<div class="set-scale"><span>25%</span><span>100%</span><span>200%</span></div>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>笔光标</span>' +
            '<span class="set-sub">小圆点不遮挡落笔点；十字更精确</span>' +
            '</div>' +
            '<div class="chips" id="set-cursor">' +
            '<button class="chip' + (S.cursorStyle === 'cross' ? '' : ' on') + '" data-c="dot">小圆点</button>' +
            '<button class="chip' + (S.cursorStyle === 'cross' ? ' on' : '') + '" data-c="cross">十字</button>' +
            '</div>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>手势橡皮</span>' +
            '<span class="set-sub">笔模式下用较大的接触面积（手掌、拇指侧面）直接擦除，抬手自动回到笔</span>' +
            '</div>' +
            '<label class="toggle"><input type="checkbox" id="set-gesture" ' + (S.gestureEraser ? 'checked' : '') + '>' +
            '<span class="toggle-track"><span class="toggle-thumb"></span></span>' +
            '</label>' +
            '</div>' +
            '<div class="set-row col">' +
            '<div class="set-row-top"><span>手势橡皮触发灵敏度</span><b class="set-val" id="set-sens-val">' + sensLabel(sensPct) + '</b></div>' +
            '<input type="range" class="set-range" id="set-sens" min="0" max="100" step="1" value="' + sensPct + '">' +
            '<div class="set-scale"><span>迟钝</span><span>适中</span><span>灵敏</span></div>' +
            '</div>' +
            '</div>' +
            '<div class="set-group ai">' +
            '<div class="set-group-title">AI 服务</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>AI 接口</span>' +
            '<span class="set-sub" id="set-api-sub">默认 DeepSeek · 可换成任意 OpenAI 兼容接口</span>' +
            '</div>' +
            '<button class="set-btn" id="set-api">配置</button>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>账户余额</span>' +
            '<span class="set-sub" id="set-balance-sub">未查询</span>' +
            '</div>' +
            '<button class="set-btn" id="set-balance">查询</button>' +
            '</div>' +
            '<div class="set-row">' +
            '<div class="set-label"><span>API 使用教程</span>' +
            '<span class="set-sub">注册开放平台 → 新建 API Key → 填入白板</span>' +
            '</div>' +
            '<button class="set-btn" id="set-api-guide">查看</button>' +
            '</div>' +
            '</div>' +
            '</div>' +
            '<div class="set-hint">拖动滑杆后松手生效；小屏设备调小界面缩放即可完整显示。</div>',
        actions: [{ id: 'close', label: '关闭', type: 'cancel' }]
    });
    /* ---- 板书背景 ---- */
    var themeVal = ov.querySelector('#set-theme-val');
    ov.querySelectorAll('#set-theme .tp').forEach(function (btn) {
        btn.onclick = function (ev) {
            ev.stopPropagation();
            var t = btn.getAttribute('data-t');
            setTheme(t);
            ov.querySelectorAll('#set-theme .tp').forEach(function (b) { b.classList.remove('on'); });
            btn.classList.add('on');
            themeVal.textContent = ({ 'default': '默认', black: '黑', white: '白' }[t] || '默认');
            toast('背景已切换为' + themeVal.textContent, 'fa-palette');
        };
    });
    ov.querySelectorAll('#set-planet-q .chip').forEach(function (btn) {
        btn.onclick = function (ev) {
            ev.stopPropagation();
            var q = btn.getAttribute('data-q');
            localStorage.setItem('easinote_planet_quality', q);
            ov.querySelectorAll('#set-planet-q .chip').forEach(function (b) { b.classList.remove('on'); });
            btn.classList.add('on');
            toast('星球材质已切换为' + ({ high: '高', medium: '中', low: '低' }[q] || '高') + '质量', 'fa-gem');
        };
    });
    /* ---- 底栏快捷功能 ---- */
    var slotBox = ov.querySelector('#set-slots');
    var slotVal = ov.querySelector('#set-slot-val');
    function paintSlots() {
        if (!window.EN10Tiles || !window.EN10Toolbar) {
            slotBox.innerHTML = '<span class="slot-empty">菜单模块未加载</span>';
            return;
        }
        var picked = EN10Toolbar.read();
        var html = '';
        EN10Tiles.groups().forEach(function (g) {
            html += '<div class="slot-grp"><span class="slot-grp-name" style="color:' + g.color + '">' + g.name + '</span>';
            g.items.forEach(function (it) {
                var on = picked.indexOf(it.id) > -1;
                html += '<button class="slot-chip' + (on ? ' on' : '') + '" data-id="' + it.id + '">' +
                    '<i>' + enIcon(it.icon, 13) + '</i>' + escapeHtml(it.name) + '</button>';
            });
            html += '</div>';
        });
        slotBox.innerHTML = html;
        slotVal.textContent = picked.length + ' / ' + EN10Toolbar.max;
        slotBox.querySelectorAll('.slot-chip').forEach(function (chip) {
            chip.onclick = function (ev) {
                ev.stopPropagation();
                var ok = EN10Toolbar.toggle(chip.getAttribute('data-id'));
                if (ok === false)
                    return;
                paintSlots();
            };
        });
    }
    paintSlots();
    /* ---- 启动时默认新建 ---- */
    var autoToggle = ov.querySelector('#set-autonew');
    autoToggle.onchange = function () {
        try {
            localStorage.setItem('easinote_autonew', autoToggle.checked ? '1' : '0');
        }
        catch (e) { }
        toast(autoToggle.checked ? '下次启动直接进入白板' : '下次启动显示启动页', 'fa-power-off');
    };
    var htmlToggle = ov.querySelector('#set-html-open');
    htmlToggle.onchange = function () {
        try {
            localStorage.setItem('easinote_html_open', htmlToggle.checked ? '1' : '0');
        }
        catch (e) { }
        toast(htmlToggle.checked ? '已允许打开本地网页' : '已禁止打开本地网页', 'fa-window-maximize');
    };
    /* ---- 界面缩放滑杆：拖动时只更新数值，松手再应用，避免整页缩放带着手指跑 ---- */
    var zoomRange = ov.querySelector('#set-zoom');
    var zoomVal = ov.querySelector('#set-zoom-val');
    zoomRange.addEventListener('input', function () {
        zoomVal.textContent = zoomRange.value + '%';
    });
    zoomRange.addEventListener('change', function () {
        var v = Math.round(Math.max(25, Math.min(200, parseFloat(zoomRange.value) || 100)));
        zoomRange.value = v;
        zoomVal.textContent = v + '%';
        var z = v / 100;
        if (Math.abs(z - (S.zoom || 1)) < 0.001)
            return;
        var prevZoom = S.zoom || 1;
        S.zoom = z;
        localStorage.setItem('easinote_zoom', String(z));
        applyZoom();
        resizeCanvas();
        checkNarrow();
        setActiveToolUI();
        if (S.mode === 'prep')
            scaleStage();
        /* 缩放后给 10 秒确认窗口，避免误调后界面变得不好用 */
        askZoomApply(prevZoom);
    });
    /* ---- 笔光标样式 ---- */
    var cursorBox = ov.querySelector('#set-cursor');
    if (cursorBox) {
        cursorBox.querySelectorAll('[data-c]').forEach(function (b) {
            b.onclick = function () {
                S.cursorStyle = b.getAttribute('data-c') === 'cross' ? 'cross' : 'dot';
                try {
                    localStorage.setItem('easinote_cursor', S.cursorStyle);
                }
                catch (e) { }
                cursorBox.querySelectorAll('[data-c]').forEach(function (x) { x.classList.toggle('on', x === b); });
                setActiveToolUI();
                toast('笔光标已改为' + (S.cursorStyle === 'cross' ? '十字' : '小圆点'), 'fa-arrow-pointer');
            };
        });
    }
    /* ---- 手势橡皮开关与灵敏度 ---- */
    var gToggle = ov.querySelector('#set-gesture');
    gToggle.addEventListener('change', function () {
        S.gestureEraser = gToggle.checked;
        if (S.gestureEraser && S.gestureSens <= 0) {
            S.gestureSens = 50;
            sensRange.value = 50;
            sensVal.textContent = sensLabel(50);
            localStorage.setItem('easinote_gesture_sens', '50');
        }
        localStorage.setItem('easinote_gesture_eraser', S.gestureEraser ? '1' : '0');
        toast(S.gestureEraser ? '手势橡皮已开启' : '手势橡皮已关闭', 'fa-hand-paper');
    });
    var sensRange = ov.querySelector('#set-sens');
    var sensVal = ov.querySelector('#set-sens-val');
    sensRange.addEventListener('input', function () {
        sensVal.textContent = sensLabel(Math.round(parseFloat(sensRange.value) || 0));
    });
    sensRange.addEventListener('change', function () {
        var v = Math.round(Math.max(0, Math.min(100, parseFloat(sensRange.value) || 0)));
        S.gestureSens = v;
        localStorage.setItem('easinote_gesture_sens', String(v));
        sensVal.textContent = sensLabel(v);
        if (v <= 0) {
            S.gestureEraser = false;
            gToggle.checked = false;
            localStorage.setItem('easinote_gesture_eraser', '0');
            toast('灵敏度为 0，手势橡皮已关闭', 'fa-hand-paper');
            return;
        }
        if (!S.gestureEraser) {
            S.gestureEraser = true;
            gToggle.checked = true;
            localStorage.setItem('easinote_gesture_eraser', '1');
        }
        toast('触发灵敏度：' + sensLabel(v) + '（按你平时的笔迹面积自适应）', 'fa-sliders-h');
    });
    var hkBtn = ov.querySelector('#set-hotkeys');
    if (hkBtn)
        hkBtn.onclick = function () {
            if (window.EN10Hotkeys)
                EN10Hotkeys.open();
            else
                toast('快捷键模块未加载', 'fa-exclamation-triangle');
        };
    ov.querySelector('#set-full').onclick = function () {
        if (!document.fullscreenElement)
            document.documentElement.requestFullscreen().catch(function () { });
        else
            document.exitFullscreen();
    };
    ov.querySelector('#set-api').onclick = function () {
        if (window.EN10AIConfig) {
            window.EN10AIConfig.open(ov);
            return;
        }
        closeModal(ov);
        S.apiKey = '';
        localStorage.removeItem('easinote_api_key');
        /* 从设置里改 Key 不应该顺手触发一次总结 */
        showAPIKeyModal(function () { toast('API Key 已更新', 'fa-check'); });
    };
    var balBtn = ov.querySelector('#set-balance');
    if (balBtn)
        balBtn.onclick = function () {
            if (!window.EN10AIConfig) {
                toast('AI 配置模块未加载', 'fa-exclamation-triangle');
                return;
            }
            var sub = ov.querySelector('#set-balance-sub');
            balBtn.disabled = true;
            balBtn.textContent = '查询中';
            window.EN10AIConfig.fetchBalance().then(function (info) {
                sub.textContent = info.text;
                sub.style.color = info.ok ? '#22A64F' : '#c0392b';
            }).then(function () {
                balBtn.disabled = false;
                balBtn.textContent = '查询';
            });
        };
    var guideBtn = ov.querySelector('#set-api-guide');
    if (guideBtn)
        guideBtn.onclick = function () {
            if (window.EN10AIConfig)
                window.EN10AIConfig.guide(ov);
        };
    /* 打开设置时顺手把当前接口与余额状态写出来 */
    (function () {
        var sub = ov.querySelector('#set-api-sub');
        var bal = ov.querySelector('#set-balance-sub');
        if (sub && window.EN10AIConfig) {
            var c = window.EN10AIConfig.get();
            sub.textContent = c.model + ' · ' + c.base.replace(/^https?:\/\//, '');
        }
        if (bal && window.EN10AIConfig) {
            var cached = window.EN10AIConfig.cachedBalance();
            if (cached) {
                bal.textContent = cached.text;
                bal.style.color = cached.ok ? '#22A64F' : '#c0392b';
            }
            else if (!window.EN10AIConfig.get().key) {
                bal.textContent = '未配置 API Key';
            }
        }
    })();
}
