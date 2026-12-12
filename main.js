/* ============================================================
   快捷白板 · 桌面版主进程
   · 启动图 2 秒 → 全屏白板（覆盖任务栏）
   · 主窗口关闭即退出整个程序
   · 桌面批注：透明的全屏批注层 + 可拖动悬浮 dock
   · 数据持久化：userData 固定目录，localStorage / IndexedDB 长期保留
   ============================================================ */
const {
  app, BrowserWindow, ipcMain, protocol, session, screen, Menu, Tray, shell, globalShortcut, powerSaveBlocker, net, dialog
} = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Readable } = require('stream');

/* 更新清单：服务端放一个 latest.json
   { "version":"10.8.2", "notes":"...", "url":"...", "sha256":"...", "size":123, "force":false }
   检查失败一律静默，不打扰上课 */
const UPDATE_MANIFEST_URL = process.env.EN10_UPDATE_URL ||
  'https://example.com/update/latest.json';

const APP_DIR = __dirname;
const WWW = path.join(APP_DIR, 'src');
const ASSETS = path.join(APP_DIR, 'assets');
const SPLASH_MS = 2000;

/* 固定 userData，升级/换版本也不清空板书存档 */
const USER_DATA = path.join(app.getPath('appData'), 'ParkerEasiNote10');
try { fs.mkdirSync(USER_DATA, { recursive: true }); } catch (e) {}
app.setPath('userData', USER_DATA);
app.setPath('sessionData', USER_DATA);

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('enable-features', 'CanvasOopRasterization');

/* 自定义协议 app:// 比 file:// 更稳：Worker / fetch / 摄像头都按安全上下文处理 */
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true, secure: true, supportFetchAPI: true,
      corsEnabled: true, stream: true, bypassCSP: true
    }
  },
  {
    scheme: 'localdoc',
    privileges: {
      standard: true, secure: true, supportFetchAPI: true, stream: true
    }
  }
]);

let mainWin = null;
let splashWin = null;
let overlayWin = null;
let tray = null;
let quitting = false;
let overlayReady = false;

const singleLock = app.requestSingleInstanceLock();
if (!singleLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWin) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.show();
      mainWin.focus();
    }
  });
}

