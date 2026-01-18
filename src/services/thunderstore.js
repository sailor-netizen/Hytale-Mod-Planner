/**
 * Thunderstore API Service
 * Public API - no key required
 * https://thunderstore.io/api/docs/
 */

import db from './localDatabase';

const BASE_URL = 'https://thunderstore.io/api/v1';

// Communities with active modding
const COMMUNITIES = {
    valheim: 'valheim',
    riskOfRain2: 'ror2',
    lethalCompany: 'lethal-company',
    boneworks: 'boneworks',
    gtfo: 'gtfo',
    contentWarning: 'content-warning'
};

class ThunderstoreService {
    constructor() {
        this.cacheTime = 30;
    }

    async request(endpoint) {
        const cacheKey = `thunderstore:${endpoint}`;
        const cached = await db.cacheGet(cacheKey);
        if (cached) return cached;

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, {
                headers: { 'Accept': 'application/json' }
            });

            if (!response.ok) throw new Error(`Thunderstore API error: ${response.status}`);
            const data = await response.json();
            await db.cacheSet(cacheKey, data, this.cacheTime);
            return data;
        } catch (error) {
            console.error('[Thunderstore]', error.message);
            return null;
        }
    }

    /**
     * Get all packages for a community
     */
    async getPackages(community = 'valheim') {
        return this.request(`/package/?community=${community}`);
    }

    /**
     * Get trending/popular mods
     */
    async getTrendingMods(community = 'valheim', limit = 20) {
        const packages = await this.getPackages(community);
        if (!packages) return [];

        // Sort by rating + downloads and take top N
        return packages
            .sort((a, b) => (b.rating_score + b.total_downloads / 1000) - (a.rating_score + a.total_downloads / 1000))
            .slice(0, limit)
            .map(this.normalizeMod);
    }

    /**
     * Search packages
     */
    async searchMods(query, community = 'valheim', limit = 20) {
        const packages = await this.getPackages(community);
        if (!packages) return [];

        const lowerQuery = query.toLowerCase();
        return packages
            .filter(p =>
                p.name.toLowerCase().includes(lowerQuery) ||
                p.description?.toLowerCase().includes(lowerQuery)
            )
            .slice(0, limit)
            .map(this.normalizeMod);
    }

    /**
     * Aggregate trends from multiple communities
     */
    async aggregateTrends() {
        try {
            const results = await Promise.all([
                this.getTrendingMods('valheim', 5),
                this.getTrendingMods('lethal-company', 5)
            ]);

            return {
                source: 'thunderstore',
                mods: [...results[0], ...results[1]]
            };
        } catch (e) {
            console.error('[Thunderstore] Aggregation failed:', e);
            return null;
        }
    }

    /**
     * Normalize Thunderstore mod data to common format
     */
    normalizeMod(pkg) {
        const latest = pkg.versions?.[0];
        return {
            id: pkg.uuid4 || pkg.full_name,
            name: pkg.name,
            author: pkg.owner,
            description: latest?.description || pkg.description || '',
            downloads: pkg.total_downloads || 0,
            rating: pkg.rating_score || 0,
            categories: pkg.categories || [],
            iconUrl: latest?.icon || pkg.icon,
            source: 'thunderstore',
            url: pkg.package_url || `https://thunderstore.io/package/${pkg.owner}/${pkg.name}/`
        };
    }

    getCommunities() {
        return COMMUNITIES;
    }

    // Always available - no API key needed
    async isConfigured() {
        return true;
    }
}

const thunderstore = new ThunderstoreService();
export default thunderstore;
