import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useStore } from '../../store/store';
import { RackDndProvider } from './RackDndContext';
import { RackDeviceOverlay } from './RackDevice';
import { Toast } from './Toast';
import { computePreview } from '../../lib/rack-preview';

interface Props {
  children: React.ReactNode;
}

export function RackDndWrapper({ children }: Props) {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const moveDevice = useStore((s) => s.moveDevice);

  const [draggedDeviceId, setDraggedDeviceId] = useState<string | null>(null);
  const [targetU, setTargetU] = useState<number | null>(null);
  const [overlayWidth, setOverlayWidth] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const pointerYRef = useRef<number>(0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  // Track pointer Y for top/bottom half detection on device droppables
  useEffect(() => {
    if (!draggedDeviceId) return;
    document.body.style.cursor = 'grabbing';
    function onPointerMove(e: PointerEvent) {
      pointerYRef.current = e.clientY;
    }
    function onTouchMove(e: TouchEvent) {
      pointerYRef.current = e.touches[0].clientY;
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [draggedDeviceId]);

  const previewResult = useMemo(() => {
    if (!draggedDeviceId || targetU === null) return null;
    return computePreview(rack.slots, devices, draggedDeviceId, targetU, rack.totalU);
  }, [draggedDeviceId, targetU, rack.slots, devices, rack.totalU]);

  function resolveTargetU(overId: string): number | null {
    if (!draggedDeviceId) return null;

    // Gap zone: "gap-{startU}"
    if (overId.startsWith('gap-')) {
      return parseInt(overId.split('-')[1], 10);
    }

    // Device zone: use top/bottom half of the element
    const deviceId = overId;
    const slot = rack.slots.find((s) => s.deviceId === deviceId);
    if (!slot) return null;
    const device = devices[deviceId];
    if (!device) return null;

    // Find the droppable element to determine top/bottom half
    const el = document.querySelector(`[data-device-id="${deviceId}"]`);
    if (!el) return slot.startU;
    const rect = el.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    if (pointerYRef.current < midY) {
      return slot.startU;
    }
    return slot.startU + device.uSize;
  }

  function handleDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    if (!devices[id]) return;

    // Measure element width for overlay
    const el = event.activatorEvent.target as HTMLElement;
    let nodeEl = el;
    while (nodeEl.parentElement && !nodeEl.hasAttribute('data-device-id')) {
      nodeEl = nodeEl.parentElement;
    }
    setOverlayWidth(nodeEl.getBoundingClientRect().width);
    setDraggedDeviceId(id);
    if (navigator.vibrate) navigator.vibrate(20);
  }

  function handleDragOver(event: DragOverEvent) {
    const { over } = event;
    if (!over) {
      setTargetU(null);
      return;
    }
    const newTargetU = resolveTargetU(String(over.id));
    setTargetU(newTargetU);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { over } = event;
    if (draggedDeviceId && over && targetU !== null && previewResult) {
      if (previewResult.valid) {
        moveDevice(draggedDeviceId, targetU);
      } else {
        setToastMessage('Not enough room -- device would exceed rack capacity');
      }
    }
    setDraggedDeviceId(null);
    setTargetU(null);
    setOverlayWidth(null);
  }

  function handleDragCancel() {
    setDraggedDeviceId(null);
    setTargetU(null);
    setOverlayWidth(null);
  }

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const draggedDevice = draggedDeviceId ? devices[draggedDeviceId] : null;

  const dndState = useMemo(() => ({
    draggedDeviceId,
    previewSlots: previewResult?.slots ?? null,
    previewValid: previewResult?.valid ?? true,
    previewTargetU: targetU,
  }), [draggedDeviceId, previewResult, targetU]);

  return (
    <RackDndProvider value={dndState}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        autoScroll={{ threshold: { x: 0, y: 0.2 }, interval: 5 }}
      >
        {children}
        <DragOverlay dropAnimation={null}>
          {draggedDevice ? (
            <RackDeviceOverlay device={draggedDevice} width={overlayWidth} />
          ) : null}
        </DragOverlay>
      </DndContext>
      <Toast message={toastMessage} onDismiss={dismissToast} />
    </RackDndProvider>
  );
}
