import React, { useState, useEffect } from 'react';
import { X, Key, Database, Bot, Server, Trash2, Save, Check, AlertCircle } from 'lucide-react';
import db from '@services/localDatabase';
import llm from '@services/llmService';

const LLM_PROVIDERS = [
    { id: 'openai', name: 'OpenAI', models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'] },
    { id: 'anthropic', name: 'Anthropic', models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'] },
    { id: 'ollama', name: 'Ollama (Local)', models: ['llama2', 'mistral', 'codellama', 'mixtral'] }
];

function SettingsPanel({ onClose }) {
    const [activeTab, setActiveTab] = useState('api');
    const [settings, setSettings] = useState({ curseforgeApiKey: '', steamApiKey: '', llmProvider: 'openai', llmModel: 'gpt-4', llmApiKey: '', mcpEndpoint: '', cacheEnabled: true, cacheDuration: 60 });
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [dataDir, setDataDir] = useState('');

    useEffect(() => { loadSettings(); }, []);

    async function loadSettings() {
        await db.init();
        const stored = await db.getAllSettings();
        setSettings(prev => ({ ...prev, ...stored }));
        if (window.electronAPI) setDataDir(await window.electronAPI.app.getDataDir());
    }

    async function saveSettings() {
        setSaving(true);
        try {
            await db.init();
            for (const [k, v] of Object.entries(settings)) await db.setSetting(k, v);
            await llm.setProvider(settings.llmProvider, settings.llmModel, settings.llmApiKey);
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) { console.error('Save failed:', err); }
        setSaving(false);
    }

    async function clearCache() { await db.init(); await db.cacheClear(); alert('Cache cleared!'); }
    const updateSetting = (k, v) => setSettings(prev => ({ ...prev, [k]: v }));

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 'var(--z-modal)' }} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="card animate-slide-up" style={{ width: '700px', maxHeight: '80vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-lg)' }}><h2>Settings</h2><button className="btn btn-ghost btn-icon" onClick={onClose}><X size={20} /></button></div>

                <div className="tabs mb-lg">
                    <button className={`tab ${activeTab === 'api' ? 'active' : ''}`} onClick={() => setActiveTab('api')}><Key size={16} style={{ marginRight: '0.5rem' }} />API Keys</button>
                    <button className={`tab ${activeTab === 'llm' ? 'active' : ''}`} onClick={() => setActiveTab('llm')}><Bot size={16} style={{ marginRight: '0.5rem' }} />LLM Settings</button>
                    <button className={`tab ${activeTab === 'storage' ? 'active' : ''}`} onClick={() => setActiveTab('storage')}><Database size={16} style={{ marginRight: '0.5rem' }} />Storage</button>
                    <button className={`tab ${activeTab === 'advanced' ? 'active' : ''}`} onClick={() => setActiveTab('advanced')}><Server size={16} style={{ marginRight: '0.5rem' }} />Advanced</button>
                </div>

                <div style={{ flex: 1, overflow: 'auto' }}>
                    {activeTab === 'api' && (
                        <div>
                            <div className="input-group mb-md"><label className="input-label">CurseForge API Key</label><input type="password" className="input" value={settings.curseforgeApiKey} onChange={(e) => updateSetting('curseforgeApiKey', e.target.value)} placeholder="Enter CurseForge key" /><p className="text-sm text-muted mt-xs">Get from <a href="https://console.curseforge.com" target="_blank" rel="noopener noreferrer">console.curseforge.com</a></p></div>
                            <div className="input-group mb-md"><label className="input-label">Steam Web API Key</label><input type="password" className="input" value={settings.steamApiKey} onChange={(e) => updateSetting('steamApiKey', e.target.value)} placeholder="Enter Steam key" /></div>
                            <div className="card" style={{ background: 'rgba(16, 185, 129, 0.1)', borderColor: 'var(--color-accent-success)' }}><div className="flex items-center gap-sm"><Check size={18} style={{ color: 'var(--color-accent-success)' }} /><p className="text-sm">Modrinth API is free!</p></div></div>
                        </div>
                    )}

                    {activeTab === 'llm' && (
                        <div>
                            <div className="input-group mb-md"><label className="input-label">LLM Provider</label><select className="input select" value={settings.llmProvider} onChange={(e) => { updateSetting('llmProvider', e.target.value); const p = LLM_PROVIDERS.find(x => x.id === e.target.value); if (p) updateSetting('llmModel', p.models[0]); }}>{LLM_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                            <div className="input-group mb-md"><label className="input-label">Model</label><select className="input select" value={settings.llmModel} onChange={(e) => updateSetting('llmModel', e.target.value)}>{LLM_PROVIDERS.find(p => p.id === settings.llmProvider)?.models.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
                            {settings.llmProvider !== 'ollama' && <div className="input-group mb-md"><label className="input-label">API Key</label><input type="password" className="input" value={settings.llmApiKey} onChange={(e) => updateSetting('llmApiKey', e.target.value)} placeholder={`Enter ${LLM_PROVIDERS.find(p => p.id === settings.llmProvider)?.name} key`} /></div>}
                            {settings.llmProvider === 'ollama' && <div className="card" style={{ background: 'rgba(99, 102, 241, 0.1)' }}><div className="flex items-center gap-sm"><AlertCircle size={18} style={{ color: 'var(--color-accent-primary)' }} /><p className="text-sm">Ensure Ollama is running on port 11434</p></div></div>}
                            <div className="input-group mt-lg"><label className="input-label">MCP Server Endpoint (Optional)</label><input type="text" className="input" value={settings.mcpEndpoint} onChange={(e) => updateSetting('mcpEndpoint', e.target.value)} placeholder="http://localhost:3000" /></div>
                        </div>
                    )}

                    {activeTab === 'storage' && (
                        <div>
                            <div className="input-group mb-md"><label className="input-label">Data Directory</label><input type="text" className="input" value={dataDir || '~/.hytale-mod-planner'} disabled style={{ opacity: 0.7 }} /></div>
                            <div className="input-group mb-md"><label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}><input type="checkbox" checked={settings.cacheEnabled} onChange={(e) => updateSetting('cacheEnabled', e.target.checked)} /><span>Enable API Caching</span></label></div>
                            {settings.cacheEnabled && <div className="input-group mb-md"><label className="input-label">Cache Duration (min)</label><input type="number" className="input" value={settings.cacheDuration} onChange={(e) => updateSetting('cacheDuration', parseInt(e.target.value))} min="5" max="1440" /></div>}
                            <button className="btn btn-secondary mt-md" onClick={clearCache}><Trash2 size={16} />Clear Cache</button>
                        </div>
                    )}

                    {activeTab === 'advanced' && (
                        <div>
                            <div className="input-group mb-md"><label className="input-label">Hytale API Version</label><select className="input select" value={settings.hytaleApiVersion || '1.0'} onChange={(e) => updateSetting('hytaleApiVersion', e.target.value)}><option value="1.0">1.0 (Early Access)</option></select></div>
                            <div className="card" style={{ background: 'var(--color-bg-tertiary)' }}><h5 style={{ marginBottom: 'var(--space-sm)' }}>About</h5><p className="text-sm text-muted">Hytale Mod Planner v1.0.0<br />Built with Electron + React</p></div>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-sm" style={{ marginTop: 'var(--space-lg)', paddingTop: 'var(--space-md)', borderTop: '1px solid var(--color-border-default)' }}>
                    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary" onClick={saveSettings} disabled={saving}>{saving ? 'Saving...' : saved ? <><Check size={16} />Saved!</> : <><Save size={16} />Save Settings</>}</button>
                </div>
            </div>
        </div>
    );
}

export default SettingsPanel;
