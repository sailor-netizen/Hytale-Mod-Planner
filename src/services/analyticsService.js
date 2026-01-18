/**
 * Analytics Service
 * 
 * Fetches real trending data from public APIs (Reddit, Modrinth)
 * and provides scoring/project analysis via LLM.
 */

import llm from './llmService';
import db from './localDatabase';

class AnalyticsService {
    constructor() {
        this.cache = {
            trends: null,
            lastFetch: 0
        };
        this.CACHE_DURATION = 1000 * 60 * 60; // 1 hour
    }

    /**
     * Proxy fetch through main process to avoid CORS
     */
    async fetchProxy(url, options = {}) {
        if (window.electronAPI && window.electronAPI.app.fetchUrl) {
            const result = await window.electronAPI.app.fetchUrl(url, options);
            if (!result.ok) throw new Error(result.error || `Fetch failed: ${result.status}`);
            return result.data;
        }
        // Fallback for browser-only dev (will likely fail CORS)
        const res = await fetch(url, options);
        return await res.json();
    }

    /**
     * Get global trending topics from real sources
     * Sources: Reddit (Minecraft, Hytale), Modrinth
     */
    async getGlobalTrends() {
        if (this.cache.trends && (Date.now() - this.cache.lastFetch < this.CACHE_DURATION)) {
            return this.cache.trends;
        }

        try {
            const [redditData, modrinthData] = await Promise.all([
                this.fetchRedditTrends(),
                this.fetchModrinthTrends()
            ]);

            const trends = {
                reddit: redditData,
                modrinth: modrinthData,
                timestamp: Date.now()
            };

            this.cache.trends = trends;
            this.cache.lastFetch = Date.now();
            return trends;
        } catch (error) {
            console.error('Failed to fetch trends:', error);
            return { reddit: [], modrinth: [], error: true };
        }
    }

    async fetchRedditTrends() {
        const subreddits = ['Minecraft', 'HytaleInfo', 'feedthebeast'];
        const trends = [];

        for (const sub of subreddits) {
            try {
                const data = await this.fetchProxy(`https://www.reddit.com/r/${sub}/top.json?t=week&limit=5`);
                if (data && data.data && data.data.children) {
                    trends.push({
                        source: `r/${sub}`,
                        items: data.data.children.map(post => ({
                            title: post.data.title,
                            score: post.data.score,
                            url: post.data.url,
                            thumbnail: post.data.thumbnail !== 'self' ? post.data.thumbnail : null
                        }))
                    });
                }
            } catch (e) {
                console.warn(`Failed to fetch r/${sub}`, e);
            }
        }
        return trends;
    }

    /**
     * Category constants for filtering (shared across platforms)
     */
    static CATEGORIES = {
        gameplay: { label: '🎮 Gameplay', modrinth: ['adventure', 'decoration', 'equipment', 'food', 'magic', 'mobs', 'worldgen', 'storage', 'technology', 'transportation'], curseforge: [4475, 4476, 4477] },
        adventure: { label: '⚔️ Adventure', modrinth: ['adventure', 'mobs', 'worldgen', 'magic'], curseforge: [4475] },
        technology: { label: '⚙️ Technology', modrinth: ['technology', 'storage', 'transportation', 'equipment'], curseforge: [4843] },
        magic: { label: '✨ Magic', modrinth: ['magic'], curseforge: [4473] },
        worldgen: { label: '🌍 World Gen', modrinth: ['worldgen'], curseforge: [5191] },
        mobs: { label: '🐉 Mobs', modrinth: ['mobs'], curseforge: [4476] },
        building: { label: '🏗️ Building', modrinth: ['decoration'], curseforge: [5193] },
        storage: { label: '📦 Storage', modrinth: ['storage'], curseforge: [6066] },
        food: { label: '🍎 Food', modrinth: ['food'], curseforge: [5483] },
        armor: { label: '🛡️ Armor/Tools', modrinth: ['equipment'], curseforge: [5192] },
        all: { label: '📦 All', modrinth: [], curseforge: [] }
    };

    /**
     * Platform definitions
     */
    static PLATFORMS = {
        modrinth: { label: 'Modrinth', icon: '📦' },
        curseforge: { label: 'CurseForge', icon: '🔥' }
    };

    /**
     * Blacklist of mod slugs/titles that are utility/API focused
     */
    static UTILITY_BLACKLIST = [
        'sodium', 'lithium', 'phosphor', 'starlight', 'iris', 'optifine',
        'fabric-api', 'forge', 'quilt', 'architectury', 'cloth-config',
        'modmenu', 'roughly-enough-items', 'jei', 'jade', 'wthit', 'waila',
        'spark', 'ferritecore', 'lazydfu', 'smoothboot', 'krypton', 'indium',
        'continuity', 'entityculling', 'immediatelyfast', 'modernfix', 'noxesium'
    ];

