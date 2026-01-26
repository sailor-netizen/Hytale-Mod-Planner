/**
 * LLM Service
 * Unified interface for multiple AI providers
 * Supports: OpenAI, Anthropic, Google Gemini, Antigravity, Groq, OpenRouter, Ollama
 */

import db from './localDatabase';

const PROVIDERS = {
    openai: {
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        models: ['gpt-4o', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo'],
        requiresKey: true
    },
    anthropic: {
        name: 'Anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        models: ['claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'],
        requiresKey: true
    },
    google: {
        name: 'Google Gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
        requiresKey: true,
        authType: 'google'
    },
    antigravity: {
        name: 'Antigravity (Google)',
        baseUrl: 'https://api.antigravity.dev/v1',
        models: ['antigravity-4', 'antigravity-3.5', 'antigravity-fast'],
        requiresKey: true,
        authType: 'google'
    },
    groq: {
        name: 'Groq',
        baseUrl: 'https://api.groq.com/openai/v1',
        models: ['llama-3.1-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it'],
        requiresKey: true
    },
    openrouter: {
        name: 'OpenRouter',
        baseUrl: 'https://openrouter.ai/api/v1',
        models: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o', 'google/gemini-pro-1.5', 'meta-llama/llama-3.1-70b-instruct'],
        requiresKey: true
    },
    ollama: {
        name: 'Ollama (Local)',
        baseUrl: 'http://localhost:11434/api',
        models: ['llama3.1', 'llama2', 'mistral', 'codellama', 'mixtral', 'deepseek-coder'],
        requiresKey: false
    }
};

class LLMService {
    constructor() {
        this.provider = 'openai';
        this.model = 'gpt-4';
        this.apiKey = null;
        this.accessToken = null;
        this.refreshToken = null;
        this.tokenExpiresAt = 0;
        this.clientId = null;
        this.clientSecret = null;
        this.initialized = false;
        this.antigravityEndpoint = 'https://generativelanguage.googleapis.com/v1beta';
    }

    async init() {
        const settings = await db.getAllSettings();
        this.provider = settings.llmProvider || 'openai';
        this.model = settings.llmModel || PROVIDERS[this.provider]?.models[0] || 'gpt-4';
        this.apiKey = settings.llmApiKey || null;
        this.accessToken = settings.llmAccessToken || null;
        this.initialized = true;
        await this.loadTokens(); // Load secure refresh tokens
    }

    async setProvider(provider, model, apiKey, accessToken, refreshToken, clientId, clientSecret) {
        this.provider = provider;
        this.model = model || PROVIDERS[provider]?.models[0];

        // Update credentials
        if (apiKey !== undefined) this.apiKey = apiKey;
        if (accessToken !== undefined) this.accessToken = accessToken;
        if (clientId !== undefined) this.clientId = clientId;
        if (clientSecret !== undefined) this.clientSecret = clientSecret;
        if (refreshToken !== undefined) this.refreshToken = refreshToken;

        // Persist non-secure settings
        await db.setSetting('llmProvider', provider);
        await db.setSetting('llmModel', this.model);
        if (this.clientId) await db.setSetting('googleClientId', this.clientId);
        // Client Secret should ideally act like a password, but we'll save it for now since the user inputs it.
        // In a real app, we might want to put this in secure storage too if it's considered highly sensitive,
        // but often 'Application Secrets' for installed apps are semi-public.
        if (this.clientSecret) await db.setSetting('googleClientSecret', this.clientSecret);

        if (apiKey) await db.setSetting('llmApiKey', apiKey);

        // Securely store Access/Refresh tokens
        if (accessToken) await db.setSetting('llmAccessToken', accessToken); // Access tokens are short lived, ok in DB? Better in memory.
        // Actually, let's keep access token in DB for persistence across restarts (until expiry), 
        // but Refresh Token MUST go to secure storage.
        if (refreshToken && window.electronAPI?.secure) {
            await window.electronAPI.secure.save('google_refresh_token', refreshToken);
        }
    }

    async loadTokens() {
        if (!window.electronAPI?.secure) return;
        this.refreshToken = await window.electronAPI.secure.get('google_refresh_token');
        this.clientId = await db.getSetting('googleClientId');
        this.clientSecret = await db.getSetting('googleClientSecret');

        // If we have a refresh token but no access token (or it's expired), force refresh on next call
        // We don't necessarily need to refresh *now*, just when needed.
    }

    async getValidToken() {
        // 1. If we have a valid access token, use it
        if (this.accessToken && this.tokenExpiresAt > Date.now()) {
            return this.accessToken;
        }

        // 2. If we have a refresh token, try to refresh
        if (this.refreshToken && this.clientId && this.clientSecret) {
            console.log('[LLM] Refreshing token...');
            const result = await window.electronAPI.auth.refreshToken({
                clientId: this.clientId,
                clientSecret: this.clientSecret,
                refreshToken: this.refreshToken
            });

            if (result.success) {
                this.accessToken = result.tokens.access_token;
                this.tokenExpiresAt = Date.now() + (result.tokens.expires_in * 1000) - 60000; // Buffer 60s

                // Save new access token
                await db.setSetting('llmAccessToken', this.accessToken);
                return this.accessToken;
            } else {
                console.error('[LLM] Refresh failed:', result.error);
                // If refresh failed (e.g. revoked), clear tokens
                this.logoutGoogle();
            }
        }

        // 3. Fallback to existing (potentially expired) or null, let the API call fail naturally
        return this.accessToken;
    }

    async logoutGoogle() {
        this.accessToken = null;
        this.refreshToken = null;
        this.tokenExpiresAt = 0;
        await db.setSetting('llmAccessToken', '');
        if (window.electronAPI?.secure) {
            await window.electronAPI.secure.delete('google_refresh_token');
        }
    }

    async complete(prompt, options = {}) {
        if (!this.initialized) await this.init();
        const { temperature = 0.7, maxTokens = 2000, systemPrompt = null } = options;

        switch (this.provider) {
            case 'openai':
            case 'groq':
            case 'openrouter':
                return this.completeOpenAICompatible(prompt, { temperature, maxTokens, systemPrompt });
            case 'anthropic':
                return this.completeAnthropic(prompt, { temperature, maxTokens, systemPrompt });
            case 'google':
            case 'antigravity':
                return this.completeGoogle(prompt, { temperature, maxTokens, systemPrompt });
            case 'ollama':
                return this.completeOllama(prompt, { temperature, maxTokens, systemPrompt });
            default:
                throw new Error(`Unknown provider: ${this.provider}`);
        }
    }

    /**
     * OpenAI-compatible API (works for OpenAI, Groq, OpenRouter)
     */
    async completeOpenAICompatible(prompt, options) {
        const baseUrl = PROVIDERS[this.provider].baseUrl;
        const messages = [];
        if (options.systemPrompt) messages.push({ role: 'system', content: options.systemPrompt });
        messages.push({ role: 'user', content: prompt });

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
        };

        // OpenRouter requires additional headers
        if (this.provider === 'openrouter') {
            headers['HTTP-Referer'] = 'https://hytalemodplanner.app';
            headers['X-Title'] = 'Hytale Mod Planner';
        }

        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ model: this.model, messages, temperature: options.temperature, max_tokens: options.maxTokens })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `${this.provider} API error: ${response.status}`);
        }
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }

    /**
     * Google Gemini / Antigravity API
     */
    async completeGoogle(prompt, options) {
        const baseUrl = PROVIDERS[this.provider].baseUrl;
        const contents = [{ role: 'user', parts: [{ text: prompt }] }];

        if (options.systemPrompt) {
            contents.unshift({ role: 'model', parts: [{ text: options.systemPrompt }] });
        }

        const validToken = await this.getValidToken();
        const url = `${baseUrl}/models/${this.model}:generateContent` + (validToken ? '' : `?key=${this.apiKey}`);
        const headers = { 'Content-Type': 'application/json' };
        if (validToken) {
            headers['Authorization'] = `Bearer ${validToken}`;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                contents,
                generationConfig: {
                    temperature: options.temperature,
                    maxOutputTokens: options.maxTokens
                }
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `${this.provider} API error: ${response.status}`);
        }
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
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
            case 'openai':
            case 'groq':
            case 'openrouter':
                return this.chatOpenAICompatible(allMessages, { temperature, maxTokens });
            case 'anthropic':
                return this.chatAnthropic(allMessages, systemPrompt, { temperature, maxTokens });
            case 'google':
            case 'antigravity':
                return this.chatGoogle(allMessages, { temperature, maxTokens });
            case 'ollama':
                return this.chatOllama(allMessages, { temperature, maxTokens });
            default:
                throw new Error(`Unknown provider: ${this.provider}`);
        }
    }

    async chatOpenAICompatible(messages, options) {
        const baseUrl = PROVIDERS[this.provider].baseUrl;
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
        };

        if (this.provider === 'openrouter') {
            headers['HTTP-Referer'] = 'https://hytalemodplanner.app';
            headers['X-Title'] = 'Hytale Mod Planner';
        }

        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ model: this.model, messages, temperature: options.temperature, max_tokens: options.maxTokens })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `${this.provider} API error: ${response.status}`);
        }
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }

    async chatGoogle(messages, options) {
        const baseUrl = PROVIDERS[this.provider].baseUrl;
        const contents = messages
            .filter(m => m.role !== 'system')
            .map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            }));

        const validToken = await this.getValidToken();
        const url = `${baseUrl}/models/${this.model}:generateContent` + (validToken ? '' : `?key=${this.apiKey}`);
        const headers = { 'Content-Type': 'application/json' };
        if (validToken) {
            headers['Authorization'] = `Bearer ${validToken}`;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                contents,
                generationConfig: {
                    temperature: options.temperature,
                    maxOutputTokens: options.maxTokens
                }
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `${this.provider} API error: ${response.status}`);
        }
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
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

    /**
     * Change model without changing provider
     */
    async setModel(model) {
        this.model = model;
        await db.setSetting('llmModel', model);
    }

    /**
     * Verify LLM connection by sending a minimal test prompt
     * @returns {Promise<{valid: boolean, error?: string, provider?: string, model?: string}>}
     */
    async verifyConnection() {
        if (!this.initialized) await this.init();

        const providerConfig = PROVIDERS[this.provider];
        if (!providerConfig) {
            return { valid: false, error: `Unknown provider: ${this.provider}` };
        }

        // Check if we have required credentials
        if (providerConfig.requiresKey && !this.apiKey && !this.accessToken) {
            return { valid: false, error: 'No API key or access token configured' };
        }

        try {
            // Send a minimal "ping" prompt
            const response = await this.complete('Reply with exactly: OK', {
                temperature: 0,
                maxTokens: 10,
                systemPrompt: 'You are a test bot. Reply only with "OK".'
            });

            if (response && response.toLowerCase().includes('ok')) {
                return {
                    valid: true,
                    provider: providerConfig.name,
                    model: this.model
                };
            } else {
                return {
                    valid: true, // Got a response, just not "OK"
                    provider: providerConfig.name,
                    model: this.model
                };
            }
        } catch (e) {
            let errorMsg = e.message;

            // Parse common error patterns
            if (errorMsg.includes('401') || errorMsg.includes('Unauthorized')) {
                errorMsg = 'Invalid API key';
            } else if (errorMsg.includes('403') || errorMsg.includes('Forbidden')) {
                errorMsg = 'Access denied - check API key permissions';
            } else if (errorMsg.includes('429')) {
                errorMsg = 'Rate limited - try again later';
            } else if (errorMsg.includes('quota') || errorMsg.includes('billing')) {
                errorMsg = 'Quota exceeded or billing issue';
            }

            return { valid: false, error: errorMsg };
        }
    }

    getProviders() { return PROVIDERS; }
    getCurrentConfig() { return { provider: this.provider, model: this.model, hasApiKey: !!this.apiKey, hasAccessToken: !!this.accessToken }; }
}

const llm = new LLMService();
export default llm;
