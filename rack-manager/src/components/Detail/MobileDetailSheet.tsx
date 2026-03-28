import { useRef, useCallback, useEffect, useState } from 'react';
import { useStore } from '../../store/store';
import { DetailPanel } from './DetailPanel';
import './MobileDetailSheet.css';

const DISMISS_THRESHOLD = 120;

export function MobileDetailSheet() {
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);

  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragY, setDragY] = useState(0);
  const startY = useRef(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Open sheet when a device is selected
  useEffect(() => {
    if (selectedDeviceId) {
      setIsOpen(true);
      setDragY(0);
    }
  }, [selectedDeviceId]);

  // Lock body scroll when sheet is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [isOpen]);

  function handleClose() {
    setIsOpen(false);
    setDragY(0);
    // Delay deselect until animation completes
    setTimeout(() => selectDevice(null), 300);
  }

  // Touch drag handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    // Only start drag from the handle area
    const target = e.target as HTMLElement;
    if (!target.closest('.sheet-handle-area')) return;
    startY.current = e.touches[0].clientY;
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging) return;
    const delta = e.touches[0].clientY - startY.current;
    // Only allow dragging downward
    setDragY(Math.max(0, delta));
  }, [isDragging]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragY > DISMISS_THRESHOLD) {
      handleClose();
    } else {
      setDragY(0);
    }
  }, [isDragging, dragY]);

  // Mouse drag handlers (for desktop testing)
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.sheet-handle-area')) return;
    startY.current = e.clientY;
    setIsDragging(true);
    e.preventDefault();
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    function onMouseMove(e: MouseEvent) {
      const delta = e.clientY - startY.current;
      setDragY(Math.max(0, delta));
    }

    function onMouseUp() {
      setIsDragging(false);
      setDragY((current) => {
        if (current > DISMISS_THRESHOLD) {
          handleClose();
        }
        return 0;
      });
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging]);

  if (!selectedDeviceId && !isOpen) return null;

  const sheetStyle: React.CSSProperties = {
    transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
    transition: isDragging ? 'none' : undefined,
  };

  return (
    <div className={`sheet-overlay ${isOpen ? 'open' : ''}`} onClick={handleClose}>
      <div
        ref={sheetRef}
        className={`sheet ${isOpen ? 'open' : ''}`}
        style={sheetStyle}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
      >
        <div className="sheet-handle-area">
          <div className="sheet-handle" />
          <button className="sheet-close" onClick={handleClose} aria-label="Close">
            &times;
          </button>
        </div>
        <div className="sheet-content">
          <DetailPanel />
        </div>
      </div>
    </div>
  );
}
