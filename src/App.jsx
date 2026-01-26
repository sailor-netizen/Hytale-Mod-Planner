import React, { useState, useEffect } from 'react';
import { FolderOpen, Compass, Lightbulb, Package, Settings, Code, Download, ChevronRight, ChevronLeft, Sparkles, Menu, TrendingUp, Archive } from 'lucide-react';
import IdeaDiscovery from '@components/IdeaDiscovery/IdeaDiscovery';
import IdeaMaker from '@components/IdeaMaker/IdeaMaker';
import AssetPlanner from '@components/AssetPlanner/AssetPlanner';
import CustomizationPanel from '@components/CustomizationPanel/CustomizationPanel';
import ExportManager from '@components/ExportManager/ExportManager';
import SettingsPanel from '@components/SettingsPanel/SettingsPanel';
import ProjectManager from '@components/ProjectManager/ProjectManager';
import ScriptEditor from '@components/ScriptEditor/ScriptEditor';
import InsightsHub from '@components/InsightsHub/InsightsHub';
import AssetLibrary from '@components/AssetLibrary/AssetLibrary';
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
    const [sidebarOpen, setSidebarOpen] = useState(true);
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
        // Handle special pages
        if (typeof currentStep === 'string') {
            switch (currentStep) {
                case 'insights': return <InsightsHub project={project} updateProject={updateProject} />;
                case 'library': return <AssetLibrary project={project} updateProject={updateProject} />;
                default: return null;
            }
        }
        // Handle standard wizard steps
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

    const getStepInfo = () => {
        if (typeof currentStep === 'string') {
            const pages = {
                insights: { name: 'Insights Hub', description: 'Analytics, Trends & Templates' },
                library: { name: 'Asset Library', description: 'Your saved assets across all projects' }
            };
            return pages[currentStep] || { name: '', description: '' };
        }
        return STEPS[currentStep];
    };

    const currentStepInfo = getStepInfo();

    return (
        <ChatContextProvider project={project} currentStep={currentStepInfo} updateProject={updateProject}>
            <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

                {/* Top Navigation Bar */}
                <header style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '64px',
                    background: 'var(--color-bg-secondary)',
                    borderBottom: '1px solid var(--color-border-default)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 var(--space-lg)',
                    zIndex: 300,
                    gap: 'var(--space-lg)'
                }}>
                    {/* Logo */}
                    <div className="flex items-center gap-sm" style={{ flexShrink: 0 }}>
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="btn btn-ghost btn-icon"
                            style={{ marginRight: 'var(--space-sm)' }}
                        >
                            <Menu size={20} />
                        </button>
                        <Sparkles size={24} style={{ color: 'var(--color-accent-primary)' }} />
                        <h1 style={{ fontSize: 'var(--font-size-base)', fontWeight: '600' }}>Hytale Mod Planner</h1>
                    </div>

                    {/* Step Tabs */}
                    <nav style={{
                        display: 'flex',
                        gap: 'var(--space-xs)',
                        flex: 1,
                        overflowX: 'auto',
                        padding: 'var(--space-xs) 0'
                    }}>
                        {STEPS.map((step, index) => {
                            const Icon = step.icon;
                            const isActive = index === currentStep;
                            const isCompleted = typeof currentStep === 'number' && index < currentStep;
                            return (
                                <button
                                    key={step.id}
                                    onClick={() => goToStep(index)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-xs)',
                                        padding: 'var(--space-sm) var(--space-md)',
                                        background: isActive ? 'var(--gradient-primary)' : 'transparent',
                                        border: 'none',
                                        borderRadius: 'var(--radius-md)',
                                        cursor: 'pointer',
                                        transition: 'all var(--transition-base)',
                                        whiteSpace: 'nowrap',
                                        color: isActive ? 'white' : isCompleted ? 'var(--color-accent-success)' : 'var(--color-text-secondary)'
                                    }}
                                >
                                    <Icon size={16} />
                                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: isActive ? '500' : '400' }}>{step.name}</span>
                                </button>
                            );
                        })}
                    </nav>

                    {/* Right Actions */}
                    <div className="flex items-center gap-sm" style={{ flexShrink: 0 }}>
                        <span className="badge">{appInfo.isDev ? 'DEV' : `v${appInfo.version}`}</span>
                        <button className="btn btn-ghost btn-icon" onClick={() => setShowSettings(true)} title="Settings">
                            <Settings size={20} />
                        </button>
                    </div>
                </header>

                {/* Sidebar (Dashboard) */}
                <aside style={{
                    position: 'fixed',
                    top: '64px',
                    left: sidebarOpen ? 0 : '-240px',
                    width: '220px',
                    height: 'calc(100vh - 64px)',
                    background: 'var(--color-bg-secondary)',
                    borderRight: '1px solid var(--color-border-default)',
                    padding: 'var(--space-lg)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'left 0.3s ease-in-out',
                    zIndex: 200
                }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-md)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Dashboard
                        </h3>

                        <button
                            className={`btn w-full ${currentStep === 0 ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ justifyContent: 'flex-start', marginBottom: 'var(--space-xs)' }}
                            onClick={() => goToStep(0)}
                        >
                            <FolderOpen size={18} />Projects
                        </button>
                        <button
                            className={`btn w-full ${currentStep === 'library' ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ justifyContent: 'flex-start', marginBottom: 'var(--space-xs)' }}
                            onClick={() => setCurrentStep('library')}
                        >
                            <Archive size={18} />Asset Library
                        </button>
                        <button
                            className={`btn w-full ${currentStep === 'insights' ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ justifyContent: 'flex-start', marginBottom: 'var(--space-xs)' }}
                            onClick={() => setCurrentStep('insights')}
                        >
                            <TrendingUp size={18} />Insights Hub
                        </button>
                    </div>

                    {/* Sidebar Footer */}
                    <div style={{ borderTop: '1px solid var(--color-border-default)', paddingTop: 'var(--space-md)' }}>
                        <p className="text-xs text-muted text-center">v{appInfo.version}</p>
                    </div>
                </aside>

                {/* Main Content */}
                <main style={{
                    marginTop: '64px',
                    marginLeft: sidebarOpen ? '220px' : '0',
                    transition: 'margin-left 0.3s ease-in-out',
                    padding: 'var(--space-xl)',
                    minHeight: 'calc(100vh - 64px)'
                }}>
                    <div style={{ marginBottom: 'var(--space-lg)' }}>
                        <h2 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-xs)' }}>{currentStepInfo.name}</h2>
                        <p className="text-muted">{currentStepInfo.description}</p>
                    </div>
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

