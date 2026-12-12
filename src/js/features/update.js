/* ============================================================
   自动更新
   · 桌面版：走主进程（可下载 + 安装），更新清单由服务端远程维护
   · 网页版：回退到 GitHub Releases，只能跳转下载
   · 检查失败 / 没有新版本 → 一律不弹窗
   ============================================================ */
(function () {
    var checking = false;
    var progressBound = false;
    function cmp(a, b) {
        var pa = String(a || '').replace(/^v/i, '').split(/[.\-+]/).map(function (x) { return parseInt(x, 10) || 0; });
        var pb = String(b || '').replace(/^v/i, '').split(/[.\-+]/).map(function (x) { return parseInt(x, 10) || 0; });
        var n = Math.max(pa.length, pb.length);
        for (var i = 0; i < n; i++) {
            var x = pa[i] || 0, y = pb[i] || 0;
            if (x > y)
                return 1;
            if (x < y)
                return -1;
        }
        return 0;
    }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; });
    }
    function parseNotes(body) {
        if (!body)
            return '';
        var lines = String(body).replace(/\r/g, '').split('\n');
        var html = '', inList = false;
        lines.forEach(function (line) {
            var t = line.trim();
            if (!t)
                return;
            if (/^#{1,4}\s+/.test(t)) {
                if (inList) {
                    html += '</ul>';
                    inList = false;
                }
                html += '<h4>' + esc(t.replace(/^#{1,4}\s+/, '')) + '</h4>';
            }
            else if (/^[-*+]\s+/.test(t)) {
                if (!inList) {
                    html += '<ul>';
                    inList = true;
                }
                html += '<li>' + esc(t.replace(/^[-*+]\s+/, '')) + '</li>';
            }
            else {
                if (inList) {
                    html += '</ul>';
                    inList = false;
                }
                html += '<p style="margin:0 0 6px">' + esc(t) + '</p>';
            }
        });
        if (inList)
            html += '</ul>';
        return html;
    }
    function getJSON(url, ms) {
        var ctrl = new AbortController();
        var to = setTimeout(function () { ctrl.abort(); }, ms || 6500);
        return fetch(url, {
            signal: ctrl.signal,
            cache: 'no-store',
            headers: { 'Accept': 'application/vnd.github+json' }
        }).then(function (res) {
            clearTimeout(to);
            if (!res.ok)
                throw new Error('HTTP ' + res.status);
            return res.json();
        }).catch(function (e) { clearTimeout(to); throw e; });
    }
    /* ---------------- 桌面版：下载 + 安装 ---------------- */
    function runDownload(info) {
        var ov = EN10.openModal({
            title: '',
            cls: 'update-modal',
            content: '<div style="padding:6px 2px 2px">' +
                '<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">' +
                '<img src="assets/img/logo.png" style="width:42px;height:42px;border-radius:11px" alt="">' +
                '<div><h4 style="margin:0 0 3px">正在更新到 ' + esc(info.version) + '</h4>' +
                '<p style="margin:0;font-size:12px;color:#7b8492">请保持网络连接，下载完成后会自动安装</p></div>' +
                '</div>' +
                '<div style="height:9px;border-radius:99px;background:#e9eef3;overflow:hidden">' +
                '<i id="upd-bar" style="display:block;height:100%;width:0%;border-radius:99px;' +
                'background:linear-gradient(90deg,#2DC360,#41d97a);transition:width .22s ease"></i>' +
                '</div>' +
                '<div id="upd-pct" style="font-size:12px;color:#8b95a1;margin-top:9px;text-align:right">0%</div>' +
                '</div>',
            actions: []
        });
        var bar = ov.querySelector('#upd-bar');
        var pctEl = ov.querySelector('#upd-pct');
        if (!progressBound && window.easinote && easinote.onUpdateProgress) {
            progressBound = true;
            easinote.onUpdateProgress(function (p) {
                var b = document.getElementById('upd-bar');
                var t = document.getElementById('upd-pct');
                if (b)
                    b.style.width = p + '%';
                if (t)
                    t.textContent = p + '%';
            });
        }
        easinote.downloadUpdate(info).then(function (r) {
            if (!r || !r.ok) {
                EN10.closeModal(ov);
                EN10.toast('更新下载失败，请稍后再试', 'fa-triangle-exclamation');
                return;
            }
            EN10.closeModal(ov);
            easinote.installUpdate(r.file);
            EN10.toast('正在安装，程序即将重启', 'fa-circle-check');
        }).catch(function () {
            EN10.closeModal(ov);
            EN10.toast('更新下载失败，请稍后再试', 'fa-triangle-exclamation');
        });
    }
    function showNative(info) {
        EN10.openModal({
            title: '',
            cls: 'update-modal',
            content: '<div class="update-head">' +
                '<img src="assets/img/logo.png" alt="">' +
                '<div><h4>发现新版本 ' + esc(info.version) + '</h4>' +
                '<p>当前 ' + esc(info.current || '') + '</p></div>' +
                '<span class="ver-badge" style="margin-left:auto"><i class="fas fa-arrow-up"></i>NEW</span>' +
                '</div>' +
                '<div class="update-log">' + (parseNotes(info.notes) || '<p>本次更新包含体验与稳定性改进。</p>') + '</div>',
            actions: [
                { id: 'skip', label: '忽略', type: 'cancel', callback: function (o) {
                        try {
                            localStorage.setItem('easi_update_skip', String(info.version));
                        }
                        catch (e) { }
                        EN10.closeModal(o);
                    } },
                { id: 'go', label: '更新', type: 'confirm', callback: function (o) {
                        EN10.closeModal(o);
                        runDownload(info);
                    } }
            ]
        });
        if (window.EN10Update)
            window.EN10Update._last = info;
    }
    /* ---------------- 网页版：仅跳转 ---------------- */
    function query() {
        var C = window.EN10_CONFIG || {};
        if (!C.repo)
            return Promise.reject(new Error('未配置仓库'));
        return getJSON('https://api.github.com/repos/' + C.repo + '/releases/latest', 7000)
            .catch(function () {
            return getJSON('https://raw.githubusercontent.com/' + C.repo + '/main/version.json', 6000);
        });
    }
    function showWeb(info) {
        var C = window.EN10_CONFIG || {};
        EN10.openModal({
            title: '',
            cls: 'update-modal',
            content: '<div class="update-head">' +
                '<img src="assets/img/logo.png" alt="">' +
                '<div><h4>发现新版本 ' + esc(info.version) + '</h4>' +
                '<p>当前 ' + esc(C.version) + ' · 更新于 ' + esc(info.date || '') + '</p></div>' +
                '<span class="ver-badge" style="margin-left:auto"><i class="fas fa-arrow-up"></i>NEW</span>' +
                '</div>' +
                '<div class="update-log">' + (parseNotes(info.body) || '<p>本次更新包含体验与稳定性改进。</p>') + '</div>',
            actions: [
                { id: 'skip', label: '忽略', type: 'cancel' },
                { id: 'go', label: '前往下载', type: 'confirm', callback: function (o) {
                        EN10.closeModal(o);
                        var url = info.url || C.github;
                        try {
                            window.open(url, '_blank', 'noopener');
                        }
                        catch (e) { }
                    } }
            ]
        });
        if (window.EN10Update)
            window.EN10Update._last = info;
    }
    function skipped(ver) {
        try {
            return localStorage.getItem('easi_update_skip') === String(ver);
        }
        catch (e) {
            return false;
        }
    }
    function check(opts) {
        opts = opts || {};
        if (checking)
            return Promise.resolve(false);
        checking = true;
        /* 桌面版：主进程检查（可下载安装） */
        if (window.easinote && easinote.checkUpdate) {
            return easinote.checkUpdate().then(function (r) {
                checking = false;
                if (!r || !r.ok || !r.newer)
                    return false;
                if (!r.force && skipped(r.version) && !opts.force)
                    return false;
                showNative(r);
                return true;
            }).catch(function () {
                checking = false;
                return false; /* 检查失败不弹窗 */
            });
        }
        /* 网页版回退 */
        var C = window.EN10_CONFIG || {};
        return query().then(function (data) {
            checking = false;
            var latest = data.tag_name || data.version || data.name || '';
            latest = String(latest).replace(/^v/i, '').trim();
            if (!latest)
                return false;
            if (cmp(latest, C.version) > 0 && !skipped(latest)) {
                showWeb({
                    version: latest,
                    body: data.body || data.notes || '',
                    date: (data.published_at || data.date || '').slice(0, 10),
                    url: data.html_url || C.github
                });
                return true;
            }
            return false;
        }).catch(function () {
            checking = false;
            return false;
        });
    }
    window.EN10Update = {
        checkSilently: function () {
            try {
                if (location.protocol === 'file:')
                    return;
                if (navigator.onLine === false)
                    return;
                var last = +(localStorage.getItem('easi_update_checked') || 0);
                if (last && Date.now() - last < 86400000)
                    return;
                localStorage.setItem('easi_update_checked', String(Date.now()));
            }
            catch (e) {
                return;
            }
            setTimeout(function () { check({ silent: true }); }, 1600);
        },
        checkManually: function () {
            return check({ manual: true, force: true });
        },
        clearSkip: function () {
            try {
                localStorage.removeItem('easi_update_skip');
            }
            catch (e) { }
        },
        _last: null,
        compare: cmp
    };
})();
