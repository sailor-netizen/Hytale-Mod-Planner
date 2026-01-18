/**
 * Local Database Service
 * Handles project storage, asset library, and caching
 * Uses Electron file system APIs with IndexedDB fallback
 */

const DB_VERSION = 1;
const STORES = {
    projects: 'projects',
    assets: 'assets',
    cache: 'cache',
    settings: 'settings'
};

class LocalDatabase {
    constructor() {
        this.db = null;
        this.useElectron = typeof window !== 'undefined' && window.electronAPI;
    }

    async init() {
        if (this.useElectron) {
            console.log('[LocalDB] Using Electron file system');
            return true;
        }
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('HytaleModPlanner', DB_VERSION);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(true);
            };
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                Object.values(STORES).forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        db.createObjectStore(storeName, { keyPath: 'id' });
                    }
                });
            };
        });
    }

    // Projects
    async saveProject(project) {
        const id = project.id || this.generateId();
        const data = { ...project, id, updatedAt: new Date().toISOString() };
        if (this.useElectron) {
            await window.electronAPI.fs.writeFile(`projects/${id}.json`, JSON.stringify(data, null, 2));
        } else {
            await this.idbPut(STORES.projects, data);
        }
        return id;
    }

    async getProject(id) {
        if (this.useElectron) {
            const content = await window.electronAPI.fs.readFile(`projects/${id}.json`);
            return content ? JSON.parse(content) : null;
        }
        return this.idbGet(STORES.projects, id);
    }

    async listProjects() {
        if (this.useElectron) {
            const entries = await window.electronAPI.fs.listDir('projects');
            const projects = [];
            for (const entry of entries) {
                if (entry.name.endsWith('.json')) {
                    const id = entry.name.replace('.json', '');
                    const project = await this.getProject(id);
                    if (project) projects.push(project);
                }
            }
            return projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        }
        return this.idbGetAll(STORES.projects);
    }

    async deleteProject(id) {
        if (this.useElectron) {
            await window.electronAPI.fs.delete(`projects/${id}.json`);
        } else {
            await this.idbDelete(STORES.projects, id);
        }
    }

    // Cache
    async cacheSet(key, data, ttlMinutes = 60) {
        const entry = { id: key, data, expiresAt: new Date(Date.now() + ttlMinutes * 60000).toISOString() };
        if (this.useElectron) {
            await window.electronAPI.fs.writeFile(`cache/${this.sanitizeKey(key)}.json`, JSON.stringify(entry));
        } else {
            await this.idbPut(STORES.cache, entry);
        }
    }

    async cacheGet(key) {
        let entry;
        if (this.useElectron) {
            const content = await window.electronAPI.fs.readFile(`cache/${this.sanitizeKey(key)}.json`);
            entry = content ? JSON.parse(content) : null;
        } else {
            entry = await this.idbGet(STORES.cache, key);
        }
        if (!entry) return null;
        if (new Date(entry.expiresAt) < new Date()) {
            await this.cacheDelete(key);
            return null;
        }
        return entry.data;
    }

    async cacheDelete(key) {
        if (this.useElectron) {
            await window.electronAPI.fs.delete(`cache/${this.sanitizeKey(key)}.json`);
        } else {
            await this.idbDelete(STORES.cache, key);
        }
    }

    async cacheClear() {
        if (this.useElectron) {
            const entries = await window.electronAPI.fs.listDir('cache');
            for (const entry of entries) {
                await window.electronAPI.fs.delete(`cache/${entry.name}`);
            }
        }
    }

    // Settings
    async getSetting(key, defaultValue = null) {
        if (this.useElectron) {
            const content = await window.electronAPI.fs.readFile('config.json');
            if (!content) return defaultValue;
            const settings = JSON.parse(content);
            return settings[key] ?? defaultValue;
        }
        const entry = await this.idbGet(STORES.settings, key);
        return entry?.value ?? defaultValue;
    }

    async setSetting(key, value) {
        if (this.useElectron) {
            let settings = {};
            const content = await window.electronAPI.fs.readFile('config.json');
            if (content) settings = JSON.parse(content);
            settings[key] = value;
            await window.electronAPI.fs.writeFile('config.json', JSON.stringify(settings, null, 2));
        } else {
            await this.idbPut(STORES.settings, { id: key, value });
        }
    }

    async getAllSettings() {
        if (this.useElectron) {
            const content = await window.electronAPI.fs.readFile('config.json');
            return content ? JSON.parse(content) : {};
        }
        const entries = await this.idbGetAll(STORES.settings);
        return entries.reduce((acc, e) => { acc[e.id] = e.value; return acc; }, {});
    }

    // IndexedDB helpers
    async idbPut(store, data) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const request = tx.objectStore(store).put(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async idbGet(store, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readonly');
            const request = tx.objectStore(store).get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async idbGetAll(store) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readonly');
            const request = tx.objectStore(store).getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async idbDelete(store, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const request = tx.objectStore(store).delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    sanitizeKey(key) {
        return key.replace(/[^a-zA-Z0-9-_]/g, '_');
    }
}

const db = new LocalDatabase();
export default db;
