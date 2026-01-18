/**
 * LLM Service
 * Unified interface for OpenAI, Anthropic, and Ollama
 */

import db from './localDatabase';

const PROVIDERS = {
    openai: { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'] },
    anthropic: { name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'] },
    ollama: { name: 'Ollama (Local)', baseUrl: 'http://localhost:11434/api', models: ['llama2', 'mistral', 'codellama', 'mixtral'] }
};

class LLMService {
    constructor() {
        this.provider = 'openai';
        this.model = 'gpt-4';
        this.apiKey = null;
        this.initialized = false;
    }

    async init() {
        const settings = await db.getAllSettings();
        this.provider = settings.llmProvider || 'openai';
        this.model = settings.llmModel || PROVIDERS[this.provider]?.models[0] || 'gpt-4';
        this.apiKey = settings.llmApiKey || null;
        this.initialized = true;
    }

    async setProvider(provider, model, apiKey) {
        this.provider = provider;
        this.model = model || PROVIDERS[provider]?.models[0];
        this.apiKey = apiKey;
        await db.setSetting('llmProvider', provider);
        await db.setSetting('llmModel', this.model);
        if (apiKey) await db.setSetting('llmApiKey', apiKey);
    }

    async complete(prompt, options = {}) {
        if (!this.initialized) await this.init();
        const { temperature = 0.7, maxTokens = 2000, systemPrompt = null } = options;

        switch (this.provider) {
            case 'openai': return this.completeOpenAI(prompt, { temperature, maxTokens, systemPrompt });
            case 'anthropic': return this.completeAnthropic(prompt, { temperature, maxTokens, systemPrompt });
            case 'ollama': return this.completeOllama(prompt, { temperature, maxTokens, systemPrompt });
            default: throw new Error(`Unknown provider: ${this.provider}`);
        }
    }

    async completeOpenAI(prompt, options) {
        const messages = [];
        if (options.systemPrompt) messages.push({ role: 'system', content: options.systemPrompt });
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(`${PROVIDERS.openai.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
            body: JSON.stringify({ model: this.model, messages, temperature: options.temperature, max_tokens: options.maxTokens })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
        }
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }

    async completeAnthropic(prompt, options) {
        const system = options.systemPrompt || 'You are a helpful assistant for Hytale mod development.';
        const response = await fetch(`${PROVIDERS.anthropic.baseUrl}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': this.apiKey, 'anthropic-version': '2023-06-01' },
            body: JSON.stringify({ model: this.model, max_tokens: options.maxTokens, system, messages: [{ role: 'user', content: prompt }] })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `Anthropic API error: ${response.status}`);
        }
        const data = await response.json();
        return data.content[0]?.text || '';
    }

    async completeOllama(prompt, options) {
        const fullPrompt = options.systemPrompt ? `${options.systemPrompt}\n\nUser: ${prompt}\n\nAssistant:` : prompt;
        const response = await fetch(`${PROVIDERS.ollama.baseUrl}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: this.model, prompt: fullPrompt, stream: false, options: { temperature: options.temperature, num_predict: options.maxTokens } })
        });

        if (!response.ok) throw new Error(`Ollama API error: ${response.status}`);
        const data = await response.json();
        return data.response || '';
    }

    async generateIdeas(context, trendingData, count = 5) {
        const systemPrompt = `You are a creative Hytale mod designer. Generate unique, production-quality mod ideas. HYTALE SPECS: Server-side = Java plugins, Client-side = JavaScript, Data = JSON, Models = Blockbench .blockymodel, Art = Modern voxel with retro pixel aesthetic, Texel = 64px/unit avatars, 32px/unit blocks.`;
        const prompt = `Based on trending mods: ${JSON.stringify(trendingData, null, 2)}\n\nContext: ${context}\n\nGenerate ${count} unique Hytale mod ideas with: name, type, description, features (3-5), assetRequirements, targetAudience, monetizationPotential. Respond as JSON array.`;
        const response = await this.complete(prompt, { systemPrompt, temperature: 0.8 });
        try {
            const match = response.match(/\[[\s\S]*\]/);
            return match ? JSON.parse(match[0]) : [];
        } catch { return []; }
    }

    async generateAssetList(idea) {
        const systemPrompt = `You are a Hytale asset planner. SPECS: Models = cuboids/planes, .blockymodel; Textures = 32px multiples; Animations = .blockyanim.`;
        const prompt = `Create asset list for: ${JSON.stringify(idea)}\n\nFor each asset: name, category (model/texture/animation/sound/data), type, specifications, priority (high/medium/low), estimatedHours, dependencies. Respond as JSON array.`;
        const response = await this.complete(prompt, { systemPrompt, temperature: 0.3 });
        try {
            const match = response.match(/\[[\s\S]*\]/);
            return match ? JSON.parse(match[0]) : [];
        } catch { return []; }
    }

    async generateCode(assetSpec, type = 'java') {
        const systemPrompt = `You are a Hytale mod developer. Generate production-ready code. Java = Java 25, Hytale plugin API. JS = ES6+. JSON = Hytale data schemas.`;
        const instructions = { java: 'Generate Java server plugin code.', javascript: 'Generate JavaScript client code.', json: 'Generate JSON data asset.' };
        const prompt = `${instructions[type] || instructions.java}\n\nSpec: ${JSON.stringify(assetSpec)}\n\nProvide complete code with imports, implementation, comments, error handling.`;
        return this.complete(prompt, { systemPrompt, temperature: 0.2, maxTokens: 4000 });
    }

    /**
     * Chat with conversation history support
     * @param {Array} messages - Array of {role: 'user'|'assistant'|'system', content: string}
     * @param {Object} options - {temperature, maxTokens, systemPrompt}
     */
    async chat(messages, options = {}) {
        if (!this.initialized) await this.init();
        const { temperature = 0.7, maxTokens = 2000, systemPrompt = null } = options;

        // Prepend system message if provided
        const allMessages = [];
        if (systemPrompt) {
            allMessages.push({ role: 'system', content: systemPrompt });
        }
        allMessages.push(...messages.filter(m => m.role !== 'system'));

        switch (this.provider) {
            case 'openai': return this.chatOpenAI(allMessages, { temperature, maxTokens });
            case 'anthropic': return this.chatAnthropic(allMessages, systemPrompt, { temperature, maxTokens });
            case 'ollama': return this.chatOllama(allMessages, { temperature, maxTokens });
            default: throw new Error(`Unknown provider: ${this.provider}`);
        }
    }

    async chatOpenAI(messages, options) {
        const response = await fetch(`${PROVIDERS.openai.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
            body: JSON.stringify({ model: this.model, messages, temperature: options.temperature, max_tokens: options.maxTokens })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
        }
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }

    async chatAnthropic(messages, systemPrompt, options) {
        const system = systemPrompt || messages.find(m => m.role === 'system')?.content || 'You are a helpful Hytale mod assistant.';
        const userMessages = messages.filter(m => m.role !== 'system');

        const response = await fetch(`${PROVIDERS.anthropic.baseUrl}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': this.apiKey, 'anthropic-version': '2023-06-01' },
            body: JSON.stringify({ model: this.model, max_tokens: options.maxTokens, system, messages: userMessages })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `Anthropic API error: ${response.status}`);
        }
        const data = await response.json();
        return data.content[0]?.text || '';
    }

    async chatOllama(messages, options) {
        const response = await fetch(`${PROVIDERS.ollama.baseUrl}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: this.model, messages, stream: false, options: { temperature: options.temperature, num_predict: options.maxTokens } })
        });

        if (!response.ok) throw new Error(`Ollama API error: ${response.status}`);
        const data = await response.json();
        return data.message?.content || '';
    }

    getProviders() { return PROVIDERS; }
    getCurrentConfig() { return { provider: this.provider, model: this.model, hasApiKey: !!this.apiKey }; }
}

const llm = new LLMService();
export default llm;
