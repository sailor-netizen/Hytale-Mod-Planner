import React, { useState, useEffect } from 'react';
import {
    BarChart2, TrendingUp, Globe, Package, Terminal, Box, User,
    RefreshCw, ExternalLink, Copy, Plus, Search, Sparkles, Zap,
    Youtube, Gamepad2, Twitter, Hash, Star, AlertTriangle, CheckCircle
} from 'lucide-react';
import analyticsService from '@services/analyticsService';
import templateService from '@services/templateService';
import { DraggableData } from '../DraggableData/DraggableData';
import { useChatContext } from '@context/ChatContext';

/**
 * InsightsHub - Combined Analytics, Trends & Templates Dashboard
 * Replaces separate AnalyticsPanel and TemplateGallery
 */
export default function InsightsHub({ project, updateProject }) {
    const [loading, setLoading] = useState(false);
    const [analysis, setAnalysis] = useState(null);
    const [trends, setTrends] = useState(null);
    const [mashups, setMashups] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [modCategory, setModCategory] = useState('gameplay');
    const [modPlatform, setModPlatform] = useState('modrinth');
    const [modrinthMods, setModrinthMods] = useState([]);
    const { addContextItem } = useChatContext();

    const assets = templateService.getAssetTemplates().filter(t =>
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    const prompts = templateService.getPromptTemplates();

    useEffect(() => {
        loadTrends();
    }, []);

    const loadTrends = async () => {
        setLoading(true);
        try {
            const data = await analyticsService.getGlobalTrends();
            setTrends(data);
            setModrinthMods(data.modrinth || []);

            // Generate mashups from trends
            const combos = await analyticsService.generateTrendMashups(data);
            setMashups(combos);
        } finally {
            setLoading(false);
        }
    };

    const loadModsByFilter = async (platform, category) => {
        setLoading(true);
        try {
            const mods = await analyticsService.fetchTrendingMods(platform, category);
            setModrinthMods(mods);
        } finally {
            setLoading(false);
        }
    };

    const runAnalysis = async () => {
        setLoading(true);
        try {
            const result = await analyticsService.analyzeProject(project);
            setAnalysis(result);
        } finally {
            setLoading(false);
        }
    };

    const handleAddAsset = (asset) => {
        const newAsset = {
            ...asset,
            id: `asset-${Date.now()}`,
            name: `${asset.name} (Copy)`
        };
        updateProject({ assets: [...project.assets, newAsset] });
    };

    const handleUsePrompt = (prompt) => {
        addContextItem({
            id: `prompt-${Date.now()}`,
            type: 'system-prompt',
            data: prompt
        });
    };

    const createProjectFromMashup = (mashup) => {
        updateProject({
            name: mashup.title,
            customIdea: { title: mashup.title, description: mashup.description }
        });
    };

    return (
        <div className="insights-hub" style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--space-xl)', minHeight: 'calc(100vh - 200px)' }}>

            {/* Main Content Area */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>

                {/* Section 1: Project Analysis */}
                <section className="card p-lg">
                    <div className="flex items-center justify-between mb-md">
                        <h3 className="flex items-center gap-sm text-lg font-bold">
                            <BarChart2 size={20} className="text-accent-primary" /> Project Analysis
                        </h3>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={runAnalysis}
                            disabled={loading || !project.name}
                        >
                            {loading ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                            {analysis ? 'Re-Analyze' : 'Analyze Project'}
                        </button>
                    </div>

                    {analysis ? (
                        <div className="grid grid-cols-2 gap-md">
                            <div className="bg-bg-tertiary rounded-lg p-md text-center">
                                <p className="text-5xl font-black text-accent-primary">{analysis.uniquenessScore}%</p>
                                <p className="text-sm text-muted mt-xs">Uniqueness Score</p>
                            </div>
                            <div className="bg-bg-tertiary rounded-lg p-md">
                                <p className="font-medium mb-xs">Verdict</p>
                                <p className="text-sm text-muted">{analysis.verdict}</p>
                            </div>
                            <div className="col-span-2">
                                <div className="grid grid-cols-4 gap-sm text-xs">
                                    <SwotMini title="Strengths" items={analysis.swot?.strengths} icon={CheckCircle} color="text-green-400" />
                                    <SwotMini title="Weaknesses" items={analysis.swot?.weaknesses} icon={AlertTriangle} color="text-yellow-400" />
                                    <SwotMini title="Opportunities" items={analysis.swot?.opportunities} icon={TrendingUp} color="text-blue-400" />
                                    <SwotMini title="Threats" items={analysis.swot?.threats} icon={AlertTriangle} color="text-red-400" />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted text-center py-lg">Click "Analyze Project" to get AI feedback on "{project.name || 'your project'}"</p>
                    )}
                </section>

                {/* Section 2: AI Trend Mashups (moved above trends) */}
                <section className="card p-lg">
                    <h3 className="flex items-center gap-sm text-lg font-bold mb-md">
                        <Zap size={20} className="text-accent-warning" /> AI Suggested Mod Ideas
                    </h3>
                    <p className="text-sm text-muted mb-md">Based on current trends, here are unique mod concepts:</p>

                    {mashups.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                            {mashups.map((m, i) => (
                                <div key={i} className="card p-md border-l-4 border-accent-primary hover:bg-bg-tertiary">
                                    <h4 className="font-bold mb-xs">{m.title}</h4>
                                    <p className="text-sm text-muted mb-sm">{m.description}</p>
                                    <p className="text-xs text-accent-secondary mb-md">{m.inspiration}</p>
                                    <button
                                        className="btn btn-outline btn-sm w-full"
                                        onClick={() => createProjectFromMashup(m)}
                                    >
                                        <Plus size={14} /> Create Project
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted text-center py-md">Loading trend-based suggestions...</p>
                    )}
                </section>

                {/* Section 3: Trending Mods */}
                <section className="card p-lg">
                    <div className="flex items-center justify-between mb-md flex-wrap gap-sm">
                        <h3 className="flex items-center gap-sm text-lg font-bold">
                            <Globe size={20} className="text-accent-primary" /> Trending Mods
                        </h3>
                        <div className="flex gap-sm flex-wrap">
                            {/* Platform Filter */}
                            <select
                                className="input py-xs px-sm text-sm"
                                value={modPlatform}
                                onChange={(e) => {
                                    setModPlatform(e.target.value);
                                    loadModsByFilter(e.target.value, modCategory);
                                }}
                                style={{ width: 'auto' }}
                            >
                                <option value="modrinth">📦 Modrinth</option>
                                <option value="curseforge">🔥 CurseForge</option>
                            </select>
                            {/* Category Filter */}
                            <select
                                className="input py-xs px-sm text-sm"
                                value={modCategory}
                                onChange={(e) => {
                                    setModCategory(e.target.value);
                                    loadModsByFilter(modPlatform, e.target.value);
                                }}
                                style={{ width: 'auto' }}
                            >
                                <option value="gameplay">🎮 Gameplay</option>
                                <option value="adventure">⚔️ Adventure</option>
                                <option value="technology">⚙️ Technology</option>
                                <option value="magic">✨ Magic</option>
                                <option value="worldgen">🌍 World Gen</option>
                                <option value="mobs">🐉 Mobs</option>
                                <option value="building">🏗️ Building</option>
                                <option value="storage">📦 Storage</option>
                                <option value="food">🍎 Food</option>
                                <option value="armor">🛡️ Armor/Tools</option>
                                <option value="all">📋 All</option>
                            </select>
                            <button className="btn btn-ghost btn-sm" onClick={() => loadModsByFilter(modPlatform, modCategory)} disabled={loading}>
                                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>
                    </div>

                    {loading && !modrinthMods.length ? (
                        <div className="flex justify-center py-xl"><RefreshCw className="animate-spin" /></div>
                    ) : (
                        <div className="space-y-lg">
                            {/* Reddit Trends - Compact */}
                            {trends?.reddit?.map(sub => (
                                <div key={sub.source}>
                                    <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-sm">{sub.source}</h4>
                                    <div className="grid grid-cols-4 lg:grid-cols-5 gap-xs">
                                        {sub.items.slice(0, 5).map((item, i) => (
                                            <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
                                                className="card p-xs hover:border-accent-primary transition-colors group">
                                                {item.thumbnail && item.thumbnail.startsWith('http') && (
                                                    <div style={{ width: '100%', height: '40px', overflow: 'hidden', borderRadius: '4px', marginBottom: '4px' }}>
                                                        <img src={item.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    </div>
                                                )}
                                                <p className="font-medium text-xs line-clamp-2 group-hover:text-accent-primary">{item.title}</p>
                                                <p className="text-xxs text-muted mt-xxs"><Star size={8} /> {item.score}</p>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            {/* Mod Cards - Fixed Size Images */}
                            <div>
                                <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-sm">
                                    🔥 {modPlatform === 'curseforge' ? 'CurseForge' : 'Modrinth'} - {modCategory}
                                </h4>
                                <div className="grid grid-cols-3 lg:grid-cols-4 gap-sm">
                                    {modrinthMods.slice(0, 12).map((mod, i) => (
                                        <DraggableData key={i} type="reference-mod" data={mod}>
                                            <div className="card p-sm h-full hover:bg-bg-tertiary cursor-grab">
                                                <div className="flex items-center gap-xs mb-xs">
                                                    {mod.icon && (
                                                        <div style={{ width: '24px', height: '24px', flexShrink: 0, overflow: 'hidden', borderRadius: '4px' }}>
                                                            <img src={mod.icon} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        </div>
                                                    )}
                                                    <span className="font-medium text-xs truncate">{mod.title}</span>
                                                </div>
                                                <p className="text-xxs text-muted line-clamp-2">{mod.description}</p>
                                                <p className="text-xxs text-accent-secondary mt-xs">⬇ {(mod.downloads / 1000000).toFixed(1)}M</p>
                                            </div>
                                        </DraggableData>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Right Sidebar: Templates */}
            <aside style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
                {/* Search */}
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search templates..."
                        className="input pl-xl w-full"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Asset Templates */}
                <section className="card p-md flex-1 overflow-hidden flex flex-col">
                    <h4 className="flex items-center gap-sm font-bold mb-md">
                        <Package size={18} className="text-accent-primary" /> Asset Library
                    </h4>
                    <div className="space-y-sm overflow-y-auto flex-1 pr-sm">
                        {assets.map(asset => (
                            <DraggableData key={asset.id} type="template-asset" data={asset}>
                                <div className="flex items-center gap-sm p-sm bg-bg-tertiary rounded-md hover:bg-bg-secondary cursor-grab group">
                                    <div className="w-10 h-10 bg-bg-secondary rounded flex items-center justify-center text-muted group-hover:text-accent-primary">
                                        {asset.type === 'entity' ? <User size={20} /> : <Box size={20} />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm truncate">{asset.name}</p>
                                        <p className="text-xs text-muted">{asset.tags.join(', ')}</p>
                                    </div>
                                    <button
                                        className="btn btn-icon btn-ghost btn-sm opacity-0 group-hover:opacity-100"
                                        onClick={(e) => { e.stopPropagation(); handleAddAsset(asset); }}
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                </section>

                {/* AI Prompts */}
                <section className="card p-md">
                    <h4 className="flex items-center gap-sm font-bold mb-md">
                        <Terminal size={18} className="text-accent-primary" /> AI System Prompts
                    </h4>
                    <div className="space-y-sm">
                        {prompts.map(prompt => (
                            <DraggableData key={prompt.id} type="template-prompt" data={prompt}>
                                <div className="p-sm bg-bg-tertiary rounded-md hover:bg-bg-secondary cursor-grab group">
                                    <div className="flex items-center justify-between mb-xs">
                                        <p className="font-medium text-sm">{prompt.name}</p>
                                        <button
                                            className="btn btn-icon btn-ghost btn-xs opacity-0 group-hover:opacity-100"
                                            onClick={(e) => { e.stopPropagation(); handleUsePrompt(prompt); }}
                                            title="Add to Chat"
                                        >
                                            <Copy size={14} />
                                        </button>
                                    </div>
                                    <p className="text-xs text-muted line-clamp-2">{prompt.description}</p>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                </section>
            </aside>
        </div>
    );
}

function SwotMini({ title, items, icon: Icon, color }) {
    return (
        <div className="bg-bg-tertiary rounded p-sm">
            <p className={`flex items-center gap-xs font-bold text-xs mb-xs ${color}`}>
                <Icon size={12} /> {title}
            </p>
            <ul className="text-muted space-y-xxs">
                {items?.slice(0, 2).map((item, i) => <li key={i}>• {item}</li>) || <li>—</li>}
            </ul>
        </div>
    );
}
