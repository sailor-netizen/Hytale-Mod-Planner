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

// Set AppUserModelId for Windows to ensure the icon shows correctly in the taskbar
if (process.platform === 'win32') {
    app.setAppUserModelId('com.hytale.modplanner');
}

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
        title: 'Hytale Mod Planner',
        backgroundColor: '#0a0a0f',
        icon: path.join(__dirname, 'build', 'icon.png'),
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

/**
 * Proxy fetch requests to avoid CORS in renderer
 * @param {string} url
 * @param {Object} options (method, headers, body)
 */
ipcMain.handle('app:fetch-url', async (_, url, options = {}) => {
    try {
        // Native fetch is available in Node 18+
        const response = await fetch(url, {
            method: options.method || 'GET',
            headers: options.headers || {},
            body: options.body ? JSON.stringify(options.body) : undefined
        });

        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }

        return {
            ok: response.ok,
            status: response.status,
            data
        };
    } catch (e) {
        console.error('[app:fetch-url]', e.message);
        return { ok: false, error: e.message };
    }
});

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
    // DEPRECATED: This handler is kept for backward compatibility.
    // The frontend now generates files using blockbenchService and calls app:saveZip directly.
    // This stub returns an error directing users to the new approach.
    console.warn('[ZIP] app:exportZip is deprecated. Use app:saveZip with frontend-generated files.');
    return {
        success: false,
        error: 'Legacy export disabled. Please update to use the new export system.'
    };
});

// ============================================================================
// IPC HANDLERS - GENERIC ZIP SAVE
// ============================================================================

ipcMain.handle('app:saveZip', async (_, files, defaultName = 'export.zip') => {
    if (!AdmZip) {
        return { success: false, error: 'adm-zip not installed' };
    }

    try {
        const zip = new AdmZip();

        // Add each file to the archive
        for (const file of files) {
            if (!file.path || file.content === undefined) continue;
            zip.addFile(file.path, Buffer.from(file.content, 'utf8'));
        }

        // Show save dialog
        const result = await dialog.showSaveDialog(mainWindow, {
            defaultPath: defaultName,
            filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
        });

        if (result.canceled) {
            return { success: false, error: 'User cancelled' };
        }

        zip.writeZip(result.filePath);
        console.log(`[ZIP] Saved to ${result.filePath}`);
        return { success: true, filePath: result.filePath };
    } catch (e) {
        console.error('[ZIP] Save failed:', e.message);
        return { success: false, error: e.message };
    }
});

// ============================================================================
// IPC HANDLERS - SECURE STORAGE
// ============================================================================

let keytar;
try {
    keytar = require('keytar');
} catch (e) {
    console.warn('[SecureStorage] keytar not available:', e.message);
}

const SERVICE_NAME = 'HytaleModPlanner';

ipcMain.handle('secure:save', async (_, account, password) => {
    if (!keytar) return false;
    try {
        await keytar.setPassword(SERVICE_NAME, account, password);
        return true;
    } catch (e) {
        console.error('[SecureStorage] Save failed:', e.message);
        return false;
    }
});

ipcMain.handle('secure:get', async (_, account) => {
    if (!keytar) return null;
    try {
        return await keytar.getPassword(SERVICE_NAME, account);
    } catch (e) {
        console.error('[SecureStorage] Get failed:', e.message);
        return null;
    }
});

ipcMain.handle('secure:delete', async (_, account) => {
    if (!keytar) return false;
    try {
        return await keytar.deletePassword(SERVICE_NAME, account);
    } catch (e) {
        console.error('[SecureStorage] Delete failed:', e.message);
        return false;
    }
});

// ============================================================================
// IPC HANDLERS - AUTHENTICATION (OAuth 2.0 Authorization Code Flow)
// ============================================================================

// Default Antigravity OAuth credentials (from OpenCode community)
const ANTIGRAVITY_CLIENT_ID = '1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com';
const ANTIGRAVITY_CLIENT_SECRET = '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';
const ANTIGRAVITY_SCOPES = [
    'https://www.googleapis.com/auth/cloud-platform',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/cclog',
    'https://www.googleapis.com/auth/experimentsandconfigs'
].join(' ');
const ANTIGRAVITY_CALLBACK_PORT = 36742;

ipcMain.handle('auth:google', async (_, options = {}) => {
    const http = require('http');
    const url = require('url');
    const { shell } = require('electron');
    // Native fetch is available in Node 18+

    // Use provided credentials or fall back to embedded defaults
    const clientId = options.clientId || ANTIGRAVITY_CLIENT_ID;
    const clientSecret = options.clientSecret || ANTIGRAVITY_CLIENT_SECRET;
    const scope = options.scope || ANTIGRAVITY_SCOPES;
    const port = ANTIGRAVITY_CALLBACK_PORT;
    const redirectUri = `http://localhost:${port}/oauth-callback`;

    return new Promise((resolve, reject) => {
        const server = http.createServer(async (req, res) => {
            const reqUrl = url.parse(req.url, true);

            if (reqUrl.pathname === '/oauth-callback') {
                const code = reqUrl.query.code;
                const error = reqUrl.query.error;

                if (code) {
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end('<html><body style="font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#0a0a0f;color:#fff"><h1>✅ Authentication successful! You can close this window.</h1></body></html>');
                    server.close();

                    try {
                        // Exchange code for tokens
                        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                client_id: clientId,
                                client_secret: clientSecret,
                                code: code,
                                redirect_uri: redirectUri,
                                grant_type: 'authorization_code'
                            }).toString()
                        });

                        const tokens = await tokenResponse.json();

                        if (tokens.error) {
                            resolve({ success: false, error: tokens.error_description || tokens.error });
                        } else {
                            // Returns: access_token, refresh_token, expires_in, scope, token_type
                            resolve({ success: true, tokens, clientId, clientSecret });
                        }
                    } catch (err) {
                        resolve({ success: false, error: err.message });
                    }
                } else {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end(`<html><body style="font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#0a0a0f;color:#ff6b6b"><h1>❌ Authentication failed: ${error || 'Unknown error'}</h1></body></html>`);
                    server.close();
                    resolve({ success: false, error: error || 'Authorization failed' });
                }
            }
        });

        server.listen(port, '127.0.0.1', () => {
            const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;

            console.log('[Auth] Opening:', authUrl);
            shell.openExternal(authUrl);

            setTimeout(() => {
                server.close();
                resolve({ success: false, error: 'Timeout' });
            }, 300000);
        });

        server.on('error', (err) => {
            console.error('[Auth] Server error:', err.message);
            resolve({ success: false, error: `Could not start auth server: ${err.message}` });
        });
    });
});

ipcMain.handle('auth:refresh', async (_, { clientId, clientSecret, refreshToken }) => {
    try {
        // Native fetch is available in Node 18+
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_id: clientId,
                client_secret: clientSecret,
                refresh_token: refreshToken,
                grant_type: 'refresh_token'
            })
        });

        const tokens = await response.json();
        if (tokens.error) {
            return { success: false, error: tokens.error_description || tokens.error };
        }
        return { success: true, tokens };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

console.log('[Main] Hytale Mod Planner initialized');
