/**
 * Electron Main Process
 * Handles window lifecycle, IPC, and process cleanup
 * 
 * PROCESS CLEANUP: All child processes are tracked and terminated
 * on app exit, crash, or signals (SIGTERM, SIGINT).
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const os = require('os');

// ============================================================================
// PROCESS TRACKING & CLEANUP
// ============================================================================

const childProcesses = new Set();

function registerChildProcess(proc) {
    childProcesses.add(proc);
    proc.on('exit', () => childProcesses.delete(proc));
    return proc;
}

function cleanupAllProcesses() {
    console.log(`[Cleanup] Terminating ${childProcesses.size} child processes...`);
    for (const proc of childProcesses) {
        try {
            if (process.platform === 'win32') {
                spawn('taskkill', ['/pid', proc.pid, '/f', '/t']);
            } else {
                proc.kill('SIGTERM');
            }
        } catch (e) {
            console.error(`[Cleanup] Failed to kill process ${proc.pid}:`, e.message);
        }
    }
    childProcesses.clear();
}

function cleanupAndExit(code = 0) {
    cleanupAllProcesses();
    app.exit(code);
}

// Register cleanup handlers
app.on('before-quit', cleanupAllProcesses);
app.on('window-all-closed', () => {
    cleanupAllProcesses();
    if (process.platform !== 'darwin') app.quit();
});

process.on('uncaughtException', (err) => {
    console.error('[Fatal]', err);
    cleanupAndExit(1);
});
process.on('SIGTERM', () => cleanupAndExit(0));
process.on('SIGINT', () => cleanupAndExit(0));

// ============================================================================
// DATA DIRECTORY
// ============================================================================

const DATA_DIR = path.join(os.homedir(), '.hytale-mod-planner');
const DATA_STRUCTURE = ['projects', 'assets', 'assets/models', 'assets/textures', 'assets/templates', 'cache'];

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    for (const subdir of DATA_STRUCTURE) {
        const fullPath = path.join(DATA_DIR, subdir);
        if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
        }
    }
    return DATA_DIR;
}

// ============================================================================
// WINDOW MANAGEMENT
// ============================================================================

let mainWindow = null;

function createWindow() {
    ensureDataDir();

    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1024,
        minHeight: 700,
        titleBarStyle: 'hiddenInset',
        backgroundColor: '#0a0a0f',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    // Load app
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ============================================================================
// IPC HANDLERS - FILE SYSTEM
// ============================================================================

ipcMain.handle('fs:readFile', async (_, relativePath) => {
    try {
        const fullPath = path.join(DATA_DIR, relativePath);
        if (!fs.existsSync(fullPath)) return null;
        return fs.readFileSync(fullPath, 'utf-8');
    } catch (e) {
        console.error('[fs:readFile]', e.message);
        return null;
    }
});

ipcMain.handle('fs:writeFile', async (_, relativePath, content) => {
    try {
        const fullPath = path.join(DATA_DIR, relativePath);
        const dir = path.dirname(fullPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(fullPath, content, 'utf-8');
        return true;
    } catch (e) {
        console.error('[fs:writeFile]', e.message);
        return false;
    }
});

ipcMain.handle('fs:listDir', async (_, relativePath) => {
    try {
        const fullPath = path.join(DATA_DIR, relativePath);
        if (!fs.existsSync(fullPath)) return [];
        const entries = fs.readdirSync(fullPath, { withFileTypes: true });
        return entries.map(e => ({ name: e.name, isDir: e.isDirectory() }));
    } catch (e) {
        console.error('[fs:listDir]', e.message);
        return [];
    }
});

ipcMain.handle('fs:delete', async (_, relativePath) => {
    try {
        const fullPath = path.join(DATA_DIR, relativePath);
        if (fs.existsSync(fullPath)) {
            fs.rmSync(fullPath, { recursive: true, force: true });
        }
        return true;
    } catch (e) {
        console.error('[fs:delete]', e.message);
        return false;
    }
});

ipcMain.handle('fs:exists', async (_, relativePath) => {
    return fs.existsSync(path.join(DATA_DIR, relativePath));
});

// ============================================================================
// IPC HANDLERS - DIALOGS
// ============================================================================

ipcMain.handle('dialog:saveFile', async (_, options) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        defaultPath: options.defaultPath,
        filters: options.filters || [{ name: 'All Files', extensions: ['*'] }]
    });
    if (result.canceled) return null;
    if (options.content) {
        fs.writeFileSync(result.filePath, options.content);
    }
    return result.filePath;
});

ipcMain.handle('dialog:openFile', async (_, options) => {
    const result = await dialog.showOpenDialog(mainWindow, {
        filters: options.filters || [{ name: 'All Files', extensions: ['*'] }],
        properties: ['openFile']
    });
    if (result.canceled) return null;
    return result.filePaths[0];
});

// ============================================================================
// IPC HANDLERS - APP INFO
// ============================================================================

ipcMain.handle('app:getDataDir', () => DATA_DIR);
ipcMain.handle('app:getVersion', () => app.getVersion());
ipcMain.handle('app:isDev', () => !app.isPackaged);

// ============================================================================
// IPC HANDLERS - PROCESS SPAWNING
// ============================================================================

ipcMain.handle('process:spawn', async (_, command, args, options) => {
    try {
        const proc = spawn(command, args, {
            ...options,
            detached: false,
            stdio: ['pipe', 'pipe', 'pipe']
        });
        registerChildProcess(proc);
        return { pid: proc.pid, success: true };
    } catch (e) {
        console.error('[process:spawn]', e.message);
        return { success: false, error: e.message };
    }
});

// ============================================================================
// IPC HANDLERS - ZIP EXPORT (V2.0)
// ============================================================================

let AdmZip;
try {
    AdmZip = require('adm-zip');
} catch (e) {
    console.warn('[ZIP] adm-zip not installed. Run npm install adm-zip');
}

ipcMain.handle('app:exportZip', async (_, projectData) => {
    if (!AdmZip) {
        return { success: false, error: 'adm-zip not installed' };
    }

    try {
        const zip = new AdmZip();
        const modName = (projectData.name || 'hytale-mod').toLowerCase().replace(/[^a-z0-9-]/g, '-');
        const idea = projectData.customIdea || {};
        const assets = projectData.assets || [];
        const customizations = projectData.customizations || {};

        // 1. mod.json - Main manifest
        const modJson = {
            name: idea.name || modName,
            version: customizations.descriptions?.version || '1.0.0',
            description: idea.description || '',
            author: customizations.descriptions?.author || 'Hytale Mod Planner',
            license: customizations.descriptions?.license || 'MIT',
            hytaleApiVersion: '1.0',
            type: idea.type || 'modpack',
            dependencies: [],
            assets: assets.map(a => ({ name: a.name, category: a.category, type: a.type }))
        };
        zip.addFile(`${modName}/mod.json`, Buffer.from(JSON.stringify(modJson, null, 2), 'utf8'));

        // 2. AGENTS.md - AI development guide
        const agentsMd = `# ${idea.name || modName}
## Development Guide

### Overview
${idea.description || 'No description provided.'}

### Asset Requirements
${assets.map(a => `- **${a.name}** (${a.category}/${a.type}) - Priority: ${a.priority}`).join('\n') || 'No assets defined.'}

### Hytale Specifications
- Models: .blockymodel (cuboids/planes only)
- Animations: .blockyanim
- Texel: 64px/unit avatars, 32px/unit blocks

### Configuration
${JSON.stringify(customizations, null, 2)}
`;
        zip.addFile(`${modName}/AGENTS.md`, Buffer.from(agentsMd, 'utf8'));

        // 3. Directory structure placeholders
        zip.addFile(`${modName}/src/server/.gitkeep`, Buffer.from(''));
        zip.addFile(`${modName}/src/client/.gitkeep`, Buffer.from(''));
        zip.addFile(`${modName}/assets/models/.gitkeep`, Buffer.from(''));
        zip.addFile(`${modName}/assets/textures/.gitkeep`, Buffer.from(''));
        zip.addFile(`${modName}/assets/animations/.gitkeep`, Buffer.from(''));
        zip.addFile(`${modName}/data/.gitkeep`, Buffer.from(''));

        // 4. Sample server plugin template
        const serverTemplate = `package com.hytale.mods.${modName.replace(/-/g, '')};

import com.hytale.server.plugin.Plugin;
import com.hytale.server.plugin.PluginInfo;

@PluginInfo(name = "${idea.name || modName}", version = "${customizations.descriptions?.version || '1.0.0'}")
public class Main extends Plugin {
    @Override
    public void onEnable() {
        getLogger().info("${idea.name || modName} loaded!");
    }

    @Override
    public void onDisable() {
        getLogger().info("${idea.name || modName} unloaded!");
    }
}
`;
        zip.addFile(`${modName}/src/server/Main.java`, Buffer.from(serverTemplate, 'utf8'));

        // 5. Sample client script template
        const clientTemplate = `// ${idea.name || modName} Client Script
// Hytale Mod Planner Generated

const ModName = "${idea.name || modName}";

export function onLoad() {
    console.log(\`[\${ModName}] Client script loaded\`);
}

export function onUnload() {
    console.log(\`[\${ModName}] Client script unloaded\`);
}
`;
        zip.addFile(`${modName}/src/client/main.js`, Buffer.from(clientTemplate, 'utf8'));

        // 6. Generate placeholder model files for each model asset
        for (const asset of assets.filter(a => a.category === 'model')) {
            const modelJson = {
                format_version: '1.0',
                description: { identifier: asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_') },
                geometry: { bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [] }] }
            };
            zip.addFile(`${modName}/assets/models/${asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.blockymodel`, Buffer.from(JSON.stringify(modelJson, null, 2), 'utf8'));
        }

        // Save dialog
        const result = await dialog.showSaveDialog(mainWindow, {
            defaultPath: `${modName}.zip`,
            filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
        });

        if (result.canceled) {
            return { success: false, error: 'User cancelled' };
        }

        zip.writeZip(result.filePath);
        console.log(`[ZIP] Exported to ${result.filePath}`);
        return { success: true, filePath: result.filePath };
    } catch (e) {
        console.error('[ZIP] Export failed:', e.message);
        return { success: false, error: e.message };
    }
});

console.log('[Main] Hytale Mod Planner initialized');

