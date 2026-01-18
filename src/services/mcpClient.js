/**
 * MCP (Model Context Protocol) Client Service
 * Enables communication with external MCP servers for enhanced agent capabilities
 */

import db from './localDatabase';

class MCPClient {
    constructor() {
        this.endpoint = null;
        this.connected = false;
        this.capabilities = [];
    }

    async init() {
        this.endpoint = await db.getSetting('mcpEndpoint');
        if (this.endpoint) {
            await this.connect();
        }
    }

    /**
     * Connect to MCP server and discover capabilities
     */
    async connect() {
        if (!this.endpoint) {
            console.warn('[MCP] No endpoint configured');
            return false;
        }

        try {
            const response = await fetch(`${this.endpoint}/capabilities`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });

            if (!response.ok) {
                throw new Error(`MCP server error: ${response.status}`);
            }

            const data = await response.json();
            this.capabilities = data.capabilities || [];
            this.connected = true;
            console.log('[MCP] Connected. Capabilities:', this.capabilities);
            return true;
        } catch (error) {
            console.error('[MCP] Connection failed:', error.message);
            this.connected = false;
            return false;
        }
    }

    /**
     * Send a request to the MCP server
     */
    async request(method, params = {}) {
        if (!this.connected) {
            const connected = await this.connect();
            if (!connected) throw new Error('MCP server not available');
        }

        try {
            const response = await fetch(`${this.endpoint}/rpc`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: Date.now(),
                    method,
                    params
                })
            });

            if (!response.ok) {
                throw new Error(`MCP request failed: ${response.status}`);
            }

            const data = await response.json();
            if (data.error) {
                throw new Error(data.error.message || 'MCP error');
            }

            return data.result;
        } catch (error) {
            console.error('[MCP] Request failed:', error.message);
            throw error;
        }
    }

    /**
     * List available tools from MCP server
     */
    async listTools() {
        try {
            return await this.request('tools/list');
        } catch {
            return [];
        }
    }

    /**
     * Execute a tool on the MCP server
     */
    async executeTool(toolName, args = {}) {
        return this.request('tools/call', { name: toolName, arguments: args });
    }

    /**
     * List available resources
     */
    async listResources() {
        try {
            return await this.request('resources/list');
        } catch {
            return [];
        }
    }

    /**
     * Read a resource
     */
    async readResource(uri) {
        return this.request('resources/read', { uri });
    }

    /**
     * Export project to external workspace via MCP
     */
    async exportToWorkspace(project, targetPath) {
        return this.executeTool('workspace.createProject', {
            name: project.name || 'hytale-mod',
            path: targetPath,
            template: 'hytale-mod',
            config: project
        });
    }

    /**
     * Request AI completion via MCP (for agents without direct LLM access)
     */
    async complete(prompt, options = {}) {
        return this.request('sampling/createMessage', {
            messages: [{ role: 'user', content: { type: 'text', text: prompt } }],
            maxTokens: options.maxTokens || 2000,
            temperature: options.temperature
        });
    }

    /**
     * Check if a specific capability is available
     */
    hasCapability(name) {
        return this.capabilities.includes(name);
    }

    /**
     * Get connection status
     */
    getStatus() {
        return {
            connected: this.connected,
            endpoint: this.endpoint,
            capabilities: this.capabilities
        };
    }

    /**
     * Update endpoint and reconnect
     */
    async setEndpoint(endpoint) {
        this.endpoint = endpoint;
        await db.setSetting('mcpEndpoint', endpoint);
        this.connected = false;
        if (endpoint) {
            await this.connect();
        }
    }
}

const mcp = new MCPClient();
export default mcp;
