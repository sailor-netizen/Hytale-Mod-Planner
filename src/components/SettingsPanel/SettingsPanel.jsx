import React, { useState, useEffect } from 'react';
import { X, Key, Database, Bot, Server, Trash2, Save, Check, AlertCircle, Zap } from 'lucide-react';
import db from '@services/localDatabase';
import llm from '@services/llmService';

const LLM_PROVIDERS = [
    { id: 'openai', name: 'OpenAI', models: ['gpt-4o', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo'], requiresKey: true },
    { id: 'anthropic', name: 'Anthropic', models: ['claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'], requiresKey: true },
    { id: 'google', name: 'Google Gemini', models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'], requiresKey: true, authType: 'google' },
    { id: 'antigravity', name: 'Antigravity (Google)', models: ['antigravity-4', 'antigravity-3.5', 'antigravity-fast'], requiresKey: true, authType: 'google' },
    { id: 'groq', name: 'Groq (Fast)', models: ['llama-3.1-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it'], requiresKey: true },
    { id: 'openrouter', name: 'OpenRouter', models: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o', 'google/gemini-pro-1.5', 'meta-llama/llama-3.1-70b-instruct'], requiresKey: true },
    { id: 'ollama', name: 'Ollama (Local)', models: ['llama3.1', 'llama2', 'mistral', 'codellama', 'mixtral', 'deepseek-coder'], requiresKey: false }
];

function SettingsPanel({ onClose }) {
    const [activeTab, setActiveTab] = useState('api');
    const [settings, setSettings] = useState({
        curseforgeApiKey: '', steamApiKey: '',
        llmProvider: 'openai', llmModel: 'gpt-4o',
        llmApiKey: '', llmAccessToken: '',
        googleClientId: '', googleClientSecret: '',
        mcpEndpoint: '', cacheEnabled: true, cacheDuration: 60
    });
    const [saving, setSaving] = useState(false);
    const [authLoading, setAuthLoading] = useState(false);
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
            await llm.setProvider(
                settings.llmProvider,
                settings.llmModel,
                settings.llmApiKey,
                settings.llmAccessToken,
                undefined, // Refresh token is managed internally or loaded from secure storage
                settings.googleClientId,
                settings.googleClientSecret
            );
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) { console.error('Save failed:', err); }
        setSaving(false);
    }

    async function clearCache() { await db.init(); await db.cacheClear(); alert('Cache cleared!'); }
    const updateSetting = (k, v) => setSettings(prev => ({ ...prev, [k]: v }));
    const currentProvider = LLM_PROVIDERS.find(p => p.id === settings.llmProvider);

    async function handleGoogleLogin() {
        setAuthLoading(true);
        try {
            // Uses embedded credentials from backend - no user input needed
            const result = await window.electronAPI.auth.loginGoogle({});

            if (result.success) {
                const { tokens, clientId, clientSecret } = result;
                const { access_token, refresh_token } = tokens;
                updateSetting('llmAccessToken', access_token);

                // Pass credentials returned from backend to service for refresh logic
                await llm.setProvider(
                    settings.llmProvider,
                    settings.llmModel,
                    settings.llmApiKey,
                    access_token,
                    refresh_token,
                    clientId,
                    clientSecret
                );

                alert('Successfully connected to Antigravity!');
            } else {
                alert(`Login failed: ${result.error}`);
            }
        } catch (e) {
            alert(`Login error: ${e.message}`);
        }
        setAuthLoading(false);
    }

    function disconnectGoogle() {
        updateSetting('llmAccessToken', '');
    }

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
                        <div className="space-y-md">
                            <div className="input-group">
                                <label className="input-label">LLM Provider</label>
                                <select className="input select" value={settings.llmProvider} onChange={(e) => { updateSetting('llmProvider', e.target.value); const p = LLM_PROVIDERS.find(x => x.id === e.target.value); if (p) updateSetting('llmModel', p.models[0]); }}>
                                    {LLM_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>

                            <div className="input-group">
                                <label className="input-label">Model</label>
                                <select className="input select" value={settings.llmModel} onChange={(e) => updateSetting('llmModel', e.target.value)}>
                                    {currentProvider?.models.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                            </div>

                            {currentProvider?.requiresKey && (
                                <div className="input-group">
                                    <label className="input-label">{currentProvider.authType === 'google' ? 'Google API Key' : 'API Key'}</label>
                                    <input type="password" className="input" value={settings.llmApiKey} onChange={(e) => updateSetting('llmApiKey', e.target.value)} placeholder={`Enter ${currentProvider?.name} key`} />
                                    {currentProvider.authType === 'google' && (
                                        <div className="mt-sm pt-sm border-t border-color-border-default">
                                            <div className="flex items-center justify-between mb-sm">
                                                <p className="text-sm font-bold">Antigravity / Google Workspace</p>
                                                {settings.llmAccessToken && <span className="badge badge-success">Connected</span>}
                                            </div>

                                            {!settings.llmAccessToken ? (
                                                <div className="space-y-sm">
                                                    <p className="text-sm text-muted">Connect your Google account to use Antigravity models.</p>

                                                    <button className="btn btn-primary w-full flex items-center justify-center gap-sm" onClick={handleGoogleLogin} disabled={authLoading}>
                                                        {authLoading ? 'Launching Browser...' : <><span role="img" aria-label="Google">🔵</span> Sign in with Google</>}
                                                    </button>
                                                    <p className="text-xs text-muted text-center">A browser window will open to authenticate.</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-sm">
                                                    <div className="card bg-accent-primary-muted border-accent-primary p-sm">
                                                        <div className="flex items-center gap-sm">
                                                            <div className="avatar-sm bg-accent-primary text-white flex items-center justify-center rounded">G</div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-bold truncate">Google Session Active</p>
                                                                <p className="text-xs text-muted">Token auto-refresh enabled</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <button className="btn btn-danger-outline w-full btn-sm" onClick={disconnectGoogle}>Disconnect Account</button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {settings.llmProvider === 'ollama' && (
                                <div className="card" style={{ background: 'rgba(99, 102, 241, 0.1)' }}><div className="flex items-center gap-sm"><AlertCircle size={18} style={{ color: 'var(--color-accent-primary)' }} /><p className="text-sm">Ensure Ollama is running on port 11434</p></div></div>
                            )}

                            {settings.llmProvider === 'groq' && (
                                <div className="card" style={{ background: 'rgba(236, 72, 153, 0.1)' }}><div className="flex items-center gap-sm"><Zap size={18} style={{ color: 'rgb(236, 72, 153)' }} /><p className="text-sm">Groq provides ultra-fast inference! Get your free key at <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer">console.groq.com</a></p></div></div>
                            )}

                            {settings.llmProvider === 'openrouter' && (
                                <div className="card" style={{ background: 'rgba(251, 146, 60, 0.1)' }}><div className="flex items-center gap-sm"><AlertCircle size={18} style={{ color: 'rgb(251, 146, 60)' }} /><p className="text-sm">OpenRouter aggregates many models. Get your key at <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">openrouter.ai/keys</a></p></div></div>
                            )}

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
