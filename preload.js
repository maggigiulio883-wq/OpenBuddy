const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddyDesk', {
  moveBy: (dx, dy) => ipcRenderer.send('move-by', dx, dy),
  menu: () => ipcRenderer.send('menu'),
  listen: () => ipcRenderer.send('listen'),
  setMode: m => ipcRenderer.send('mode', m),
  onCmd: fn => ipcRenderer.on('cmd', (_e, c) => fn(c)),
  onAudio: fn => ipcRenderer.on('audio', (_e, b64) => fn(b64)),
  spoken: () => ipcRenderer.send('spoken'),
  recorded: bytes => ipcRenderer.send('recorded', bytes),
  dragging: on => ipcRenderer.send('dragging', on),
  wakeAudio: bytes => ipcRenderer.send('wake-audio', bytes),
  gameHit: () => ipcRenderer.send('game-hit'),
});
