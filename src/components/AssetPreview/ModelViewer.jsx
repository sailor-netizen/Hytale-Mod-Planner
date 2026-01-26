/**
 * ModelViewer Component
 * 3D preview for .blockymodel assets using Three.js
 */

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
    Camera, Download, RotateCw, Grid3X3, Bone, Eye, Box,
    Crosshair, Anchor, Sparkles, Sword, ChevronDown
} from 'lucide-react';

// Default Hytale animations (placeholder)
const ANIMATIONS = ['Idle', 'Walk', 'Run', 'Jump', 'Attack', 'Death'];

// Placeholder particle effects
const PARTICLE_EFFECTS = ['None', 'Fire', 'Sparkles', 'Smoke', 'Magic'];

// Placeholder texture variants
const TEXTURE_VARIANTS = ['Default', 'Variant A', 'Variant B', 'Damaged'];

function ModelViewer({ model, height = 350 }) {
    const containerRef = useRef(null);
    const rendererRef = useRef(null);
    const sceneRef = useRef(null);
    const cameraRef = useRef(null);
    const controlsRef = useRef(null);
    const modelGroupRef = useRef(null);
    const skeletonGroupRef = useRef(null);
    const animationFrameRef = useRef(null);

    // Functional states
    const [autoRotate, setAutoRotate] = useState(false);
    const [wireframe, setWireframe] = useState(false);
    const [showSkeleton, setShowSkeleton] = useState(false);

    // Placeholder states
    const [lodLevel, setLodLevel] = useState(2); // 0=Low, 1=Med, 2=High
    const [showHitbox, setShowHitbox] = useState(false);
    const [selectedAnimation, setSelectedAnimation] = useState('Idle');
    const [selectedParticle, setSelectedParticle] = useState('None');
    const [selectedTexture, setSelectedTexture] = useState('Default');

    // Initialize Three.js scene
    useEffect(() => {
        if (!containerRef.current) return;

        // Scene
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a1a2e);
        sceneRef.current = scene;

        // Camera
        const camera = new THREE.PerspectiveCamera(
            50,
            containerRef.current.clientWidth / height,
            0.1,
            1000
        );
        camera.position.set(30, 30, 30);
        cameraRef.current = camera;

        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(containerRef.current.clientWidth, height);
        renderer.setPixelRatio(window.devicePixelRatio);
        containerRef.current.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controlsRef.current = controls;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 50, 50);
        scene.add(directionalLight);

        // Grid
        const gridHelper = new THREE.GridHelper(64, 64, 0x444466, 0x333355);
        scene.add(gridHelper);

        // Model Group
        const modelGroup = new THREE.Group();
        scene.add(modelGroup);
        modelGroupRef.current = modelGroup;

        // Skeleton Group (for pivot visualization)
        const skeletonGroup = new THREE.Group();
        skeletonGroup.visible = false;
        scene.add(skeletonGroup);
        skeletonGroupRef.current = skeletonGroup;

        // Animation loop
        function animate() {
            animationFrameRef.current = requestAnimationFrame(animate);
            controls.update();
            if (autoRotate && modelGroup) {
                modelGroup.rotation.y += 0.01;
            }
            renderer.render(scene, camera);
        }
        animate();

        // Resize handler
        const handleResize = () => {
            if (!containerRef.current) return;
            const width = containerRef.current.clientWidth;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        };
        window.addEventListener('resize', handleResize);

        // Cleanup
        return () => {
            window.removeEventListener('resize', handleResize);
            cancelAnimationFrame(animationFrameRef.current);
            renderer.dispose();
            if (containerRef.current && renderer.domElement) {
                containerRef.current.removeChild(renderer.domElement);
            }
        };
    }, [height]);

    // Update auto-rotate
    useEffect(() => {
        if (controlsRef.current) {
            controlsRef.current.autoRotate = autoRotate;
        }
    }, [autoRotate]);

    // Build model geometry when model prop changes
    useEffect(() => {
        if (!model || !modelGroupRef.current || !skeletonGroupRef.current) return;

        // Clear previous
        while (modelGroupRef.current.children.length > 0) {
            modelGroupRef.current.remove(modelGroupRef.current.children[0]);
        }
        while (skeletonGroupRef.current.children.length > 0) {
            skeletonGroupRef.current.remove(skeletonGroupRef.current.children[0]);
        }

        const material = new THREE.MeshStandardMaterial({
            color: 0x6366f1,
            wireframe: wireframe,
            metalness: 0.1,
            roughness: 0.8
        });

        // Parse bones recursively
        function parseBone(bone, parentPivot = [0, 0, 0]) {
            const pivot = bone.pivot || [0, 0, 0];
            const absolutePivot = [
                pivot[0] + parentPivot[0],
                pivot[1] + parentPivot[1],
                pivot[2] + parentPivot[2]
            ];

            // Create cubes
            if (bone.cubes) {
                for (const cube of bone.cubes) {
                    const size = cube.size || [1, 1, 1];
                    const origin = cube.origin || [0, 0, 0];

                    const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
                    const mesh = new THREE.Mesh(geometry, material);

                    // Position cube (origin is corner, not center)
                    mesh.position.set(
                        origin[0] + size[0] / 2,
                        origin[1] + size[1] / 2,
                        origin[2] + size[2] / 2
                    );

                    modelGroupRef.current.add(mesh);
                }
            }

            // Add skeleton pivot point
            const pivotGeometry = new THREE.SphereGeometry(0.5, 8, 8);
            const pivotMaterial = new THREE.MeshBasicMaterial({ color: 0xff4444 });
            const pivotMesh = new THREE.Mesh(pivotGeometry, pivotMaterial);
            pivotMesh.position.set(absolutePivot[0], absolutePivot[1], absolutePivot[2]);
            skeletonGroupRef.current.add(pivotMesh);

            // Process children
            if (bone.children) {
                for (const child of bone.children) {
                    parseBone(child, absolutePivot);
                }
            }
        }

        // Parse all bones
        if (model.geometry?.bones) {
            for (const bone of model.geometry.bones) {
                parseBone(bone);
            }
        }
    }, [model, wireframe]);

    // Toggle skeleton visibility
    useEffect(() => {
        if (skeletonGroupRef.current) {
            skeletonGroupRef.current.visible = showSkeleton;
        }
    }, [showSkeleton]);

    // Camera presets
    const setCameraView = (view) => {
        if (!cameraRef.current || !controlsRef.current) return;
        const distance = 40;
        switch (view) {
            case 'front':
                cameraRef.current.position.set(0, 15, distance);
                break;
            case 'side':
                cameraRef.current.position.set(distance, 15, 0);
                break;
            case 'top':
                cameraRef.current.position.set(0, distance, 0);
                break;
            default:
                cameraRef.current.position.set(30, 30, 30);
        }
        controlsRef.current.target.set(0, 12, 0);
        controlsRef.current.update();
    };

    // Snapshot function
    const takeSnapshot = () => {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `model-snapshot-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
    };

    // Placeholder action handler
    const handlePlaceholderClick = (feature) => {
        alert(`${feature} - Coming soon in a future update!`);
    };

    return (
        <div>
            {/* 3D Viewport */}
            <div
                ref={containerRef}
                style={{
                    width: '100%',
                    height: `${height}px`,
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    marginBottom: 'var(--space-md)'
                }}
            />

            {/* Toolbar */}
            <div className="flex flex-wrap gap-sm mb-md">
                {/* Camera Presets */}
                <div className="flex gap-xs">
                    <button className="btn btn-ghost btn-sm" onClick={() => setCameraView('front')} title="Front View">
                        <Camera size={14} /> Front
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setCameraView('side')} title="Side View">
                        <Camera size={14} /> Side
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setCameraView('top')} title="Top View">
                        <Camera size={14} /> Top
                    </button>
                </div>

                {/* Snapshot */}
                <button className="btn btn-secondary btn-sm" onClick={takeSnapshot}>
                    <Download size={14} /> Snapshot
                </button>

                {/* Toggles */}
                <button
                    className={`btn btn-sm ${autoRotate ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setAutoRotate(!autoRotate)}
                >
                    <RotateCw size={14} /> Rotate
                </button>
                <button
                    className={`btn btn-sm ${wireframe ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setWireframe(!wireframe)}
                >
                    <Grid3X3 size={14} /> Wireframe
                </button>
                <button
                    className={`btn btn-sm ${showSkeleton ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setShowSkeleton(!showSkeleton)}
                >
                    <Bone size={14} /> Skeleton
                </button>
            </div>

            {/* Placeholder Controls */}
            <div className="card" style={{ padding: 'var(--space-md)' }}>
                <h5 style={{ marginBottom: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>Advanced Tools (Coming Soon)</h5>
                <div className="grid grid-3 gap-md">
                    {/* LOD Slider */}
                    <div className="input-group">
                        <label className="input-label">Level of Detail</label>
                        <input
                            type="range"
                            min="0"
                            max="2"
                            value={lodLevel}
                            onChange={(e) => setLodLevel(Number(e.target.value))}
                            style={{ width: '100%' }}
                        />
                        <span className="text-xs text-muted">{['Low', 'Medium', 'High'][lodLevel]}</span>
                    </div>

                    {/* Hitbox Toggle */}
                    <div className="input-group">
                        <label className="input-label">Collision</label>
                        <button
                            className={`btn btn-sm w-full ${showHitbox ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => { setShowHitbox(!showHitbox); handlePlaceholderClick('Hitbox Visualizer'); }}
                        >
                            <Crosshair size={14} /> {showHitbox ? 'Hide' : 'Show'} Hitbox
                        </button>
                    </div>

                    {/* Mount Points */}
                    <div className="input-group">
                        <label className="input-label">Mount Points</label>
                        <button
                            className="btn btn-ghost btn-sm w-full"
                            onClick={() => handlePlaceholderClick('Mount Point Editor')}
                        >
                            <Anchor size={14} /> Edit Points
                        </button>
                    </div>

                    {/* Particle Effects */}
                    <div className="input-group">
                        <label className="input-label">Particle Effect</label>
                        <select
                            className="input"
                            value={selectedParticle}
                            onChange={(e) => { setSelectedParticle(e.target.value); handlePlaceholderClick('Particle Effects'); }}
                        >
                            {PARTICLE_EFFECTS.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>

                    {/* Equipment Slots */}
                    <div className="input-group">
                        <label className="input-label">Equipment</label>
                        <button
                            className="btn btn-ghost btn-sm w-full"
                            onClick={() => handlePlaceholderClick('Equipment Slots')}
                        >
                            <Sword size={14} /> Test Equip
                        </button>
                    </div>

                    {/* Texture Variant */}
                    <div className="input-group">
                        <label className="input-label">Texture Variant</label>
                        <select
                            className="input"
                            value={selectedTexture}
                            onChange={(e) => { setSelectedTexture(e.target.value); handlePlaceholderClick('Texture Variants'); }}
                        >
                            {TEXTURE_VARIANTS.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* Animation List */}
            <div className="card mt-md" style={{ padding: 'var(--space-md)' }}>
                <h5 style={{ marginBottom: 'var(--space-sm)' }}>Animations</h5>
                <div className="flex flex-wrap gap-xs">
                    {ANIMATIONS.map(anim => (
                        <button
                            key={anim}
                            className={`btn btn-sm ${selectedAnimation === anim ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => { setSelectedAnimation(anim); handlePlaceholderClick(`Animation: ${anim}`); }}
                        >
                            {anim}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default ModelViewer;
