import React, { useState, useEffect } from 'react';
import { FolderOpen, Plus, Trash2, Clock, Package, ChevronRight, AlertCircle } from 'lucide-react';
import db from '@services/localDatabase';

function ProjectManager({ onSelectProject, onNewProject, currentProject }) {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    useEffect(() => { loadProjects(); }, []);

    async function loadProjects() {
        setLoading(true);
        try {
            await db.init();
            const list = await db.listProjects();
            setProjects(list);
        } catch (err) {
            console.error('Failed to load projects:', err);
        }
        setLoading(false);
    }

    async function handleDelete(id) {
        try {
            await db.deleteProject(id);
            setProjects(projects.filter(p => p.id !== id));
            setDeleteConfirm(null);
        } catch (err) {
            console.error('Failed to delete project:', err);
        }
    }

    function formatDate(dateStr) {
        if (!dateStr) return 'Never';
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now - date;
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString();
    }

    return (
        <div className="animate-slide-up">
            <div className="flex items-center justify-between mb-lg">
                <div>
                    <h3 style={{ marginBottom: 'var(--space-xs)' }}>Your Projects</h3>
                    <p className="text-sm text-muted">{projects.length} saved project{projects.length !== 1 ? 's' : ''}</p>
                </div>
                <button className="btn btn-primary" onClick={onNewProject}>
                    <Plus size={18} />New Project
                </button>
            </div>

            {loading ? (
                <div className="grid grid-2">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="card">
                            <div className="skeleton" style={{ height: '24px', width: '60%', marginBottom: 'var(--space-md)' }} />
                            <div className="skeleton" style={{ height: '16px', width: '80%', marginBottom: 'var(--space-sm)' }} />
                            <div className="skeleton" style={{ height: '16px', width: '40%' }} />
                        </div>
                    ))}
                </div>
            ) : projects.length === 0 ? (
                <div className="card text-center" style={{ padding: 'var(--space-2xl)' }}>
                    <FolderOpen size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)' }} />
                    <h4 style={{ marginBottom: 'var(--space-sm)' }}>No Projects Yet</h4>
                    <p className="text-muted mb-lg">Create your first mod project to get started</p>
                    <button className="btn btn-primary" onClick={onNewProject}>
                        <Plus size={18} />Create First Project
                    </button>
                </div>
            ) : (
                <div className="grid grid-2">
                    {projects.map(project => (
                        <div
                            key={project.id}
                            className="card"
                            style={{
                                cursor: 'pointer',
                                borderColor: currentProject?.id === project.id ? 'var(--color-accent-primary)' : undefined,
                                background: currentProject?.id === project.id ? 'rgba(99, 102, 241, 0.1)' : undefined
                            }}
                        >
                            <div className="flex items-center justify-between mb-md">
                                <h4 style={{ fontSize: 'var(--font-size-base)' }}>
                                    {project.customIdea?.name || project.name || 'Untitled Project'}
                                </h4>
                                <div className="flex gap-xs">
                                    <span className="badge">{project.customIdea?.type || 'modpack'}</span>
                                </div>
                            </div>

                            <p className="text-sm text-muted" style={{
                                marginBottom: 'var(--space-md)',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden'
                            }}>
                                {project.customIdea?.description || 'No description'}
                            </p>

                            <div className="flex items-center gap-md text-sm text-muted mb-md">
                                <div className="flex items-center gap-xs">
                                    <Package size={14} />
                                    {project.assets?.length || 0} assets
                                </div>
                                <div className="flex items-center gap-xs">
                                    <Clock size={14} />
                                    {formatDate(project.updatedAt)}
                                </div>
                            </div>

                            <div className="flex gap-sm">
                                <button
                                    className="btn btn-primary"
                                    style={{ flex: 1 }}
                                    onClick={() => onSelectProject(project)}
                                >
                                    Open<ChevronRight size={16} />
                                </button>
                                {deleteConfirm === project.id ? (
                                    <div className="flex gap-xs">
                                        <button
                                            className="btn btn-ghost"
                                            style={{ color: 'var(--color-accent-danger)' }}
                                            onClick={() => handleDelete(project.id)}
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            className="btn btn-ghost"
                                            onClick={() => setDeleteConfirm(null)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn btn-ghost btn-icon"
                                        onClick={(e) => { e.stopPropagation(); setDeleteConfirm(project.id); }}
                                        title="Delete project"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {currentProject?.id && (
                <div className="card mt-lg" style={{ background: 'rgba(99, 102, 241, 0.1)', borderColor: 'var(--color-accent-primary)' }}>
                    <div className="flex items-center gap-md">
                        <AlertCircle size={20} style={{ color: 'var(--color-accent-primary)' }} />
                        <div style={{ flex: 1 }}>
                            <p className="text-sm" style={{ color: 'var(--color-accent-primary)' }}>
                                Currently editing: <strong>{currentProject.customIdea?.name || currentProject.name}</strong>
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ProjectManager;