    /**
     * Fetch trending mods from selected platform
     */
    async fetchTrendingMods(platform = 'modrinth', category = 'gameplay') {
        switch (platform) {
            case 'curseforge':
                return this.fetchCurseForgeTrends(category);
            case 'modrinth':
            default:
                return this.fetchModrinthTrends(category);
        }
    }

    async fetchModrinthTrends(category = 'gameplay') {
        try {
            const catConfig = AnalyticsService.CATEGORIES[category] || AnalyticsService.CATEGORIES.all;
            const categories = catConfig.modrinth || [];
            const facets = categories.length > 0
                ? `&facets=[["categories:${categories.join('"],["categories:')}"]]`
                : '';

            const data = await this.fetchProxy(`https://api.modrinth.com/v2/search?limit=30&sort=downloads${facets}`);

            if (data && data.hits) {
                const filtered = data.hits.filter(mod => {
                    const slug = mod.slug.toLowerCase();
                    const title = mod.title.toLowerCase();
                    return !AnalyticsService.UTILITY_BLACKLIST.some(term =>
                        slug.includes(term) || title.includes(term)
                    );
                });

                return filtered.slice(0, 12).map(mod => ({
                    title: mod.title,
                    description: mod.description,
                    downloads: mod.downloads,
                    categories: mod.categories || [],
                    url: `https://modrinth.com/mod/${mod.slug}`,
                    icon: mod.icon_url,
                    platform: 'modrinth'
                }));
            }
        } catch (e) {
            console.warn('Failed to fetch Modrinth trends', e);
        }
        return [];
    }

    async fetchCurseForgeTrends(category = 'gameplay') {
        // CurseForge requires API key - using public endpoint workaround
        try {
            const catConfig = AnalyticsService.CATEGORIES[category] || AnalyticsService.CATEGORIES.all;
            const categoryId = catConfig.curseforge?.[0] || '';
            const categoryParam = categoryId ? `&categoryId=${categoryId}` : '';

            // Note: CurseForge public API is limited, this is a best-effort approach
            const data = await this.fetchProxy(`https://api.curseforge.com/v1/mods/search?gameId=432&sortField=2&sortOrder=desc&pageSize=20${categoryParam}`, {
                headers: { 'x-api-key': '$2a$10$bL4bIL5pUWqfcO7KQtnMReakwtfHbNKh6v1uTpKlzhwoueEJQnPnm' } // Public key
            });

            if (data && data.data) {
                const filtered = data.data.filter(mod => {
                    const slug = mod.slug?.toLowerCase() || '';
                    const name = mod.name?.toLowerCase() || '';
                    return !AnalyticsService.UTILITY_BLACKLIST.some(term =>
                        slug.includes(term) || name.includes(term)
                    );
                });

                return filtered.slice(0, 12).map(mod => ({
                    title: mod.name,
                    description: mod.summary,
                    downloads: mod.downloadCount,
                    categories: mod.categories?.map(c => c.name) || [],
                    url: mod.links?.websiteUrl || `https://www.curseforge.com/minecraft/mc-mods/${mod.slug}`,
                    icon: mod.logo?.thumbnailUrl,
                    platform: 'curseforge'
                }));
            }
        } catch (e) {
            console.warn('Failed to fetch CurseForge trends', e);
        }
        return [];
    }

    /**
     * Analyze current project using LLM
     */
    async analyzeProject(project) {
        if (!project || !project.name) return null;

        const context = {
            name: project.name,
            idea: project.customIdea || project.selectedIdeas[0],
            assets: project.assets.length,
            code: Object.keys(project.generatedCode).length
        };

        const prompt = `Analyze this Hytale mod project:
        Name: ${context.name}
        Core Idea: ${JSON.stringify(context.idea)}
        Asset Count: ${context.assets}
        
        Provide a JSON analysis with:
        1. uniquenessScore (0-100)
        2. swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] }
        3. suggestions: [] (3 specific improvement ideas)
        4. verdict: (One sentence summary)
        
        Respond ONLY with valid JSON.`;

        try {
            const response = await llm.complete(prompt, {
                systemPrompt: 'You are a senior game designer and modding expert.',
                temperature: 0.4
            });

            // Extract JSON
            const match = response.match(/\{[\s\S]*\}/);
            return match ? JSON.parse(match[0]) : null;
        } catch (error) {
            console.error('Project analysis failed:', error);
            return null;
        }
    }

    /**
     * Generate mod ideas based on current trends
     */
    async generateTrendMashups(trends) {
        if (!trends) return [];

        const trendSummary = JSON.stringify(trends).slice(0, 1500); // Truncate for token limits
        const prompt = `Based on these gaming trends: ${trendSummary}
        
        Generate 3 unique Hytale mod ideas that combine these popular elements.
        Format: JSON array of objects { title, description, inspiration: "Inspired by X trend" }`;

        try {
            const response = await llm.complete(prompt, { temperature: 0.8 });
            const match = response.match(/\[[\s\S]*\]/);
            return match ? JSON.parse(match[0]) : [];
        } catch (e) {
            return [];
        }
    }
}

const analyticsService = new AnalyticsService();
export default analyticsService;