/* ---------------- 静态资源 ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.bin': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm'
};

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    try {
      const u = new URL(request.url);
      let p = decodeURIComponent(u.pathname || '/');
      if (p === '/' || p === '') p = '/index.html';
      const file = path.normalize(path.join(WWW, p));
      const rel = path.relative(WWW, file);
      if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
        return new Response('Forbidden', { status: 403 });
      }
      const buf = await fs.promises.readFile(file);
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      return new Response(buf, {
        status: 200,
        headers: {
          'Content-Type': type,
          'Cache-Control': 'no-cache',
          'Access-Control-Allow-Origin': '*'
        }
      });
    } catch (e) {
      return new Response('Not Found', { status: 404 });
    }
  });
}

const DOC_MIME = {
  'html': 'text/html',
  'htm': 'text/html',
  'css': 'text/css',
  'js': 'text/javascript',
  'mjs': 'text/javascript',
  'json': 'application/json',
  'txt': 'text/plain',
  'md': 'text/markdown',
  'xml': 'application/xml',
  'wasm': 'application/wasm',
  'svg': 'image/svg+xml',
  'png': 'image/png',
  'jpg': 'image/jpeg',
  'jpeg': 'image/jpeg',
  'gif': 'image/gif',
  'webp': 'image/webp',
  'bmp': 'image/bmp',
  'ico': 'image/x-icon',
  'woff': 'font/woff',
  'woff2': 'font/woff2',
  'ttf': 'font/ttf',
  'otf': 'font/otf',
  'eot': 'application/vnd.ms-fontobject',
  'mp4': 'video/mp4',
  'webm': 'video/webm',
  'ogg': 'audio/ogg',
  'mp3': 'audio/mpeg',
  'wav': 'audio/wav',
  'm4a': 'audio/mp4',
  'pdf': 'application/pdf'
};

const DOC_EXTS = new Set(Object.keys(DOC_MIME));
const DOC_TEXT_EXTS = new Set(['html', 'htm', 'css', 'js', 'mjs', 'json', 'txt', 'md', 'xml', 'wasm']);
const DOC_TEXT_MAX = 20 * 1024 * 1024;
const DOC_MEDIA_MAX = 200 * 1024 * 1024;
const DOC_STREAM_MIN = 8 * 1024 * 1024;
const DOC_CSP = "default-src 'none'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'self'; frame-src 'self'; object-src 'none'; worker-src 'self' blob:";
const HTML_SESSION_LIMIT = 3;
const HTML_SESSION_TTL = 2 * 60 * 60 * 1000;
const HTML_SCAN_BYTES = 1024 * 1024;
const htmlSessions = new Map();

function pruneHtmlSessions() {
  const now = Date.now();
  for (const [id, s] of htmlSessions) {
    if (now - s.openedAt > HTML_SESSION_TTL) htmlSessions.delete(id);
  }
}

function docText(status, text) {
  return new Response(text, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function injectLocalDocHead(buf) {
  if (buf.length > 1 && ((buf[0] === 0xFF && buf[1] === 0xFE) || (buf[0] === 0xFE && buf[1] === 0xFF))) return buf;
  const raw = buf.toString('latin1');
  const lower = raw.toLowerCase();
  let at = -1;
  let idx = lower.indexOf('<head');
  if (idx >= 0) {
    const close = lower.indexOf('>', idx);
    if (close >= 0) at = close + 1;
  }
  if (at < 0) {
    idx = lower.indexOf('<html');
    if (idx >= 0) {
      const close = lower.indexOf('>', idx);
      if (close >= 0) at = close + 1;
    }
  }
  if (at < 0) return buf;
  let inject = '<meta http-equiv="Content-Security-Policy" content="' + DOC_CSP + '">';
  if (!/<base[\s/>]/i.test(lower)) inject += '<base href="/">';
  return Buffer.concat([buf.subarray(0, at), Buffer.from(inject, 'latin1'), buf.subarray(at)]);
}

function registerLocalDocProtocol() {
  protocol.handle('localdoc', async (request) => {
    try {
      const u = new URL(request.url);
      const sid = String(u.hostname || '').toLowerCase();
      pruneHtmlSessions();
      const sess = htmlSessions.get(sid);
      if (!sess) return docText(404, 'Not Found');

      let rel = '';
      try { rel = decodeURIComponent(u.pathname || '/'); } catch (e) { return docText(403, 'Forbidden'); }
      rel = rel.replace(/\\/g, '/').replace(/^\/+/, '');
      if (rel === '') rel = sess.entry;
      if (rel.indexOf('\0') >= 0) return docText(403, 'Forbidden');
      if (/^[a-zA-Z]:/.test(rel)) return docText(403, 'Forbidden');
      if (rel.startsWith('//')) return docText(403, 'Forbidden');
      const segs = rel.split('/');
      for (let i = 0; i < segs.length; i++) {
        if (segs[i] === '..') return docText(403, 'Forbidden');
      }

      const full = path.resolve(sess.root, rel);
      if (!(full === sess.root || full.startsWith(sess.root + path.sep))) return docText(403, 'Forbidden');

      const ext = path.extname(full).toLowerCase().replace(/^\./, '');
      if (!DOC_EXTS.has(ext)) return docText(404, 'Not Found');

      let real;
      try { real = await fs.promises.realpath(full); } catch (e) { return docText(404, 'Not Found'); }
      if (!(real === sess.root || real.startsWith(sess.root + path.sep))) return docText(403, 'Forbidden');

      let st;
      try { st = await fs.promises.stat(real); } catch (e) { return docText(404, 'Not Found'); }
      if (!st.isFile()) return docText(404, 'Not Found');

      const limit = DOC_TEXT_EXTS.has(ext) ? DOC_TEXT_MAX : DOC_MEDIA_MAX;
      if (st.size > limit) return docText(413, 'Too Large');

      const headers = {
        'Content-Type': DOC_MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': DOC_CSP,
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Accept-Ranges': 'bytes'
      };

      if (request.method === 'HEAD') {
        headers['Content-Length'] = String(st.size);
        return new Response(null, { status: 200, headers });
      }

      let start = 0;
      let end = st.size - 1;
      let status = 200;
      const rangeHeader = request.headers.get('range');
      if (rangeHeader) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
        if (m) {
          if (m[1] === '' && m[2] === '') {
            return new Response('Range Not Satisfiable', {
              status: 416,
              headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Range': 'bytes */' + st.size, 'Cache-Control': 'no-store' }
            });
          }
          if (m[1] === '') {
            const n = Number(m[2]);
            if (!Number.isFinite(n) || n <= 0) {
              return new Response('Range Not Satisfiable', {
                status: 416,
                headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Range': 'bytes */' + st.size, 'Cache-Control': 'no-store' }
              });
            }
            start = Math.max(0, st.size - n);
          } else {
            start = Number(m[1]);
            if (m[2] !== '') end = Math.min(Number(m[2]), st.size - 1);
          }
          if (!Number.isFinite(start) || start > end || start >= st.size || start < 0) {
            return new Response('Range Not Satisfiable', {
              status: 416,
              headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Range': 'bytes */' + st.size, 'Cache-Control': 'no-store' }
            });
          }
          status = 206;
          headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + st.size;
        }
      }

      const isHtml = ext === 'html' || ext === 'htm';
      const span = end - start + 1;

      if (!isHtml && st.size > DOC_STREAM_MIN) {
        headers['Content-Length'] = String(span);
        return new Response(Readable.toWeb(fs.createReadStream(real, { start, end })), { status, headers });
      }

      let body;
      try { body = await fs.promises.readFile(real); } catch (e) { return docText(404, 'Not Found'); }
      if (status === 206) body = body.subarray(start, end + 1);
      if (isHtml && status === 200) body = injectLocalDocHead(body);
      headers['Content-Length'] = String(body.length);
      return new Response(body, { status, headers });
    } catch (e) {
      return docText(404, 'Not Found');
    }
  });
}

