'use strict';
function aiCfg() {
    var CFG = window.EN10_CONFIG || {};
    var defBase = (CFG.ai && CFG.ai.base) || 'https://api.deepseek.com';
    var base = localStorage.getItem('easi_api_base') || defBase;
    base = String(base).trim().replace(/\/+$/, '');
    return {
        base: base,
        key: S.apiKey || localStorage.getItem('easi_api_key') || '',
        model: localStorage.getItem('easi_api_model') || ((CFG.ai && CFG.ai.model) || 'deepseek-chat')
    };
}
/* base 可以带 /v1 也可以不带，两种写法都兼容 */
function aiEndpoint(kind) {
    var base = aiCfg().base;
    var hasV1 = /\/v1$/i.test(base);
    if (kind === 'balance') {
        return (hasV1 ? base.replace(/\/v1$/i, '') : base) + '/user/balance';
    }
    return base + (hasV1 ? '' : '/v1') + '/chat/completions';
}
function aiKeyPrefix() {
    var cfg = window.EN10_CONFIG || {};
    return String(cfg.aiKeyPrefix || '');
}
/* 填自己的 Key —— 没有共享前缀时，这是唯一的入口 */
function showOwnKeyModal(done, firstTime) {
    const ov = openModal({
        title: firstTime ? '填写 API Key' : '使用自己的 API Key',
        content: (firstTime ? '<div class="api-hint" style="width:auto;text-align:left;line-height:1.6;">AI 功能需要一个大模型接口的 Key。<br>支持 DeepSeek / 智谱 / Moonshot / OpenAI，可先在右上角「设置 → AI」里选服务商。</div>' : '') +
            '<div class="api-field"><input type="text" id="own-key" class="api-input" style="letter-spacing:0;text-align:left;font-size:14px;" placeholder="sk-..." autocomplete="off"></div>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'ok', label: '保存', type: 'confirm', callback: function (o) {
                    const k = o.querySelector('#own-key').value.trim();
                    if (!k) {
                        toast('请输入 API Key', 'fa-exclamation-triangle');
                        return;
                    }
                    S.apiKey = k;
                    localStorage.setItem('easinote_api_key', S.apiKey);
                    closeModal(o);
                    toast('API Key 已保存', 'fa-check');
                    done();
                } }
        ]
    });
}
function showAPIKeyModal(onReady) {
    const done = (typeof onReady === 'function') ? onReady : doAI;
    const prefix = aiKeyPrefix();
    if (!prefix) {
        showOwnKeyModal(done, true);
        return;
    }
    const ov = openModal({
        title: '输入 API Key',
        content: '<div class="api-field">' +
            '<input type="password" id="api-suffix" class="api-input" maxlength="6" placeholder="输入后6位" autocomplete="off">' +
            '</div>' +
            '<div class="api-hint">API Key 前缀: ' + prefix + '</div>' +
            '<span class="api-link" id="use-own">用我自己的 API Key</span>',
        actions: [
            { id: 'cancel', label: '取消', type: 'cancel' },
            { id: 'ok', label: '确定', type: 'confirm', callback: function (o) {
                    const suffix = o.querySelector('#api-suffix').value.trim();
                    if (suffix.length !== 6) {
                        toast('请输入后6位字符', 'fa-exclamation-triangle');
                        return;
                    }
                    S.apiKey = prefix + suffix;
                    localStorage.setItem('easinote_api_key', S.apiKey);
                    closeModal(o);
                    done();
                } }
        ]
    });
    ov.querySelector('#use-own').onclick = function (e) {
        e.stopPropagation();
        closeModal(ov);
        showOwnKeyModal(done, false);
    };
}
