'use strict';
function buildPptSlide() {
    var viewport = document.createElement('div');
    viewport.className = 'ppt-viewport';
    var stage = document.createElement('div');
    stage.className = 'ppt-stage';
    stage.style.width = S.ppt.width + 'px';
    stage.style.height = S.ppt.height + 'px';
    var slide = S.ppt.slides[S.slideIdx];
    if (slide) {
        if (slide.bg.image) {
            stage.style.backgroundImage = 'url(' + slide.bg.image + ')';
        }
        else {
            stage.style.backgroundImage = 'none';
            stage.style.backgroundColor = slide.bg.color || '#ffffff';
        }
        ensureSlideImages(slide);
        var immediateSet = {};
        slide.anim.immediateIds.forEach(function (id) { immediateSet[id] = true; });
        var frag = document.createDocumentFragment();
        slide.shapes.forEach(function (s) {
            frag.appendChild(mkPptShape(s, immediateSet[s.id]));
        });
        stage.appendChild(frag);
    }
    viewport.appendChild(stage);
    D.bg.appendChild(viewport);
    scaleStage();
}
/* 幻灯片元素渲染：多边形用 SVG 绘制，保证填充/描边贴合形状，文字层不被裁切 */
function gradientFirstColor(css) {
    if (!css)
        return null;
    var m = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/.exec(css);
    return m ? m[0] : null;
}
/* MathJax 转 SVG：顺手去掉隐藏用的 MathML 副本，
   否则在没加载到 MathJax 自带样式表时会“同一公式显示两遍” */
