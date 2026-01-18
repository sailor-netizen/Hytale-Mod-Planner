/**
 * Template Service
 * 
 * Provides curated libraries of assets (models, textures) 
 * and AI system prompts for Hytale modding.
 */

import llm from './llmService';

const ASSET_TEMPLATES = [
    {
        id: 'tmpl-humanoid',
        name: 'Humanoid NPC',
        category: 'model',
        type: 'entity',
        tags: ['character', 'mob'],
        specs: { bones: ['head', 'body', 'arm_l', 'arm_r', 'leg_l', 'leg_r'], height: 1.8 }
    },
    {
        id: 'tmpl-sword',
        name: 'Basic Sword',
        category: 'model',
        type: 'item',
        tags: ['weapon', 'equipment'],
        specs: { elements: 12, texture_size: [32, 32] }
    },
    {
        id: 'tmpl-block',
        name: 'Custom Block',
        category: 'model',
        type: 'block',
        tags: ['building', 'static'],
        specs: { elements: 1, texture_size: [16, 16], size: [16, 16, 16] }
    },
    {
        id: 'tmpl-elf',
        name: 'Elf Ranger',
        category: 'model',
        type: 'entity',
        tags: ['fantasy', 'mob'],
        specs: { variant: 'elf', accessories: ['cloak', 'bow'] }
    },
    {
        id: 'tmpl-troll',
        name: 'Cave Troll',
        category: 'model',
        type: 'entity',
        tags: ['fantasy', 'enemy'],
        specs: { scale: 2.5, texture_resolution: 64 }
    }
];

const PROMPT_TEMPLATES = [
    {
        id: 'p-rpg',
        name: 'RPG System Architect',
        description: 'Design complex skill trees and leveling systems',
        prompt: `You are an expert RPG system designer for Hytale. Focus on:
        - Scalable progression curves
        - Class diversity (Warrior, Mage, Rogue)
        - Stat interdependencies
        - Loot table logic`
    },
    {
        id: 'p-lore',
        name: 'Dark Fantasy Lore',
        description: 'Generate deep world-building and quest lines',
        prompt: `You are a dark fantasy writer. Create Hytale lore that is:
        - Gritty and mysterious
        - Connected to "Void" corruption
        - Includes faction politics
        - Ancient history focused`
    },
    {
        id: 'p-tech',
        name: 'Industrial Tech Mod',
        description: 'Design machinery and automation',
        prompt: `You are a technical mod designer. Focus on:
        - Power systems (RF/Energy)
        - Multi-block structures
        - Automation pipelines
        - Resource processing ratios`
    }
];

class TemplateService {

    getAssetTemplates() {
        return ASSET_TEMPLATES;
    }

    getPromptTemplates() {
        return PROMPT_TEMPLATES;
    }

    /**
     * Generate a new unique template using AI
     * @param {string} topic - e.g. "Space Sci-Fi"
     */
    async generateCustomPrompt(topic) {
        const prompt = `Create a robust system prompt for a Hytale mod developer assistant.
        Topic: ${topic}
        
        The prompt should define the assistant's persona, focus areas, and stylistic constraints.
        Return ONLY the prompt text.`;

        try {
            return await llm.complete(prompt, { temperature: 0.7 });
        } catch (error) {
            console.error('Failed to generate prompt template', error);
            return `You are a Hytale mod assistant focused on ${topic}.`;
        }
    }
}

const templateService = new TemplateService();
export default templateService;
