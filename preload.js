/* ============================================================
   主窗口 preload：给网页一层安全的桌面能力
   · window.easinote —— 网页里的 callNativeExit() 能直接认出它
   · 桌面批注入口
   · 导出完成的小提示（样式与网页 toast 一致）
   ============================================================ */
const { contextBridge, ipcRenderer } = require('electron');

/* 桌面版直接进白板：首次运行默认「启动时自动新建」，之后可在设置里改回来 */
try {
  if (localStorage.getItem('easinote_autonew') === null) localStorage.setItem('easinote_autonew', '1');
} catch (e) {}

/* ---- 与网页同风格的轻提示（preload 与页面共享 DOM，但变量互不干扰） ---- */
function showToast(text, ok) {
  try {
    let box = document.getElementById('shell-toast-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'shell-toast-box';
      box.style.cssText = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:99999;' +
        'display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;align-items:center;gap:9px;padding:11px 18px;border-radius:14px;' +
      'background:rgba(30,42,55,.95);color:#fff;font-size:13.5px;line-height:1;' +
      'border:1px solid rgba(255,255,255,.18);box-shadow:0 12px 34px rgba(0,0,0,.34);' +
      'font-family:-apple-system,"Microsoft YaHei","Segoe UI",sans-serif;' +
      'opacity:0;transform:translateY(10px);transition:opacity .24s,transform .24s;pointer-events:auto;' +
      'max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-app-region:no-drag';
    const icon = document.createElement('span');
    icon.style.cssText = 'width:16px;height:16px;border-radius:50%;flex:0 0 auto;display:flex;' +
      'align-items:center;justify-content:center;font-size:10px;background:' + (ok ? 'rgba(45,195,96,.9)' : 'rgba(255,59,48,.9)');
    icon.textContent = ok ? '✓' : '!';
    const span = document.createElement('span');
    span.textContent = text;
    el.appendChild(icon);
    el.appendChild(span);
    box.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  } catch (e) {}
}

ipcRenderer.on('shell:toast', (e, data) => {
  if (!data) return;
  showToast(data.text || '', data.ok !== false);
});

contextBridge.exposeInMainWorld('easinote', {
  isDesktop: true,
  platform: process.platform,
  version: '10.8.1',
  /* 桌面批注 */
  startAnnotation: () => ipcRenderer.invoke('annotate:start'),
  openAnnotation: () => ipcRenderer.invoke('annotate:start'),
  annotate: () => ipcRenderer.invoke('annotate:start'),
  /* callNativeExit() 里会按 closeApp / exitApp / exit / close 逐个试 */
  exitApp: () => ipcRenderer.send('app:quit'),
  closeApp: () => ipcRenderer.send('app:quit'),
  quit: () => ipcRenderer.send('app:quit'),
  exit: () => ipcRenderer.send('app:quit'),
  close: () => ipcRenderer.send('app:quit'),
  minimize: () => ipcRenderer.send('app:minimize'),
  relaunch: () => ipcRenderer.send('app:relaunch'),
  openExportFolder: () => ipcRenderer.invoke('shell:open-folder'),
  /* 自动更新：检查 → 下载 → 安装 */
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: (info) => ipcRenderer.invoke('update:download', info),
  installUpdate: (file) => ipcRenderer.invoke('update:install', file),
  onUpdateProgress: (cb) => ipcRenderer.on('update:progress', (e, pct) => { try { cb(pct); } catch (err) {} }),
  info: () => ipcRenderer.invoke('shell:info'),
  pickHtml: () => ipcRenderer.invoke('html:pick'),
  releaseHtml: (id) => ipcRenderer.invoke('html:release', String(id || '')),
  toast: (text) => showToast(text, true)
});
