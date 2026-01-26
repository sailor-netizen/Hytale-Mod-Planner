import React, { useState, useEffect, useRef } from 'react';
import { Code, FileCode, FileJson, Play, Wand2, Copy, Check, Save, RefreshCw, Download, ChevronDown } from 'lucide-react';
import llm from '@services/llmService';

const LANGUAGES = [
    { id: 'java', name: 'Java (Server)', icon: '☕', extension: '.java' },
    { id: 'javascript', name: 'JavaScript (Client)', icon: '📜', extension: '.js' },
    { id: 'json', name: 'JSON (Data)', icon: '📄', extension: '.json' }
];

// Template library with placeholders
const TEMPLATES = {
    java: {
        main: {
            name: 'Main Plugin',
            code: `package com.hytale.mods.{{PACKAGE_NAME}};

import com.hytale.server.plugin.Plugin;
import com.hytale.server.plugin.PluginInfo;
import com.hytale.server.event.EventHandler;

@PluginInfo(name = "{{MOD_NAME}}", version = "{{VERSION}}")
public class {{CLASS_NAME}} extends Plugin {
    @Override
    public void onEnable() {
        getLogger().info("{{MOD_NAME}} v{{VERSION}} loaded!");
        registerCommands();
        registerEvents();
    }

    @Override
    public void onDisable() {
        getLogger().info("{{MOD_NAME}} unloaded!");
    }

    private void registerCommands() {
        // TODO: Register commands here
    }

    private void registerEvents() {
        // TODO: Register event listeners here
    }
}`
        },
        command: {
            name: 'Command Handler',
            code: `package com.hytale.mods.{{PACKAGE_NAME}}.commands;

import com.hytale.server.command.Command;
import com.hytale.server.command.CommandExecutor;
import com.hytale.server.entity.Player;

public class {{CLASS_NAME}}Command implements CommandExecutor {
    @Command(name = "{{COMMAND_NAME}}", description = "{{DESCRIPTION}}")
    public void execute(Player player, String[] args) {
        if (args.length == 0) {
            player.sendMessage("Usage: /{{COMMAND_NAME}} <args>");
            return;
        }
        
        // TODO: Implement command logic
        player.sendMessage("Command executed!");
    }
}`
        },
        item: {
            name: 'Item Class',
            code: `package com.hytale.mods.{{PACKAGE_NAME}}.items;

import com.hytale.server.item.Item;
import com.hytale.server.item.ItemInfo;
import com.hytale.server.entity.Player;

@ItemInfo(id = "{{ITEM_ID}}", name = "{{ITEM_NAME}}")
public class {{CLASS_NAME}} extends Item {
    public {{CLASS_NAME}}() {
        super();
        setMaxStackSize(64);
        setDurability(100);
    }

    @Override
    public void onUse(Player player) {
        // TODO: Implement item use logic
        player.sendMessage("Used {{ITEM_NAME}}!");
    }
}`
        },
        entity: {
            name: 'Entity Class',
            code: `package com.hytale.mods.{{PACKAGE_NAME}}.entities;

import com.hytale.server.entity.Entity;
import com.hytale.server.entity.EntityInfo;
import com.hytale.server.world.World;

@EntityInfo(id = "{{ENTITY_ID}}", name = "{{ENTITY_NAME}}")
public class {{CLASS_NAME}} extends Entity {
    public {{CLASS_NAME}}(World world) {
        super(world);
        setHealth(20.0);
        setSpeed(0.3);
    }

    @Override
    public void onTick() {
        // TODO: Implement AI logic
    }

    @Override
    public void onDamage(Entity source, double amount) {
        // TODO: Handle damage
        super.onDamage(source, amount);
    }
}`
        }
    },
    javascript: {
        main: {
            name: 'Client Entry',
            code: `// {{MOD_NAME}} Client Script
// Version: {{VERSION}}

const MOD_NAME = "{{MOD_NAME}}";
const MOD_VERSION = "{{VERSION}}";

export function onLoad() {
    console.log(\`[\${MOD_NAME}] v\${MOD_VERSION} loaded!\`);
    initializeUI();
    registerInputHandlers();
}

export function onUnload() {
    console.log(\`[\${MOD_NAME}] unloaded!\`);
    cleanup();
}

function initializeUI() {
    // TODO: Initialize UI components
}

function registerInputHandlers() {
    // TODO: Register input handlers
}

function cleanup() {
    // TODO: Cleanup resources
}

export function onTick(deltaTime) {
    // Called every frame
}`
        },
        ui: {
            name: 'UI Screen',
            code: `// {{MOD_NAME}} - {{CLASS_NAME}} UI Screen

import { createScreen, createElement, Text, Button, Panel } from 'hytale-ui';

export class {{CLASS_NAME}}Screen {
    constructor() {
        this.screen = null;
        this.isVisible = false;
    }

    create() {
        this.screen = createScreen({
            id: '{{SCREEN_ID}}',
            title: '{{SCREEN_TITLE}}'
        });

        const panel = createElement(Panel, {
            x: 100, y: 100,
            width: 400, height: 300,
            children: [
                createElement(Text, { text: '{{SCREEN_TITLE}}', fontSize: 24 }),
                createElement(Button, {
                    text: 'Close',
                    onClick: () => this.hide()
                })
            ]
        });

        this.screen.addChild(panel);
        return this.screen;
    }

    show() {
        if (!this.screen) this.create();
        this.screen.show();
        this.isVisible = true;
    }

    hide() {
        this.screen?.hide();
        this.isVisible = false;
    }
}`
        },
        input: {
            name: 'Input Handler',
            code: `// {{MOD_NAME}} - Input Handler

import { InputManager, KeyCode } from 'hytale-input';

class {{CLASS_NAME}}InputHandler {
    constructor() {
        this.bindings = new Map();
        this.setupBindings();
    }

    setupBindings() {
        // Register key bindings
        this.bind(KeyCode.E, 'interact', this.onInteract.bind(this));
        this.bind(KeyCode.Tab, 'inventory', this.onInventory.bind(this));
    }

    bind(key, action, callback) {
        InputManager.onKeyDown(key, callback);
        this.bindings.set(action, { key, callback });
    }

    onInteract() {
        console.log('Interact pressed');
        // TODO: Handle interaction
    }

    onInventory() {
        console.log('Inventory pressed');
        // TODO: Toggle inventory
    }

    destroy() {
        this.bindings.forEach(({ key, callback }) => {
            InputManager.offKeyDown(key, callback);
        });
        this.bindings.clear();
    }
}

export default {{CLASS_NAME}}InputHandler;`
        }
    },
    json: {
        config: {
            name: 'Mod Config',
            code: `{
    "name": "{{MOD_NAME}}",
    "version": "{{VERSION}}",
    "description": "{{DESCRIPTION}}",
    "author": "{{AUTHOR}}",
    "license": "MIT",
    "main": {
        "server": "src/server/Main.java",
        "client": "src/client/main.js"
    },
    "dependencies": [],
    "assets": []
}`
        },
        item: {
            name: 'Item Definition',
            code: `{
    "type": "item",
    "id": "{{ITEM_ID}}",
    "name": "{{ITEM_NAME}}",
    "description": "{{DESCRIPTION}}",
    "maxStackSize": 64,
    "rarity": "common",
    "model": "models/items/{{ITEM_ID}}.blockymodel",
    "texture": "textures/items/{{ITEM_ID}}.png",
    "attributes": {
        "damage": 5,
        "attackSpeed": 1.2
    }
}`
        },
        recipe: {
            name: 'Crafting Recipe',
            code: `{
    "type": "crafting_shaped",
    "id": "{{RECIPE_ID}}",
    "pattern": [
        " A ",
        " B ",
        " B "
    ],
    "key": {
        "A": { "item": "hytale:diamond" },
        "B": { "item": "hytale:stick" }
    },
    "result": {
        "item": "{{MOD_ID}}:{{ITEM_ID}}",
        "count": 1
    }
}`
        }
    }
};

