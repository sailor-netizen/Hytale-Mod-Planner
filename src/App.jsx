import React, { useState, useEffect } from 'react';
import { FolderOpen, Compass, Lightbulb, Package, Settings, Code, Download, ChevronRight, Sparkles } from 'lucide-react';
import IdeaDiscovery from '@components/IdeaDiscovery/IdeaDiscovery';
import IdeaMaker from '@components/IdeaMaker/IdeaMaker';
import AssetPlanner from '@components/AssetPlanner/AssetPlanner';
import CustomizationPanel from '@components/CustomizationPanel/CustomizationPanel';
import ExportManager from '@components/ExportManager/ExportManager';
import SettingsPanel from '@components/SettingsPanel/SettingsPanel';
import ProjectManager from '@components/ProjectManager/ProjectManager';
import ScriptEditor from '@components/ScriptEditor/ScriptEditor';
import AIAssistant from '@components/AIAssistant/AIAssistant';
import { ChatContextProvider } from '@context/ChatContext';

const STEPS = [
    { id: 'projects', name: 'My Projects', icon: FolderOpen, description: 'Load or create project' },
    { id: 'discover', name: 'Discover Ideas', icon: Compass, description: 'Browse trending mods' },
    { id: 'create', name: 'Create Idea', icon: Lightbulb, description: 'AI generate or custom' },
    { id: 'assets', name: 'Plan Assets', icon: Package, description: 'Define requirements' },
    { id: 'customize', name: 'Customize', icon: Settings, description: 'Configure settings' },
    { id: 'code', name: 'Edit Code', icon: Code, description: 'Script editor' },
    { id: 'export', name: 'Export', icon: Download, description: 'Generate output' }
];

const DEFAULT_PROJECT = {
    id: null,
    name: 'New Project',
    selectedIdeas: [],
    customIdea: null,
    assets: [],
    customizations: { ui: {}, backend: {}, coreFunctions: {}, descriptions: {}, animations: {} },
    generatedCode: {}
};

function App() {
    const [currentStep, setCurrentStep] = useState(0);
    const [project, setProject] = useState(DEFAULT_PROJECT);
    const [showSettings, setShowSettings] = useState(false);
    const [appInfo, setAppInfo] = useState({ version: '4.0.0', isDev: true });

    useEffect(() => {
        if (window.electronAPI) {
            window.electronAPI.app.getVersion().then(v => setAppInfo(prev => ({ ...prev, version: v })));
            window.electronAPI.app.isDev().then(d => setAppInfo(prev => ({ ...prev, isDev: d })));
        }
    }, []);

    const updateProject = (updates) => setProject(prev => ({ ...prev, ...updates }));
    const goToStep = (index) => setCurrentStep(index);
    const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

    const handleSelectProject = (loadedProject) => {
        setProject(loadedProject);
        setCurrentStep(1); // Go to Discover step
    };

    const handleNewProject = () => {
        setProject({ ...DEFAULT_PROJECT, id: `proj-${Date.now()}` });
        setCurrentStep(1); // Go to Discover step
    };

    const renderStep = () => {
        switch (STEPS[currentStep].id) {
            case 'projects': return <ProjectManager onSelectProject={handleSelectProject} onNewProject={handleNewProject} currentProject={project} />;
            case 'discover': return <IdeaDiscovery project={project} updateProject={updateProject} onNext={nextStep} />;
            case 'create': return <IdeaMaker project={project} updateProject={updateProject} onNext={nextStep} />;
            case 'assets': return <AssetPlanner project={project} updateProject={updateProject} onNext={nextStep} />;
            case 'customize': return <CustomizationPanel project={project} updateProject={updateProject} onNext={nextStep} />;
            case 'code': return <ScriptEditor project={project} updateProject={updateProject} />;
            case 'export': return <ExportManager project={project} updateProject={updateProject} />;
            default: return null;
        }
    };

    return (
        <ChatContextProvider project={project} currentStep={STEPS[currentStep]} updateProject={updateProject}>
            <div className="app-container">
                {/* Sidebar */}
                <aside className="sidebar">
                    <div style={{ marginBottom: 'var(--space-xl)' }}>
                        <div className="flex items-center gap-sm" style={{ marginBottom: 'var(--space-xs)' }}>
                            <Sparkles size={24} style={{ color: 'var(--color-accent-primary)' }} />
                            <h1 style={{ fontSize: 'var(--font-size-lg)', fontWeight: '600' }}>Hytale Mod Planner</h1>
                        </div>
                        <p className="text-sm text-muted">Plan • Create • Export</p>
                    </div>

                    <nav style={{ flex: 1 }}>
                        {STEPS.map((step, index) => {
                            const Icon = step.icon;
                            const isActive = index === currentStep;
                            const isCompleted = index < currentStep;
                            return (
                                <button key={step.id} onClick={() => goToStep(index)} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', width: '100%', padding: 'var(--space-md)', marginBottom: 'var(--space-xs)', background: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all var(--transition-base)', borderLeft: isActive ? '3px solid var(--color-accent-primary)' : '3px solid transparent' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: isActive ? 'var(--gradient-primary)' : isCompleted ? 'var(--color-accent-success)' : 'var(--color-bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Icon size={18} style={{ color: isActive || isCompleted ? 'white' : 'var(--color-text-muted)' }} />
                                    </div>
                                    <div style={{ textAlign: 'left' }}>
                                        <p style={{ color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', fontWeight: isActive ? '500' : '400', fontSize: 'var(--font-size-sm)' }}>{step.name}</p>
                                        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>{step.description}</p>
                                    </div>
                                    {isActive && <ChevronRight size={18} style={{ marginLeft: 'auto', color: 'var(--color-accent-primary)' }} />}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Footer */}
                    <div style={{ borderTop: '1px solid var(--color-border-default)', paddingTop: 'var(--space-md)' }}>
                        <button className="btn btn-ghost w-full" onClick={() => setShowSettings(true)}><Settings size={18} />Settings</button>
                        <p className="text-sm text-muted text-center" style={{ marginTop: 'var(--space-sm)' }}>v{appInfo.version} {appInfo.isDev && <span className="badge">DEV</span>}</p>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="main-content">
                    <header style={{ marginBottom: 'var(--space-xl)' }}>
                        <h2 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-xs)' }}>{STEPS[currentStep].name}</h2>
                        <p className="text-muted">Step {currentStep + 1} of {STEPS.length}</p>
                    </header>
                    {renderStep()}
                </main>

                {/* Settings Modal */}
                {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}

                {/* AI Assistant */}
                <AIAssistant />
            </div>
        </ChatContextProvider>
    );
}

export default App;