/* ---------------- 启动图 ---------------- */
function createSplash() {
  splashWin = new BrowserWindow({
    width: 948,
    height: 723,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    resizable: false,
    movable: true,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    center: true,
    show: false,
    roundedCorners: true,
    title: '快捷白板',
    icon: path.join(ASSETS, 'icon.png'),
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
  });
  splashWin.loadFile(path.join(APP_DIR, 'splash.html'));
  splashWin.once('ready-to-show', () => {
    if (!splashWin) return;
    splashWin.show();
    splashWin.focus();
  });
  splashWin.on('closed', () => { splashWin = null; });
}

/* ---------------- 全屏白板 ---------------- */
function createMain() {
  mainWin = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    fullscreen: true,
    show: false,
    backgroundColor: '#0F261E',
    autoHideMenuBar: true,
    title: '快捷白板',
    icon: path.join(ASSETS, 'icon.png'),
    webPreferences: {
      preload: path.join(APP_DIR, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
      spellcheck: false,
      backgroundThrottling: false,
      webviewTag: false
    }
  });

  mainWin.setMenu(null);
  mainWin.setMenuBarVisibility(false);
  /* 讲台场景：别让屏幕睡过去 */
  try { powerSaveBlocker.start('prevent-display-sleep'); } catch (e) {}
  /* 别让 Ctrl+滚轮 / 双指把界面缩放搞乱（网页自带缩放设置） */
  try { mainWin.webContents.setVisualZoomLevelLimits(1, 1); } catch (e) {}
  mainWin.webContents.on('before-input-event', (e, input) => {
    const k = (input.key || '').toLowerCase();
    if (k === 'f12' || (input.control && input.shift && k === 'i')) e.preventDefault();
    if (input.control && (k === '+' || k === '-' || k === '=' || k === '0')) e.preventDefault();
  });
  mainWin.loadURL('app://local/index.html');

  /* 主页面（点「关闭白板」或直接关窗）关掉 → 整个程序结束 */
  mainWin.on('closed', () => {
    mainWin = null;
    quitApp();
  });

  /* 站外链接交给系统浏览器，不在白板里开新窗口 */
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) { try { shell.openExternal(url); } catch (e) {} }
    return { action: 'deny' };
  });
  mainWin.webContents.on('will-navigate', (e, url) => {
    if (!/^(app:|about:|localdoc:|file:|data:|blob:)/i.test(url)) {
      e.preventDefault();
      try { shell.openExternal(url); } catch (err) {}
    }
  });
  mainWin.webContents.on('did-fail-load', (e, code, desc) => {
    console.error('[main] did-fail-load', code, desc);
  });
  mainWin.on('unresponsive', () => {
    broadcast('shell:toast', { ok: false, text: '页面无响应，请关闭后重试' });
  });
}

