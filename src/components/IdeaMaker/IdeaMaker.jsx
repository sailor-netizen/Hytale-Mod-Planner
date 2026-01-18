import React, { useState } from 'react';
import { Sparkles, Wand2, Edit3, Combine, Loader2, ArrowRight } from 'lucide-react';
import llm from '@services/llmService';
import modrinth from '@services/modrinth';

function IdeaMaker({ project, updateProject, onNext }) {
    const [generating, setGenerating] = useState(false);
    const [generatedIdeas, setGeneratedIdeas] = useState([]);
    const [customIdea, setCustomIdea] = useState({ name: '', type: 'modpack', description: '', features: '' });
    const [activeTab, setActiveTab] = useState('generate');
    const [error, setError] = useState(null);

    async function generateIdeas() {
        setGenerating(true);
        setError(null);
        try {
            const trends = await modrinth.aggregateTrends();
            const context = project.selectedIdeas.length > 0 ? `User interested in: ${project.selectedIdeas.map(i => i.name).join(', ')}` : 'Generate diverse Hytale mod ideas';
            const ideas = await llm.generateIdeas(context, trends, 5);
            setGeneratedIdeas(ideas);
        } catch (err) {
            setError(err.message);
            const fallback = project.selectedIdeas.map((idea, i) => ({ name: `${idea.name} Hytale Edition`, type: 'modpack', description: `Hytale adaptation of ${idea.name}. ${idea.description}`, features: ['Unique gameplay', 'Custom models', 'Server-ready'], assetRequirements: { models: 10, textures: 20 }, monetizationPotential: 'medium' }));
            setGeneratedIdeas(fallback.length > 0 ? fallback : []);
        }
        setGenerating(false);
    }

    function selectGeneratedIdea(idea) {
        updateProject({ customIdea: idea, name: idea.name });
        onNext();
    }

    function handleCustomSubmit(e) {
        e.preventDefault();
        const idea = { ...customIdea, features: customIdea.features.split('\n').filter(f => f.trim()), source: 'custom' };
        updateProject({ customIdea: idea, name: idea.name });
        onNext();
    }

    function combineSelectedIdeas() {
        if (project.selectedIdeas.length < 2) return;
        const combined = { name: `${project.selectedIdeas[0].name} + ${project.selectedIdeas[1].name}`, type: 'modpack', description: `Combination of ${project.selectedIdeas.map(i => i.name).join(' and ')}.`, features: project.selectedIdeas.flatMap(i => i.categories || []).filter((v, i, a) => a.indexOf(v) === i), source: 'combined' };
        updateProject({ customIdea: combined, name: combined.name });
        onNext();
    }

    return (
        <div className="animate-slide-up">
            <div className="tabs mb-lg">
                <button className={`tab ${activeTab === 'generate' ? 'active' : ''}`} onClick={() => setActiveTab('generate')}><Wand2 size={16} style={{ marginRight: '0.5rem' }} />AI Generate</button>
                <button className={`tab ${activeTab === 'custom' ? 'active' : ''}`} onClick={() => setActiveTab('custom')}><Edit3 size={16} style={{ marginRight: '0.5rem' }} />Custom Idea</button>
                {project.selectedIdeas.length >= 2 && <button className={`tab ${activeTab === 'combine' ? 'active' : ''}`} onClick={() => setActiveTab('combine')}><Combine size={16} style={{ marginRight: '0.5rem' }} />Combine Ideas</button>}
            </div>

            {activeTab === 'generate' && (
                <div>
                    <div className="card mb-lg">
                        <div className="flex items-center justify-between">
                            <div><h3 style={{ marginBottom: 'var(--space-xs)' }}>AI Idea Generator</h3><p className="text-sm text-muted">Generate 5 unique mod ideas based on trending content{project.selectedIdeas.length > 0 && ` and your ${project.selectedIdeas.length} selected inspirations`}</p></div>
                            <button className="btn btn-primary" onClick={generateIdeas} disabled={generating}>{generating ? <><Loader2 size={18} className="animate-spin" />Generating...</> : <><Sparkles size={18} />Generate 5 Ideas</>}</button>
                        </div>
                    </div>
                    {error && <div className="card mb-lg" style={{ background: 'rgba(245, 158, 11, 0.1)', borderColor: 'var(--color-accent-warning)' }}><p className="text-sm" style={{ color: 'var(--color-accent-warning)' }}>LLM unavailable: {error}. Configure API key in Settings.</p></div>}
                    {generatedIdeas.length > 0 && (
                        <div className="grid grid-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))' }}>
                            {generatedIdeas.map((idea, index) => (
                                <div key={index} className="card">
                                    <div className="flex items-center justify-between mb-md"><h4>{idea.name}</h4><span className="badge">{idea.type}</span></div>
                                    <p className="text-sm" style={{ marginBottom: 'var(--space-md)' }}>{idea.description}</p>
                                    {idea.features && <div style={{ marginBottom: 'var(--space-md)' }}><p className="text-sm text-muted mb-xs">Key Features:</p><ul style={{ paddingLeft: 'var(--space-lg)', fontSize: 'var(--font-size-sm)' }}>{(Array.isArray(idea.features) ? idea.features : [idea.features]).slice(0, 4).map((f, i) => <li key={i} style={{ color: 'var(--color-text-secondary)' }}>{f}</li>)}</ul></div>}
                                    <div className="flex gap-sm mb-md">{idea.monetizationPotential && <span className={`badge ${idea.monetizationPotential === 'high' ? 'badge-success' : idea.monetizationPotential === 'medium' ? 'badge-warning' : ''}`}>{idea.monetizationPotential} potential</span>}</div>
                                    <button className="btn btn-primary w-full" onClick={() => selectGeneratedIdea(idea)}>Use This Idea<ArrowRight size={16} /></button>
                                </div>
                            ))}
                        </div>
                    )}
                    {!generating && generatedIdeas.length === 0 && <div className="text-center" style={{ padding: 'var(--space-2xl)' }}><Sparkles size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)' }} /><p className="text-muted">Click "Generate 5 Ideas" to get AI-powered suggestions</p></div>}
                </div>
            )}

            {activeTab === 'custom' && (
                <div className="card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Create Custom Idea</h3>
                    <form onSubmit={handleCustomSubmit}>
                        <div className="input-group mb-md"><label className="input-label">Mod Name *</label><input type="text" className="input" placeholder="e.g., Dragon Riders Expansion" value={customIdea.name} onChange={(e) => setCustomIdea({ ...customIdea, name: e.target.value })} required /></div>
                        <div className="input-group mb-md"><label className="input-label">Project Type *</label><select className="input select" value={customIdea.type} onChange={(e) => setCustomIdea({ ...customIdea, type: e.target.value })}><option value="modpack">Modpack</option><option value="asset">Single Asset</option><option value="weapon-pack">Weapon Pack</option><option value="mob-pack">Mob Pack</option><option value="building-pack">Building Pack</option><option value="minigame">Minigame</option></select></div>
                        <div className="input-group mb-md"><label className="input-label">Description *</label><textarea className="input" placeholder="Describe your mod concept..." value={customIdea.description} onChange={(e) => setCustomIdea({ ...customIdea, description: e.target.value })} rows={3} required style={{ resize: 'vertical' }} /></div>
                        <div className="input-group mb-lg"><label className="input-label">Key Features (one per line)</label><textarea className="input" placeholder="Rideable dragons\nFire breath attack\nDragon egg breeding" value={customIdea.features} onChange={(e) => setCustomIdea({ ...customIdea, features: e.target.value })} rows={4} style={{ resize: 'vertical' }} /></div>
                        <button type="submit" className="btn btn-primary">Continue with This Idea<ArrowRight size={16} /></button>
                    </form>
                </div>
            )}

            {activeTab === 'combine' && (
                <div>
                    <div className="card mb-lg">
                        <h3 style={{ marginBottom: 'var(--space-md)' }}>Combine Selected Ideas</h3>
                        <p className="text-sm text-muted mb-lg">Merge your selected inspirations into a unique hybrid concept</p>
                        <div className="grid grid-2 mb-lg">{project.selectedIdeas.map(idea => <div key={idea.id} className="card" style={{ background: 'var(--color-bg-tertiary)' }}><div className="flex items-center gap-md">{idea.iconUrl && <img src={idea.iconUrl} alt={idea.name} style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)' }} />}<div><h5>{idea.name}</h5><p className="text-sm text-muted">{idea.author}</p></div></div></div>)}</div>
                        <button className="btn btn-primary" onClick={combineSelectedIdeas}><Combine size={18} />Create Combined Concept</button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default IdeaMaker;
