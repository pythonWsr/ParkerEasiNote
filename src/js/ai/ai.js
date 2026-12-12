'use strict';
function startAI() {
    if (S.summarizing)
        return;
    const now = Date.now();
    if (now - S.lastSummary < 10000) {
        toast('请等待 ' + Math.ceil((10000 - (now - S.lastSummary)) / 1000) + ' 秒后再试', 'fa-clock');
        return;
    }
    if (!S.apiKey) {
        showAPIKeyModal();
        return;
    }
    doAI();
}
/* 共享 Key 前缀：默认留空（开源版不含任何内置密钥）。
   想恢复「只需输入后 6 位」的简化登录，把它填进 config.js 的 aiKeyPrefix，
   并注意那是你自己的密钥前缀，不要提交到公开仓库。 */
var auraTimer = null, auraAnim = null;
function startAura(anchor) {
    var aura = D.aiAura;
    if (!aura)
        return;
    aura.classList.add('on');
    var burst = aura.querySelector('.aura-burst');
    var btn = anchor || document.getElementById('tool-ai');
    var r = btn ? btn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 80, width: 0, height: 0 };
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var vw = window.innerWidth, vh = window.innerHeight;
    if (burst) {
        burst.style.opacity = '1';
        var mx = (cx + vw / 2) / 2, my = (cy + vh / 2) / 2;
        if (burst.animate) {
            try {
                auraAnim = burst.animate([
                    { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.15) rotate(0deg)', opacity: 0, offset: 0 },
                    { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.45) rotate(40deg)', opacity: 1, offset: .1 },
                    { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.9) rotate(190deg)', opacity: 1, offset: .42 },
                    { transform: 'translate(' + (vw / 2) + 'px,' + (vh / 2) + 'px) scale(4.2) rotate(290deg)', opacity: .6, offset: .72 },
                    { transform: 'translate(' + (vw / 2) + 'px,' + (vh / 2) + 'px) scale(7.5) rotate(380deg)', opacity: 0, offset: 1 }
                ], { duration: 1400, easing: 'cubic-bezier(.24,.85,.25,1)', fill: 'forwards' });
            }
            catch (e) { }
        }
        else {
            burst.style.transform = 'translate(' + (vw / 2) + 'px,' + (vh / 2) + 'px) scale(9)';
        }
    }
    if (auraTimer)
        clearTimeout(auraTimer);
    auraTimer = setTimeout(function () {
        if (burst)
            burst.style.opacity = '0';
    }, 1150);
}
function stopAura() {
    var aura = D.aiAura;
    if (!aura)
        return;
    if (auraTimer) {
        clearTimeout(auraTimer);
        auraTimer = null;
    }
    aura.classList.remove('on');
    var burst = aura.querySelector('.aura-burst');
    if (burst)
        burst.style.opacity = '0';
    if (auraAnim) {
        try {
            auraAnim.cancel();
        }
        catch (e) { }
        auraAnim = null;
    }
}
function doAI() {
    S.summarizing = true;
    S.lastSummary = Date.now();
    D.aiLoading.style.display = 'flex';
    startAura(document.getElementById('tool-ai'));
    const ctrl = new AbortController();
    S.abortAI = ctrl;
    const tmp = document.createElement('canvas');
    /* 直接用画布原始分辨率，避免缩放/DPR 不一致时二次重采样 */
    tmp.width = D.canvas.width;
    tmp.height = D.canvas.height;
    const tc = tmp.getContext('2d');
    tc.fillStyle = getBg();
    tc.fillRect(0, 0, tmp.width, tmp.height);
    tc.drawImage(D.canvas, 0, 0);
    const dataUrl = tmp.toDataURL('image/jpeg', 0.8);
    fetch(aiEndpoint('chat'), {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + aiCfg().key
        },
        body: JSON.stringify({
            model: aiCfg().model,
            messages: [
                { role: 'system', content: '你是一个白板内容总结助手，需要帮用户总结图片中白板上留下来的内容。请忽略纯色背景。' },
                { role: 'user', content: [
                        { type: 'text', text: '请总结这张白板图片中的内容。' },
                        { type: 'image_url', image_url: { url: dataUrl } }
                    ] }
            ]
        })
    }).then(function (res) {
        if (!res.ok)
            throw new Error('API 请求失败: ' + res.status);
        return res.json();
    }).then(function (data) {
        const text = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '（无返回内容）';
        D.aiLoading.style.display = 'none';
        S.summarizing = false;
        stopAura();
        var aiOv = openModal({
            title: 'AI 总结',
            cls: 'ai-result-modal',
            content: '<div class="ai-scroll" style="text-align:left;max-height:56vh;overflow-y:auto;-webkit-overflow-scrolling:touch;">' + renderMarkdown(text) + '</div>',
            actions: [
                { id: 'copy', label: '复制文本', type: 'cancel', callback: function () {
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(text).then(function () { toast('已复制', 'fa-check'); }, function () { toast('复制失败', 'fa-exclamation-triangle'); });
                        }
                        else {
                            var ta = document.createElement('textarea');
                            ta.value = text;
                            document.body.appendChild(ta);
                            ta.select();
                            try {
                                document.execCommand('copy');
                                toast('已复制', 'fa-check');
                            }
                            catch (e) {
                                toast('复制失败', 'fa-exclamation-triangle');
                            }
                            ta.remove();
                        }
                    } },
                { id: 'close', label: '关闭', type: 'confirm' }
            ]
        });
        var aiBody = aiOv.querySelector('.ai-scroll');
        if (aiBody)
            aiBody.scrollTop = 0;
    }).catch(function (err) {
        D.aiLoading.style.display = 'none';
        S.summarizing = false;
        stopAura();
        if (err.name === 'AbortError') {
            toast('已停止总结', 'fa-stop');
            return;
        }
        openModal({
            title: '总结失败',
            content: '<div style="color:#c00;font-size:13px;">' + escapeHtml(err.message || '网络或API错误') + '</div><div style="color:#999;font-size:12px;margin-top:8px;">请检查API Key与网络连接</div>',
            actions: [{ id: 'close', label: '关闭', type: 'confirm' }]
        });
    });
}
/* ===== 问 AI：聊天窗 ===== */
var chatState = { busy: false, history: [], ov: null, pendingImage: null };
function openAIChat() {
    if (chatState.ov && document.body.contains(chatState.ov)) {
        var t0 = chatState.ov.querySelector('#chat-input');
        if (t0)
            t0.focus();
        return;
    }
    var ov = document.createElement('div');
    ov.className = 'modal-overlay ai-chat-overlay';
    ov.innerHTML =
        '<div class="modal ai-chat">' +
            '<div class="ai-chat-head">' +
            '<div class="ai-chat-title"><i class="fas fa-comments"></i>问 AI</div>' +
            '<div class="ai-chat-head-r">' +
            '<button class="ai-chat-btn" id="chat-max" title="最大化"><i class="fas fa-expand"></i></button>' +
            '<button class="ai-chat-btn" id="chat-clear" title="新对话"><i class="fas fa-trash-alt"></i></button>' +
            '<button class="ai-chat-btn" id="chat-close" title="关闭"><i class="fas fa-times"></i></button>' +
            '</div>' +
            '</div>' +
            '<div class="ai-chat-list" id="chat-list">' +
            '<div class="chat-empty"><i class="fas fa-wand-magic-sparkles"></i>可以向 AI 提问、让它解释白板上的内容，<br>或者帮你梳理知识点。</div>' +
            '</div>' +
            '<div class="ai-composer">' +
            '<textarea id="chat-input" rows="1" placeholder="向 AI 提问…" autocomplete="off"></textarea>' +
            '<button class="ai-send" id="chat-send" title="发送"><i class="fas fa-arrow-up"></i></button>' +
            '</div>' +
            '</div>';
    D.modalRoot.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    chatState.ov = ov;
    var list = ov.querySelector('#chat-list');
    var ta = ov.querySelector('#chat-input');
    makeScrollable(list);
    /* 关掉再打开时把之前的对话接上，别让上下文和界面对不上 */
    if (chatState.history.length) {
        var emptyEl = list.querySelector('.chat-empty');
        if (emptyEl)
            emptyEl.remove();
        chatState.history.forEach(function (m) {
            var b = document.createElement('div');
            b.className = 'chat-bubble ' + (m.role === 'user' ? 'user' : 'ai');
            var thumb = m.image ? '<img class="chat-thumb" src="' + m.image + '" alt="圈选内容">' : '';
            b.innerHTML = (m.role === 'user') ? (thumb + escapeHtml(m.content)) : renderMarkdown(m.content);
            if (m.role !== 'user')
                mathify(b);
            list.appendChild(b);
        });
        requestAnimationFrame(function () { list.scrollTop = list.scrollHeight; });
    }
    function closeChat() {
        /* 关窗就中止在途请求，避免下次打开被 busy 卡住 */
        if (chatState.ctrl) {
            try {
                chatState.ctrl.abort();
            }
            catch (err) { }
            chatState.ctrl = null;
        }
        chatState.busy = false;
        closeModal(ov);
        if (chatState.ov === ov)
            chatState.ov = null;
    }
    ov.querySelector('#chat-close').onclick = closeChat;
    ov.addEventListener('click', function (e) { if (e.target === ov)
        closeChat(); });
    ov.querySelector('#chat-clear').onclick = function () {
        if (chatState.busy) {
            toast('请等待 AI 回复完成', 'fa-clock');
            return;
        }
        chatState.history = [];
        list.innerHTML = '<div class="chat-empty"><i class="fas fa-wand-magic-sparkles"></i>已开启新对话，继续提问吧。</div>';
    };
    ov.querySelector('#chat-max').onclick = function () {
        var on = ov.classList.toggle('max');
        this.innerHTML = on ? '<i class="fas fa-compress"></i>' : '<i class="fas fa-expand"></i>';
        this.title = on ? '还原' : '最大化';
    };
    ov.querySelector('#chat-send').onclick = sendChat;
    ta.addEventListener('input', function () { chatAutoGrow(ta); });
    ta.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            sendChat();
        }
    });
    setTimeout(function () { ta.focus(); }, 320);
}
function chatAutoGrow(ta) {
    if (!ta)
        return;
    ta.style.height = '42px';
    ta.style.height = Math.min(104, Math.max(42, ta.scrollHeight)) + 'px';
}
function chatScrollBottom() {
    var list = chatState.ov && chatState.ov.querySelector('#chat-list');
    if (!list)
        return;
    requestAnimationFrame(function () { list.scrollTop = list.scrollHeight; });
}
function chatBubble(kind, html) {
    var list = chatState.ov && chatState.ov.querySelector('#chat-list');
    if (!list)
        return null;
    var empty = list.querySelector('.chat-empty');
    if (empty)
        empty.remove();
    var el = document.createElement('div');
    el.className = 'chat-bubble ' + kind;
    el.innerHTML = html;
    list.appendChild(el);
    chatScrollBottom();
    return el;
}
function sendChat() {
    if (chatState.busy)
        return;
    var ta = chatState.ov && chatState.ov.querySelector('#chat-input');
    if (!ta)
        return;
    var text = (ta.value || '').trim();
    if (!text && !chatState.pendingImage)
        return;
    if (!text)
        text = '请解释我圈出的这部分内容。';
    if (!aiCfg().key) {
        showAPIKeyModal(function () { doSendChat(text, chatState.pendingImage); });
        return;
    }
    doSendChat(text, chatState.pendingImage);
}
function doSendChat(text, image) {
    if (chatState.busy || !chatState.ov)
        return;
    var ta = chatState.ov.querySelector('#chat-input');
    if (ta) {
        ta.value = '';
        chatAutoGrow(ta);
    }
    var thumb = image ? '<img class="chat-thumb" src="' + image + '" alt="圈选内容">' : '';
    chatBubble('user', thumb + escapeHtml(text));
    chatState.history.push({ role: 'user', content: text, image: image || undefined });
    if (image) {
        chatState.pendingImage = null;
        var pv = chatState.ov.querySelector('#chat-attach');
        if (pv)
            pv.remove();
    }
    /* 只保留最近 20 轮，避免请求体越来越大 */
    if (chatState.history.length > 40)
        chatState.history = chatState.history.slice(-40);
    chatState.busy = true;
    var sendBtn = chatState.ov.querySelector('#chat-send');
    if (sendBtn)
        sendBtn.disabled = true;
    var bubble = chatBubble('ai', '<div class="chat-typing"><i></i><i></i><i></i></div>');
    var historyMsgs = chatState.history.map(function (m) {
        if (m.image) {
            return { role: m.role, content: [
                    { type: 'text', text: m.content },
                    { type: 'image_url', image_url: { url: m.image } }
                ] };
        }
        return { role: m.role, content: m.content };
    });
    var msgs = [{ role: 'system', content: '你是 ParkerEasiNote 白板里的 AI 助手。回答简洁、准确、有条理，可以使用 Markdown（列表、表格、标题、引用）。如果用户让你解释白板内容，请根据图片与上下文推断。' }]
        .concat(historyMsgs);
    var ctrl = new AbortController();
    chatState.ctrl = ctrl;
    fetch(aiEndpoint('chat'), {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + aiCfg().key },
        body: JSON.stringify({ model: aiCfg().model, messages: msgs })
    }).then(function (res) {
        if (!res.ok)
            throw new Error('请求失败: ' + res.status);
        return res.json();
    }).then(function (data) {
        var text2 = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
        if (!text2)
            throw new Error('没有返回内容');
        if (bubble && bubble.isConnected) {
            bubble.innerHTML = renderMarkdown(text2);
            mathify(bubble);
        }
        else if (chatState.ov) {
            var nb = chatBubble('ai', renderMarkdown(text2));
            mathify(nb);
        }
        chatState.history.push({ role: 'assistant', content: text2 });
        chatScrollBottom();
    }).catch(function (err) {
        if (err && err.name === 'AbortError')
            return;
        if (bubble && bubble.isConnected) {
            bubble.className = 'chat-bubble err';
            var extra = /image|vision|multimodal|content|400/i.test(String(err.message || ''))
                ? '<br>当前模型可能不支持图片输入，可在「设置 → AI 接口」里换成支持视觉的模型（如 qwen-vl、gpt-4o）。'
                : '<br>请检查 API Key、接口地址或网络后重试。';
            bubble.innerHTML = '请求失败：' + escapeHtml(err.message || '网络异常') + extra;
        }
        /* 失败的那一句不留在上下文里，重发时不会被重复带入 */
        if (chatState.history.length && chatState.history[chatState.history.length - 1].role === 'user') {
            chatState.history.pop();
        }
        chatScrollBottom();
    }).then(function () {
        /* 只有仍是当前请求才解除忙碌状态，避免旧请求把新会话的 busy 清掉 */
        if (chatState.ctrl === ctrl) {
            chatState.ctrl = null;
            chatState.busy = false;
        }
        if (sendBtn)
            sendBtn.disabled = false;
    });
}
