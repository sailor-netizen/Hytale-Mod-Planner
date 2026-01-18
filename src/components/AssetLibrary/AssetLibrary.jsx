import React, { useState, useEffect } from 'react';
import {
    Package, Search, Filter, Plus, Trash2, Tag, RefreshCw,
    Download, Grid, List, Box, User, Sword, Shield, Home
} from 'lucide-react';
import assetLibraryService from '@services/assetLibraryService';
import { DraggableData } from '../DraggableData/DraggableData';

/**
 * AssetLibrary - Global asset storage across all projects
 * Features dual tagging (general + specialized) and fine-tune filtering
 */
export default function AssetLibrary({ project, updateProject }) {
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [themeFilter, setThemeFilter] = useState('all');
    const [stats, setStats] = useState({ total: 0, byCategory: {}, byTheme: {} });
    const [viewMode, setViewMode] = useState('grid');

    const GENERAL_CATS = assetLibraryService.constructor.GENERAL_CATEGORIES;
    const THEMES = assetLibraryService.constructor.SPECIALIZED_THEMES;

    useEffect(() => {
        loadAssets();
    }, [searchTerm, categoryFilter, themeFilter]);

    const loadAssets = async () => {
        setLoading(true);
        try {
            const [data, statsData] = await Promise.all([
                assetLibraryService.getAssets({
                    search: searchTerm,
                    generalCategory: categoryFilter,
                    theme: themeFilter
                }),
                assetLibraryService.getStats()
            ]);
            setAssets(data);
            setStats(statsData);
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async (assetId) => {
        const imported = await assetLibraryService.importToProject(assetId);
        if (imported && project) {
            updateProject({ assets: [...(project.assets || []), imported] });
        }
    };

    const handleDelete = async (assetId) => {
        if (window.confirm('Remove this asset from the library?')) {
            await assetLibraryService.removeAsset(assetId);
            loadAssets();
        }
    };

    const getCategoryIcon = (cat) => {
        switch (cat) {
            case 'weapons': return '⚔️';
            case 'armor': return '🛡️';
            case 'npcs': return '👤';
            case 'mobs': return '🐉';
            case 'blocks': return '🧱';
            case 'buildings': return '🏛️';
            case 'furniture': return '🪑';
            default: return '📦';
        }
    };

    return (
        <div className="asset-library" style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 'var(--space-xl)', minHeight: 'calc(100vh - 200px)' }}>

            {/* Left Sidebar - Filters */}
            <aside className="space-y-lg">
                {/* Stats Card */}
                <div className="card p-md">
                    <h4 className="font-bold mb-sm flex items-center gap-sm">
                        <Package size={18} className="text-accent-primary" /> Library Stats
                    </h4>
                    <p className="text-3xl font-black text-accent-primary">{stats.total}</p>
                    <p className="text-sm text-muted">Total Assets</p>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                        type="text"
                        placeholder="Search assets..."
                        className="input pl-xl w-full"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* General Category Filter */}
                <div className="card p-md">
                    <h5 className="text-xs font-bold text-muted uppercase tracking-wider mb-sm">Category</h5>
                    <div className="space-y-xs">
                        <button
                            className={`btn btn-sm w-full justify-start ${categoryFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setCategoryFilter('all')}
                        >
                            📋 All Categories
                        </button>
                        {GENERAL_CATS.map(cat => (
                            <button
                                key={cat.id}
                                className={`btn btn-sm w-full justify-start ${categoryFilter === cat.id ? 'btn-primary' : 'btn-ghost'}`}
                                onClick={() => setCategoryFilter(cat.id)}
                            >
                                {cat.icon} {cat.label.split(' ')[1]}
                                <span className="ml-auto text-xs text-muted">
                                    {stats.byCategory[cat.id] || 0}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Theme Filter */}
                <div className="card p-md">
                    <h5 className="text-xs font-bold text-muted uppercase tracking-wider mb-sm">Theme / Style</h5>
                    <div className="space-y-xs max-h-48 overflow-y-auto">
                        <button
                            className={`btn btn-sm w-full justify-start ${themeFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setThemeFilter('all')}
                        >
                            🎨 All Themes
                        </button>
                        {THEMES.map(theme => (
                            <button
                                key={theme.id}
                                className={`btn btn-sm w-full justify-start ${themeFilter === theme.id ? 'btn-primary' : 'btn-ghost'}`}
                                onClick={() => setThemeFilter(theme.id)}
                            >
                                {theme.icon} {theme.label.split(' ')[1]}
                                <span className="ml-auto text-xs text-muted">
                                    {stats.byTheme[theme.id] || 0}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </aside>

            {/* Main Content - Asset Grid */}
            <main>
                {/* Header */}
                <div className="flex items-center justify-between mb-lg">
                    <div>
                        <h2 className="text-xl font-bold">Asset Library</h2>
                        <p className="text-sm text-muted">
                            {assets.length} asset{assets.length !== 1 ? 's' : ''} found
                            {categoryFilter !== 'all' && ` in ${categoryFilter}`}
                            {themeFilter !== 'all' && ` • ${themeFilter} theme`}
                        </p>
                    </div>
                    <div className="flex gap-sm">
                        <button
                            className={`btn btn-icon ${viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setViewMode('grid')}
                        >
                            <Grid size={18} />
                        </button>
                        <button
                            className={`btn btn-icon ${viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setViewMode('list')}
                        >
                            <List size={18} />
                        </button>
                        <button className="btn btn-ghost btn-icon" onClick={loadAssets}>
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Asset Grid/List */}
                {loading ? (
                    <div className="flex justify-center py-xl"><RefreshCw className="animate-spin" /></div>
                ) : assets.length === 0 ? (
                    <div className="card p-xl text-center">
                        <Package size={48} className="mx-auto text-muted mb-md" />
                        <h3 className="font-bold mb-sm">No Assets Yet</h3>
                        <p className="text-muted text-sm mb-md">
                            Assets you create in projects will appear here.<br />
                            Use the "Save to Library" option when editing assets.
                        </p>
                    </div>
                ) : viewMode === 'grid' ? (
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-md">
                        {assets.map(asset => (
                            <DraggableData key={asset.id} type="library-asset" data={asset}>
                                <div className="card p-md hover:border-accent-primary transition-all cursor-grab group">
                                    {/* Icon/Preview */}
                                    <div className="w-full h-24 bg-bg-tertiary rounded-md mb-sm flex items-center justify-center text-3xl">
                                        {asset.imageUrl ? (
                                            <img src={asset.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }} />
                                        ) : (
                                            getCategoryIcon(asset.generalCategory)
                                        )}
                                    </div>

                                    {/* Info */}
                                    <h4 className="font-bold text-sm truncate">{asset.name}</h4>
                                    <p className="text-xs text-muted line-clamp-2 mb-sm">{asset.description || 'No description'}</p>

                                    {/* Tags */}
                                    <div className="flex flex-wrap gap-xxs mb-sm">
                                        {asset.themes?.slice(0, 2).map(t => (
                                            <span key={t} className="badge badge-sm">{t}</span>
                                        ))}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-xs opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            className="btn btn-primary btn-sm flex-1"
                                            onClick={() => handleImport(asset.id)}
                                        >
                                            <Plus size={14} /> Use
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-sm btn-icon"
                                            onClick={() => handleDelete(asset.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-sm">
                        {assets.map(asset => (
                            <DraggableData key={asset.id} type="library-asset" data={asset}>
                                <div className="card p-md flex items-center gap-md hover:border-accent-primary cursor-grab group">
                                    <div className="w-12 h-12 bg-bg-tertiary rounded flex items-center justify-center text-xl flex-shrink-0">
                                        {getCategoryIcon(asset.generalCategory)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold truncate">{asset.name}</h4>
                                        <p className="text-xs text-muted truncate">{asset.description || 'No description'}</p>
                                        <div className="flex gap-xs mt-xs">
                                            <span className="badge badge-sm">{asset.generalCategory}</span>
                                            {asset.themes?.slice(0, 2).map(t => (
                                                <span key={t} className="badge badge-sm badge-secondary">{t}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex gap-xs opacity-0 group-hover:opacity-100">
                                        <button className="btn btn-primary btn-sm" onClick={() => handleImport(asset.id)}>
                                            <Plus size={14} /> Use
                                        </button>
                                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(asset.id)}>
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
