/* ============================================================
   视频展台：画面可缩放、可平移，笔迹随画面同步变换
   · 工具并入底部工具栏（移动 / 缩放 / 复位 / 拍照 / 切换摄像头）
   · 拍照 = 摄像头原始画面 → 新建一页 → 整幅插入 → 自动退出展台
   · 双指缩放不依赖「移动」模式，随时可用；比例走幂曲线，大屏不会一捏就飞
   ============================================================ */
(function(){
  var tools, built = false;
  var moving = false;
  var ptrs = new Map();
  var drag = null, pinch = null;

  /* 缩放曲线指数。1 = 线性（手指距离翻倍 → 画面翻倍）；
     0.8 更接近系统相册的手感，大屏上两指本来就张得开，线性会显得「一碰就到底」 */
  var PINCH_GAMMA = 0.8;
  var ZOOM_MIN = 1, ZOOM_MAX = 6;
  var PINCH_START_DIST = 36;   /* 两指太近不接管：分母过小，轻微抖动就是几倍 */

  function v(){ return EN10.S.camView || (EN10.S.camView = { x:0, y:0, s:1 }); }
  var rafId = 0;
  function apply(){
    EN10.applyCamView();
    updateLabel();
  }
  function applySoon(){
    if(rafId) return;
    rafId = requestAnimationFrame(function(){ rafId = 0; apply(); });
  }
  function clampView(){
    if(v().s < ZOOM_MIN) v().s = ZOOM_MIN;
    if(v().s > ZOOM_MAX) v().s = ZOOM_MAX;
    /* 缩放后画面至少要盖住视口：允许的位移 = 超出部分的一半 */
    var maxX = window.innerWidth * ((v().s - 1) / 2 + 0.5);
    var maxY = window.innerHeight * ((v().s - 1) / 2 + 0.5);
    v().x = Math.max(-maxX, Math.min(maxX, v().x));
    v().y = Math.max(-maxY, Math.min(maxY, v().y));
  }
  /* 画面是 inset:0 铺满视口的元素，transform-origin 在 50% 50%，
     所以 x/y 是「相对视口中心」的偏移。要让屏幕点 (cx,cy) 在缩放前后不动：
       (cx-C) - ((cx-C) - x0) * ratio
     少减这个 C，以屏幕中心缩放时画面会整体甩向左上——大屏上看着就是忽大忽小。 */
  function originShift(cx, cy){
    return { x: cx - window.innerWidth / 2, y: cy - window.innerHeight / 2 };
  }
  function zoomAt(cx, cy, factor){
    var old = v().s;
    var s = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, old * factor));
    if(s === old) return;
    var o = originShift(cx, cy);
    v().x = o.x - (o.x - v().x) * (s / old);
    v().y = o.y - (o.y - v().y) * (s / old);
    v().s = s;
    clampView(); apply();
  }
  function reset(){ EN10.resetCamView(); apply(); }

  function rotateView(btn){
    EN10.S.camRot = ((EN10.S.camRot || 0) + 270) % 360;
    closeQuality();
    apply();
    if(btn) btn.title = '当前旋转 ' + EN10.S.camRot + '° · 点击再转 90°';
    EN10.toast('画面已旋转 ' + EN10.S.camRot + '°', 'fa-rotate-left');
  }

  function camTrack(){
    var v = document.querySelector('#vp-media video');
    if(!v || !v.srcObject) return null;
    var tracks = v.srcObject.getVideoTracks ? v.srcObject.getVideoTracks() : [];
    return tracks && tracks.length ? tracks[0] : null;
  }
  function camCaps(){
    var t = camTrack();
    if(!t || typeof t.getCapabilities !== 'function') return null;
    var caps = null;
    try{ caps = t.getCapabilities(); }catch(e){ return null; }
    if(!caps || !caps.width || !caps.height) return null;
    if(typeof caps.width.max !== 'number' || typeof caps.height.max !== 'number') return null;
    if(caps.width.max === caps.width.min && caps.height.max === caps.height.min) return null;
    return { track: t, caps: caps };
  }
  var curQuality = 'auto';
  function qualityOptions(){
    var info = camCaps();
    if(!info) return [];
    var w = info.caps.width, h = info.caps.height;
    var opts = [{ id:'auto', label:'原始', detail: w.max + '×' + h.max }];
    if(w.max >= 1920 && h.max >= 1080) opts.push({ id:'1080p', label:'1080p', detail:'1920×1080' });
    if(w.max >= 1280 && h.max >= 720) opts.push({ id:'720p', label:'720p', detail:'1280×720' });
    return opts.length > 1 ? opts : [];
  }
  function refreshQualityButton(){
    var btn = tools && tools.querySelector('[data-a="quality"]');
    if(!btn) return;
    var opts = qualityOptions();
    btn.style.display = opts.length > 1 ? 'flex' : 'none';
    var lab = btn.querySelector('.q-label');
    if(lab) lab.textContent = curQuality === 'auto' ? '画质' : curQuality;
  }
  function applyQuality(id){
    var info = camCaps();
    if(!info) return;
    var target;
    if(id === '1080p') target = { width:{ ideal:1920 }, height:{ ideal:1080 } };
    else if(id === '720p') target = { width:{ ideal:1280 }, height:{ ideal:720 } };
    else target = { width:{ ideal: info.caps.width.max }, height:{ ideal: info.caps.height.max } };
    curQuality = id;
    info.track.applyConstraints(target).then(function(){
      var s = {};
      try{ s = info.track.getSettings(); }catch(e){}
      refreshQualityButton();
      EN10.toast('画质：' + (id === 'auto' ? '原始' : id) +
        (s.width ? ' · ' + s.width + '×' + s.height : ''), 'fa-gauge-high');
    }).catch(function(){
      refreshQualityButton();
      EN10.toast('这台设备不支持该分辨率', 'fa-exclamation-triangle');
    });
  }
  var qualityEl = null;
  function closeQuality(){
    if(qualityEl){
      if(qualityEl._off) document.removeEventListener('pointerdown', qualityEl._off, true);
      qualityEl.remove();
      qualityEl = null;
    }
  }
  function openQualityMenu(btn){
    closeQuality();
    var opts = qualityOptions();
    if(!opts.length){ EN10.toast('这台摄像头不支持切换分辨率', 'fa-circle-info'); return; }
    var box = document.createElement('div');
    box.className = 'cam-qmenu';
    box.innerHTML = opts.map(function(q){
      return '<button type="button" data-q="' + q.id + '"' + (q.id === curQuality ? ' class="on"' : '') + '>' +
        '<span>' + q.label + '</span><em>' + q.detail + '</em></button>';
    }).join('');
    document.body.appendChild(box);
    var r = btn.getBoundingClientRect();
    box.style.left = Math.round(r.left + r.width / 2 - box.offsetWidth / 2) + 'px';
    box.style.top = Math.round(r.top - box.offsetHeight - 10) + 'px';
    qualityEl = box;
    box.querySelectorAll('[data-q]').forEach(function(b){
      b.onclick = function(ev){
        ev.stopPropagation();
        applyQuality(b.dataset.q);
        closeQuality();
      };
    });
    function off(ev){
      if(qualityEl && !qualityEl.contains(ev.target) && !btn.contains(ev.target)) closeQuality();
    }
    box._off = off;
    setTimeout(function(){ document.addEventListener('pointerdown', off, true); }, 0);
  }
  function watchQuality(){
    var tries = 0;
    (function tick(){
      if(EN10.S.mode !== 'camera') return;
      var info = camCaps();
      refreshQualityButton();
      if(!info && tries++ < 24) setTimeout(tick, 300);
    })();
  }

  function updateLabel(){
    if(!tools) return;
    var el = tools.querySelector('.cam-zoom');
    if(el) el.textContent = Math.round(v().s * 100) + '%';
  }

  function setMoving(on){
    moving = on;
    document.body.classList.toggle('cam-moving', moving);
    var b = tools && tools.querySelector('[data-a="move"]');
    if(b) b.classList.toggle('on', moving);
  }

  function twoPointers(){
    var arr = [];
    ptrs.forEach(function(p){ if(arr.length < 2) arr.push(p); });
    return arr;
  }
  function distOf(a){
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }

  function startPinch(){
    var a = twoPointers();
    if(a.length < 2) return;
    var d = distOf(a);
    if(d < PINCH_START_DIST){ pinch = null; return; }
    pinch = {
      d0: d,
      s0: v().s,
      x0: v().x,
      y0: v().y,
      cx: (a[0].x + a[1].x) / 2,
      cy: (a[0].y + a[1].y) / 2
    };
    drag = null;
    /* 捏合期间关掉 CSS 过渡：0.18s 的缓动会让画面永远落后手指，看着就是忽大忽小 */
    document.body.classList.add('cam-pinching');
    /* 第一根手指落下时可能已经起了一笔（还没提交），这里直接丢掉，
       否则双指缩放会在照片边上留一个小墨点 */
    if(EN10.cancelInk) EN10.cancelInk();
  }

  function movePinch(){
    var a = twoPointers();
    if(!pinch || a.length < 2) return;
    var d = distOf(a);
    if(d < 8) return;
    var s = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, pinch.s0 * Math.pow(d / pinch.d0, PINCH_GAMMA)));
    var mx = (a[0].x + a[1].x) / 2;
    var my = (a[0].y + a[1].y) / 2;
    /* 绝对映射：始终以「手势开始时的距离 / 视图」为基准，不在每帧累积增量。
       捏多久都不漂；两指整体平移时中点跟着走，画面就跟着手走。 */
    var ratio = s / pinch.s0;
    var mo = originShift(mx, my);
    var co = { x: pinch.cx - window.innerWidth / 2, y: pinch.cy - window.innerHeight / 2 };
    v().s = s;
    v().x = mo.x - (co.x - pinch.x0) * ratio;
    v().y = mo.y - (co.y - pinch.y0) * ratio;
    clampView();
    applySoon();
  }

  /* 摄像头原始画面 → 新白板页 */
  function snapshotToBoard(){
    var S = EN10.S;
    if(S.mode !== 'camera'){ EN10.toast('先打开视频展台再拍照', 'fa-camera'); return; }
    var el = document.querySelector('#vp-media video') || document.querySelector('#vp-media img');
    if(!el){ EN10.toast('画面还没准备好，稍等一下再拍', 'fa-hourglass-half'); return; }
    var isVideo = el.tagName === 'VIDEO';
    if(isVideo && (!el.videoWidth || el.readyState < 2)){
      EN10.toast('画面还没准备好，稍等一下再拍', 'fa-hourglass-half');
      return;
    }
    var sw = isVideo ? el.videoWidth : (el.naturalWidth || el.width);
    var sh = isVideo ? el.videoHeight : (el.naturalHeight || el.height);
    if(!sw || !sh){ EN10.toast('画面还没准备好，稍等一下再拍', 'fa-hourglass-half'); return; }
    var deg = (EN10.S.camRot || 0) % 360;
    var swap = deg === 90 || deg === 270;
    var cv = document.createElement('canvas');
    cv.width = swap ? sh : sw;
    cv.height = swap ? sw : sh;
    var c = cv.getContext('2d');
    try{
      c.translate(cv.width / 2, cv.height / 2);
      if(deg) c.rotate(deg * Math.PI / 180);
      c.drawImage(el, -sw / 2, -sh / 2, sw, sh);
    }catch(err){ EN10.toast('拍照失败，请重试', 'fa-exclamation-triangle'); return; }

    var CW = EN10.CW || window.innerWidth;
    var CH = EN10.CH || window.innerHeight;
    var ow = cv.width, oh = cv.height;
    var k = Math.min(CW / ow, CH / oh);
    var dw = Math.max(40, ow * k), dh = Math.max(40, oh * k);
    var url = cv.toDataURL('image/png');
    setMoving(false);
    EN10.addPage();
    EN10.insertImage(url, dw, dh, { exact:true, silent:true, x:(CW - dw) / 2, y:(CH - dh) / 2 });
    EN10.stopCamera(true);
    EN10.toast('照片已插入新的一页，可以直接批注', 'fa-check');
  }

  function useCamera(deviceId){
    var S = EN10.S;
    return navigator.mediaDevices.getUserMedia({ video:{ deviceId:{ exact:deviceId } }, audio:false })
      .then(function(stream){
        if(S.cameraStream) S.cameraStream.getTracks().forEach(function(t){ t.stop(); });
        S.cameraStream = stream;
        S.cameraDeviceId = deviceId;
        S.cameraFrozen = false;
        S.cameraFreezeSrc = '';
        if(S.mode === 'camera'){ EN10.resetCamView(); EN10.updateBg(); }
        setTimeout(function(){ refreshQualityButton(); }, 400);
        EN10.toast('已切换摄像头', 'fa-camera-rotate');
      });
  }

  /* 多摄像头先让用户选，不再“按一下就跳到下一个” */
  function switchCamera(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices){
      EN10.toast('当前环境不支持切换摄像头', 'fa-exclamation-triangle');
      return;
    }
    navigator.mediaDevices.enumerateDevices().then(function(list){
      var cams = list.filter(function(d){ return d.kind === 'videoinput'; });
      if(!cams.length){ EN10.toast('没有检测到摄像头', 'fa-video-slash'); return; }
      if(cams.length === 1){ EN10.toast('只检测到一个摄像头', 'fa-camera'); return; }
      var cur = EN10.S.cameraDeviceId || '';
      var html = '<div class="cam-list">' + cams.map(function(d, i){
        var on = d.deviceId === cur;
        return '<button class="cam-item' + (on ? ' on' : '') + '" data-id="' + d.deviceId + '">' +
          '<i class="fas fa-video"></i>' +
          '<span class="cam-name">' + (d.label || ('摄像头 ' + (i + 1))) + '</span>' +
          (on ? '<em>当前</em>' : '') + '</button>';
      }).join('') + '</div>';
      var ov = EN10.openModal({ title:'选择摄像头', content:html, actions:[{ id:'close', label:'取消', type:'cancel' }] });
      ov.querySelectorAll('.cam-item').forEach(function(btn){
        btn.onclick = function(){
          var id = btn.getAttribute('data-id');
          EN10.closeModal(ov);
          useCamera(id).catch(function(err){
            EN10.toast('切换失败：' + (err.message || err.name), 'fa-exclamation-triangle');
          });
        };
      });
    }).catch(function(err){
      EN10.toast('读取摄像头列表失败：' + (err.message || err.name), 'fa-exclamation-triangle');
    });
  }

  function build(){
    if(built) return;
    built = true;
    var bar = document.getElementById('bottom-toolbar');
    if(!bar) return;
    tools = document.createElement('div');
    tools.id = 'cam-tools';
    tools.innerHTML =
      '<button class="cam-btn" data-a="move" title="手势移动画面（笔迹一起移动）"><i class="fas fa-hand-paper"></i><span>移动</span></button>' +
      '<button class="cam-btn" data-a="out" title="缩小"><i class="fas fa-minus"></i><span>缩小</span></button>' +
      '<span class="cam-zoom">100%</span>' +
      '<button class="cam-btn" data-a="in" title="放大"><i class="fas fa-plus"></i><span>放大</span></button>' +
      '<button class="cam-btn" data-a="reset" title="复位画面"><i class="fas fa-arrows-rotate"></i><span>复位</span></button>' +
      '<button class="cam-btn" data-a="rotate" title="向左旋转 90°"><i class="fas fa-rotate-left"></i><span>旋转</span></button>' +
      '<button class="cam-btn" data-a="quality" id="cam-quality-btn" style="display:none" title="清晰度"><i class="fas fa-gauge-high"></i><span class="q-label">画质</span></button>' +
      '<button class="cam-btn" data-a="shot" title="拍照并插入新页"><i class="fas fa-camera-retro"></i><span>拍照</span></button>' +
      '<button class="cam-btn" data-a="switch" title="切换摄像头"><i class="fas fa-camera-rotate"></i><span>切换</span></button>';
    bar.appendChild(tools);

    tools.addEventListener('click', function(e){
      var b = e.target.closest('button[data-a]');
      if(!b) return;
      var a = b.dataset.a;
      if(a === 'move'){
        setMoving(!moving);
        EN10.toast(moving ? '现在拖动画面，笔迹会跟着一起移动' : '已回到书写状态', 'fa-hand-paper');
      } else if(a === 'in'){ zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.25); }
      else if(a === 'out'){ zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / 1.25); }
      else if(a === 'reset'){ reset(); }
      else if(a === 'rotate'){ rotateView(b); }
      else if(a === 'quality'){ openQualityMenu(b); }
      else if(a === 'shot'){ snapshotToBoard(); }
      else if(a === 'switch'){ switchCamera(); }
    });

    var bg = EN10.D.bg;
    bg.addEventListener('wheel', function(e){
      if(EN10.S.mode !== 'camera') return;
      e.preventDefault();
      /* 触控板/滚轮一次 deltaY 可能上百，按指数换算成固定倍率，避免一下跳到 600% */
      var step = Math.pow(1.0016, -Math.max(-240, Math.min(240, e.deltaY)));
      zoomAt(e.clientX, e.clientY, Math.max(0.82, Math.min(1.22, step)));
    }, { passive:false });

    /* 手势统一放在 window 捕获阶段：
       画布铺满全屏，双指落下时事件目标是 canvas 而不是背景层，
       只在 bg 上监听永远收不到第二根手指——这也正是以前必须先进「移动」模式才能捏合的原因。
       捕获阶段先拿到事件：双指成立就把事件截下来，别让第二根手指在画面上再落一笔。 */
    function onChrome(t){
      if(!t || !t.closest) return false;
      return !!t.closest('#bottom-toolbar,#bottom-left,#bottom-right,#top-right,' +
        '.left-fab,#cam-tools,.subject-card,#timer-layer,#tiles-layer,#picker-layer,#bib-layer,.modal');
    }
    function pd(e){
      if(EN10.S.mode !== 'camera') return;
      if(e.button !== undefined && e.button !== 0) return;
      if(onChrome(e.target)) return;
      ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if(ptrs.size === 1){
        /* 单指：只有「移动」模式下才拖画面，其余情况这一指留给书写 */
        if(!moving){ if(e.pointerType !== 'touch') ptrs.delete(e.pointerId); return; }
        e.preventDefault();
        drag = { x:e.clientX, y:e.clientY, ox:v().x, oy:v().y };
      } else if(ptrs.size >= 2){
        e.preventDefault();
        e.stopPropagation();
        startPinch();
      }
    }
    function pm(e){
      if(EN10.S.mode !== 'camera') return;
      if(!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if(pinch){
        e.preventDefault();
        e.stopPropagation();
        movePinch();
        return;
      }
      if(ptrs.size === 1 && drag){
        v().x = drag.ox + (e.clientX - drag.x);
        v().y = drag.oy + (e.clientY - drag.y);
        clampView(); applySoon();
      } else if(ptrs.size >= 2){
        startPinch();
      }
    }
    function pu(e){
      if(!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if(ptrs.size === 0){
        drag = null;
        if(pinch){ pinch = null; }
        document.body.classList.remove('cam-pinching');
      } else if(ptrs.size === 1){
        pinch = null;
        document.body.classList.remove('cam-pinching');
        var only = twoPointers()[0];
        drag = (only && moving) ? { x:only.x, y:only.y, ox:v().x, oy:v().y } : null;
      }
    }
    window.addEventListener('pointerdown', pd, true);
    window.addEventListener('pointermove', pm, true);
    window.addEventListener('pointerup', pu, true);
    window.addEventListener('pointercancel', pu, true);

    /* 退出视频展台时自动回到书写状态 */
    var cam = document.getElementById('btn-camera');
    if(cam) cam.addEventListener('click', function(){
      setTimeout(function(){
        if(EN10.S.mode !== 'camera' && moving) setMoving(false);
        if(EN10.S.mode !== 'camera'){ ptrs.clear(); drag = null; pinch = null; }
        else watchQuality();
      }, 260);
    });
    updateLabel();
  }

  function init(){ build(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.EN10Video = {
    toggleMove: function(){ setMoving(!moving); },
    zoom: function(f){ zoomAt(window.innerWidth / 2, window.innerHeight / 2, f); },
    reset: reset,
    snapshot: snapshotToBoard,
    switchCamera: switchCamera
  };
})();
