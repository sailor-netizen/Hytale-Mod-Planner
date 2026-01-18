/**
 * Blockbench Service
 * Generates valid .blockymodel files for Hytale
 */

import llm from './llmService';

// Hytale/Blockbench format specification
const BLOCKY_VERSION = '1.0';

class BlockbenchService {
    /**
     * Generate a .blockymodel JSON structure
     * @param {Object} options - Model generation options
     * @returns {Object} Valid .blockymodel JSON
     */
    generateModel(options = {}) {
        const {
            name = 'untitled_model',
            identifier = 'model',
            textureWidth = 64,
            textureHeight = 64,
            bones = []
        } = options;

        return {
            format_version: BLOCKY_VERSION,
            description: {
                identifier: identifier.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                texture_width: textureWidth,
                texture_height: textureHeight
            },
            geometry: {
                visible_bounds_width: 1,
                visible_bounds_height: 2,
                visible_bounds_offset: [0, 1, 0],
                bones: bones.length > 0 ? bones : [this.createDefaultBone('root')]
            }
        };
    }

    /**
     * Create a bone with cubes
     */
    createBone(name, options = {}) {
        const {
            pivot = [0, 0, 0],
            rotation = [0, 0, 0],
            cubes = [],
            children = []
        } = options;

        return {
            name,
            pivot,
            rotation,
            cubes,
            children
        };
    }

    /**
     * Create a cube element
     */
    createCube(options = {}) {
        const {
            origin = [0, 0, 0],
            size = [1, 1, 1],
            uv = [0, 0],
            inflate = 0,
            mirror = false
        } = options;

        return {
            origin,
            size,
            uv,
            inflate,
            mirror
        };
    }

    /**
     * Create a default root bone
     */
    createDefaultBone(name = 'root') {
        return {
            name,
            pivot: [0, 0, 0],
            cubes: []
        };
    }

    /**
     * Generate a humanoid character template
     */
    generateHumanoid(name = 'character') {
        return this.generateModel({
            name,
            identifier: name,
            textureWidth: 64,
            textureHeight: 64,
            bones: [
                this.createBone('root', {
                    pivot: [0, 0, 0],
                    cubes: [],
                    children: [
                        this.createBone('head', {
                            pivot: [0, 24, 0],
                            cubes: [this.createCube({ origin: [-4, 24, -4], size: [8, 8, 8], uv: [0, 0] })]
                        }),
                        this.createBone('body', {
                            pivot: [0, 24, 0],
                            cubes: [this.createCube({ origin: [-4, 12, -2], size: [8, 12, 4], uv: [16, 16] })]
                        }),
                        this.createBone('leftArm', {
                            pivot: [-5, 22, 0],
                            cubes: [this.createCube({ origin: [-8, 12, -2], size: [4, 12, 4], uv: [40, 16] })]
                        }),
                        this.createBone('rightArm', {
                            pivot: [5, 22, 0],
                            cubes: [this.createCube({ origin: [4, 12, -2], size: [4, 12, 4], uv: [40, 16] })],
                            mirror: true
                        }),
                        this.createBone('leftLeg', {
                            pivot: [-2, 12, 0],
                            cubes: [this.createCube({ origin: [-4, 0, -2], size: [4, 12, 4], uv: [0, 16] })]
                        }),
                        this.createBone('rightLeg', {
                            pivot: [2, 12, 0],
                            cubes: [this.createCube({ origin: [0, 0, -2], size: [4, 12, 4], uv: [0, 16] })],
                            mirror: true
                        })
                    ]
                })
            ]
        });
    }

    /**
     * Generate a simple block/item template
     */
    generateBlock(name = 'block', size = 16) {
        return this.generateModel({
            name,
            identifier: name,
            textureWidth: 16,
            textureHeight: 16,
            bones: [
                this.createBone('root', {
                    pivot: [0, 0, 0],
                    cubes: [
                        this.createCube({
                            origin: [-size / 2, 0, -size / 2],
                            size: [size, size, size],
                            uv: [0, 0]
                        })
                    ]
                })
            ]
        });
    }

    /**
     * Use LLM to generate model geometry from description
     * @param {string} description - Natural language description of the model
     * @returns {Promise<Object>} Generated .blockymodel JSON
     */
    async generateFromDescription(description) {
        try {
            const prompt = `Generate Hytale .blockymodel geometry for: "${description}".
      
Rules:
- Only cuboids (boxes) allowed
- Use standard bone hierarchy (root -> body parts)
- Typical sizes: head 8x8x8, body 8x12x4, limbs 4x12x4
- UV coordinates must fit texture dimensions
- Origin is bottom-center of cube

Respond with ONLY a valid JSON array of bones. Each bone: { name, pivot: [x,y,z], cubes: [{ origin: [x,y,z], size: [w,h,d], uv: [u,v] }] }`;

            const response = await llm.complete(prompt, { temperature: 0.3, maxTokens: 2000 });

            // Parse the response
            const match = response.match(/\[[\s\S]*\]/);
            if (!match) {
                console.warn('[Blockbench] Failed to parse LLM response, using default');
                return this.generateHumanoid('generated');
            }

            const bones = JSON.parse(match[0]);
            return this.generateModel({
                name: description.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 32),
                identifier: description.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 32),
                bones
            });
        } catch (error) {
            console.error('[Blockbench] LLM generation failed:', error);
            return this.generateHumanoid('generated');
        }
    }

    /**
     * Validate a .blockymodel structure
     */
    validate(model) {
        const errors = [];

        if (!model.format_version) errors.push('Missing format_version');
        if (!model.description?.identifier) errors.push('Missing description.identifier');
        if (!model.geometry?.bones) errors.push('Missing geometry.bones');
        if (model.geometry?.bones?.length === 0) errors.push('No bones defined');

        // Validate each bone
        model.geometry?.bones?.forEach((bone, i) => {
            if (!bone.name) errors.push(`Bone ${i} missing name`);
            if (!bone.pivot) errors.push(`Bone ${bone.name || i} missing pivot`);
        });

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Export model as JSON string
     */
    export(model) {
        return JSON.stringify(model, null, 2);
    }
}

const blockbench = new BlockbenchService();
export default blockbench;
