const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    sendInvoice: (data) => ipcRenderer.send('create-invoice', data),
    onVoiceData: (callback) => ipcRenderer.on('voice-data', callback),
});
