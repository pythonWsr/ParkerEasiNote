/* ============================================================
   桌面批注层逻辑
   · 鼠标模式：整层鼠标穿透，只有悬浮 dock / 面板可点
   · 笔 / 橡皮：接管鼠标，直接在桌面与其它程序上层书写
   · dock 可拖动到任意位置，位置记在本地
   ============================================================ */
(function () {
  const shell = window.inkShell;
  const $ = (s) => document.querySelector(s);

  const canvas = $('#ink');
  const ctx = canvas.getContext('2d');
  const dock = $('#dock');
  const grip = $('#grip');
  const ring = $('#eraser-ring');
  const hint = $('#hint');
  const panelPen = $('#panel-pen');
  const panelEraser = $('#panel-eraser');

  const COLORS = [
    { c: '#FF3B30', light: 0 }, { c: '#FF9500', light: 0 }, { c: '#FFD60A', light: 1 },
    { c: '#2DC360', light: 0 }, { c: '#0A84FF', light: 0 }, { c: '#AF52DE', light: 0 },
    { c: '#FFFFFF', light: 1 }, { c: '#111418', light: 0 }
  ];

  const S = {
    tool: 'mouse',
    color: '#FF3B30',
    width: 6,
    eraser: 48,
    strokes: [],
    dpr: 1
  };

  /* ---------------- 画布 ---------------- */
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    S.dpr = dpr;
    const w = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  function applyStrokeStyle(s, w) {
    if (s.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
    }
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function redraw() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';

    S.strokes.forEach((s) => {
      const pts = s.pts;
      if (!pts.length) return;
      if (pts.length === 1) {
        applyStrokeStyle(s, pts[0].w || s.width);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, (pts[0].w || s.width) / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      applyStrokeStyle(s, s.width);
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        const a = i === 1 ? p0 : mid(pts[i - 2], p0);
        const b = mid(p0, p1);
        ctx.beginPath();
        ctx.lineWidth = ((p0.w || s.width) + (p1.w || s.width)) / 2;
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(p0.x, p0.y, b.x, b.y);
        ctx.stroke();
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------------- 交互穿透控制 ---------------- */
  let interactive = false;
  let captureOverride = false;   // Ctrl+Alt+A 锁定整层，兜底用

  function setInteractive(v) {
    if (v === interactive) return;
    interactive = v;
    if (shell && shell.setInteractive) shell.setInteractive(v);
  }

  function overUI(x, y) {
    const el = document.elementFromPoint(x, y);
    return !!(el && el.closest && el.closest('.ui'));
  }

  function forceInteractive(v) {
    interactive = !v;
    setInteractive(v);
  }

  function refreshInteractive(x, y) {
    if (S.tool !== 'mouse') { setInteractive(true); return; }
    if (captureOverride) { setInteractive(true); return; }
    setInteractive(overUI(x === undefined ? lastX : x, y === undefined ? lastY : y));
  }

  document.addEventListener('mousemove', (e) => {
    lastX = e.clientX; lastY = e.clientY;
    if (dragging) return;
    if (S.tool !== 'mouse') return;
    refreshInteractive(e.clientX, e.clientY);
  }, true);

  document.addEventListener('mouseleave', () => {
    if (S.tool === 'mouse' && !captureOverride) setInteractive(false);
  });

  function showHint(text, ms) {
    hint.innerHTML = '<span class="hint-dot"></span>' + text;
    hint.classList.remove('hidden');
    clearTimeout(showHint._t);
    showHint._t = setTimeout(() => hint.classList.add('hidden'), ms || 3000);
  }

  /* ---------------- 工具切换 ---------------- */
  function setTool(t) {
    S.tool = t;
    document.body.classList.toggle('pen', t === 'pen');
    document.body.classList.toggle('eraser', t === 'eraser');
    dock.querySelectorAll('.d-btn[data-tool]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === t);
    });
    $('#btn-back').classList.remove('active');

    if (t === 'pen') { showPanel(panelPen); }
    else if (t === 'eraser') { showPanel(panelEraser); }
    else { hidePanels(); }

    if (t === 'mouse') {
      ring.classList.add('hidden');
    } else {
      ring.classList.toggle('hidden', t !== 'eraser');
      if (t === 'eraser') sizeRing();
    }
    refreshInteractive();
  }

  let lastX = 0, lastY = 0;

  /* ---------------- 面板定位 ---------------- */
  function placePanel(panel) {
    const dr = dock.getBoundingClientRect();
    const pw = panel.offsetWidth || 296;
    const ph = panel.offsetHeight || 200;
    const btn = dock.querySelector('.d-btn.active');
    const br = btn ? btn.getBoundingClientRect() : dr;
    let left = br.left + br.width / 2 - pw / 2;
    left = Math.max(10, Math.min(left, window.innerWidth - pw - 10));
    let top = dr.top - ph - 12;
    if (top < 10) {
      // 贴顶了就翻到 dock 下面
      top = Math.min(dr.bottom + 12, window.innerHeight - ph - 10);
    }
    panel.style.left = Math.round(left) + 'px';
    panel.style.top = Math.round(top) + 'px';
  }

  function showPanel(panel) {
    panelPen.classList.add('hidden');
    panelEraser.classList.add('hidden');
    panel.classList.remove('hidden');
    placePanel(panel);
  }

  function hidePanels() {
    panelPen.classList.add('hidden');
    panelEraser.classList.add('hidden');
  }

  /* ---------------- 画笔 UI ---------------- */
  const colorBox = $('#pen-colors');
  COLORS.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.c = c.c;
    b.dataset.light = c.light;
    b.style.background = c.c;
    if (c.light) b.style.border = '2px solid rgba(255,255,255,.42)';
    b.title = c.c;
    colorBox.appendChild(b);
  });

  function syncPenUI() {
    colorBox.querySelectorAll('.swatch').forEach((b) => {
      b.classList.toggle('active', b.dataset.c.toLowerCase() === S.color.toLowerCase());
    });
    $('#pen-width').value = S.width;
    $('#pen-w-val').textContent = S.width + ' px';
    $('#pen-sizes').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.w) === Number(S.width));
    });
  }
  colorBox.addEventListener('click', (e) => {
    const b = e.target.closest('.swatch');
    if (!b) return;
    S.color = b.dataset.c;
    saveSettings();
    syncPenUI();
  });
  $('#pen-sizes').addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (!c) return;
    S.width = Number(c.dataset.w);
    saveSettings();
    syncPenUI();
  });
  $('#pen-width').addEventListener('input', (e) => {
    S.width = Number(e.target.value);
    saveSettings();
    syncPenUI();
  });

  /* ---------------- 橡皮 UI ---------------- */
  function syncEraserUI() {
    $('#er-size').value = S.eraser;
    $('#er-size-val').textContent = S.eraser + ' px';
    $('#er-sizes').querySelectorAll('.es').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.s) === Number(S.eraser));
    });
    if (S.tool === 'eraser') sizeRing();
  }
  $('#er-sizes').addEventListener('click', (e) => {
    const b = e.target.closest('.es');
    if (!b) return;
    S.eraser = Number(b.dataset.s);
    saveSettings();
    syncEraserUI();
  });
  $('#er-size').addEventListener('input', (e) => {
    S.eraser = Number(e.target.value);
    saveSettings();
    syncEraserUI();
  });

  $('#pen-undo').addEventListener('click', undo);
  $('#er-undo').addEventListener('click', undo);
  $('#er-clear').addEventListener('click', () => {
    S.strokes = [];
    redraw();
  });

  function undo() {
    if (!S.strokes.length) return;
    S.strokes.pop();
    redraw();
  }

  /* ---------------- 绘制 ---------------- */
  let activeId = null;
  let cur = null;

  function ensureDpr() {
    var d = window.devicePixelRatio || 1;
    if (Math.abs(d - S.dpr) > 0.01) { resize(); return true; }
    return false;
  }

  function pt(e) {
    const r = canvas.getBoundingClientRect();
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    let x, y;
    /* 触摸驱动在 150% 缩放的大屏上会让 clientX 与元素内坐标对不上，
       鼠标却正常。优先用浏览器算好的 offsetX，再退回到矩形比例换算。 */
    if (e.target === canvas && typeof e.offsetX === 'number' && typeof e.offsetY === 'number') {
      x = e.offsetX;
      y = e.offsetY;
    } else {
      const cw = canvas.clientWidth || r.width || 1;
      const ch = canvas.clientHeight || r.height || 1;
      x = (e.clientX - r.left) * (cw / (r.width || cw));
      y = (e.clientY - r.top) * (ch / (r.height || ch));
    }
    return { x: x, y: y, w: widthFor(pressure), t: performance.now() };
  }

  function ringAt(p) {
    if (S.tool !== 'eraser' || !p) return;
    const r = canvas.getBoundingClientRect();
    ring.style.left = (r.left + p.x) + 'px';
    ring.style.top = (r.top + p.y) + 'px';
  }

  function widthFor(pressure) {
    if (S.tool === 'eraser') return S.eraser;
    // 数位笔按压力轻微调粗细；鼠标走固定值
    return S.width * (0.72 + pressure * 0.56);
  }

  function begin(e) {
    if (S.tool === 'mouse') return;
    if (activeId !== null) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    ensureDpr();
    hidePanelsIfCanvas();
    activeId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    const p = pt(e);
    ringAt(p);
    cur = { tool: S.tool, color: S.color, width: S.width, pts: [p] };
    S.strokes.push(cur);
    // 落笔点
    applyStrokeStyle(cur, p.w);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.w / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function move(e) {
    lastX = e.clientX; lastY = e.clientY;
    const p = pt(e);
    if (S.tool === 'eraser') ringAt(p);
    if (activeId !== e.pointerId || !cur) return;

    const pts = cur.pts;
    const prev = pts[pts.length - 1];
    if (Math.hypot(p.x - prev.x, p.y - prev.y) < 0.6) return;

    const p0 = pts.length >= 2 ? pts[pts.length - 2] : prev;
    const a = mid(p0, prev);
    const b = mid(prev, p);

    applyStrokeStyle(cur, p.w);
    ctx.beginPath();
    ctx.lineWidth = (prev.w + p.w) / 2;
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(prev.x, prev.y, b.x, b.y);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';

    pts.push(p);
  }

  function end(e) {
    if (activeId !== e.pointerId) return;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    activeId = null;
    cur = null;
    ctx.globalCompositeOperation = 'source-over';
  }

  function hidePanelsIfCanvas() {
    if (!panelPen.classList.contains('hidden') || !panelEraser.classList.contains('hidden')) hidePanels();
  }

  canvas.addEventListener('pointerdown', begin);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', (e) => {
    if (activeId === e.pointerId) end(e);
    ring.classList.add('hidden');
    if (S.tool === 'eraser') ring.classList.remove('hidden');
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (S.tool !== 'mouse') e.preventDefault(); });

  window.addEventListener('pointermove', (e) => {
    lastX = e.clientX; lastY = e.clientY;
    if (S.tool === 'eraser' && e.target !== canvas) {
      const r = canvas.getBoundingClientRect();
      ringAt({ x: e.clientX - r.left, y: e.clientY - r.top });
    }
  });

  function sizeRing() {
    ring.style.width = S.eraser + 'px';
    ring.style.height = S.eraser + 'px';
  }

  /* ---------------- dock 交互 ---------------- */
  dock.querySelectorAll('.d-btn[data-tool]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = b.dataset.tool;
      if (S.tool === t && t !== 'mouse') {
        // 再点一次收起面板
        const open = (t === 'pen' ? panelPen : panelEraser);
        if (!open.classList.contains('hidden')) { hidePanels(); return; }
      }
      setTool(t);
    });
  });

  $('#btn-back').addEventListener('click', () => {
    if (shell && shell.back) shell.back();
  });

  /* 拖动整条 dock */
  let dragging = false, dragOffX = 0, dragOffY = 0, moved = false;

  function startDrag(e) {
    if (e.button !== 0) return;
    if (e.target.closest('.d-btn')) return;
    const r = dock.getBoundingClientRect();
    dragging = true;
    moved = false;
    dragOffX = e.clientX - r.left;
    dragOffY = e.clientY - r.top;
    dock.classList.add('dragging');
    dock.style.left = r.left + 'px';
    dock.style.top = r.top + 'px';
    dock.style.bottom = 'auto';
    dock.style.transform = 'none';
    try { dock.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  }

  function onDrag(e) {
    if (!dragging) return;
    moved = true;
    let x = e.clientX - dragOffX;
    let y = e.clientY - dragOffY;
    const r = dock.getBoundingClientRect();
    x = Math.max(6, Math.min(x, window.innerWidth - r.width - 6));
    y = Math.max(6, Math.min(y, window.innerHeight - r.height - 6));
    dock.style.left = x + 'px';
    dock.style.top = y + 'px';
    if (!panelPen.classList.contains('hidden')) placePanel(panelPen);
    if (!panelEraser.classList.contains('hidden')) placePanel(panelEraser);
  }

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    dock.classList.remove('dragging');
    try { dock.releasePointerCapture(e.pointerId); } catch (err) {}
    const r = dock.getBoundingClientRect();
    savePos(r.left, r.top);
    refreshInteractive(e.clientX, e.clientY);
  }

  dock.addEventListener('pointerdown', startDrag);
  dock.addEventListener('pointermove', onDrag);
  dock.addEventListener('pointerup', endDrag);
  dock.addEventListener('pointercancel', endDrag);

  /* ---------------- 位置记忆 ---------------- */
  function savePos(x, y) {
    try { localStorage.setItem('en10_dock_pos', JSON.stringify({ x: Math.round(x), y: Math.round(y) })); } catch (e) {}
  }

  function restorePos() {
    let pos = null;
    try { pos = JSON.parse(localStorage.getItem('en10_dock_pos') || 'null'); } catch (e) {}
    if (!pos) return;
    const r = dock.getBoundingClientRect();
    const x = Math.max(6, Math.min(pos.x, window.innerWidth - r.width - 6));
    const y = Math.max(6, Math.min(pos.y, window.innerHeight - r.height - 6));
    dock.style.left = x + 'px';
    dock.style.top = y + 'px';
    dock.style.bottom = 'auto';
    dock.style.transform = 'none';
  }

  function saveSettings() {
    try {
      localStorage.setItem('en10_ink_settings', JSON.stringify({ color: S.color, width: S.width, eraser: S.eraser }));
    } catch (e) {}
  }

  function restoreSettings() {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem('en10_ink_settings') || 'null'); } catch (e) {}
    if (cfg) {
      if (cfg.color) S.color = cfg.color;
      if (cfg.width) S.width = cfg.width;
      if (cfg.eraser) S.eraser = cfg.eraser;
    }
  }

  /* ---------------- 键盘 ---------------- */
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!panelPen.classList.contains('hidden') || !panelEraser.classList.contains('hidden')) { hidePanels(); return; }
      if (shell && shell.back) shell.back();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { undo(); return; }
    if (e.key === '1') setTool('mouse');
    if (e.key === '2') setTool('pen');
    if (e.key === '3') setTool('eraser');
  });

  /* ---------------- 生命周期 ---------------- */
  function show() {
    document.body.classList.remove('hidden');
    hidePanels();
    setTool('mouse');
    forceInteractive(false);
    S.strokes = [];
    redraw();
    resize();
    restorePos();
    syncPenUI();
    syncEraserUI();
    showHint('桌面批注已开启 · 按 Esc 返回白板', 3800);
  }

  function hide() {
    hidePanels();
    setTool('mouse');
    S.strokes = [];
    redraw();
    hint.classList.add('hidden');
  }

  if (shell) {
    shell.onShow(() => show());
    shell.onHide(() => hide());
    shell.onBounds(() => { resize(); });
    shell.onToggleDock(() => {
      dock.style.display = dock.style.display === 'none' ? '' : 'none';
      if (dock.style.display === 'none') hidePanels();
    });
    shell.onToggleCapture(() => {
      captureOverride = !captureOverride;
      refreshInteractive();
      showHint(captureOverride ? '已锁定批注栏点击 · 再按 Ctrl+Alt+A 恢复穿透' : '已恢复鼠标穿透（可直接操作其它程序）', 3200);
    });
  }

  window.addEventListener('resize', () => {
    resize();
    const r = dock.getBoundingClientRect();
    if (r.right > window.innerWidth || r.bottom > window.innerHeight) {
      dock.style.left = Math.max(6, Math.min(r.left, window.innerWidth - r.width - 6)) + 'px';
      dock.style.top = Math.max(6, Math.min(r.top, window.innerHeight - r.height - 6)) + 'px';
      dock.style.bottom = 'auto';
      dock.style.transform = 'none';
    }
    if (!panelPen.classList.contains('hidden')) placePanel(panelPen);
    if (!panelEraser.classList.contains('hidden')) placePanel(panelEraser);
  });

  restoreSettings();
  syncPenUI();
  syncEraserUI();
  resize();
})();
