import React, { useState, useEffect } from 'react';
import { Package, Wand2, ChevronDown, ChevronUp, Plus, Trash2, Loader2, Eye, Download } from 'lucide-react';
import llm from '@services/llmService';

const HYTALE_SPECS = { texelDensity: { avatars: '64px/unit', blocks: '32px/unit' }, textureSize: 'Multiples of 32px', geometry: 'Cuboids and planes only', formats: { model: '.blockymodel', animation: '.blockyanim' } };
const ASSET_CATEGORIES = [{ id: 'model', name: 'Models', icon: '🎨' }, { id: 'texture', name: 'Textures', icon: '🖼️' }, { id: 'animation', name: 'Animations', icon: '🎬' }, { id: 'sound', name: 'Sounds', icon: '🔊' }, { id: 'data', name: 'Data Assets', icon: '📄' }];

function AssetPlanner({ project, updateProject, onNext }) {
    const [generating, setGenerating] = useState(false);
    const [expandedAsset, setExpandedAsset] = useState(null);
    const [filterCategory, setFilterCategory] = useState('all');

    useEffect(() => { if (project.customIdea && project.assets.length === 0) generateAssets(); }, [project.customIdea]);

    async function generateAssets() {
        if (!project.customIdea) return;
        setGenerating(true);
        try {
            const assets = await llm.generateAssetList(project.customIdea);
            updateProject({ assets: assets.map((a, i) => ({ ...a, id: `asset-${i}` })) });
        } catch {
            updateProject({ assets: generateFallbackAssets(project.customIdea) });
        }
        setGenerating(false);
    }

    function generateFallbackAssets(idea) {
        const assets = [{ id: 'asset-0', name: `${idea.name} Icon`, category: 'texture', type: 'icon', priority: 'high', specifications: { size: '128x128' } }, { id: 'asset-1', name: 'Config Data', category: 'data', type: 'config', priority: 'high', specifications: { format: 'JSON' } }];
        if ((idea.type || '').includes('mob') || idea.type === 'modpack') assets.push({ id: 'asset-2', name: 'Main Entity Model', category: 'model', type: 'character', priority: 'high', estimatedHours: 8 }, { id: 'asset-3', name: 'Entity Texture', category: 'texture', type: 'character', priority: 'high', estimatedHours: 4 }, { id: 'asset-4', name: 'Idle Animation', category: 'animation', type: 'character', priority: 'high', estimatedHours: 3 });
        return assets;
    }

    function addAsset() {
        const newAsset = { id: `asset-${Date.now()}`, name: 'New Asset', category: 'model', type: 'custom', priority: 'medium', specifications: {}, estimatedHours: 2 };
        updateProject({ assets: [...project.assets, newAsset] });
        setExpandedAsset(newAsset.id);
    }

    function updateAsset(id, updates) { updateProject({ assets: project.assets.map(a => a.id === id ? { ...a, ...updates } : a) }); }
    function deleteAsset(id) { updateProject({ assets: project.assets.filter(a => a.id !== id) }); }
    function toggleExpand(id) { setExpandedAsset(expandedAsset === id ? null : id); }

    const filteredAssets = filterCategory === 'all' ? project.assets : project.assets.filter(a => a.category === filterCategory);
    const assetCounts = ASSET_CATEGORIES.reduce((acc, cat) => { acc[cat.id] = project.assets.filter(a => a.category === cat.id).length; return acc; }, {});

    return (
        <div className="animate-slide-up">
            <div className="card mb-lg">
                <div className="flex items-center justify-between">
                    <div><h3 style={{ marginBottom: 'var(--space-xs)' }}>{project.customIdea?.name || 'Asset Planning'}</h3><p className="text-sm text-muted">{project.assets.length} assets planned{project.customIdea?.type && ` • ${project.customIdea.type}`}</p></div>
                    <div className="flex gap-sm"><button className="btn btn-secondary" onClick={generateAssets} disabled={generating || !project.customIdea}>{generating ? <><Loader2 size={18} className="animate-spin" />Generating...</> : <><Wand2 size={18} />Regenerate</>}</button><button className="btn btn-primary" onClick={addAsset}><Plus size={18} />Add Asset</button></div>
                </div>
            </div>

            <div className="flex gap-sm mb-lg" style={{ flexWrap: 'wrap' }}>
                <button className={`btn ${filterCategory === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilterCategory('all')}>All ({project.assets.length})</button>
                {ASSET_CATEGORIES.map(cat => <button key={cat.id} className={`btn ${filterCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilterCategory(cat.id)}>{cat.icon} {cat.name} ({assetCounts[cat.id] || 0})</button>)}
            </div>

            <div className="card mb-lg" style={{ background: 'rgba(99, 102, 241, 0.05)' }}>
                <div className="flex items-center gap-sm mb-md"><Package size={18} style={{ color: 'var(--color-accent-primary)' }} /><h4 style={{ fontSize: 'var(--font-size-sm)' }}>Hytale Asset Specifications</h4></div>
                <div className="grid grid-4" style={{ fontSize: 'var(--font-size-xs)' }}><div><p className="text-muted">Texel Density</p><p>64px/unit (avatars), 32px/unit (blocks)</p></div><div><p className="text-muted">Texture Sizes</p><p>Multiples of 32px</p></div><div><p className="text-muted">Geometry</p><p>Cuboids & planes only</p></div><div><p className="text-muted">Formats</p><p>.blockymodel, .blockyanim</p></div></div>
            </div>

            {generating ? <div className="text-center" style={{ padding: 'var(--space-2xl)' }}><Loader2 size={48} className="animate-spin" style={{ color: 'var(--color-accent-primary)', marginBottom: 'var(--space-md)' }} /><p className="text-muted">Generating asset requirements...</p></div> : filteredAssets.length === 0 ? <div className="text-center" style={{ padding: 'var(--space-2xl)' }}><Package size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)' }} /><p className="text-muted">No assets yet. Click "Add Asset" or select an idea first.</p></div> : (
                <div className="flex flex-col gap-sm">
                    {filteredAssets.map(asset => (
                        <div key={asset.id} className="collapsible">
                            <div className="collapsible-header" onClick={() => toggleExpand(asset.id)}>
                                <div className="flex items-center gap-md">
                                    <span style={{ fontSize: '1.25rem' }}>{ASSET_CATEGORIES.find(c => c.id === asset.category)?.icon || '📦'}</span>
                                    <div><h5 style={{ marginBottom: '2px' }}>{asset.name}</h5><div className="flex gap-sm"><span className="badge">{asset.category}</span><span className="badge">{asset.type}</span><span className={`badge ${asset.priority === 'high' ? 'badge-danger' : asset.priority === 'medium' ? 'badge-warning' : ''}`}>{asset.priority}</span></div></div>
                                </div>
                                <div className="flex items-center gap-sm">{asset.estimatedHours && <span className="text-sm text-muted">{asset.estimatedHours}h</span>}{expandedAsset === asset.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</div>
                            </div>
                            {expandedAsset === asset.id && (
                                <div className="collapsible-content">
                                    <div className="grid grid-2 gap-md">
                                        <div className="input-group"><label className="input-label">Name</label><input type="text" className="input" value={asset.name} onChange={(e) => updateAsset(asset.id, { name: e.target.value })} /></div>
                                        <div className="input-group"><label className="input-label">Category</label><select className="input select" value={asset.category} onChange={(e) => updateAsset(asset.id, { category: e.target.value })}>{ASSET_CATEGORIES.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select></div>
                                        <div className="input-group"><label className="input-label">Type</label><input type="text" className="input" value={asset.type} onChange={(e) => updateAsset(asset.id, { type: e.target.value })} placeholder="e.g., character, item" /></div>
                                        <div className="input-group"><label className="input-label">Priority</label><select className="input select" value={asset.priority} onChange={(e) => updateAsset(asset.id, { priority: e.target.value })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
                                        <div className="input-group"><label className="input-label">Estimated Hours</label><input type="number" className="input" value={asset.estimatedHours || ''} onChange={(e) => updateAsset(asset.id, { estimatedHours: parseInt(e.target.value) || 0 })} min="0" /></div>
                                    </div>
                                    <div className="flex justify-between" style={{ marginTop: 'var(--space-md)' }}><button className="btn btn-ghost" style={{ color: 'var(--color-accent-danger)' }} onClick={() => deleteAsset(asset.id)}><Trash2 size={16} />Delete</button><div className="flex gap-sm"><button className="btn btn-secondary"><Eye size={16} />Preview</button><button className="btn btn-secondary"><Download size={16} />Template</button></div></div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {project.assets.length > 0 && <div className="card mt-lg" style={{ background: 'var(--color-bg-tertiary)' }}><div className="flex items-center justify-between"><div><p className="text-sm text-muted">Total Estimated Time</p><p style={{ fontSize: 'var(--font-size-xl)', fontWeight: '600' }}>{project.assets.reduce((sum, a) => sum + (a.estimatedHours || 0), 0)} hours</p></div><button className="btn btn-primary" onClick={onNext}>Continue to Customize</button></div></div>}
        </div>
    );
}

export default AssetPlanner;