/* ---------------- 桌面批注层 ---------------- */
function virtualBounds() {
  const displays = screen.getAllDisplays();
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  displays.forEach((d) => {
    const b = d.bounds;
    left = Math.min(left, b.x);
    top = Math.min(top, b.y);
    right = Math.max(right, b.x + b.width);
    bottom = Math.max(bottom, b.y + b.height);
  });
  if (!isFinite(left)) {
    const p = screen.getPrimaryDisplay().bounds;
    return { x: p.x, y: p.y, width: p.width, height: p.height };
  }
  return { x: Math.round(left), y: Math.round(top), width: Math.round(right - left), height: Math.round(bottom - top) };
}

function createOverlay() {
  overlayReady = false;
  const b = virtualBounds();
  overlayWin = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    roundedCorners: false,
    show: false,
    acceptFirstMouse: true,
    title: '快捷白板 · 桌面批注',
    icon: path.join(ASSETS, 'icon.png'),
    webPreferences: {
      preload: path.join(APP_DIR, 'preload-overlay.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWin.loadFile(path.join(APP_DIR, 'overlay.html'));
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.on('closed', () => { overlayWin = null; overlayReady = false; });
  overlayWin.webContents.once('did-finish-load', () => {
    overlayReady = true;
    if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('overlay:bounds', b);
  });
}

function showOverlay() {
  if (!overlayWin) createOverlay();
  if (!overlayWin) return;

  const reveal = () => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    const b = virtualBounds();
    overlayWin.setBounds(b);
    overlayWin.setAlwaysOnTop(true, 'screen-saver');
    /* 先以 0 透明度出现，等合成器画出第一帧再显形 —— 否则会闪一下白底 */
    try { overlayWin.setOpacity(0); } catch (e) {}
    overlayWin.showInactive();
    setTimeout(() => {
      if (!overlayWin || overlayWin.isDestroyed()) return;
      overlayWin.webContents.send('overlay:show', b);
      setTimeout(() => {
        if (!overlayWin || overlayWin.isDestroyed()) return;
        try { overlayWin.setOpacity(1); } catch (e) {}
      }, 60);
    }, 60);
  };

  if (overlayReady) reveal();
  else overlayWin.webContents.once('did-finish-load', reveal);
}

function hideOverlay() {
  if (!overlayWin) return;
  overlayWin.webContents.send('overlay:hide');
  overlayWin.hide();
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
}

/* ---------------- 退出 ---------------- */
function quitApp() {
  if (quitting) return;
  quitting = true;
  try { globalShortcut.unregisterAll(); } catch (e) {}
  try { if (tray) { tray.destroy(); tray = null; } } catch (e) {}
  app.quit();
}

/* ---------------- 托盘（批注时的安全退路） ---------------- */
function createTray() {
  try {
    tray = new Tray(path.join(ASSETS, 'tray.png'));
    tray.setToolTip('快捷白板');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: '回到白板', click: () => restoreWhiteboard() },
      { label: '显示 / 隐藏批注栏', click: () => { if (overlayWin) overlayWin.webContents.send('overlay:toggle-dock'); } },
      { type: 'separator' },
      { label: '退出', click: () => quitApp() }
    ]));
    tray.on('double-click', () => restoreWhiteboard());
  } catch (e) { /* 个别系统没有托盘，忽略 */ }
}

function restoreWhiteboard() {
  hideOverlay();
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.setFullScreen(true);
    mainWin.show();
    mainWin.focus();
  }
}