// Basic syntax highlighting patterns
const SYNTAX_PATTERNS = {
    java: [
        { pattern: /(\/\/.*$)/gm, class: 'comment' },
        { pattern: /(\/\*[\s\S]*?\*\/)/gm, class: 'comment' },
        { pattern: /("(?:[^"\\]|\\.)*")/g, class: 'string' },
        { pattern: /\b(public|private|protected|class|interface|extends|implements|import|package|return|void|static|final|new|if|else|for|while|try|catch|throw|throws)\\b/g, class: 'keyword' },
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
    const [selectedTemplate, setSelectedTemplate] = useState('main');
    const [showTemplateMenu, setShowTemplateMenu] = useState(false);
    const editorRef = useRef(null);

    // Context for template injection
    function getContext() {
        const modName = project.customIdea?.name || 'MyMod';
        const safeName = modName.replace(/[^a-zA-Z0-9]/g, '');
        const assetName = selectedAsset?.name || modName;
        const safeAssetName = assetName.replace(/[^a-zA-Z0-9]/g, '');

        return {
            MOD_NAME: modName,
            MOD_ID: safeName.toLowerCase(),
            PACKAGE_NAME: safeName.toLowerCase(),
            CLASS_NAME: selectedAsset ? safeAssetName : 'Main',
            VERSION: project.customizations?.descriptions?.version || '1.0.0',
            AUTHOR: project.customizations?.descriptions?.author || 'Unknown',
            DESCRIPTION: project.customIdea?.description || '',
            ITEM_ID: safeAssetName.toLowerCase(),
            ITEM_NAME: assetName,
            ENTITY_ID: safeAssetName.toLowerCase(),
            ENTITY_NAME: assetName,
            COMMAND_NAME: safeAssetName.toLowerCase(),
            SCREEN_ID: `${safeName.toLowerCase()}_${safeAssetName.toLowerCase()}`,
            SCREEN_TITLE: assetName,
            RECIPE_ID: `${safeAssetName.toLowerCase()}_recipe`
        };
    }

    function injectContext(template) {
        const context = getContext();
        let result = template;
        Object.entries(context).forEach(([key, value]) => {
            result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
        });
        return result;
    }

    // Load code from project when asset or language changes
    useEffect(() => {
        if (selectedAsset) {
            const assetCode = project.generatedCode?.[selectedAsset.id]?.[language] || '';
            if (assetCode) {
                setCode(assetCode);
            } else {
                // Auto-select appropriate template based on asset type
                const templateId = getDefaultTemplateForAsset(selectedAsset);
                setSelectedTemplate(templateId);
                applyTemplate(templateId);
            }
        } else {
            const mainCode = project.generatedCode?.main?.[language] || '';
            if (mainCode) {
                setCode(mainCode);
            } else {
                setSelectedTemplate('main');
                applyTemplate('main');
            }
        }
    }, [selectedAsset, language]);

    function getDefaultTemplateForAsset(asset) {
        if (!asset) return 'main';
        const type = asset.type?.toLowerCase() || '';
        const category = asset.category?.toLowerCase() || '';

        if (category === 'model' || type.includes('item') || type.includes('weapon') || type.includes('tool')) {
            return language === 'json' ? 'item' : 'item';
        }
        if (type.includes('entity') || type.includes('creature') || type.includes('mob')) {
            return 'entity';
        }
        if (type.includes('ui') || type.includes('screen') || type.includes('menu')) {
            return language === 'javascript' ? 'ui' : 'main';
        }
        return 'main';
    }

    function applyTemplate(templateId) {
        const template = TEMPLATES[language]?.[templateId];
        if (template) {
            setCode(injectContext(template.code));
            setSelectedTemplate(templateId);
        }
        setShowTemplateMenu(false);
    }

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

    function downloadFile() {
        const context = getContext();
        const langConfig = LANGUAGES.find(l => l.id === language);
        const filename = `${context.CLASS_NAME}${langConfig?.extension || '.txt'}`;

        const blob = new Blob([code], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    const availableTemplates = Object.entries(TEMPLATES[language] || {});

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
                    {/* Template Selector */}
                    <div style={{ position: 'relative' }}>
                        <button
                            className="btn btn-secondary"
                            onClick={() => setShowTemplateMenu(!showTemplateMenu)}
                        >
                            <FileCode size={16} />
                            {TEMPLATES[language]?.[selectedTemplate]?.name || 'Template'}
                            <ChevronDown size={14} />
                        </button>
                        {showTemplateMenu && (
                            <div
                                className="card"
                                style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    marginTop: 'var(--space-xs)',
                                    minWidth: '180px',
                                    zIndex: 100,
                                    padding: 'var(--space-xs)'
                                }}
                            >
                                {availableTemplates.map(([id, template]) => (
                                    <button
                                        key={id}
                                        className={`btn btn-ghost w-full text-left ${selectedTemplate === id ? 'btn-primary' : ''}`}
                                        style={{ justifyContent: 'flex-start', marginBottom: 'var(--space-xs)' }}
                                        onClick={() => applyTemplate(id)}
                                    >
                                        {template.name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button className="btn btn-secondary" onClick={generateCode} disabled={generating}>
                        {generating ? <RefreshCw size={16} className="animate-spin" /> : <Wand2 size={16} />}
                        {generating ? 'Generating...' : 'AI Generate'}
                    </button>
                    <button className="btn btn-secondary" onClick={copyCode}>
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                        {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button className="btn btn-secondary" onClick={downloadFile} title="Download file">
                        <Download size={16} />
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