function texToSvg(tex, display) {
    if (!window.MathJax || typeof MathJax.tex2svg !== 'function')
        return null;
    try {
        var out = MathJax.tex2svg(tex, { display: !!display });
        if (out && out.querySelector) {
            var as = out.querySelector('mjx-assistive-mml');
            if (as && as.parentNode)
                as.parentNode.removeChild(as);
        }
        return out || null;
    }
    catch (e) {
        return null;
    }
}
/* ===== 放映用媒体控件（自绘） ===== */
function buildMediaControls(mediaEl, kind) {
    var box = document.createElement('div');
    box.className = 'pm-ctl' + (kind === 'audio' ? ' pm-audio' : '');
    box.innerHTML =
        '<button class="pm-play" type="button" title="播放/暂停"><i class="fas fa-play"></i></button>' +
            '<div class="pm-track"><div class="pm-fill"></div><div class="pm-knob"></div></div>' +
            '<span class="pm-time">0:00</span>' +
            '<button class="pm-mute" type="button" title="静音"><i class="fas fa-volume-high"></i></button>' +
            (kind === 'video' ? '<button class="pm-fs" type="button" title="全屏"><i class="fas fa-expand"></i></button>' : '');
    var play = box.querySelector('.pm-play');
    var track = box.querySelector('.pm-track');
    var fill = box.querySelector('.pm-fill');
    var knob = box.querySelector('.pm-knob');
    var timeEl = box.querySelector('.pm-time');
    var mute = box.querySelector('.pm-mute');
    var fs = box.querySelector('.pm-fs');
    function fmt(t) {
        if (!isFinite(t) || t < 0)
            t = 0;
        var m = Math.floor(t / 60), sec = Math.floor(t % 60);
        return m + ':' + (sec < 10 ? '0' : '') + sec;
    }
    function sync() {
        var d = mediaEl.duration || 0, c = mediaEl.currentTime || 0;
        var pct = d ? Math.max(0, Math.min(100, c / d * 100)) : 0;
        fill.style.width = pct + '%';
        knob.style.left = pct + '%';
        timeEl.textContent = fmt(c);
        var playing = !mediaEl.paused && !mediaEl.ended;
        play.innerHTML = playing ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
        mute.innerHTML = mediaEl.muted ? '<i class="fas fa-volume-xmark"></i>' : '<i class="fas fa-volume-high"></i>';
    }
    play.onclick = function (e) {
        e.stopPropagation();
        e.preventDefault();
        if (mediaEl.paused)
            mediaEl.play().catch(function () { });
        else
            mediaEl.pause();
    };
    track.onpointerdown = function (e) {
        e.stopPropagation();
        e.preventDefault();
        var seek = function (ev) {
            var r = track.getBoundingClientRect();
            var p = Math.max(0, Math.min(1, (ev.clientX - r.left) / (r.width || 1)));
            if (mediaEl.duration)
                mediaEl.currentTime = mediaEl.duration * p;
            sync();
        };
        seek(e);
        var move = function (ev) { seek(ev); };
        var up = function () {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
    };
    mute.onclick = function (e) {
        e.stopPropagation();
        e.preventDefault();
        mediaEl.muted = !mediaEl.muted;
        sync();
    };
    if (fs)
        fs.onclick = function (e) {
            e.stopPropagation();
            e.preventDefault();
            var target = mediaEl.parentElement;
            if (document.fullscreenElement) {
                document.exitFullscreen();
                return;
            }
            if (target && target.requestFullscreen)
                target.requestFullscreen().catch(function () { });
        };
    mediaEl.addEventListener('timeupdate', sync);
    mediaEl.addEventListener('durationchange', sync);
    mediaEl.addEventListener('loadedmetadata', sync);
    mediaEl.addEventListener('play', sync);
    mediaEl.addEventListener('pause', sync);
    mediaEl.addEventListener('ended', sync);
    mediaEl.addEventListener('volumechange', sync);
    setTimeout(sync, 0);
    return box;
}
function mkPptShape(s, visible) {
    var el = document.createElement('div');
    el.className = 'shape' + (visible ? ' visible' : '');
    el.style.left = s.x + 'px';
    el.style.top = s.y + 'px';
    el.style.width = s.w + 'px';
    el.style.height = s.h + 'px';
    var kind = s.shapeType || '';
    if (s.rot)
        el.style.transform = 'rotate(' + s.rot + 'deg)';
    var w = Math.max(1, s.w), h = Math.max(1, s.h);
    var sw = Math.max(0, s.borderWidth || 0);
    var strokeColor = s.borderColor || 'none';
    var fill = s.fillColor || gradientFirstColor(s.fillGradient) || 'none';
    var isPoly = kind && kind !== 'rect' && kind !== 'ellipse' && kind !== 'roundRect' && kind !== 'line' && kind !== 'image';
    /* 表格 / SmartArt / 图表：交给增强渲染器生成 DOM，避免整块空白 */
    if (s.type === 'table' || s.type === 'smartart' || s.type === 'chart') {
        el.style.overflow = 'hidden';
        if (window.PPTExt) {
            var ext = PPTExt.render(s);
            if (ext) {
                el.appendChild(ext);
                el.dataset.shapeId = s.id;
                return el;
            }
        }
        el.style.background = 'rgba(0,0,0,.04)';
        el.dataset.shapeId = s.id;
        return el;
    }
    /* 音视频：用原生控件，放映时切到「选择」即可点击播放 */
    if (s.type === 'media') {
        var mediaWrap = document.createElement('div');
        mediaWrap.className = 'ppt-media' + (s.mediaKind === 'audio' ? ' is-audio' : '');
        var mediaEl;
        if (s.mediaKind === 'video') {
            mediaEl = document.createElement('video');
            mediaEl.playsInline = true;
            mediaEl.setAttribute('playsinline', '');
            mediaEl.preload = 'metadata';
            if (s.imgPath)
                resolveShapeImage(s).then(function (url) { if (url)
                    mediaEl.poster = url; });
        }
        else {
            mediaEl = document.createElement('audio');
            mediaEl.preload = 'metadata';
        }
        /* 不用浏览器自带控件：各家皮肤不一，投影时那几个按钮又小又是英文 */
        mediaEl.controls = false;
        mediaEl.className = 'ppt-media-el';
        mediaWrap.appendChild(mediaEl);
        mediaWrap.appendChild(buildMediaControls(mediaEl, s.mediaKind || 'video'));
        el.appendChild(mediaWrap);
        resolveShapeMedia(s).then(function (url) { if (url)
            mediaEl.src = url; });
        el.dataset.shapeId = s.id;
        el.dataset.media = s.mediaKind || 'video';
        return el;
    }
    if (s.type === 'image') {
        var wrap = document.createElement('div');
        wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;' +
            (kind === 'ellipse' ? 'border-radius:50%;' : (kind === 'roundRect' ? 'border-radius:8px;' : ''));
        if (isPoly) {
            wrap.style.clipPath = 'polygon(' + shapePolygon(kind, w, h).map(function (pt) {
                return (pt[0] / w * 100).toFixed(3) + '% ' + (pt[1] / h * 100).toFixed(3) + '%';
            }).join(',') + ')';
            wrap.style.webkitClipPath = wrap.style.clipPath;
        }
        var img = document.createElement('img');
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.display = 'block';
        img.onerror = function () { this.style.display = 'none'; };
        if (s.src)
            img.src = s.src;
        else {
            img.style.background = 'linear-gradient(135deg,#eef1f4,#dfe4e9)';
            resolveShapeImage(s).then(function (url) { if (url)
                img.src = url; });
        }
        wrap.appendChild(img);
        if (sw > 0 && strokeColor !== 'none') {
            el.style.border = sw + 'px ' + (s.dash || 'solid') + ' ' + strokeColor;
        }
        el.appendChild(wrap);
    }
    else if (isPoly) {
        el.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="display:block;overflow:visible">' +
            '<path d="' + polygonPath(shapePolygon(kind, w, h), 0, 0) + '" fill="' + fill + '" stroke="' + strokeColor +
            '" stroke-width="' + sw + '" stroke-linejoin="round"' + (s.dash === 'dashed' ? ' stroke-dasharray="' + (Math.max(2, sw * 3)) + ' ' + (Math.max(2, sw * 2)) + '"' : (s.dash === 'dotted' ? ' stroke-dasharray="1 ' + (Math.max(2, sw * 1.6)) + '"' : '')) + '/>' +
            '</svg>';
    }
    else if (kind === 'line') {
        el.style.height = '1px';
        el.style.borderTop = Math.max(1, sw) + 'px ' + (s.dash || 'solid') + ' ' + (s.borderColor || '#333');
    }
    else {
        if (kind === 'ellipse')
            el.style.borderRadius = '50%';
        else if (kind === 'roundRect')
            el.style.borderRadius = '8px';
        if (s.fillGradient)
            el.style.backgroundImage = s.fillGradient;
        else if (s.fillColor)
            el.style.backgroundColor = s.fillColor;
        if (sw > 0 && strokeColor !== 'none') {
            el.style.border = sw + 'px ' + (s.dash || 'solid') + ' ' + strokeColor;
            if (kind === 'ellipse')
                el.style.boxSizing = 'border-box';
        }
    }
    if (s.type === 'text') {
        var cell = document.createElement('div');
        cell.className = 'ppt-text';
        cell.style.justifyContent = s.anchor === 'middle' ? 'center' : (s.anchor === 'bottom' ? 'flex-end' : 'flex-start');
        cell.style.textAlign = (s.paragraphs && s.paragraphs[0] && s.paragraphs[0].align) || 'left';
        var paras = s.paragraphs || [];
        if (paras.length === 0)
            paras = [{ text: s.text || '', fontSize: 18, color: '#000', bold: false, italic: false, underline: false, fontFamily: '', align: 'left' }];
        paras.forEach(function (pp) {
            var pd = document.createElement('div');
            pd.style.fontSize = (pp.fontSize || 18) + 'px';
            pd.style.color = pp.color || '#000';
            pd.style.lineHeight = pp.lineHeight || 1.22;
            pd.style.textAlign = pp.align || 'left';
            pd.style.wordBreak = 'break-word';
            pd.style.whiteSpace = s.wrap === false ? 'nowrap' : 'pre-wrap';
            if (pp.bold)
                pd.style.fontWeight = 'bold';
            if (pp.italic)
                pd.style.fontStyle = 'italic';
            if (pp.underline)
                pd.style.textDecoration = 'underline';
            if (pp.fontFamily)
                pd.style.fontFamily = '"' + String(pp.fontFamily).replace(/"/g, '') + '", -apple-system, "Microsoft YaHei", sans-serif';
            var txt = pp.text || '';
            if (pp.segs && pp.segs.length && pp.segs.some(function (sg) { return !!sg.tex; })) {
                /* 段落里混了公式：文本走文本、公式走本地 MathJax(SVG)，都不用联网 */
                pp.segs.forEach(function (sg) {
                    if (sg.tex) {
                        var sp = document.createElement('span');
                        sp.className = 'ppt-math';
                        sp.style.cssText = 'display:inline-block;vertical-align:middle;font-size:' + (pp.fontSize || 18) + 'px;margin:0 1px;';
                        var msvg = texToSvg(sg.tex, false);
                        if (msvg)
                            sp.appendChild(msvg);
                        else
                            sp.textContent = '[公式]';
                        pd.appendChild(sp);
                    }
                    else if (sg.t) {
                        var segLines = String(sg.t).split('\n');
                        segLines.forEach(function (line, li) {
                            if (li > 0)
                                pd.appendChild(document.createElement('br'));
                            pd.appendChild(document.createTextNode(line));
                        });
                    }
                });
            }
            else if (txt) {
                var lines = txt.split('\n');
                lines.forEach(function (line, li) {
                    if (li > 0)
                        pd.appendChild(document.createElement('br'));
                    pd.appendChild(document.createTextNode(line));
                });
            }
            else {
                pd.innerHTML = '&nbsp;';
            }
            cell.appendChild(pd);
        });
        el.appendChild(cell);
    }
    el.dataset.shapeId = s.id;
    return el;
}
