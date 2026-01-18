import React, { useState } from 'react';
import { Box, Image, Film, FileCode, ChevronLeft, ChevronRight, Download, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import blockbench from '@services/blockbenchService';

const ASSET_ICONS = {
    model: Box,
    texture: Image,
    animation: Film,
    data: FileCode
};

function AssetPreview({ asset, onClose }) {
    const [zoom, setZoom] = useState(1);
    const [activeTab, setActiveTab] = useState('preview');

    if (!asset) {
        return (
            <div className="card text-center" style={{ padding: 'var(--space-2xl)' }}>
                <Box size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)' }} />
                <h4 style={{ marginBottom: 'var(--space-sm)' }}>No Asset Selected</h4>
                <p className="text-muted">Select an asset from the planner to preview</p>
            </div>
        );
    }

    const Icon = ASSET_ICONS[asset.category] || Box;

    function renderModelPreview() {
        // Generate a sample model structure
        const model = blockbench.generateModel({
            name: asset.name,
            identifier: asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_')
        });

        return (
            <div>
                {/* 3D Placeholder - could integrate Three.js later */}
                <div style={{
                    background: 'var(--color-bg-primary)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-xl)',
                    marginBottom: 'var(--space-md)',
                    minHeight: '300px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    border: '2px dashed var(--color-border-default)'
                }}>
                    <Box size={64} style={{ color: 'var(--color-accent-primary)', marginBottom: 'var(--space-md)' }} />
                    <p className="text-muted">3D Preview (Coming Soon)</p>
                    <p className="text-sm text-muted">Bones: {model.geometry.bones.length}</p>
                </div>

                {/* Model JSON Preview */}
                <div style={{
                    background: 'var(--color-bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-md)',
                    maxHeight: '300px',
                    overflow: 'auto',
                    fontFamily: 'monospace',
                    fontSize: 'var(--font-size-xs)'
                }}>
                    <pre style={{ margin: 0 }}>{JSON.stringify(model, null, 2)}</pre>
                </div>
            </div>
        );
    }

    function renderTexturePreview() {
        // Placeholder texture grid
        const size = parseInt(asset.specifications?.size) || 64;

        return (
            <div style={{ textAlign: 'center' }}>
                <div style={{
                    display: 'inline-block',
                    background: 'repeating-conic-gradient(#333 0% 25%, #222 0% 50%) 50% / 16px 16px',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-md)',
                    marginBottom: 'var(--space-md)'
                }}>
                    <div style={{
                        width: `${Math.min(size * zoom, 512)}px`,
                        height: `${Math.min(size * zoom, 512)}px`,
                        background: 'var(--gradient-primary)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'bold',
                        color: 'white'
                    }}>
                        {size}×{size}
                    </div>
                </div>

                <div className="flex items-center justify-center gap-md">
                    <button className="btn btn-ghost btn-icon" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}>
                        <ZoomOut size={18} />
                    </button>
                    <span className="text-sm">{Math.round(zoom * 100)}%</span>
                    <button className="btn btn-ghost btn-icon" onClick={() => setZoom(Math.min(4, zoom + 0.25))}>
                        <ZoomIn size={18} />
                    </button>
                </div>
            </div>
        );
    }

    function renderAnimationPreview() {
        return (
            <div style={{ textAlign: 'center' }}>
                <div style={{
                    background: 'var(--color-bg-primary)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-xl)',
                    marginBottom: 'var(--space-md)',
                    minHeight: '200px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    border: '2px dashed var(--color-border-default)'
                }}>
                    <Film size={48} style={{ color: 'var(--color-accent-primary)', marginBottom: 'var(--space-md)' }} />
                    <p className="text-muted">Animation Timeline (Coming Soon)</p>
                </div>

                {/* Simple timeline placeholder */}
                <div style={{
                    background: 'var(--color-bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-md)',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)'
                }}>
                    <div style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: 'var(--color-accent-primary)'
                    }} />
                    <div style={{
                        flex: 1,
                        height: '4px',
                        background: 'var(--color-border-default)',
                        borderRadius: 'var(--radius-full)',
                        position: 'relative'
                    }}>
                        <div style={{
                            position: 'absolute',
                            left: '30%',
                            width: '8px',
                            height: '16px',
                            background: 'var(--color-accent-primary)',
                            borderRadius: 'var(--radius-sm)',
                            top: '-6px'
                        }} />
                    </div>
                    <span className="text-sm text-muted">0:00 / 1:00</span>
                </div>
            </div>
        );
    }

    function renderDataPreview() {
        const sampleData = {
            id: asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
            type: asset.type,
            properties: asset.specifications || {}
        };

        return (
            <div style={{
                background: 'var(--color-bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-md)',
                maxHeight: '400px',
                overflow: 'auto',
                fontFamily: 'monospace',
                fontSize: 'var(--font-size-sm)'
            }}>
                <pre style={{ margin: 0 }}>{JSON.stringify(sampleData, null, 2)}</pre>
            </div>
        );
    }

    return (
        <div className="animate-slide-up">
            {/* Header */}
            <div className="flex items-center justify-between mb-lg">
                <div className="flex items-center gap-md">
                    <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--gradient-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <Icon size={24} style={{ color: 'white' }} />
                    </div>
                    <div>
                        <h3 style={{ marginBottom: 'var(--space-xs)' }}>{asset.name}</h3>
                        <div className="flex gap-sm">
                            <span className="badge">{asset.category}</span>
                            <span className="badge">{asset.type}</span>
                            <span className={`badge ${asset.priority === 'high' ? 'badge-danger' : asset.priority === 'medium' ? 'badge-warning' : ''}`}>
                                {asset.priority}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-sm">
                    <button className="btn btn-secondary">
                        <Download size={16} />Export
                    </button>
                    {onClose && (
                        <button className="btn btn-ghost" onClick={onClose}>
                            Close
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="tabs mb-md">
                <button
                    className={`tab ${activeTab === 'preview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('preview')}
                >
                    Preview
                </button>
                <button
                    className={`tab ${activeTab === 'specs' ? 'active' : ''}`}
                    onClick={() => setActiveTab('specs')}
                >
                    Specifications
                </button>
            </div>

            {/* Content */}
            <div className="card">
                {activeTab === 'preview' && (
                    <>
                        {asset.category === 'model' && renderModelPreview()}
                        {asset.category === 'texture' && renderTexturePreview()}
                        {asset.category === 'animation' && renderAnimationPreview()}
                        {(asset.category === 'data' || asset.category === 'sound') && renderDataPreview()}
                    </>
                )}

                {activeTab === 'specs' && (
                    <div className="grid grid-2 gap-md">
                        <div className="input-group">
                            <label className="input-label">Name</label>
                            <p>{asset.name}</p>
                        </div>
                        <div className="input-group">
                            <label className="input-label">Category</label>
                            <p>{asset.category}</p>
                        </div>
                        <div className="input-group">
                            <label className="input-label">Type</label>
                            <p>{asset.type}</p>
                        </div>
                        <div className="input-group">
                            <label className="input-label">Priority</label>
                            <p>{asset.priority}</p>
                        </div>
                        <div className="input-group">
                            <label className="input-label">Estimated Hours</label>
                            <p>{asset.estimatedHours || 'TBD'}</p>
                        </div>
                        {asset.specifications && Object.entries(asset.specifications).map(([key, value]) => (
                            <div key={key} className="input-group">
                                <label className="input-label">{key}</label>
                                <p>{typeof value === 'object' ? JSON.stringify(value) : value}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AssetPreview;
