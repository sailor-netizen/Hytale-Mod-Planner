import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, AlertTriangle, CheckCircle, RefreshCw, Globe, ExternalLink } from 'lucide-react';
import analyticsService from '@services/analyticsService';
import { DraggableData, ContextDropZone } from '../DraggableData/DraggableData';

export default function AnalyticsPanel({ project, updateProject }) {
    const [activeTab, setActiveTab] = useState('project'); // 'project' or 'trends'
    const [analysis, setAnalysis] = useState(null);
    const [trends, setTrends] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (activeTab === 'trends' && !trends) {
            loadTrends();
        }
    }, [activeTab]);

    const runAnalysis = async () => {
        setLoading(true);
        try {
            const result = await analyticsService.analyzeProject(project);
            setAnalysis(result);
        } finally {
            setLoading(false);
        }
    };

    const loadTrends = async () => {
        setLoading(true);
        try {
            const data = await analyticsService.getGlobalTrends();
            setTrends(data);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="analytics-panel h-full flex flex-col gap-lg">
            {/* Tabs */}
            <div className="flex gap-md border-b border-border-default pb-sm">
                <button
                    className={`btn ${activeTab === 'project' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveTab('project')}
                >
                    <BarChart2 size={18} /> Project Report
                </button>
                <button
                    className={`btn ${activeTab === 'trends' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveTab('trends')}
                >
                    <TrendingUp size={18} /> Global Trends
                </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-sm">
                {activeTab === 'project' ? (
                    <ProjectReportView
                        project={project}
                        analysis={analysis}
                        loading={loading}
                        onAnalyze={runAnalysis}
                    />
                ) : (
                    <GlobalTrendsView
                        trends={trends}
                        loading={loading}
                    />
                )}
            </div>
        </div>
    );
}

function ProjectReportView({ project, analysis, loading, onAnalyze }) {
    if (!analysis) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-xl">
                <div className="p-xl bg-bg-tertiary rounded-full mb-md">
                    <BarChart2 size={48} className="text-accent-primary" />
                </div>
                <h3 className="text-xl font-bold mb-sm">Project Analysis</h3>
                <p className="text-muted mb-lg max-w-md">
                    Get an AI-powered review of "{project.name}". We'll analyze uniqueness, identify gaps per Hytale specs, and suggest improvements.
                </p>
                <button
                    className="btn btn-primary btn-lg"
                    onClick={onAnalyze}
                    disabled={loading}
                >
                    {loading ? <RefreshCw className="animate-spin" /> : <SparklesIcon />}
                    {loading ? 'Analyzing...' : 'Generate Report'}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-lg animate-in fade-in slide-in-from-bottom-4">
            {/* Score Card */}
            <div className="card p-lg flex items-center justify-between bg-gradient-to-r from-bg-secondary to-bg-tertiary">
                <div>
                    <h2 className="text-2xl font-bold mb-xs">Uniqueness Score</h2>
                    <p className="text-muted">{analysis.verdict}</p>
                </div>
                <div className="text-5xl font-black text-accent-primary">
                    {analysis.uniquenessScore}<span className="text-2xl text-muted-foreground">%</span>
                </div>
            </div>

            {/* SWOT Grid */}
            <div className="grid grid-cols-2 gap-md">
                <SwotCard title="Strengths" items={analysis.swot.strengths} icon={CheckCircle} color="text-accent-success" />
                <SwotCard title="Weaknesses" items={analysis.swot.weaknesses} icon={AlertTriangle} color="text-accent-warning" />
                <SwotCard title="Opportunities" items={analysis.swot.opportunities} icon={TrendingUp} color="text-blue-400" />
                <SwotCard title="Threats" items={analysis.swot.threats} icon={AlertTriangle} color="text-red-400" />
            </div>

            {/* Suggestions */}
            <div>
                <h3 className="font-bold mb-sm">AI Suggestions</h3>
                <div className="space-y-sm">
                    {analysis.suggestions.map((sug, i) => (
                        <ContextDropZone key={i} className="card p-md border-l-4 border-accent-primary">
                            <DraggableData type="suggestion" data={sug}>
                                <p>{sug}</p>
                            </DraggableData>
                        </ContextDropZone>
                    ))}
                </div>
            </div>
        </div>
    );
}

function GlobalTrendsView({ trends, loading }) {
    if (loading || !trends) {
        return <div className="flex justify-center p-xl"><RefreshCw className="animate-spin" /></div>;
    }

    return (
        <div className="space-y-xl">
            {/* Reddit Trends */}
            <section>
                <h3 className="text-lg font-bold mb-md flex items-center gap-sm">
                    <Globe size={18} /> Community Highlights (Reddit)
                </h3>
                <div className="grid grid-cols-1 gap-md">
                    {trends.reddit.map(sub => (
                        <div key={sub.source} className="space-y-sm">
                            <h4 className="text-sm font-bold text-muted uppercase tracking-wider">{sub.source}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                                {sub.items.map((item, i) => (
                                    <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
                                        className="card p-sm hover:border-accent-primary transition-colors flex gap-sm group">
                                        {item.thumbnail && item.thumbnail.startsWith('http') && (
                                            <img src={item.thumbnail} alt="" className="w-16 h-16 object-cover rounded" />
                                        )}
                                        <div>
                                            <p className="font-medium line-clamp-2 group-hover:text-accent-primary">{item.title}</p>
                                            <p className="text-xs text-muted mt-xs">Score: {item.score}</p>
                                        </div>
                                        <ExternalLink size={14} className="ml-auto opacity-0 group-hover:opacity-100" />
                                    </a>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Modrinth Trends */}
            <section>
                <h3 className="text-lg font-bold mb-md flex items-center gap-sm">
                    <BoxIcon /> Trending Mods (Modrinth)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
                    {trends.modrinth.map((mod, i) => (
                        <DraggableData key={i} type="reference-mod" data={mod}>
                            <div className="card p-md h-full hover:bg-bg-tertiary">
                                <div className="flex items-center gap-sm mb-sm">
                                    {mod.icon && <img src={mod.icon} alt="" className="w-8 h-8 rounded" />}
                                    <span className="font-bold truncate">{mod.title}</span>
                                </div>
                                <p className="text-sm text-muted line-clamp-3">{mod.description}</p>
                                <div className="mt-sm pt-sm border-t border-border-input flex justify-between text-xs text-muted">
                                    <span>⬇ {mod.downloads}</span>
                                    <a href={mod.url} target="_blank" rel="noreferrer" className="hover:text-accent-primary">View Page</a>
                                </div>
                            </div>
                        </DraggableData>
                    ))}
                </div>
            </section>
        </div>
    );
}

function SwotCard({ title, items, icon: Icon, color }) {
    return (
        <div className="card p-md">
            <h4 className={`flex items-center gap-sm font-bold mb-sm ${color}`}>
                <Icon size={16} /> {title}
            </h4>
            <ul className="list-disc list-inside space-y-xs text-sm text-text-secondary">
                {items?.map((item, i) => <li key={i}>{item}</li>) || <li className="text-muted">No data</li>}
            </ul>
        </div>
    );
}

const SparklesIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" /></svg>
);

const BoxIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>
);
