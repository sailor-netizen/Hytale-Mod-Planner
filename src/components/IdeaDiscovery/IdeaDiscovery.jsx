import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, RefreshCw, Plus, ExternalLink, Download } from 'lucide-react';
import modrinth from '@services/modrinth';
import curseforge from '@services/curseforge';
import steam from '@services/steam';
import thunderstore from '@services/thunderstore';

const PLATFORMS = [
    { id: 'modrinth', name: 'Modrinth', description: 'Free API' },
    { id: 'curseforge', name: 'CurseForge', description: 'Needs API Key' },
    { id: 'steam', name: 'Steam Workshop', description: 'Needs API Key' },
    { id: 'thunderstore', name: 'Thunderstore', description: 'Free API' }
];

const CATEGORIES = [
    { id: 'mods', name: 'Mods' },
    { id: 'modpacks', name: 'Modpacks' },
    { id: 'resourcePacks', name: 'Resource Packs' }
];

function IdeaDiscovery({ project, updateProject, onNext }) {
    const [platform, setPlatform] = useState('modrinth');
    const [category, setCategory] = useState('mods');
    const [searchQuery, setSearchQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => { loadTrending(); }, [platform, category]);

    async function loadTrending() {
        setLoading(true);
        setError(null);
        try {
            let data = [];
            if (platform === 'modrinth') {
                const type = category === 'modpacks' ? 'modpack' : category === 'resourcePacks' ? 'resourcepack' : 'mod';
                const response = await modrinth.getTrendingMods(20, type);
                data = response.hits.map(modrinth.normalizeMod);
            } else if (platform === 'curseforge') {
                const isConfigured = await curseforge.isConfigured();
                if (!isConfigured) { setError('CurseForge API key not configured. Add it in Settings.'); setResults([]); setLoading(false); return; }
                const response = await curseforge.getTrendingMods();
                data = (response?.data || []).map(curseforge.normalizeMod);
            } else if (platform === 'steam') {
                const isConfigured = await steam.isConfigured();
                if (!isConfigured) { setError('Steam API key not configured. Add it in Settings.'); setResults([]); setLoading(false); return; }
                data = await steam.getTrendingMods();
            } else if (platform === 'thunderstore') {
                data = await thunderstore.getTrendingMods('valheim', 20);
            }
            setResults(data || []);
        } catch (err) { setError(err.message); setResults([]); }
        setLoading(false);
    }

    async function handleSearch() {
        if (!searchQuery.trim()) { loadTrending(); return; }
        setLoading(true);
        setError(null);
        try {
            let data = [];
            if (platform === 'modrinth') {
                const response = await modrinth.searchMods({ query: searchQuery, limit: 20 });
                data = response.hits.map(modrinth.normalizeMod);
            } else if (platform === 'curseforge') {
                const response = await curseforge.searchMods({ searchFilter: searchQuery });
                data = (response?.data || []).map(curseforge.normalizeMod);
            } else if (platform === 'steam') {
                const isConfigured = await steam.isConfigured();
                if (!isConfigured) { setError('Steam API key not configured.'); setResults([]); setLoading(false); return; }
                const response = await steam.searchWorkshop(294100, searchQuery);
                data = (response?.response?.publishedfiledetails || []).map(steam.normalizeMod);
            } else if (platform === 'thunderstore') {
                data = await thunderstore.searchMods(searchQuery, 'valheim', 20);
            }
            setResults(data || []);
        } catch (err) { setError(err.message); }
        setLoading(false);
    }

    function addToIdeas(mod) {
        if (!project.selectedIdeas.find(i => i.id === mod.id)) {
            updateProject({ selectedIdeas: [...project.selectedIdeas, mod] });
        }
    }

    function removeFromIdeas(modId) {
        updateProject({ selectedIdeas: project.selectedIdeas.filter(i => i.id !== modId) });
    }

    function isSelected(modId) { return project.selectedIdeas.some(i => i.id === modId); }
    function formatDownloads(num) { return num >= 1e6 ? `${(num / 1e6).toFixed(1)}M` : num >= 1e3 ? `${(num / 1e3).toFixed(1)}K` : num.toString(); }

    return (
        <div className="animate-slide-up">
            <div className="tabs mb-lg">
                {PLATFORMS.map(p => (
                    <button key={p.id} className={`tab ${platform === p.id ? 'active' : ''}`} onClick={() => !p.disabled && setPlatform(p.id)} disabled={p.disabled} title={p.description}>
                        {p.name}{p.disabled && <span className="badge" style={{ marginLeft: '0.5rem' }}>Soon</span>}
                    </button>
                ))}
            </div>

            <div className="flex gap-md mb-lg">
                <div className="input-group" style={{ flex: 1 }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                        <input type="text" className="input" placeholder="Search for mod inspiration..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSearch()} style={{ paddingLeft: '40px' }} />
                    </div>
                </div>
                <select className="input select" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '160px' }}>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button className="btn btn-secondary" onClick={handleSearch}><Search size={18} />Search</button>
                <button className="btn btn-ghost" onClick={loadTrending} title="Refresh"><RefreshCw size={18} className={loading ? 'animate-spin' : ''} /></button>
            </div>

            {project.selectedIdeas.length > 0 && (
                <div className="card mb-lg" style={{ background: 'rgba(99, 102, 241, 0.1)', borderColor: 'var(--color-accent-primary)' }}>
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-sm" style={{ color: 'var(--color-accent-primary)' }}>{project.selectedIdeas.length} idea{project.selectedIdeas.length !== 1 ? 's' : ''} selected</span>
                            <div className="flex gap-sm" style={{ marginTop: 'var(--space-xs)' }}>
                                {project.selectedIdeas.slice(0, 3).map(idea => <span key={idea.id} className="badge">{idea.name}</span>)}
                                {project.selectedIdeas.length > 3 && <span className="badge">+{project.selectedIdeas.length - 3} more</span>}
                            </div>
                        </div>
                        <button className="btn btn-primary" onClick={onNext}>Continue with Selected</button>
                    </div>
                </div>
            )}

            {error && <div className="card mb-lg" style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'var(--color-accent-danger)' }}><p style={{ color: 'var(--color-accent-danger)' }}>{error}</p></div>}

            {loading ? (
                <div className="grid grid-3">{[...Array(6)].map((_, i) => <div key={i} className="card"><div className="skeleton" style={{ height: '60px', width: '60px', borderRadius: 'var(--radius-md)' }} /><div className="skeleton" style={{ height: '20px', width: '70%', marginTop: 'var(--space-md)' }} /><div className="skeleton" style={{ height: '40px', width: '100%', marginTop: 'var(--space-sm)' }} /></div>)}</div>
            ) : (
                <div className="grid grid-3">
                    {results.map(mod => (
                        <div key={mod.id} className="card" style={{ borderColor: isSelected(mod.id) ? 'var(--color-accent-primary)' : undefined }}>
                            <div className="flex gap-md">
                                {mod.iconUrl ? <img src={mod.iconUrl} alt={mod.name} style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-md)', objectFit: 'cover' }} /> : <div style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-md)', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--font-size-xl)', fontWeight: 'bold' }}>{mod.name[0]}</div>}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <h4 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-xs)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mod.name}</h4>
                                    <p className="text-sm text-muted">{mod.author}</p>
                                </div>
                            </div>
                            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-md)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{mod.description}</p>
                            <div className="flex gap-sm" style={{ marginTop: 'var(--space-md)', flexWrap: 'wrap' }}>{mod.categories.slice(0, 3).map(cat => <span key={cat} className="badge">{cat}</span>)}</div>
                            <div className="flex items-center justify-between" style={{ marginTop: 'var(--space-md)' }}>
                                <div className="flex items-center gap-sm text-sm text-muted"><Download size={14} />{formatDownloads(mod.downloads)}</div>
                                <div className="flex gap-sm">
                                    {mod.url && <a href={mod.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" title="View on website"><ExternalLink size={16} /></a>}
                                    {isSelected(mod.id) ? <button className="btn btn-secondary" onClick={() => removeFromIdeas(mod.id)}>Remove</button> : <button className="btn btn-primary" onClick={() => addToIdeas(mod)}><Plus size={16} />Add</button>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!loading && results.length === 0 && !error && (
                <div className="text-center" style={{ padding: 'var(--space-2xl)' }}><TrendingUp size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)' }} /><p className="text-muted">No results found. Try a different search or platform.</p></div>
            )}
        </div>
    );
}

export default IdeaDiscovery;
