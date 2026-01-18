import React, { useState, useEffect, useRef } from 'react';
import { Code, FileCode, FileJson, Play, Wand2, Copy, Check, Save, RefreshCw } from 'lucide-react';
import llm from '@services/llmService';

const LANGUAGES = [
    { id: 'java', name: 'Java (Server)', icon: '☕', extension: '.java' },
    { id: 'javascript', name: 'JavaScript (Client)', icon: '📜', extension: '.js' },
    { id: 'json', name: 'JSON (Data)', icon: '📄', extension: '.json' }
];

// Basic syntax highlighting patterns
const SYNTAX_PATTERNS = {
    java: [
        { pattern: /(\/\/.*$)/gm, class: 'comment' },
        { pattern: /(\/\*[\s\S]*?\*\/)/gm, class: 'comment' },
        { pattern: /("(?:[^"\\]|\\.)*")/g, class: 'string' },
        { pattern: /\b(public|private|protected|class|interface|extends|implements|import|package|return|void|static|final|new|if|else|for|while|try|catch|throw|throws)\b/g, class: 'keyword' },
        { pattern: /\b(int|long|double|float|boolean|String|Object)\b/g, class: 'type' },
        { pattern: /@\w+/g, class: 'annotation' }
    ],
    javascript: [
        { pattern: /(\/\/.*$)/gm, class: 'comment' },
        { pattern: /(\/\*[\s\S]*?\*\/)/gm, class: 'comment' },
        { pattern: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, class: 'string' },
        { pattern: /\b(const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|new)\b/g, class: 'keyword' },
        { pattern: /\b(true|false|null|undefined)\b/g, class: 'literal' }
    ],
    json: [
        { pattern: /("(?:[^"\\]|\\.)*")(?=\s*:)/g, class: 'key' },
        { pattern: /:\s*("(?:[^"\\]|\\.)*")/g, class: 'string' },
        { pattern: /:\s*(\d+\.?\d*)/g, class: 'number' },
        { pattern: /:\s*(true|false|null)/g, class: 'literal' }
    ]
};

