import { useState, useRef, useCallback, useEffect } from 'react';
import { ScrollArea } from 'radix-ui';
import { DndContext, DragOverlay, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, useDroppable, type DragStartEvent, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { useStore } from '../../store/store';
import { RackSlotComponent, RackSlotOverlay } from './RackSlot';
import { RackRail } from './RackRail';
import { AddDeviceDialog } from './AddDeviceDialog';
import { RAIL_W, SVG_W, U_H, TRAILING_GAP_PCT } from './rack-constants';

const EDGE_THRESHOLD = 80;
const MAX_SCROLL_SPEED = 15;

function DroppableEmpty({ id, onClick }: { id: string; onClick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} style={{ paddingBottom: TRAILING_GAP_PCT }}>
      <button
        style={{ aspectRatio: `${SVG_W} / ${U_H}` }}
        className={`rounded-sm flex items-center justify-center transition-opacity cursor-pointer bg-transparent w-full outline-1 outline-dashed -outline-offset-1 ${isOver ? 'opacity-80 outline-text-muted' : 'opacity-50 outline-border-dashed hover:opacity-80 hover:outline-text-muted'}`}
        onClick={onClick}
        aria-label="Empty slot - click to add device"
      />
    </div>
  );
}

export function RackView() {
  const { rack, devices, selectedDeviceId, selectDevice, reorderSlots } = useStore();
  const setTotalU = useStore((s) => s.setTotalU);
  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= 1 && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }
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

  // Build device list (sortable) and count empty slots separately
  const sortableIds: string[] = [];
  const deviceItems: { deviceId: string; uSize: number }[] = [];
  let usedU = 0;
  for (const slot of rack.slots) {
    const device = devices[slot.deviceId];
    if (device) {
      sortableIds.push(device.id);
      deviceItems.push({ deviceId: device.id, uSize: device.uSize });
      usedU += device.uSize;
    }
  }
  const emptyCount = Math.max(0, rack.totalU - usedU);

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
    if (activeIdx === -1) return;

    // Dropped onto an empty slot — move device to end
    const overIdStr = String(over.id);
    if (overIdStr.startsWith('empty-')) {
      const newOrder = [...oldOrder];
      newOrder.splice(activeIdx, 1);
      newOrder.push(String(active.id));
      let nextU = 1;
      const newSlots = newOrder.map((deviceId) => {
        const dev = devices[deviceId];
        const startU = nextU;
        nextU += dev ? dev.uSize : 1;
        return { startU, deviceId };
      });
      reorderSlots(newSlots);
      return;
    }

    // Dropped onto another device — reorder
    const overIdx = oldOrder.indexOf(overIdStr);
    if (overIdx === -1) return;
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
        <div className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-['']">
          <div className="w-full max-w-125">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase tracking-widest text-text-muted">
                {editingU ? (
                  <form className="inline-flex items-center gap-0.5" onSubmit={(e) => { e.preventDefault(); handleUSubmit(); }}>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={uInput}
                      onChange={(e) => setUInput(e.target.value)}
                      onBlur={handleUSubmit}
                      onKeyDown={(e) => { if (e.key === 'Escape') { setUInput(String(rack.totalU)); setEditingU(false); } }}
                      autoFocus
                      aria-label="Rack U size"
                      className="w-7 bg-bg-secondary rounded text-[10px] uppercase tracking-widest text-text-muted font-medium text-center focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                    />
                    <span>U Rack</span>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="text-[10px] uppercase tracking-widest text-text-muted font-medium cursor-pointer hover:underline bg-transparent p-0 focus:outline-2 focus:outline-accent focus:outline-offset-2"
                    onClick={() => { setUInput(String(rack.totalU)); setEditingU(true); }}
                    aria-label={`Rack size: ${rack.totalU}U. Click to edit`}
                  >
                    {rack.totalU}U Rack
                  </button>
                )}
              </span>
              <button
                type="button"
                className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
                onClick={() => setShowAddDialog(true)}
              >
                + Add Device
              </button>
            </div>
            <div
              className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden"
              style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
            >
              <RackRail totalU={rack.totalU} side="left" />
              <div className="flex flex-col min-w-0 select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]">
                <span className="sr-only">Use arrow keys to reorder devices</span>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                    {deviceItems.map((item) => {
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
                    })}
                  </SortableContext>
                  {Array.from({ length: emptyCount }, (_, i) => (
                    <DroppableEmpty key={`empty-${i}`} id={`empty-${i}`} onClick={() => setShowAddDialog(true)} />
                  ))}
                  <DragOverlay dropAnimation={null}>
                    {activeDevice ? <RackSlotOverlay device={activeDevice} /> : null}
                  </DragOverlay>
                </DndContext>
              </div>
              <RackRail totalU={rack.totalU} side="right" />
            </div>
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>

      <AddDeviceDialog open={showAddDialog} onOpenChange={setShowAddDialog} />
    </ScrollArea.Root>
  );
}
