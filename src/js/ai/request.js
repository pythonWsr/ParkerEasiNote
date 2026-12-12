'use strict';
function aiChatRequest(messages, opts) {
    opts = opts || {};
    var cfg = aiCfg();
    if (!cfg.key)
        return Promise.reject(new Error('还没有配置 API Key'));
    return fetch(aiEndpoint('chat'), {
        method: 'POST',
        signal: opts.signal,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify(opts.rawBody || {
            model: cfg.model,
            messages: messages,
            temperature: opts.temperature != null ? opts.temperature : 0.7
        })
    }).then(function (res) {
        return res.text().then(function (txt) {
            if (!res.ok) {
                var msg = 'HTTP ' + res.status;
                try {
                    var j = JSON.parse(txt);
                    msg = (j.error && (j.error.message || j.error.type)) || msg;
                }
                catch (e) { }
                throw new Error(msg);
            }
            var data = {};
            try {
                data = JSON.parse(txt);
            }
            catch (e) {
                throw new Error('返回内容不是合法 JSON');
            }
            var text = data && data.choices && data.choices[0] && data.choices[0].message
                ? (data.choices[0].message.content || '') : '';
            return { text: text, raw: data };
        });
    });
}
/* 圈选后「问 AI」：把选区图片挂到聊天输入框上方，可改问题后再发 */
function askImage(dataUrl, defaultQ) {
    openAIChat();
    setTimeout(function () {
        if (!chatState.ov)
            return;
        var composer = chatState.ov.querySelector('.ai-composer');
        if (!composer)
            return;
        var old = chatState.ov.querySelector('#chat-attach');
        if (old)
            old.remove();
        var bar = document.createElement('div');
        bar.id = 'chat-attach';
        bar.className = 'chat-attach';
        bar.innerHTML = '<img src="' + dataUrl + '" alt="圈选">' +
            '<div class="chat-attach-meta"><b>已附加圈选内容</b><span>可以直接提问，或换一个说法</span></div>' +
            '<button class="chat-attach-x" title="移除"><i class="fas fa-times"></i></button>';
        composer.parentNode.insertBefore(bar, composer);
        bar.querySelector('.chat-attach-x').onclick = function () {
            chatState.pendingImage = null;
            bar.remove();
        };
        chatState.pendingImage = dataUrl;
        var ta = chatState.ov.querySelector('#chat-input');
        if (ta) {
            if (!ta.value)
                ta.value = defaultQ || '请解释我圈出的这部分内容。';
            chatAutoGrow(ta);
            ta.focus();
            ta.select();
        }
    }, 320);
}