function ScriptEditor({ project, updateProject, selectedAsset }) {
    const [language, setLanguage] = useState('java');
    const [code, setCode] = useState('');
    const [generating, setGenerating] = useState(false);
    const [copied, setCopied] = useState(false);
    const [saved, setSaved] = useState(false);
    const editorRef = useRef(null);

    // Load code from project when asset or language changes
    useEffect(() => {
        if (selectedAsset) {
            const assetCode = project.generatedCode?.[selectedAsset.id]?.[language] || '';
            setCode(assetCode);
        } else {
            setCode(project.generatedCode?.main?.[language] || getDefaultCode(language));
        }
    }, [selectedAsset, language, project.generatedCode]);

    function getDefaultCode(lang) {
        const name = project.customIdea?.name || 'HytaleMod';
        const safeName = name.replace(/[^a-zA-Z0-9]/g, '');

        if (lang === 'java') {
            return `package com.hytale.mods.${safeName.toLowerCase()};

import com.hytale.server.plugin.Plugin;
import com.hytale.server.plugin.PluginInfo;

@PluginInfo(name = "${name}", version = "1.0.0")
public class Main extends Plugin {
    @Override
    public void onEnable() {
        getLogger().info("${name} loaded!");
        // TODO: Initialize your mod here
    }

    @Override
    public void onDisable() {
        getLogger().info("${name} unloaded!");
    }
}`;
        } else if (lang === 'javascript') {
            return `// ${name} Client Script
// Hytale Mod Planner Generated

const MOD_NAME = "${name}";

export function onLoad() {
    console.log(\`[\${MOD_NAME}] Client script loaded\`);
    // TODO: Initialize client-side features
}

export function onUnload() {
    console.log(\`[\${MOD_NAME}] Client script unloaded\`);
}

// Event handlers
export function onPlayerJoin(player) {
    console.log(\`[\${MOD_NAME}] Player joined: \${player.name}\`);
}`;
        } else {
            return JSON.stringify({
                name: name,
                version: "1.0.0",
                description: project.customIdea?.description || "",
                author: project.customizations?.descriptions?.author || "",
                dependencies: []
            }, null, 2);
        }
    }

    async function generateCode() {
        if (!project.customIdea) return;
        setGenerating(true);
        try {
            const spec = selectedAsset || { name: project.customIdea.name, type: project.customIdea.type };
            const generated = await llm.generateCode(spec, language);
            setCode(generated);
        } catch (err) {
            console.error('Code generation failed:', err);
        }
        setGenerating(false);
    }

    function saveCode() {
        const key = selectedAsset?.id || 'main';
        const generatedCode = { ...project.generatedCode } || {};
        if (!generatedCode[key]) generatedCode[key] = {};
        generatedCode[key][language] = code;
        updateProject({ generatedCode });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    }

    async function copyCode() {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    function highlightCode(code, lang) {
        if (!code) return '';
        let highlighted = code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        const patterns = SYNTAX_PATTERNS[lang] || [];
        patterns.forEach(({ pattern, class: className }) => {
            highlighted = highlighted.replace(pattern, `<span class="syntax-${className}">$1</span>`);
        });

        return highlighted;
    }

    return (
        <div className="animate-slide-up">
            <div className="flex items-center justify-between mb-lg">
                <div>
                    <h3 style={{ marginBottom: 'var(--space-xs)' }}>
                        {selectedAsset ? `Code for: ${selectedAsset.name}` : 'Main Script'}
                    </h3>
                    <p className="text-sm text-muted">
                        {LANGUAGES.find(l => l.id === language)?.name}
                    </p>
                </div>
                <div className="flex gap-sm">
                    <button className="btn btn-secondary" onClick={generateCode} disabled={generating}>
                        {generating ? <RefreshCw size={16} className="animate-spin" /> : <Wand2 size={16} />}
                        {generating ? 'Generating...' : 'AI Generate'}
                    </button>
                    <button className="btn btn-secondary" onClick={copyCode}>
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                        {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button className="btn btn-primary" onClick={saveCode}>
                        {saved ? <Check size={16} /> : <Save size={16} />}
                        {saved ? 'Saved!' : 'Save'}
                    </button>
                </div>
            </div>

            {/* Language Tabs */}
            <div className="tabs mb-md">
                {LANGUAGES.map(lang => (
                    <button
                        key={lang.id}
                        className={`tab ${language === lang.id ? 'active' : ''}`}
                        onClick={() => setLanguage(lang.id)}
                    >
                        <span style={{ marginRight: '0.5rem' }}>{lang.icon}</span>
                        {lang.name}
                    </button>
                ))}
            </div>

            {/* Editor */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', minHeight: '500px' }}>
                    {/* Line Numbers */}
                    <div style={{
                        padding: 'var(--space-md)',
                        paddingRight: 'var(--space-sm)',
                        background: 'var(--color-bg-primary)',
                        borderRight: '1px solid var(--color-border-default)',
                        fontFamily: 'monospace',
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-text-muted)',
                        textAlign: 'right',
                        userSelect: 'none',
                        lineHeight: '1.5'
                    }}>
                        {code.split('\n').map((_, i) => (
                            <div key={i}>{i + 1}</div>
                        ))}
                    </div>

                    {/* Code Area */}
                    <div style={{ flex: 1, position: 'relative' }}>
                        <textarea
                            ref={editorRef}
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            spellCheck={false}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                padding: 'var(--space-md)',
                                fontFamily: 'monospace',
                                fontSize: 'var(--font-size-sm)',
                                lineHeight: '1.5',
                                background: 'transparent',
                                color: 'transparent',
                                caretColor: 'var(--color-text-primary)',
                                border: 'none',
                                outline: 'none',
                                resize: 'none',
                                zIndex: 2
                            }}
                        />
                        <pre
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                padding: 'var(--space-md)',
                                margin: 0,
                                fontFamily: 'monospace',
                                fontSize: 'var(--font-size-sm)',
                                lineHeight: '1.5',
                                background: 'var(--color-bg-tertiary)',
                                color: 'var(--color-text-primary)',
                                overflow: 'auto',
                                whiteSpace: 'pre-wrap',
                                wordWrap: 'break-word',
                                zIndex: 1
                            }}
                            dangerouslySetInnerHTML={{ __html: highlightCode(code, language) }}
                        />
                    </div>
                </div>
            </div>

            {/* Syntax Highlighting Styles */}
            <style>{`
                .syntax-keyword { color: #c678dd; }
                .syntax-string { color: #98c379; }
                .syntax-comment { color: #5c6370; font-style: italic; }
                .syntax-type { color: #e5c07b; }
                .syntax-annotation { color: #61afef; }
                .syntax-literal { color: #d19a66; }
                .syntax-key { color: #61afef; }
                .syntax-number { color: #d19a66; }
            `}</style>
        </div>
    );
}

export default ScriptEditor;
