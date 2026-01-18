import React, { useState } from 'react';
import { Settings, Code, Palette, Database, FileText, Film } from 'lucide-react';

const TABS = [
    { id: 'ui', name: 'UI Settings', icon: Palette },
    { id: 'backend', name: 'Backend', icon: Database },
    { id: 'coreFunctions', name: 'Core Functions', icon: Code },
    { id: 'descriptions', name: 'Descriptions', icon: FileText },
    { id: 'animations', name: 'Animations', icon: Film }
];

function CustomizationPanel({ project, updateProject, onNext }) {
    const [activeTab, setActiveTab] = useState('ui');

    const updateCustomization = (section, key, value) => {
        updateProject({ customizations: { ...project.customizations, [section]: { ...project.customizations[section], [key]: value } } });
    };

    const getValue = (section, key, defaultValue = '') => project.customizations?.[section]?.[key] ?? defaultValue;

    return (
        <div className="animate-slide-up">
            <div className="tabs mb-lg">
                {TABS.map(tab => { const Icon = tab.icon; return <button key={tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}><Icon size={16} style={{ marginRight: '0.5rem' }} />{tab.name}</button>; })}
            </div>

            {activeTab === 'ui' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>UI Settings</h3>
                    <p className="text-sm text-muted mb-lg">Configure player-facing UI elements</p>
                    <div className="grid grid-2 gap-md">
                        <div className="input-group"><label className="input-label">Theme Style</label><select className="input select" value={getValue('ui', 'theme', 'dark')} onChange={(e) => updateCustomization('ui', 'theme', e.target.value)}><option value="dark">Dark</option><option value="light">Light</option><option value="hytale">Hytale Default</option></select></div>
                        <div className="input-group"><label className="input-label">Primary Color</label><input type="color" className="input" value={getValue('ui', 'primaryColor', '#6366f1')} onChange={(e) => updateCustomization('ui', 'primaryColor', e.target.value)} style={{ height: '40px', padding: '4px' }} /></div>
                        <div className="input-group"><label className="input-label">HUD Position</label><select className="input select" value={getValue('ui', 'hudPosition', 'top-left')} onChange={(e) => updateCustomization('ui', 'hudPosition', e.target.value)}><option value="top-left">Top Left</option><option value="top-right">Top Right</option><option value="bottom-left">Bottom Left</option><option value="bottom-right">Bottom Right</option></select></div>
                        <div className="input-group"><label className="input-label">UI Scale</label><select className="input select" value={getValue('ui', 'scale', '1.0')} onChange={(e) => updateCustomization('ui', 'scale', e.target.value)}><option value="0.75">Small (75%)</option><option value="1.0">Normal (100%)</option><option value="1.25">Large (125%)</option></select></div>
                    </div>
                </div>
            )}

            {activeTab === 'backend' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Backend Configuration</h3>
                    <div className="grid grid-2 gap-md">
                        <div className="input-group"><label className="input-label">Data Storage</label><select className="input select" value={getValue('backend', 'storage', 'json')} onChange={(e) => updateCustomization('backend', 'storage', e.target.value)}><option value="json">JSON Files</option><option value="sqlite">SQLite</option></select></div>
                        <div className="input-group"><label className="input-label">Log Level</label><select className="input select" value={getValue('backend', 'logLevel', 'info')} onChange={(e) => updateCustomization('backend', 'logLevel', e.target.value)}><option value="debug">Debug</option><option value="info">Info</option><option value="warn">Warning</option><option value="error">Error Only</option></select></div>
                    </div>
                </div>
            )}

            {activeTab === 'coreFunctions' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Core Functions</h3>
                    <div className="input-group mb-md"><label className="input-label">Event Hooks (JSON)</label><textarea className="input" value={getValue('coreFunctions', 'eventHooks', '{\n  "onPlayerJoin": [],\n  "onEntitySpawn": []\n}')} onChange={(e) => updateCustomization('coreFunctions', 'eventHooks', e.target.value)} rows={6} style={{ fontFamily: 'monospace', resize: 'vertical' }} /></div>
                    <div className="input-group"><label className="input-label">Gameplay Modifiers</label><div className="grid grid-2 gap-sm" style={{ marginTop: 'var(--space-xs)' }}>{['enablePvP', 'enableCrafting', 'enableTrading', 'enableQuests'].map(mod => <label key={mod} className="flex items-center gap-sm" style={{ cursor: 'pointer' }}><input type="checkbox" checked={getValue('coreFunctions', mod, true)} onChange={(e) => updateCustomization('coreFunctions', mod, e.target.checked)} /><span className="text-sm">{mod.replace('enable', 'Enable ')}</span></label>)}</div></div>
                </div>
            )}

            {activeTab === 'descriptions' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Descriptions & Metadata</h3>
                    <div className="input-group mb-md"><label className="input-label">Short Description</label><input type="text" className="input" value={getValue('descriptions', 'shortDescription', project.customIdea?.description || '')} onChange={(e) => updateCustomization('descriptions', 'shortDescription', e.target.value)} maxLength={150} /><span className="text-sm text-muted mt-xs">{getValue('descriptions', 'shortDescription', '').length}/150</span></div>
                    <div className="input-group mb-md"><label className="input-label">Full Description (Markdown)</label><textarea className="input" value={getValue('descriptions', 'fullDescription', '')} onChange={(e) => updateCustomization('descriptions', 'fullDescription', e.target.value)} rows={6} style={{ fontFamily: 'monospace', resize: 'vertical' }} /></div>
                    <div className="grid grid-2 gap-md">
                        <div className="input-group"><label className="input-label">Version</label><input type="text" className="input" value={getValue('descriptions', 'version', '1.0.0')} onChange={(e) => updateCustomization('descriptions', 'version', e.target.value)} /></div>
                        <div className="input-group"><label className="input-label">Author</label><input type="text" className="input" value={getValue('descriptions', 'author', '')} onChange={(e) => updateCustomization('descriptions', 'author', e.target.value)} /></div>
                        <div className="input-group"><label className="input-label">License</label><select className="input select" value={getValue('descriptions', 'license', 'MIT')} onChange={(e) => updateCustomization('descriptions', 'license', e.target.value)}><option value="MIT">MIT</option><option value="Apache-2.0">Apache 2.0</option><option value="GPL-3.0">GPL 3.0</option><option value="proprietary">Proprietary</option></select></div>
                        <div className="input-group"><label className="input-label">Tags (comma-separated)</label><input type="text" className="input" value={getValue('descriptions', 'tags', '')} onChange={(e) => updateCustomization('descriptions', 'tags', e.target.value)} placeholder="rpg, adventure" /></div>
                    </div>
                </div>
            )}

            {activeTab === 'animations' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Animation Settings</h3>
                    <div className="grid grid-2 gap-md">
                        <div className="input-group"><label className="input-label">Speed Multiplier</label><input type="number" className="input" value={getValue('animations', 'speedMultiplier', 1.0)} onChange={(e) => updateCustomization('animations', 'speedMultiplier', parseFloat(e.target.value))} min="0.1" max="3.0" step="0.1" /></div>
                        <div className="input-group"><label className="input-label">Blend Time (s)</label><input type="number" className="input" value={getValue('animations', 'blendTime', 0.2)} onChange={(e) => updateCustomization('animations', 'blendTime', parseFloat(e.target.value))} min="0" max="1" step="0.05" /></div>
                        <div className="input-group"><label className="input-label">Loop Mode</label><select className="input select" value={getValue('animations', 'loopMode', 'loop')} onChange={(e) => updateCustomization('animations', 'loopMode', e.target.value)}><option value="loop">Loop</option><option value="once">Play Once</option><option value="pingpong">Ping Pong</option></select></div>
                        <div className="input-group"><label className="input-label">Easing</label><select className="input select" value={getValue('animations', 'easing', 'linear')} onChange={(e) => updateCustomization('animations', 'easing', e.target.value)}><option value="linear">Linear</option><option value="easeIn">Ease In</option><option value="easeOut">Ease Out</option><option value="easeInOut">Ease In-Out</option></select></div>
                    </div>
                </div>
            )}

            <div className="flex justify-end" style={{ marginTop: 'var(--space-lg)' }}><button className="btn btn-primary" onClick={onNext}>Continue to Export</button></div>
        </div>
    );
}

export default CustomizationPanel;
