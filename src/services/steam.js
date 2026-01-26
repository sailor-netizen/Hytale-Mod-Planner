/**
 * Steam Workshop API Service
 * Requires Steam Web API Key from https://steamcommunity.com/dev/apikey
 */

import db from './localDatabase';

const BASE_URL = 'https://api.steampowered.com';
const STORE_URL = 'https://store.steampowered.com/api';

// Popular games with modding communities
const GAME_IDS = {
    hytale: 0, // TBD when released
    minecraft: 0, // No official Steam Workshop
    terraria: 105600,
    rimworld: 294100,
    factorio: 427520,
    valheim: 892970,
    dontStarveTogether: 322330
};

class SteamService {
    constructor() {
        this.apiKey = null;
        this.cacheTime = 30;
    }

    async init() {
        this.apiKey = await db.getSetting('steamApiKey');
    }

    async request(url) {
        if (!this.apiKey) await this.init();
        if (!this.apiKey) return null;

        const cacheKey = `steam:${url}`;
        const cached = await db.cacheGet(cacheKey);
        if (cached) return cached;

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Steam API error: ${response.status}`);
            const data = await response.json();
            await db.cacheSet(cacheKey, data, this.cacheTime);
            return data;
        } catch (error) {
            console.error('[Steam]', error.message);
            return null;
        }
    }

    /**
     * Get workshop items for a game
     */
    async getWorkshopItems(appId, options = {}) {
        const { sort = 'trend', count = 20, page = 1 } = options;

        // Steam Web API for published file details
        const url = `${BASE_URL}/IPublishedFileService/QueryFiles/v1/?key=${this.apiKey}&appid=${appId}&numperpage=${count}&return_tags=true&return_metadata=true&query_type=9&page=${page}`;

        return this.request(url);
    }

    /**
     * Search workshop items
     */
    async searchWorkshop(appId, query, options = {}) {
        const { count = 20 } = options;

        const url = `${BASE_URL}/IPublishedFileService/QueryFiles/v1/?key=${this.apiKey}&appid=${appId}&numperpage=${count}&search_text=${encodeURIComponent(query)}&return_tags=true&query_type=0`;

        return this.request(url);
    }

    /**
     * Get trending workshop items
     */
    async getTrendingMods(appId = GAME_IDS.rimworld, count = 10) {
        const data = await this.getWorkshopItems(appId, { count });
        if (!data?.response?.publishedfiledetails) return [];

        return data.response.publishedfiledetails.map(this.normalizeMod);
    }

    /**
     * Aggregate trends from multiple games
     */
    async aggregateTrends() {
        if (!this.apiKey) { await this.init(); if (!this.apiKey) return null; }

        try {
            const results = await Promise.all([
                this.getTrendingMods(GAME_IDS.rimworld, 5),
                this.getTrendingMods(GAME_IDS.valheim, 5)
            ]);

            return {
                source: 'steam',
                mods: [...results[0], ...results[1]]
            };
        } catch (e) {
            console.error('[Steam] Aggregation failed:', e);
            return null;
        }
    }

    /**
     * Normalize Steam mod data to common format
     */
    normalizeMod(item) {
        return {
            id: item.publishedfileid,
            name: item.title,
            author: item.creator || 'Unknown',
            description: item.short_description || item.file_description?.substring(0, 200) || '',
            downloads: item.subscriptions || 0,
            votes: item.vote_data?.votes_up || 0,
            categories: item.tags?.map(t => t.tag) || [],
            iconUrl: item.preview_url,
            source: 'steam',
            url: `https://steamcommunity.com/sharedfiles/filedetails/?id=${item.publishedfileid}`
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
            // Use RimWorld (294100) for testing since it has active workshop
            const url = `${BASE_URL}/IPublishedFileService/QueryFiles/v1/?key=${keyToTest}&appid=294100&numperpage=1&query_type=9`;
            const response = await fetch(url);

            if (response.ok) {
                const data = await response.json();
                // Steam returns 200 even for bad keys, but response structure differs
                if (data.response && (data.response.publishedfiledetails || data.response.total !== undefined)) {
                    return { valid: true };
                } else {
                    return { valid: false, error: 'Invalid API key format' };
                }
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

    getGameIds() {
        return GAME_IDS;
    }
}

const steam = new SteamService();
export default steam;
