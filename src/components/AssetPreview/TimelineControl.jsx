/**
 * TimelineControl Component
 * Interactive animation timeline with playback controls
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Square, RotateCcw, Repeat, ChevronDown } from 'lucide-react';

// Sample keyframe positions (normalized 0-1)
const SAMPLE_KEYFRAMES = [0, 0.15, 0.35, 0.5, 0.7, 0.85, 1];

// Speed presets
const SPEED_OPTIONS = [
    { value: 0.25, label: '0.25x' },
    { value: 0.5, label: '0.5x' },
    { value: 1, label: '1x' },
    { value: 1.5, label: '1.5x' },
    { value: 2, label: '2x' }
];

function TimelineControl({ duration = 2.0, onTimeChange, onPlayStateChange }) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [loop, setLoop] = useState(true);
    const [speed, setSpeed] = useState(1);
    const [isDragging, setIsDragging] = useState(false);

    const trackRef = useRef(null);
    const animationRef = useRef(null);
    const lastTimeRef = useRef(performance.now());

    // Animation loop
    useEffect(() => {
        if (!isPlaying) {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
            return;
        }

        lastTimeRef.current = performance.now();

        const animate = (now) => {
            const delta = (now - lastTimeRef.current) / 1000; // seconds
            lastTimeRef.current = now;

            setCurrentTime(prev => {
                let next = prev + delta * speed;
                if (next >= duration) {
                    if (loop) {
                        next = next % duration;
                    } else {
                        setIsPlaying(false);
                        return duration;
                    }
                }
                return next;
            });

            animationRef.current = requestAnimationFrame(animate);
        };

        animationRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [isPlaying, loop, speed, duration]);

    // Notify parent of time changes
    useEffect(() => {
        onTimeChange?.(currentTime);
    }, [currentTime, onTimeChange]);

    // Notify parent of play state changes
    useEffect(() => {
        onPlayStateChange?.(isPlaying);
    }, [isPlaying, onPlayStateChange]);

    // Handle scrubber drag
    const handleTrackClick = useCallback((e) => {
        if (!trackRef.current) return;
        const rect = trackRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const progress = Math.max(0, Math.min(1, x / rect.width));
        setCurrentTime(progress * duration);
    }, [duration]);

    const handleMouseDown = (e) => {
        setIsDragging(true);
        handleTrackClick(e);
    };

    const handleMouseMove = useCallback((e) => {
        if (!isDragging) return;
        handleTrackClick(e);
    }, [isDragging, handleTrackClick]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, handleMouseMove, handleMouseUp]);

    // Controls
    const play = () => setIsPlaying(true);
    const pause = () => setIsPlaying(false);
    const stop = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };
    const toggleLoop = () => setLoop(!loop);

    const progress = (currentTime / duration) * 100;

    return (
        <div className="card" style={{ padding: 'var(--space-md)' }}>
            {/* Time Display */}
            <div className="flex items-center justify-between mb-sm">
                <span className="text-sm font-mono">
                    {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
                </span>
                <div className="flex items-center gap-sm">
                    {/* Speed Selector */}
                    <select
                        className="input"
                        value={speed}
                        onChange={(e) => setSpeed(Number(e.target.value))}
                        style={{ width: 'auto', padding: 'var(--space-xs) var(--space-sm)' }}
                    >
                        {SPEED_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>

                    {/* Loop Toggle */}
                    <button
                        className={`btn btn-sm ${loop ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={toggleLoop}
                        title={loop ? 'Loop On' : 'Loop Off'}
                    >
                        <Repeat size={14} />
                    </button>
                </div>
            </div>

            {/* Timeline Track */}
            <div
                ref={trackRef}
                onMouseDown={handleMouseDown}
                style={{
                    position: 'relative',
                    height: '32px',
                    background: 'var(--color-bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    marginBottom: 'var(--space-md)',
                    overflow: 'hidden'
                }}
            >
                {/* Progress Fill */}
                <div
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        height: '100%',
                        width: `${progress}%`,
                        background: 'var(--gradient-primary)',
                        borderRadius: 'var(--radius-md)',
                        transition: isDragging ? 'none' : 'width 0.05s linear'
                    }}
                />

                {/* Keyframe Markers */}
                {SAMPLE_KEYFRAMES.map((kf, i) => (
                    <div
                        key={i}
                        style={{
                            position: 'absolute',
                            left: `${kf * 100}%`,
                            top: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: '8px',
                            height: '8px',
                            background: kf * duration <= currentTime ? 'white' : 'var(--color-accent-secondary)',
                            borderRadius: '2px',
                            border: '1px solid rgba(255,255,255,0.3)',
                            zIndex: 2
                        }}
                        title={`Keyframe at ${(kf * duration).toFixed(2)}s`}
                    />
                ))}

                {/* Playhead */}
                <div
                    style={{
                        position: 'absolute',
                        left: `${progress}%`,
                        top: 0,
                        width: '2px',
                        height: '100%',
                        background: 'white',
                        boxShadow: '0 0 4px rgba(255,255,255,0.5)',
                        transform: 'translateX(-50%)',
                        zIndex: 3
                    }}
                />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-md">
                <button className="btn btn-ghost btn-icon" onClick={stop} title="Stop">
                    <Square size={18} />
                </button>
                {isPlaying ? (
                    <button className="btn btn-primary" onClick={pause} style={{ width: '80px' }}>
                        <Pause size={18} /> Pause
                    </button>
                ) : (
                    <button className="btn btn-primary" onClick={play} style={{ width: '80px' }}>
                        <Play size={18} /> Play
                    </button>
                )}
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => setCurrentTime(0)}
                    title="Rewind"
                >
                    <RotateCcw size={18} />
                </button>
            </div>
        </div>
    );
}

export default TimelineControl;
