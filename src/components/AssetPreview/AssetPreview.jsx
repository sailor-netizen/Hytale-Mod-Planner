import React, { useState, useRef } from 'react';
import { Box, Image, Film, FileCode, ChevronLeft, ChevronRight, Download, Maximize2, ZoomIn, ZoomOut, Upload, Grid, Eye } from 'lucide-react';
import blockbench from '@services/blockbenchService';
import ModelViewer from './ModelViewer';
import TimelineControl from './TimelineControl';

const ASSET_ICONS = {
    model: Box,
    texture: Image,
    animation: Film,
    data: FileCode
};

// Background mode presets
const BG_MODES = {
    checker: 'repeating-conic-gradient(#333 0% 25%, #222 0% 50%) 50% / 16px 16px',
    dark: '#1a1a2e',
    light: '#e0e0e0'
};

function AssetPreview({ asset, onClose }) {
    const [zoom, setZoom] = useState(1);
    const [activeTab, setActiveTab] = useState('preview');

    // Texture preview state
    const [textureData, setTextureData] = useState(null);
    const [textureDimensions, setTextureDimensions] = useState({ w: 0, h: 0 });
    const [textureFileSize, setTextureFileSize] = useState(0);
    const [isTiled, setIsTiled] = useState(false);
    const [bgMode, setBgMode] = useState('checker');
    const fileInputRef = useRef(null);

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
        // Generate model structure based on asset type
        let model;
        if (asset.type === 'character' || asset.type === 'humanoid') {
            model = blockbench.generateHumanoid(asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_'));
        } else if (asset.type === 'block' || asset.type === 'item') {
            model = blockbench.generateBlock(asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_'), 16);
        } else {
            model = blockbench.generateModel({
                name: asset.name,
                identifier: asset.name.toLowerCase().replace(/[^a-z0-9]/g, '_')
            });
        }

        return (
            <div>
                {/* 3D Model Viewer */}
                <ModelViewer model={model} height={400} />

                {/* Model JSON Preview (collapsible) */}
                <details style={{ marginTop: 'var(--space-md)' }}>
                    <summary className="text-sm text-muted" style={{ cursor: 'pointer' }}>View JSON Data</summary>
                    <div style={{
                        background: 'var(--color-bg-tertiary)',
                        borderRadius: 'var(--radius-md)',
                        padding: 'var(--space-md)',
                        maxHeight: '200px',
                        overflow: 'auto',
                        fontFamily: 'monospace',
                        fontSize: 'var(--font-size-xs)',
                        marginTop: 'var(--space-sm)'
                    }}>
                        <pre style={{ margin: 0 }}>{JSON.stringify(model, null, 2)}</pre>
                    </div>
                </details>
            </div>
        );
    }

    function renderTexturePreview() {
        const defaultSize = parseInt(asset.specifications?.size) || 64;
        const displayW = textureData ? textureDimensions.w : defaultSize;
        const displayH = textureData ? textureDimensions.h : defaultSize;

        const handleFileUpload = (e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            setTextureFileSize(file.size);

            const reader = new FileReader();
            reader.onload = (event) => {
                const dataUrl = event.target.result;
                setTextureData(dataUrl);

                // Get actual dimensions
                const img = new window.Image();
                img.onload = () => {
                    setTextureDimensions({ w: img.naturalWidth, h: img.naturalHeight });
                };
                img.src = dataUrl;
            };
            reader.readAsDataURL(file);
        };

        const cycleBgMode = () => {
            const modes = Object.keys(BG_MODES);
            const currentIndex = modes.indexOf(bgMode);
            setBgMode(modes[(currentIndex + 1) % modes.length]);
        };

        const formatFileSize = (bytes) => {
            if (bytes < 1024) return `${bytes} B`;
            if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
            return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        };

        return (
            <div>
                {/* Hidden file input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                />

                {/* Preview Area */}
                <div style={{
                    background: BG_MODES[bgMode],
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-lg)',
                    marginBottom: 'var(--space-md)',
                    minHeight: '300px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden'
                }}>
                    {textureData ? (
                        isTiled ? (
                            // Tiled mode: Repeat pattern
                            <div style={{
                                width: '100%',
                                height: '300px',
                                backgroundImage: `url(${textureData})`,
                                backgroundRepeat: 'repeat',
                                backgroundSize: `${displayW * zoom}px ${displayH * zoom}px`,
                                imageRendering: 'pixelated'
                            }} />
                        ) : (
                            // Single image mode
                            <img
                                src={textureData}
                                alt="Texture preview"
                                style={{
                                    width: `${displayW * zoom}px`,
                                    height: `${displayH * zoom}px`,
                                    imageRendering: 'pixelated',
                                    maxWidth: '100%',
                                    maxHeight: '400px',
                                    objectFit: 'contain'
                                }}
                            />
                        )
                    ) : (
                        // Placeholder upload zone
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            style={{
                                width: `${Math.min(defaultSize * zoom, 256)}px`,
                                height: `${Math.min(defaultSize * zoom, 256)}px`,
                                border: '2px dashed var(--color-border-default)',
                                borderRadius: 'var(--radius-md)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                background: 'rgba(255,255,255,0.05)'
                            }}
                        >
                            <Upload size={32} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-sm)' }} />
                            <span className="text-sm text-muted">Click to upload texture</span>
                            <span className="text-xs text-muted" style={{ marginTop: 'var(--space-xs)' }}>{defaultSize}×{defaultSize} recommended</span>
                        </div>
                    )}
                </div>

                {/* Metadata Row */}
                {textureData && (
                    <div className="flex items-center justify-center gap-md mb-md">
                        <span className="badge">{displayW}×{displayH}</span>
                        <span className="badge">{formatFileSize(textureFileSize)}</span>
                    </div>
                )}

                {/* Controls */}
                <div className="flex items-center justify-center gap-md flex-wrap">
                    {/* Upload */}
                    <button className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={14} /> {textureData ? 'Replace' : 'Upload'}
                    </button>

                    {/* Zoom */}
                    <div className="flex items-center gap-xs">
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setZoom(Math.max(0.5, zoom - 0.5))}>
                            <ZoomOut size={16} />
                        </button>
                        <span className="text-sm" style={{ minWidth: '50px', textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setZoom(Math.min(8, zoom + 0.5))}>
                            <ZoomIn size={16} />
                        </button>
                    </div>

                    {/* Tile Toggle */}
                    <button
                        className={`btn btn-sm ${isTiled ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => setIsTiled(!isTiled)}
                        title="Toggle tiled view"
                    >
                        <Grid size={14} /> Tile
                    </button>

                    {/* Background Toggle */}
                    <button
                        className="btn btn-ghost btn-sm"
                        onClick={cycleBgMode}
                        title="Cycle background"
                    >
                        <Eye size={14} /> BG: {bgMode}
                    </button>
                </div>
            </div>
        );
    }

    function renderAnimationPreview() {
        // Animation metadata
        const animName = asset.name || 'Untitled Animation';
        const animDuration = asset.specifications?.duration || 2.0;

        return (
            <div>
                {/* Animation Info Header */}
                <div className="card mb-md" style={{ padding: 'var(--space-md)' }}>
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
                            <Film size={24} style={{ color: 'white' }} />
                        </div>
                        <div>
                            <h4 style={{ marginBottom: 'var(--space-xs)' }}>{animName}</h4>
                            <div className="flex gap-sm">
                                <span className="badge">Duration: {animDuration}s</span>
                                <span className="badge">Loop: Yes</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Timeline Control */}
                <TimelineControl duration={animDuration} />

                {/* Bone Tracks Placeholder */}
                <div className="card mt-md" style={{ padding: 'var(--space-md)' }}>
                    <h5 style={{ marginBottom: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>Bone Tracks (Coming Soon)</h5>
                    <div className="text-sm text-muted">
                        <p>Individual bone keyframe editing will be available in a future update.</p>
                        <ul style={{ marginTop: 'var(--space-sm)', paddingLeft: 'var(--space-lg)' }}>
                            <li>root</li>
                            <li>body</li>
                            <li>head</li>
                            <li>leftArm / rightArm</li>
                            <li>leftLeg / rightLeg</li>
                        </ul>
                    </div>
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
