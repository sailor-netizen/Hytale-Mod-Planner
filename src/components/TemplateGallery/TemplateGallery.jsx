import React, { useState } from 'react';
import { Box, User, Terminal, Copy, Plus, Search } from 'lucide-react';
import templateService from '@services/templateService';
import { DraggableData } from '../DraggableData/DraggableData';
import { useChatContext } from '@context/ChatContext';

export default function TemplateGallery({ project, updateProject }) {
    const [activeTab, setActiveTab] = useState('assets'); // 'assets' or 'prompts'
    const [searchTerm, setSearchTerm] = useState('');
    const { addContextItem } = useChatContext();

    const assets = templateService.getAssetTemplates().filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const prompts = templateService.getPromptTemplates().filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const handleAddAsset = (asset) => {
        // Deep copy the template to create a new asset instance
        const newAsset = {
            ...asset,
            id: `asset-${Date.now()}`,
            name: `${asset.name} (Copy)`
        };
        updateProject({
            assets: [...project.assets, newAsset]
        });
    };

    const handleUsePrompt = (prompt) => {
        addContextItem({
            id: `prompt-${Date.now()}`,
            type: 'system-prompt',
            data: prompt
        });
        // Feedback or navigation logic could go here
    };

    return (
        <div className="template-gallery h-full flex flex-col gap-lg">
            {/* Header / Search */}
            <div className="flex gap-md items-center">
                <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search templates..."
                        className="input pl-xl w-full"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex bg-bg-tertiary rounded-md p-xs">
                    <button
                        className={`btn btn-sm ${activeTab === 'assets' ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => setActiveTab('assets')}
                    >
                        <Box size={16} /> Assets
                    </button>
                    <button
                        className={`btn btn-sm ${activeTab === 'prompts' ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => setActiveTab('prompts')}
                    >
                        <Terminal size={16} /> Prompts
                    </button>
                </div>
            </div>

            {/* Content Grid */}
            <div className="flex-1 overflow-y-auto pr-sm">
                {activeTab === 'assets' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
                        {assets.map(asset => (
                            <DraggableData key={asset.id} type="template-asset" data={asset}>
                                <div className="card p-md group hover:border-accent-primary transition-colors">
                                    <div className="w-full aspect-square bg-bg-tertiary rounded mb-sm flex items-center justify-center text-muted-foreground group-hover:text-accent-primary">
                                        {asset.id.includes('humanoid') || asset.id.includes('elf') ? <User size={48} /> : <Box size={48} />}
                                    </div>
                                    <h4 className="font-bold truncate">{asset.name}</h4>
                                    <div className="flex gap-xs mt-xs text-xs text-muted">
                                        {asset.tags.map(tag => (
                                            <span key={tag} className="bg-bg-tertiary px-xs py-xxs rounded uppercase tracking-wider">{tag}</span>
                                        ))}
                                    </div>
                                    <button
                                        className="btn btn-sm btn-outline w-full mt-md opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => handleAddAsset(asset)}
                                    >
                                        <Plus size={14} /> Add to Project
                                    </button>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-md">
                        {prompts.map(prompt => (
                            <DraggableData key={prompt.id} type="template-prompt" data={prompt}>
                                <div className="card p-md flex gap-md group hover:border-accent-primary transition-colors">
                                    <div className="p-md bg-bg-tertiary rounded h-fit">
                                        <Terminal size={24} className="text-accent-primary" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold">{prompt.name}</h4>
                                        <p className="text-sm text-muted mb-sm">{prompt.description}</p>
                                        <div className="bg-bg-tertiary p-sm rounded text-xs font-mono text-muted-foreground line-clamp-3">
                                            {prompt.prompt}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-sm">
                                        <button
                                            className="btn btn-icon btn-ghost"
                                            title="Use in Chat"
                                            onClick={() => handleUsePrompt(prompt)}
                                        >
                                            <Copy size={18} />
                                        </button>
                                    </div>
                                </div>
                            </DraggableData>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
