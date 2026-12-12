/* 批注层 preload：只暴露必要的通道 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('inkShell', {
  setInteractive: (v) => ipcRenderer.send('overlay:interactive', !!v),
  back: () => ipcRenderer.send('annotate:back'),
  quit: () => ipcRenderer.send('overlay:quit'),
  onShow: (cb) => ipcRenderer.on('overlay:show', () => cb()),
  onHide: (cb) => ipcRenderer.on('overlay:hide', () => cb()),
  onBounds: (cb) => ipcRenderer.on('overlay:bounds', () => cb()),
  onToggleDock: (cb) => ipcRenderer.on('overlay:toggle-dock', () => cb()),
  onToggleCapture: (cb) => ipcRenderer.on('overlay:toggle-capture', () => cb())
});
