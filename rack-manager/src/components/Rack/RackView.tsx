import { useState, useRef, useCallback, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { DndContext, DragOverlay, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragStartEvent, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { useStore } from '../../store/store';
import { RackSlotComponent, RackSlotOverlay } from './RackSlot';
import { RackRail } from './RackRail';
import { AddDeviceDialog } from './AddDeviceDialog';

const SVG_U_HEIGHT = 44;
const EDGE_THRESHOLD = 80;
const MAX_SCROLL_SPEED = 15;

export function RackView() {
  const { rack, devices, selectedDeviceId, selectDevice, reorderSlots } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerYRef = useRef<number | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const startAutoScroll = useCallback(() => {
    function tick() {
      const container = viewportRef.current;
      const pointerY = pointerYRef.current;
      if (!container || pointerY === null) return;
      const rect = container.getBoundingClientRect();
      const topEdge = pointerY - rect.top;
      const bottomEdge = rect.bottom - pointerY;
      let scrollDelta = 0;
      if (topEdge < EDGE_THRESHOLD) {
        scrollDelta = -MAX_SCROLL_SPEED * (1 - topEdge / EDGE_THRESHOLD);
      } else if (bottomEdge < EDGE_THRESHOLD) {
        scrollDelta = MAX_SCROLL_SPEED * (1 - bottomEdge / EDGE_THRESHOLD);
      }
      if (scrollDelta !== 0) container.scrollBy(0, scrollDelta);
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopAutoScroll = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pointerYRef.current = null;
  }, []);

  useEffect(() => {
    if (!activeId) return;
    function onPointerMove(e: PointerEvent) { pointerYRef.current = e.clientY; }
    function onTouchMove(e: TouchEvent) { pointerYRef.current = e.touches[0].clientY; }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [activeId]);

  interface RackItem { type: 'device' | 'empty'; deviceId?: string; startU: number; uSize: number; }
  const rackItems: RackItem[] = [];
  const sortableIds: string[] = [];
  let u = 1;
  while (u <= rack.totalU) {
    const slot = rack.slots.find((s) => s.startU === u);
    if (slot) {
      const device = devices[slot.deviceId];
      if (device) {
        sortableIds.push(device.id);
        rackItems.push({ type: 'device', deviceId: device.id, startU: u, uSize: device.uSize });
        u += device.uSize;
        continue;
      }
    }
    rackItems.push({ type: 'empty', startU: u, uSize: 1 });
    u++;
  }

  const uLabels = rackItems.map((item, idx) => {
    const nums = Array.from({ length: item.uSize }, (_, i) => item.startU + i);
    return (
      <div key={idx} className="flex flex-col min-h-0" style={{ flex: item.uSize }}>
        {nums.map((n) => (
          <span key={n} className="text-text-faint text-[9px] text-right w-[18px] flex-1 flex items-center justify-end">{n}</span>
        ))}
      </div>
    );
  });

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    if (navigator.vibrate) navigator.vibrate(20);
    startAutoScroll();
  }

  function handleDragEnd(event: DragEndEvent) {
    stopAutoScroll();
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldOrder = rack.slots.map((s) => s.deviceId);
    const activeIdx = oldOrder.indexOf(String(active.id));
    const overIdx = oldOrder.indexOf(String(over.id));
    if (activeIdx === -1 || overIdx === -1) return;
    const newOrder = arrayMove(oldOrder, activeIdx, overIdx);
    let nextU = 1;
    const newSlots = newOrder.map((deviceId) => {
      const dev = devices[deviceId];
      const startU = nextU;
      nextU += dev ? dev.uSize : 1;
      return { startU, deviceId };
    });
    reorderSlots(newSlots);
  }

  function handleDragCancel() {
    stopAutoScroll();
    setActiveId(null);
  }

  const activeDevice = activeId ? devices[activeId] : null;

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport
        ref={viewportRef}
        className="h-full w-full"
      >
        <div className="flex flex-col items-center px-3 py-4 md:px-4 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
          <div className="flex flex-row items-stretch gap-1.5 w-full">
            <div className="flex flex-col gap-px shrink-0 pt-1 pb-1">
              {uLabels}
            </div>
            <div className="flex flex-row items-stretch flex-1 min-w-0 border border-border-rack rounded overflow-hidden bg-bg-rack">
              <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="left" />
              <div className="flex flex-col gap-px flex-1 min-w-0 p-1 select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                    {rackItems.map((item) => {
                      if (item.type === 'device' && item.deviceId) {
                        const device = devices[item.deviceId];
                        if (!device) return null;
                        return (
                          <RackSlotComponent
                            key={device.id}
                            device={device}
                            isSelected={selectedDeviceId === device.id}
                            onClick={() => selectDevice(device.id)}
                          />
                        );
                      }
                      return (
                        <div key={`empty-${item.startU}`} className="border border-dashed border-border-dashed flex items-center justify-center aspect-[400/44] opacity-50">
                          <span className="text-text-faint text-[9px]">empty</span>
                        </div>
                      );
                    })}
                  </SortableContext>
                  <DragOverlay dropAnimation={null}>
                    {activeDevice ? <RackSlotOverlay device={activeDevice} /> : null}
                  </DragOverlay>
                </DndContext>
              </div>
              <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="right" />
            </div>
          </div>

          <button
            className="mt-2 w-full py-2 bg-button-bg border border-button-border rounded text-button-text text-[11px] hover:border-accent hover:text-accent transition-colors"
            onClick={() => setShowAddDialog(true)}
          >
            + Add Device
          </button>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>

      <AddDeviceDialog open={showAddDialog} onOpenChange={setShowAddDialog} />
    </ScrollArea.Root>
  );
}