/* ---------------- 更新辅助 ---------------- */
function cmpVersion(a, b) {
  const pa = String(a || '').replace(/^v/i, '').split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function fetchJSON(url, timeout) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = net.request({ url, method: 'GET', redirect: 'follow' }); }
    catch (e) { return reject(e); }
    const chunks = [];
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { req.abort(); } catch (e) {}
      reject(new Error('timeout'));
    }, timeout || 8000);
    req.on('response', (res) => {
      if (res.statusCode !== 200) {
        clearTimeout(timer);
        settled = true;
        try { req.abort(); } catch (e) {}
        reject(new Error('HTTP ' + res.statusCode));
        return;
      }
      res.on('data', (c) => { if (!settled) chunks.push(c); });
      res.on('end', () => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch (e) { reject(new Error('bad-json')); }
      });
    });
    req.on('error', (e) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(e);
    });
    req.end();
  });
}

function downloadFile(url, dest, size, onProgress) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = net.request({ url, method: 'GET', redirect: 'follow' }); }
    catch (e) { return reject(e); }
    req.on('response', (res) => {
      if (res.statusCode !== 200) {
        try { req.abort(); } catch (e) {}
        reject(new Error('HTTP ' + res.statusCode));
        return;
      }
      const total = size || Number(res.headers['content-length'] || 0);
      let got = 0;
      const out = fs.createWriteStream(dest);
      res.on('data', (c) => {
        got += c.length;
        if (total && onProgress) onProgress(Math.min(100, Math.round((got / total) * 100)));
      });
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve(dest)));
      out.on('error', reject);
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

/* ---------------- 权限 / 下载 ---------------- */
function isLocalDocUrl(u) {
  return typeof u === 'string' && /^localdoc:/i.test(u);
}

function frameIsLocalDoc(frame) {
  try {
    let f = frame;
    while (f) {
      if (isLocalDocUrl(f.url)) return true;
      f = f.parent;
    }
  } catch (e) {}
  return false;
}

