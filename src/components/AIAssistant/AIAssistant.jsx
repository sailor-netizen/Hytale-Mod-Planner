import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Trash2, Loader2, ChevronDown, Settings, Download, Paperclip, Cpu, Thermometer, Copy, Check, RotateCcw } from 'lucide-react';
import { useChatContext, PERSONAS } from '@context/ChatContext';
import llm from '@services/llmService';

function AIAssistant() {
    const {
        isPanelOpen,
        togglePanel,
        setIsPanelOpen,
        contextItems,
        removeContextItem,
        clearContextItems,
        selectedPersona,
        setSelectedPersona,
        chatHistory,
        addMessage,
        clearChat,
        buildContextSummary,
        project
    } = useChatContext();

    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [showPersonaMenu, setShowPersonaMenu] = useState(false);
    const [showModelMenu, setShowModelMenu] = useState(false);
    const [currentModel, setCurrentModel] = useState(null);
    const [temperature, setTemperature] = useState(0.7);
    const [copiedId, setCopiedId] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Load current LLM config
    useEffect(() => {
        async function loadConfig() {
            await llm.init();
            const config = llm.getCurrentConfig();
            setCurrentModel({ provider: config.provider, model: config.model });
        }
        loadConfig();
    }, []);

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    // Focus input when panel opens
    useEffect(() => {
        if (isPanelOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isPanelOpen]);

    // Handle drop event
    const handleDrop = (e) => {
        e.preventDefault();
        try {
            const data = JSON.parse(e.dataTransfer.getData('application/json'));
            if (data && data.type) {
                useChatContext().addContextItem(data);
            }
        } catch (err) {
            console.error('Invalid drop data:', err);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    };

    // Switch model dynamically
    const handleModelChange = async (model) => {
        await llm.setModel(model);
        setCurrentModel({ ...currentModel, model });
        setShowModelMenu(false);
    };

    // Copy message to clipboard
    const copyToClipboard = async (text, msgId) => {
        await navigator.clipboard.writeText(text);
        setCopiedId(msgId);
        setTimeout(() => setCopiedId(null), 1500);
    };

    // Regenerate last response
    const regenerateResponse = async () => {
        if (chatHistory.length < 2) return;
        const lastUserMsg = [...chatHistory].reverse().find(m => m.role === 'user');
        if (lastUserMsg) {
            // Remove last assistant message
            setIsTyping(true);
            try {
                const persona = PERSONAS[selectedPersona];
                const contextSummary = buildContextSummary();
                const systemMessage = `${persona.systemPrompt}\n\nCurrent Project Context:\n- Project: ${contextSummary.project.name} (${contextSummary.project.type})\n- Description: ${contextSummary.project.description || 'No description'}\n- Assets: ${contextSummary.project.assetCount} planned`;

                const response = await llm.complete(lastUserMsg.content, {
                    systemPrompt: systemMessage,
                    temperature,
                    maxTokens: 1500
                });

                addMessage('assistant', response);
            } catch (err) {
                addMessage('assistant', `Error: ${err.message}`);
            }
            setIsTyping(false);
        }
    };

    async function handleSend() {
        if (!inputValue.trim() || isTyping) return;

        const userMessage = inputValue.trim();
        setInputValue('');
        addMessage('user', userMessage);
        setIsTyping(true);

        try {
            const persona = PERSONAS[selectedPersona];
            const contextSummary = buildContextSummary();

            // Build the prompt with context
            const systemMessage = `${persona.systemPrompt}

Current Project Context:
- Project: ${contextSummary.project.name} (${contextSummary.project.type})
- Description: ${contextSummary.project.description || 'No description'}
- Assets: ${contextSummary.project.assetCount} planned

${contextSummary.attachedItems.length > 0 ? `
Attached Context Items:
${contextSummary.attachedItems.map(item => `- [${item.type}] ${item.name}: ${item.summary}`).join('\n')}
` : ''}`;

            const response = await llm.complete(userMessage, {
                systemPrompt: systemMessage,
                temperature,
                maxTokens: 1500
            });

            addMessage('assistant', response);
        } catch (err) {
            addMessage('assistant', `Error: ${err.message}. Please check your LLM settings.`);
        }

        setIsTyping(false);
    }

    function handleKeyPress(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }

    function exportAgentConfig() {
        const persona = PERSONAS[selectedPersona];
        const config = `# ${persona.name} Agent Configuration
# Generated by Hytale Mod Planner

## System Prompt
${persona.systemPrompt}

## Project Context
- Name: ${project?.customIdea?.name || 'Untitled'}
- Type: ${project?.customIdea?.type || 'modpack'}

## Usage
Use this configuration to initialize an AI agent with the same context.
`;
        const blob = new Blob([config], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${selectedPersona}-agent.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    const currentPersona = PERSONAS[selectedPersona];
    const providers = llm.getProviders();
    const availableModels = currentModel ? providers[currentModel.provider]?.models || [] : [];

    return (
        <>
            {/* Toggle Button (FAB) */}
            <button
                className="ai-assistant-fab"
                onClick={togglePanel}
                style={{
                    position: 'fixed',
                    bottom: 'var(--space-xl)',
                    right: isPanelOpen ? 'calc(400px + var(--space-xl))' : 'var(--space-xl)',
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    background: 'var(--gradient-primary)',
                    border: 'none',
                    boxShadow: 'var(--shadow-lg)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all var(--transition-base)',
                    zIndex: 1000
                }}
            >
                <MessageSquare size={24} style={{ color: 'white' }} />
            </button>

            {/* Slide-out Panel */}
            <div
                className="ai-assistant-panel"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                style={{
                    position: 'fixed',
                    top: 0,
                    right: isPanelOpen ? 0 : '-420px',
                    width: '400px',
                    height: '100vh',
                    background: 'var(--color-bg-secondary)',
                    borderLeft: '1px solid var(--color-border-default)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'right 0.3s ease-in-out',
                    zIndex: 999,
                    boxShadow: isPanelOpen ? 'var(--shadow-xl)' : 'none'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: 'var(--space-md)',
                    borderBottom: '1px solid var(--color-border-default)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <div className="flex items-center gap-sm">
                        <span style={{ fontSize: 'var(--font-size-xl)' }}>{currentPersona.icon}</span>
                        <div style={{ position: 'relative' }}>
                            <button
                                className="btn btn-ghost"
                                onClick={() => setShowPersonaMenu(!showPersonaMenu)}
                                style={{ padding: 'var(--space-xs) var(--space-sm)' }}
                            >
                                {currentPersona.name}
                                <ChevronDown size={14} />
                            </button>
                            {showPersonaMenu && (
                                <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    background: 'var(--color-bg-primary)',
                                    border: '1px solid var(--color-border-default)',
                                    borderRadius: 'var(--radius-md)',
                                    padding: 'var(--space-xs)',
                                    zIndex: 10,
                                    minWidth: '180px'
                                }}>
                                    {Object.values(PERSONAS).map(persona => (
                                        <button
                                            key={persona.id}
                                            className="btn btn-ghost w-full"
                                            style={{
                                                justifyContent: 'flex-start',
                                                background: persona.id === selectedPersona ? 'rgba(99, 102, 241, 0.1)' : undefined
                                            }}
                                            onClick={() => {
                                                setSelectedPersona(persona.id);
                                                setShowPersonaMenu(false);
                                            }}
                                        >
                                            <span>{persona.icon}</span>
                                            {persona.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-xs">
                        <button className="btn btn-ghost btn-icon" onClick={exportAgentConfig} title="Export Agent Config">
                            <Download size={16} />
                        </button>
                        <button className="btn btn-ghost btn-icon" onClick={clearChat} title="Clear Chat">
                            <Trash2 size={16} />
                        </button>
                        <button className="btn btn-ghost btn-icon" onClick={() => setIsPanelOpen(false)}>
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Model & Temperature Bar */}
                <div style={{
                    padding: 'var(--space-xs) var(--space-md)',
                    background: 'var(--color-bg-tertiary)',
                    borderBottom: '1px solid var(--color-border-default)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-md)',
                    fontSize: 'var(--font-size-xs)'
                }}>
                    {/* Model Selector */}
                    <div style={{ position: 'relative', flex: 1 }}>
                        <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setShowModelMenu(!showModelMenu)}
                            style={{ width: '100%', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)' }}
                        >
                            <span className="flex items-center gap-xs">
                                <Cpu size={12} />
                                {currentModel?.model || 'Loading...'}
                            </span>
                            <ChevronDown size={12} />
                        </button>
                        {showModelMenu && (
                            <div style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                right: 0,
                                background: 'var(--color-bg-primary)',
                                border: '1px solid var(--color-border-default)',
                                borderRadius: 'var(--radius-md)',
                                padding: 'var(--space-xs)',
                                zIndex: 20,
                                maxHeight: '200px',
                                overflowY: 'auto'
                            }}>
                                {availableModels.map(model => (
                                    <button
                                        key={model}
                                        className="btn btn-ghost btn-sm w-full"
                                        style={{
                                            justifyContent: 'flex-start',
                                            background: model === currentModel?.model ? 'rgba(99, 102, 241, 0.1)' : undefined,
                                            fontSize: 'var(--font-size-xs)'
                                        }}
                                        onClick={() => handleModelChange(model)}
                                    >
                                        {model}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Temperature Slider */}
                    <div className="flex items-center gap-xs" title={`Temperature: ${temperature}`}>
                        <Thermometer size={12} />
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={temperature}
                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                            style={{ width: '60px', accentColor: 'var(--color-accent-primary)' }}
                        />
                        <span className="text-muted" style={{ minWidth: '24px' }}>{temperature}</span>
                    </div>
                </div>

                {/* Context Items Bar */}
                {contextItems.length > 0 && (
                    <div style={{
                        padding: 'var(--space-sm) var(--space-md)',
                        background: 'rgba(99, 102, 241, 0.1)',
                        borderBottom: '1px solid var(--color-border-default)',
                        display: 'flex',
                        gap: 'var(--space-xs)',
                        flexWrap: 'wrap',
                        alignItems: 'center'
                    }}>
                        <Paperclip size={14} style={{ color: 'var(--color-accent-primary)' }} />
                        {contextItems.map(item => (
                            <span key={item.id} className="badge" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {item.data?.name || item.type}
                                <button
                                    onClick={() => removeContextItem(item.id)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                >
                                    <X size={12} />
                                </button>
                            </span>
                        ))}
                        <button className="text-sm text-muted" style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={clearContextItems}>
                            Clear all
                        </button>
                    </div>
                )}

                {/* Messages */}
                <div style={{
                    flex: 1,
                    overflow: 'auto',
                    padding: 'var(--space-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-md)'
                }}>
                    {chatHistory.length === 0 && (
                        <div className="text-center" style={{ marginTop: 'var(--space-2xl)' }}>
                            <span style={{ fontSize: '48px' }}>{currentPersona.icon}</span>
                            <h4 style={{ marginTop: 'var(--space-md)', marginBottom: 'var(--space-sm)' }}>
                                {currentPersona.name}
                            </h4>
                            <p className="text-sm text-muted">{currentPersona.description}</p>
                            <p className="text-sm text-muted" style={{ marginTop: 'var(--space-md)' }}>
                                Drag & drop assets or code here to add context
                            </p>
                        </div>
                    )}

                    {chatHistory.map(msg => (
                        <div
                            key={msg.id}
                            style={{
                                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                maxWidth: '85%'
                            }}
                        >
                            <div style={{
                                padding: 'var(--space-sm) var(--space-md)',
                                borderRadius: 'var(--radius-md)',
                                background: msg.role === 'user' ? 'var(--gradient-primary)' : 'var(--color-bg-tertiary)',
                                color: msg.role === 'user' ? 'white' : 'var(--color-text-primary)'
                            }}>
                                <p style={{ fontSize: 'var(--font-size-sm)', whiteSpace: 'pre-wrap' }}>{msg.content}</p>
                            </div>
                            <p className="text-xs text-muted" style={{ marginTop: 'var(--space-xs)', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                                {new Date(msg.timestamp).toLocaleTimeString()}
                            </p>
                        </div>
                    ))}

                    {isTyping && (
                        <div style={{ alignSelf: 'flex-start' }}>
                            <div style={{
                                padding: 'var(--space-sm) var(--space-md)',
                                borderRadius: 'var(--radius-md)',
                                background: 'var(--color-bg-tertiary)'
                            }}>
                                <Loader2 size={16} className="animate-spin" />
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div style={{
                    padding: 'var(--space-md)',
                    borderTop: '1px solid var(--color-border-default)',
                    background: 'var(--color-bg-primary)'
                }}>
                    <div className="flex gap-sm">
                        <textarea
                            ref={inputRef}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Ask anything about your mod..."
                            rows={1}
                            style={{
                                flex: 1,
                                padding: 'var(--space-sm) var(--space-md)',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid var(--color-border-default)',
                                background: 'var(--color-bg-secondary)',
                                color: 'var(--color-text-primary)',
                                resize: 'none',
                                fontFamily: 'inherit',
                                fontSize: 'var(--font-size-sm)'
                            }}
                        />
                        <button
                            className="btn btn-primary"
                            onClick={handleSend}
                            disabled={!inputValue.trim() || isTyping}
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default AIAssistant;
