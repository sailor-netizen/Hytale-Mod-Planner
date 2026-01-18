import React, { createContext, useContext, useState, useCallback } from 'react';

/**
 * ChatContext provides global state for the AI Assistant:
 * - Project reference (always current)
 * - Active view/step information
 * - Dropped context items (from drag-and-drop)
 * - Chat panel visibility state
 */

const ChatContext = createContext(null);

export function ChatContextProvider({ children, project, currentStep, updateProject }) {
    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const [contextItems, setContextItems] = useState([]);
    const [selectedPersona, setSelectedPersona] = useState('architect');
    const [chatHistory, setChatHistory] = useState([]);

    // Add a context item (from drag-and-drop or selection)
    const addContextItem = useCallback((item) => {
        setContextItems(prev => {
            // Prevent duplicates by id
            if (prev.find(i => i.id === item.id)) return prev;
            return [...prev, { ...item, addedAt: Date.now() }];
        });
    }, []);

    // Remove a context item
    const removeContextItem = useCallback((itemId) => {
        setContextItems(prev => prev.filter(i => i.id !== itemId));
    }, []);

    // Clear all context items
    const clearContextItems = useCallback(() => {
        setContextItems([]);
    }, []);

    // Toggle panel visibility
    const togglePanel = useCallback(() => {
        setIsPanelOpen(prev => !prev);
    }, []);

    // Add message to chat history
    const addMessage = useCallback((role, content, metadata = {}) => {
        const message = {
            id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            role, // 'user' | 'assistant' | 'system'
            content,
            timestamp: new Date().toISOString(),
            ...metadata
        };
        setChatHistory(prev => [...prev, message]);
        return message;
    }, []);

    // Clear chat history
    const clearChat = useCallback(() => {
        setChatHistory([]);
    }, []);

    // Build context summary for LLM
    const buildContextSummary = useCallback(() => {
        const summary = {
            project: {
                name: project?.customIdea?.name || project?.name || 'Untitled',
                type: project?.customIdea?.type || 'modpack',
                description: project?.customIdea?.description || '',
                assetCount: project?.assets?.length || 0
            },
            currentStep: currentStep,
            attachedItems: contextItems.map(item => ({
                type: item.type,
                name: item.data?.name || item.name,
                summary: item.data?.description || JSON.stringify(item.data).substring(0, 200)
            }))
        };
        return summary;
    }, [project, currentStep, contextItems]);

    const value = {
        // State
        isPanelOpen,
        contextItems,
        selectedPersona,
        chatHistory,
        project,
        currentStep,

        // Actions
        togglePanel,
        setIsPanelOpen,
        addContextItem,
        removeContextItem,
        clearContextItems,
        setSelectedPersona,
        addMessage,
        clearChat,
        buildContextSummary,
        updateProject
    };

    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChatContext() {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChatContext must be used within a ChatContextProvider');
    }
    return context;
}

// Persona configurations
export const PERSONAS = {
    architect: {
        id: 'architect',
        name: 'Architect',
        icon: '🏗️',
        description: 'Focuses on structure, assets, and mod organization',
        systemPrompt: `You are a Hytale Mod Architect. You help plan mod structures, asset hierarchies, and technical architecture. Be concise and practical.`
    },
    coder: {
        id: 'coder',
        name: 'Coder',
        icon: '💻',
        description: 'Focuses on Java/JavaScript code generation',
        systemPrompt: `You are a Hytale Mod Developer. You write clean, efficient Java server plugins and JavaScript client scripts. Follow Hytale API conventions.`
    },
    creative: {
        id: 'creative',
        name: 'Creative',
        icon: '🎨',
        description: 'Focuses on descriptions, lore, and naming',
        systemPrompt: `You are a Hytale Mod Creative Writer. You craft engaging descriptions, item lore, and immersive naming. Be creative but concise.`
    },
    general: {
        id: 'general',
        name: 'Assistant',
        icon: '🤖',
        description: 'General-purpose modding assistant',
        systemPrompt: `You are a helpful Hytale Mod Assistant. You can help with any aspect of mod development. Be helpful and concise.`
    }
};

export default ChatContext;
