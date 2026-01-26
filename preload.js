/**
 * Electron Preload Script
 * Exposes secure IPC bridge to renderer process
 */

const { contextBridge, ipcRenderer } = require('electron');

// ============================================================================
// ELECTRON API EXPOSURE
// ============================================================================

contextBridge.exposeInMainWorld('electronAPI', {
    // File System
    fs: {
        readFile: (relativePath) => ipcRenderer.invoke('fs:readFile', relativePath),
        writeFile: (relativePath, content) => ipcRenderer.invoke('fs:writeFile', relativePath, content),
        listDir: (relativePath) => ipcRenderer.invoke('fs:listDir', relativePath),
        delete: (relativePath) => ipcRenderer.invoke('fs:delete', relativePath),
        exists: (relativePath) => ipcRenderer.invoke('fs:exists', relativePath)
    },

    // Dialogs
    dialog: {
        saveFile: (options) => ipcRenderer.invoke('dialog:saveFile', options),
        openFile: (options) => ipcRenderer.invoke('dialog:openFile', options)
    },

    // App Info
    app: {
        getDataDir: () => ipcRenderer.invoke('app:getDataDir'),
        getVersion: () => ipcRenderer.invoke('app:getVersion'),
        isDev: () => ipcRenderer.invoke('app:isDev'),
        exportZip: (projectData) => ipcRenderer.invoke('app:exportZip', projectData),
        saveZip: (files, defaultName) => ipcRenderer.invoke('app:saveZip', files, defaultName),
        fetchUrl: (url, options) => ipcRenderer.invoke('app:fetch-url', url, options)
    },

    // Process Management
    process: {
        spawn: (command, args, options) => ipcRenderer.invoke('process:spawn', command, args, options)
    },

    // Authentication
    auth: {
        loginGoogle: (args) => ipcRenderer.invoke('auth:google', args),
        refreshToken: (args) => ipcRenderer.invoke('auth:refresh', args)
    },

    // Secure Storage
    secure: {
        save: (account, password) => ipcRenderer.invoke('secure:save', account, password),
        get: (account) => ipcRenderer.invoke('secure:get', account),
        delete: (account) => ipcRenderer.invoke('secure:delete', account)
    }
});

console.log('[Preload] electronAPI exposed to renderer');
