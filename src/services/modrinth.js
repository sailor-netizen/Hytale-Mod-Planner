/**
 * Modrinth API Service
 * Free API - no key required
 */

import db from './localDatabase';

const BASE_URL = 'https://api.modrinth.com/v2';
const USER_AGENT = 'HytaleModPlanner/1.0.0';

class ModrinthService {
    constructor() {
        this.cacheTime = 30;
    }

    async request(endpoint) {
        const cacheKey = `modrinth:${endpoint}`;
        const cached = await db.cacheGet(cacheKey);
        if (cached) return cached;

        const response = await fetch(`${BASE_URL}${endpoint}`, {
            headers: { 'User-Agent': USER_AGENT }
        });

        if (!response.ok) throw new Error(`Modrinth API error: ${response.status}`);
        const data = await response.json();
        await db.cacheSet(cacheKey, data, this.cacheTime);
        return data;
    }

    async searchMods({ query = '', index = 'downloads', limit = 20, offset = 0, facets = [] } = {}) {
        const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString(), index });
        if (query) params.set('query', query);
        if (facets.length > 0) params.set('facets', JSON.stringify(facets));
        return this.request(`/search?${params}`);
    }

    async getTrendingMods(limit = 20, projectType = 'mod') {
        return this.searchMods({ index: 'downloads', limit, facets: [[`project_type:${projectType}`]] });
    }

    async getNewestMods(limit = 20, projectType = 'mod') {
        return this.searchMods({ index: 'newest', limit, facets: [[`project_type:${projectType}`]] });
    }

    async getProject(idOrSlug) {
        return this.request(`/project/${idOrSlug}`);
    }

    async aggregateTrends() {
        const [mods, modpacks, resourcePacks] = await Promise.all([
            this.getTrendingMods(10, 'mod'),
            this.getTrendingMods(10, 'modpack'),
            this.getTrendingMods(5, 'resourcepack')
        ]);
        return {
            source: 'modrinth',
            mods: mods.hits.map(this.normalizeMod),
            modpacks: modpacks.hits.map(this.normalizeMod),
            resourcePacks: resourcePacks.hits.map(this.normalizeMod)
        };
    }

    normalizeMod(mod) {
        return {
            id: mod.project_id || mod.slug,
            name: mod.title,
            author: mod.author,
            description: mod.description,
            downloads: mod.downloads,
            follows: mod.follows,
            categories: mod.categories || [],
            iconUrl: mod.icon_url,
            source: 'modrinth',
            url: `https://modrinth.com/mod/${mod.slug}`
        };
    }
}

const modrinth = new ModrinthService();
export default modrinth;
