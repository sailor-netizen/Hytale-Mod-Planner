/**
 * CurseForge API Service
 * Requires API key from console.curseforge.com
 */

import db from './localDatabase';

const BASE_URL = 'https://api.curseforge.com/v1';
const GAMES = { minecraft: 432, hytale: 0, terraria: 431 };
const SECTIONS = { mods: 6, modpacks: 4471, resourcePacks: 12 };

class CurseForgeService {
    constructor() {
        this.apiKey = null;
        this.cacheTime = 30;
    }

    async init() {
        this.apiKey = await db.getSetting('curseforgeApiKey');
    }

    async request(endpoint, options = {}) {
        if (!this.apiKey) await this.init();
        if (!this.apiKey) return null;

        const cacheKey = `curseforge:${endpoint}`;
        const cached = await db.cacheGet(cacheKey);
        if (cached) return cached;

        const response = await fetch(`${BASE_URL}${endpoint}`, {
            ...options,
            headers: { 'x-api-key': this.apiKey, 'Accept': 'application/json', ...options.headers }
        });

        if (!response.ok) {
            if (response.status === 403) throw new Error('CurseForge API key invalid');
            throw new Error(`CurseForge API error: ${response.status}`);
        }

        const data = await response.json();
        await db.cacheSet(cacheKey, data, this.cacheTime);
        return data;
    }

    async searchMods({ gameId = GAMES.minecraft, classId = SECTIONS.mods, searchFilter = '', sortField = 2, sortOrder = 'desc', pageSize = 20, index = 0 } = {}) {
        const params = new URLSearchParams({ gameId: gameId.toString(), classId: classId.toString(), sortField: sortField.toString(), sortOrder, pageSize: pageSize.toString(), index: index.toString() });
        if (searchFilter) params.set('searchFilter', searchFilter);
        return this.request(`/mods/search?${params}`);
    }

    async getTrendingMods(gameId = GAMES.minecraft, classId = SECTIONS.mods, limit = 20) {
        return this.searchMods({ gameId, classId, sortField: 2, pageSize: limit });
    }

    async aggregateTrends() {
        if (!this.apiKey) { await this.init(); if (!this.apiKey) return null; }
        try {
            const [mods, modpacks] = await Promise.all([
                this.getTrendingMods(GAMES.minecraft, SECTIONS.mods, 10),
                this.getTrendingMods(GAMES.minecraft, SECTIONS.modpacks, 10)
            ]);
            return {
                source: 'curseforge',
                mods: (mods?.data || []).map(this.normalizeMod),
                modpacks: (modpacks?.data || []).map(this.normalizeMod)
            };
        } catch (e) {
            console.error('CurseForge aggregation failed:', e);
            return null;
        }
    }

    normalizeMod(mod) {
        return {
            id: mod.id?.toString(),
            name: mod.name,
            author: mod.authors?.[0]?.name || 'Unknown',
            description: mod.summary,
            downloads: mod.downloadCount,
            categories: mod.categories?.map(c => c.name) || [],
            iconUrl: mod.logo?.url,
            source: 'curseforge',
            url: mod.links?.websiteUrl
        };
    }

    /**
     * Verify API key by making a minimal request
     * @param {string} apiKey - Key to verify (uses stored key if not provided)
     * @returns {Promise<{valid: boolean, error?: string}>}
     */
    async verifyKey(apiKey = null) {
        const keyToTest = apiKey || this.apiKey;
        if (!keyToTest) {
            return { valid: false, error: 'No API key provided' };
        }

        try {
            const response = await fetch(`${BASE_URL}/mods/search?gameId=432&pageSize=1`, {
                headers: {
                    'x-api-key': keyToTest,
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                return { valid: true };
            } else if (response.status === 403) {
                return { valid: false, error: 'Invalid or expired API key' };
            } else if (response.status === 401) {
                return { valid: false, error: 'Unauthorized - check API key' };
            } else {
                return { valid: false, error: `API error: ${response.status}` };
            }
        } catch (e) {
            return { valid: false, error: `Network error: ${e.message}` };
        }
    }

    async isConfigured() {
        if (!this.apiKey) await this.init();
        return !!this.apiKey;
    }
}

const curseforge = new CurseForgeService();
export default curseforge;