function setupSession() {
  const ses = session.defaultSession;
  const allowPermission = (perm) => [
    'media', 'mediaKeySystem', 'audioCapture', 'videoCapture', 'display-capture',
    'clipboard-read', 'clipboard-sanitized-write', 'notifications',
    'fullscreen', 'pointerLock', 'midi', 'midiSysex', 'background-sync', 'openExternal'
  ].includes(perm);

  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const url = (details && (details.requestingUrl || details.requestingOrigin)) || '';
    if (isLocalDocUrl(url)) { callback(false); return; }
    callback(allowPermission(permission));
  });
  ses.setPermissionCheckHandler((wc, permission, requestingOrigin) => {
    if (isLocalDocUrl(requestingOrigin)) return false;
    return allowPermission(permission);
  });

  ses.webRequest.onBeforeRequest((details, callback) => {
    if (details.resourceType === 'subFrame' && /^(https?|wss?|ftp|file):/i.test(details.url)) {
      if (isLocalDocUrl(details.referrer) || frameIsLocalDoc(details.frame)) {
        callback({ cancel: true });
        return;
      }
    }
    callback({});
  });

  /* 导出（a[download]）统一落到「文档\快捷白板\导出」，不弹框、不丢文件 */
  ses.on('will-download', (event, item) => {
    try {
      const dir = path.join(app.getPath('documents'), '快捷白板', '导出');
      fs.mkdirSync(dir, { recursive: true });
      let name = String(item.getFilename() || '导出文件').replace(/[\\/:*?"<>|]/g, '_');
      let full = path.join(dir, name);
      const ext = path.extname(name);
      const base = path.basename(name, ext);
      let i = 1;
      while (fs.existsSync(full)) { full = path.join(dir, `${base}(${i++})${ext}`); }
      item.setSavePath(full);
      lastExportDir = dir;
      item.once('done', (e, state) => {
        const ok = state === 'completed';
        broadcast('shell:toast', {
          ok,
          text: ok ? '已导出到：文档\\快捷白板\\导出\\' + path.basename(full) : '导出未完成',
          action: ok ? 'open-folder' : ''
        });
      });
    } catch (err) {
      console.error('[download]', err);
    }
  });
}

let lastExportDir = '';

function broadcast(channel, payload) {
  [mainWin, overlayWin].forEach((w) => {
    if (w && !w.isDestroyed()) {
      try { w.webContents.send(channel, payload); } catch (e) {}
    }
  });
}

/* ---------------- IPC ---------------- */
let htmlPicking = false;

function setupIpc() {
  ipcMain.handle('html:pick', async () => {
    if (htmlPicking) return { ok: false, error: 'busy' };
    htmlPicking = true;
    try {
      const res = await dialog.showOpenDialog(mainWin, {
        title: '打开本地网页',
        properties: ['openFile'],
        filters: [{ name: '网页文件', extensions: ['html', 'htm'] }]
      });
      if (!res || res.canceled || !res.filePaths || !res.filePaths.length) {
        return { ok: false, error: 'cancel' };
      }
      const picked = res.filePaths[0];
      const pickedExt = path.extname(picked).toLowerCase();
      if (pickedExt !== '.html' && pickedExt !== '.htm') return { ok: false, error: 'type' };

      let real;
      try { real = await fs.promises.realpath(picked); } catch (e) { return { ok: false, error: 'missing' }; }
      let st;
      try { st = await fs.promises.stat(real); } catch (e) { return { ok: false, error: 'missing' }; }
      if (!st.isFile()) return { ok: false, error: 'missing' };
      if (st.size > DOC_TEXT_MAX) return { ok: false, error: 'size' };

      pruneHtmlSessions();
      if (htmlSessions.size >= HTML_SESSION_LIMIT) return { ok: false, error: 'limit' };

      const sessionId = crypto.randomUUID().replace(/-/g, '').toLowerCase();
      const entry = path.basename(real);
      htmlSessions.set(sessionId, { root: path.dirname(real), entry, openedAt: Date.now() });

      let text = '';
      let truncated = false;
      try {
        const fh = await fs.promises.open(real, 'r');
        const take = Math.min(st.size, HTML_SCAN_BYTES);
        const buf = Buffer.alloc(take);
        await fh.read(buf, 0, take, 0);
        await fh.close();
        text = buf.toString('utf8');
        if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
        truncated = st.size > HTML_SCAN_BYTES;
      } catch (e) {
        text = '';
      }

      return {
        ok: true,
        sessionId,
        name: entry,
        url: 'localdoc://' + sessionId + '/' + encodeURIComponent(entry),
        text,
        size: st.size,
        truncated
      };
    } catch (e) {
      return { ok: false, error: 'fail' };
    } finally {
      htmlPicking = false;
    }
  });

  ipcMain.handle('html:release', (e, id) => {
    const key = typeof id === 'string' ? id : '';
    if (!key) return { ok: false };
    return { ok: htmlSessions.delete(key) };
  });

  ipcMain.handle('annotate:start', () => {
    try {
      /* 以前用 minimize()：Windows 最小化有约 200ms 动画，动画期间白板仍然可见，
         会和透明批注层叠在一起（bug 10）。改成 hide()，并让出两帧再显示批注层，
         避免透明窗口首帧未绘制导致的闪白（bug 8）。 */
      if (mainWin && !mainWin.isDestroyed()) mainWin.hide();
      setTimeout(showOverlay, 80);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  });

  ipcMain.on('annotate:back', () => restoreWhiteboard());

  ipcMain.on('overlay:interactive', (e, interactive) => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    if (interactive) overlayWin.setIgnoreMouseEvents(false);
    else overlayWin.setIgnoreMouseEvents(true, { forward: true });
  });

  ipcMain.on('app:quit', () => quitApp());
  ipcMain.on('app:minimize', () => { if (mainWin) mainWin.minimize(); });
  ipcMain.on('app:relaunch', () => { app.relaunch(); quitApp(); });

  ipcMain.handle('shell:open-folder', (e, which) => {
    const dir = which === 'documents'
      ? app.getPath('documents')
      : path.join(app.getPath('documents'), '快捷白板', '导出');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (err) {}
    shell.openPath(dir);
    return dir;
  });

  ipcMain.handle('shell:info', () => ({
    version: app.getVersion(),
    userData: USER_DATA,
    exportDir: path.join(app.getPath('documents'), '快捷白板', '导出'),
    displays: screen.getAllDisplays().length
  }));

  /* ---------------- 自动更新 ---------------- */
  ipcMain.handle('update:check', async () => {
    if (!UPDATE_MANIFEST_URL) return { ok: false, reason: 'no-endpoint' };
    try {
      const j = await fetchJSON(UPDATE_MANIFEST_URL, 8000);
      if (!j || !j.version) return { ok: false, reason: 'bad-manifest' };
      const current = app.getVersion();
      if (cmpVersion(j.version, current) <= 0) return { ok: true, newer: false, current };
      return {
        ok: true, newer: true, current,
        version: String(j.version),
        notes: String(j.notes || ''),
        url: String(j.url || ''),
        sha256: String(j.sha256 || ''),
        size: Number(j.size || 0),
        force: !!j.force
      };
    } catch (e) {
      /* 断网 / 404 / 超时：静默返回，渲染层不弹窗 */
      return { ok: false, reason: e.message || 'network' };
    }
  });

  ipcMain.handle('update:download', async (e, info) => {
    if (!info || !info.url) return { ok: false, reason: 'no-url' };
    const dir = path.join(app.getPath('temp'), 'EN10Update');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (err) {}
    const name = String(info.filename || ('快捷白板-' + (info.version || '') + '-Setup.exe'))
      .replace(/[\\/:*?"<>|]/g, '_');
    const file = path.join(dir, name);
    try {
      await downloadFile(info.url, file, info.size, (pct) => {
        try { e.sender.send('update:progress', pct); } catch (err) {}
      });
      if (info.sha256) {
        const h = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
        if (h.toLowerCase() !== String(info.sha256).toLowerCase()) {
          try { fs.unlinkSync(file); } catch (err) {}
          return { ok: false, reason: 'checksum' };
        }
      }
      return { ok: true, file };
    } catch (err) {
      return { ok: false, reason: err.message || 'download' };
    }
  });

  ipcMain.handle('update:install', async (e, file) => {
    if (!file || !fs.existsSync(file)) return { ok: false, reason: 'missing' };
    try {
      const { spawn } = require('child_process');
      spawn(file, [], { detached: true, stdio: 'ignore' }).unref();
      /* 安装包要覆盖程序文件，先把自身退干净 */
      setTimeout(() => { try { app.exit(0); } catch (err) {} }, 700);
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  });

  ipcMain.on('overlay:quit', () => quitApp());
}

/* ---------------- 启动 ---------------- */
app.whenReady().then(() => {
  app.setAppUserModelId('com.parkerstudio.easinote10');
  Menu.setApplicationMenu(null);
  registerAppProtocol();
  registerLocalDocProtocol();
  setupSession();
  setupIpc();

  createSplash();
  createMain();
  createTray();

  /* 启动图铺满 2 秒后进白板（即便网页还没加载完也先铺图，避免白屏） */
  setTimeout(() => {
    if (mainWin && !mainWin.isDestroyed()) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.setFullScreen(true);
      mainWin.show();
      mainWin.focus();
    }
    if (splashWin && !splashWin.isDestroyed()) {
      let op = 1;
      const fade = setInterval(() => {
        if (!splashWin || splashWin.isDestroyed()) { clearInterval(fade); return; }
        op -= 0.12;
        if (op <= 0) {
          clearInterval(fade);
          try { splashWin.close(); } catch (e) {}
          return;
        }
        try { splashWin.setOpacity(op); } catch (e) {}
      }, 22);
    }
  }, SPLASH_MS);

  /* 兜底：批注时误点透了 dock，Ctrl+Alt+A 可以唤回；白板里按则直接进批注 */
  try {
    globalShortcut.register('Control+Alt+A', () => {
      if (overlayWin && !overlayWin.isDestroyed() && overlayWin.isVisible()) {
        overlayWin.webContents.send('overlay:toggle-capture');
      } else if (mainWin && !mainWin.isDestroyed()) {
        mainWin.minimize();
        showOverlay();
      }
    });
    globalShortcut.register('Control+Alt+W', () => restoreWhiteboard());
  } catch (e) {}
});

app.on('window-all-closed', () => {
  quitApp();
});

app.on('before-quit', () => { quitting = true; });

process.on('uncaughtException', (err) => {
  console.error('[uncaught]', err);
});
