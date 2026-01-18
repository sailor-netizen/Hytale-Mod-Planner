/**
 * Asset Library Service
 * 
 * Provides persistent storage for assets across all projects.
 * Assets can be tagged with specialized (D&D, Cyberpunk) and
 * general (weapons, blocks, buildings) categories for filtering.
 */

import db from './localDatabase';

class AssetLibraryService {
    constructor() {
        this.STORAGE_KEY = 'global_asset_library';
        this.assets = [];
        this.loaded = false;
    }

    /**
     * General category tags
     */
    static GENERAL_CATEGORIES = [
        { id: 'weapons', label: '⚔️ Weapons', icon: '⚔️' },
        { id: 'armor', label: '🛡️ Armor', icon: '🛡️' },
        { id: 'blocks', label: '🧱 Blocks', icon: '🧱' },
        { id: 'buildings', label: '🏛️ Buildings', icon: '🏛️' },
        { id: 'furniture', label: '🪑 Furniture', icon: '🪑' },
        { id: 'npcs', label: '👤 NPCs', icon: '👤' },
        { id: 'mobs', label: '🐉 Mobs', icon: '🐉' },
        { id: 'vehicles', label: '🚗 Vehicles', icon: '🚗' },
        { id: 'items', label: '📦 Items', icon: '📦' },
        { id: 'tools', label: '🔧 Tools', icon: '🔧' },
        { id: 'effects', label: '✨ Effects', icon: '✨' },
        { id: 'terrain', label: '🌄 Terrain', icon: '🌄' }
    ];

    /**
     * Specialized theme tags
     */
    static SPECIALIZED_THEMES = [
        { id: 'dnd', label: '🎲 D&D', icon: '🎲' },
        { id: 'cyberpunk', label: '🌆 Cyberpunk', icon: '🌆' },
        { id: 'medieval', label: '🏰 Medieval', icon: '🏰' },
        { id: 'scifi', label: '🚀 Sci-Fi', icon: '🚀' },
        { id: 'steampunk', label: '⚙️ Steampunk', icon: '⚙️' },
        { id: 'fantasy', label: '🧙 Fantasy', icon: '🧙' },
        { id: 'horror', label: '👻 Horror', icon: '👻' },
        { id: 'modern', label: '🏙️ Modern', icon: '🏙️' },
        { id: 'postapoc', label: '☢️ Post-Apocalyptic', icon: '☢️' },
        { id: 'nature', label: '🌿 Nature', icon: '🌿' },
        { id: 'underwater', label: '🌊 Underwater', icon: '🌊' },
        { id: 'space', label: '🌌 Space', icon: '🌌' }
    ];

    /**
     * Load assets from persistent storage
     */
    async load() {
        if (this.loaded) return this.assets;

        try {
            const data = await db.get(this.STORAGE_KEY);
            this.assets = data || [];
            this.loaded = true;
        } catch (e) {
            console.warn('Failed to load asset library:', e);
            this.assets = [];
        }

        return this.assets;
    }

    /**
     * Save assets to persistent storage
     */
    async save() {
        try {
            await db.set(this.STORAGE_KEY, this.assets);
        } catch (e) {
            console.error('Failed to save asset library:', e);
        }
    }

    /**
     * Get all assets with optional filtering
     * @param {Object} filters - { search, generalCategory, theme }
     */
    async getAssets(filters = {}) {
        await this.load();

        let filtered = [...this.assets];

        if (filters.search) {
            const term = filters.search.toLowerCase();
            filtered = filtered.filter(a =>
                a.name.toLowerCase().includes(term) ||
                a.description?.toLowerCase().includes(term) ||
                a.tags?.some(t => t.toLowerCase().includes(term))
            );
        }

        if (filters.generalCategory && filters.generalCategory !== 'all') {
            filtered = filtered.filter(a => a.generalCategory === filters.generalCategory);
        }

        if (filters.theme && filters.theme !== 'all') {
            filtered = filtered.filter(a => a.themes?.includes(filters.theme));
        }

        // Sort by most recently added
        return filtered.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    }

    /**
     * Add asset to library from project
     * @param {Object} asset - The asset object
     * @param {string} generalCategory - weapons, blocks, etc.
     * @param {string[]} themes - D&D, Cyberpunk, etc.
     * @param {string} sourceProject - Project name it came from
     */
    async addAsset(asset, generalCategory, themes = [], sourceProject = '') {
        await this.load();

        const libraryAsset = {
            id: `lib-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            originalId: asset.id,
            name: asset.name,
            type: asset.type,
            description: asset.description || '',
            specs: asset.specs || {},
            generatedCode: asset.generatedCode || {},
            modelData: asset.modelData || null,
            imageUrl: asset.imageUrl || null,
            generalCategory,
            themes,
            tags: [...(asset.tags || []), ...themes, generalCategory],
            sourceProject,
            addedAt: Date.now()
        };

        this.assets.push(libraryAsset);
        await this.save();

        return libraryAsset;
    }

    /**
     * Import asset into a project
     * Returns a copy of the asset ready to be added to project.assets
     */
    async importToProject(libraryAssetId) {
        await this.load();
        const asset = this.assets.find(a => a.id === libraryAssetId);
        if (!asset) return null;

        // Create a new instance for the project
        return {
            id: `asset-${Date.now()}`,
            name: asset.name,
            type: asset.type,
            description: asset.description,
            specs: { ...asset.specs },
            generatedCode: { ...asset.generatedCode },
            modelData: asset.modelData,
            imageUrl: asset.imageUrl,
            tags: [...asset.tags],
            importedFrom: asset.id
        };
    }

    /**
     * Remove asset from library
     */
    async removeAsset(assetId) {
        await this.load();
        this.assets = this.assets.filter(a => a.id !== assetId);
        await this.save();
    }

    /**
     * Update asset tags/categories
     */
    async updateAsset(assetId, updates) {
        await this.load();
        const idx = this.assets.findIndex(a => a.id === assetId);
        if (idx !== -1) {
            this.assets[idx] = { ...this.assets[idx], ...updates };
            await this.save();
        }
    }

    /**
     * Get counts per category for dashboard stats
     */
    async getStats() {
        await this.load();

        const stats = {
            total: this.assets.length,
            byCategory: {},
            byTheme: {}
        };

        for (const cat of AssetLibraryService.GENERAL_CATEGORIES) {
            stats.byCategory[cat.id] = this.assets.filter(a => a.generalCategory === cat.id).length;
        }

        for (const theme of AssetLibraryService.SPECIALIZED_THEMES) {
            stats.byTheme[theme.id] = this.assets.filter(a => a.themes?.includes(theme.id)).length;
        }

        return stats;
    }
}

const assetLibraryService = new AssetLibraryService();
export default assetLibraryService;
