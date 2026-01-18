import React from 'react';
import { useChatContext } from '@context/ChatContext';

/**
 * DraggableData - Wrapper component that makes children draggable
 * and sends data to the AI Assistant when dropped
 * 
 * Usage:
 * <DraggableData type="asset" data={assetObject}>
 *   <AssetCard />
 * </DraggableData>
 */
function DraggableData({ type, data, children, className = '', style = {} }) {
    const { addContextItem } = useChatContext();

    const handleDragStart = (e) => {
        const payload = {
            id: data.id || `${type}-${Date.now()}`,
            type,
            data,
            draggedAt: Date.now()
        };

        e.dataTransfer.setData('application/json', JSON.stringify(payload));
        e.dataTransfer.effectAllowed = 'copy';

        // Visual feedback
        e.target.style.opacity = '0.5';
    };

    const handleDragEnd = (e) => {
        e.target.style.opacity = '1';
    };

    return (
        <div
            draggable="true"
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            className={`draggable-data ${className}`}
            style={{
                cursor: 'grab',
                ...style
            }}
        >
            {children}
        </div>
    );
}

/**
 * ContextDropZone - A drop zone that accepts draggable items
 * Can be used anywhere in the app to add context to the chat
 */
function ContextDropZone({ onDrop, children, className = '', activeClassName = 'drop-active' }) {
    const [isOver, setIsOver] = React.useState(false);
    const { addContextItem } = useChatContext();

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!isOver) setIsOver(true);
    };

    const handleDragLeave = () => {
        setIsOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsOver(false);

        try {
            const jsonData = e.dataTransfer.getData('application/json');
            if (jsonData) {
                const payload = JSON.parse(jsonData);
                addContextItem(payload);
                if (onDrop) onDrop(payload);
            }
        } catch (err) {
            console.error('Drop failed:', err);
        }
    };

    return (
        <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`${className} ${isOver ? activeClassName : ''}`}
        >
            {children}
        </div>
    );
}

/**
 * QuickAddButton - A button that adds an item to chat context immediately
 */
function QuickAddButton({ type, data, children, className = '' }) {
    const { addContextItem, setIsPanelOpen } = useChatContext();

    const handleClick = () => {
        addContextItem({
            id: data.id || `${type}-${Date.now()}`,
            type,
            data
        });
        setIsPanelOpen(true);
    };

    return (
        <button className={`quick-add-btn ${className}`} onClick={handleClick} title="Add to AI Chat">
            {children}
        </button>
    );
}

export { DraggableData, ContextDropZone, QuickAddButton };
export default DraggableData;
