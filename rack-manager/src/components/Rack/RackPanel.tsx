import { useState, useRef, useCallback, useEffect } from 'react';
import { DndContext, DragOverlay, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragStartEvent, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { useStore } from '../../store/store';
import type { DeviceType } from '../../types';
import { RackSlotComponent, RackSlotOverlay } from './RackSlot';
import { RackRail } from './RackRail';
import './RackPanel.css';

// SVG viewBox ratio — only used for the rail coordinate system, not rendered sizes
const SVG_U_HEIGHT = 44;

// Auto-scroll config
const EDGE_THRESHOLD = 80; // px from edge to start scrolling
const MAX_SCROLL_SPEED = 15; // px per frame at the very edge

export function RackPanel({ className }: { className?: string }) {
  const { rack, devices, selectedDeviceId, selectDevice, reorderSlots } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointerYRef = useRef<number | null>(null);

  // Auto-scroll loop: runs every frame while dragging
  const startAutoScroll = useCallback(() => {
    function tick() {
      const container = scrollRef.current;
      const pointerY = pointerYRef.current;
      if (!container || pointerY === null) return;

      const rect = container.getBoundingClientRect();
      const topEdge = pointerY - rect.top;
      const bottomEdge = rect.bottom - pointerY;

      let scrollDelta = 0;
      if (topEdge < EDGE_THRESHOLD) {
        // Scroll up — faster the closer to the edge
        scrollDelta = -MAX_SCROLL_SPEED * (1 - topEdge / EDGE_THRESHOLD);
      } else if (bottomEdge < EDGE_THRESHOLD) {
        // Scroll down
        scrollDelta = MAX_SCROLL_SPEED * (1 - bottomEdge / EDGE_THRESHOLD);
      }

      if (scrollDelta !== 0) {
        container.scrollBy(0, scrollDelta);
      }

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

  // Track pointer position during drag via a global listener
  useEffect(() => {
    if (!activeId) return;

    function onPointerMove(e: PointerEvent) {
      pointerYRef.current = e.clientY;
    }
    function onTouchMove(e: TouchEvent) {
      pointerYRef.current = e.touches[0].clientY;
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [activeId]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  // Build ordered list of items (devices + empty slots) for the rack
  interface RackItem {
    type: 'device' | 'empty';
    deviceId?: string;
    startU: number;
    uSize: number;
  }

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

  // Build U number labels column — one entry per rack item, flex-sized to match
  const uLabels = rackItems.map((item, idx) => {
    const nums = Array.from({ length: item.uSize }, (_, i) => item.startU + i);
    return (
      <div key={idx} className="u-label-group" style={{ flex: item.uSize }}>
        {nums.map((n) => (
          <span key={n} className="u-number">{n}</span>
        ))}
      </div>
    );
  });

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    if (navigator.vibrate) {
      navigator.vibrate(20);
    }
    startAutoScroll();
  }

  function handleDragEnd(event: DragEndEvent) {
    stopAutoScroll();
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    // Use arrayMove for insert semantics — dragged item moves to the
    // target position, everything else shifts. No swapping.
    const oldOrder = rack.slots.map((s) => s.deviceId);
    const activeIdx = oldOrder.indexOf(String(active.id));
    const overIdx = oldOrder.indexOf(String(over.id));
    if (activeIdx === -1 || overIdx === -1) return;

    const newOrder = arrayMove(oldOrder, activeIdx, overIdx);

    // Rebuild slot positions sequentially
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
    <div ref={scrollRef} className={`rack-panel ${className || ''}`}>
      <div className="rack-body">
        {/* U numbers — outside the rack frame */}
        <div className="u-numbers-col">
          {uLabels}
        </div>

        {/* The physical rack: rails + device slots */}
        <div className="rack-frame">
          <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="left" />
          <div className="rack-slots">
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
                    <div key={`empty-${item.startU}`} className="empty-slot">
                      <span className="empty-label">empty</span>
                    </div>
                  );
                })}
              </SortableContext>
              <DragOverlay dropAnimation={null}>
                {activeDevice ? (
                  <RackSlotOverlay device={activeDevice} />
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
          <RackRail totalU={rack.totalU} uHeight={SVG_U_HEIGHT} side="right" />
        </div>
      </div>

      <button className="rack-add-btn" onClick={() => setShowAddModal(true)}>
        + Add Device
      </button>

      {showAddModal && <AddDeviceModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

function AddDeviceModal({ onClose }: { onClose: () => void }) {
  const { rack, devices, addDevice } = useStore();
  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [type, setType] = useState<DeviceType>('utility');
  const [uSize, setUSize] = useState(1);
  const [isSystem, setIsSystem] = useState(false);
  const [user, setUser] = useState('Craig');

  function findFirstAvailableU(): number {
    const occupied = new Set<number>();
    for (const slot of rack.slots) {
      const dev = devices[slot.deviceId];
      if (!dev) continue;
      for (let u = slot.startU; u < slot.startU + dev.uSize; u++) {
        occupied.add(u);
      }
    }
    for (let u = 1; u <= rack.totalU - uSize + 1; u++) {
      let fits = true;
      for (let i = 0; i < uSize; i++) {
        if (occupied.has(u + i)) { fits = false; break; }
      }
      if (fits) return u;
    }
    return -1;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
    const startU = findFirstAvailableU();
    if (startU === -1) return; // rack full

    addDevice(
      {
        id: `${id}-${Date.now()}`,
        name: name.trim(),
        productName: productName.trim() || name.trim(),
        type: isSystem ? 'system' : type,
        uSize,
        system: isSystem
          ? {
              user,
              status: 'planning',
              components: { cpu: null, gpu: null, motherboard: null, ram: null, psu: null, cooler: null, storage: null },
              peripherals: [],
              budget: null,
              spent: null,
              budgetItems: [],
            }
          : null,
      },
      startU
    );
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Add Device</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gaming PC" autoFocus />
          </div>
          <div className="form-group">
            <label>Product Name</label>
            <input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Silverstone RM44 4U" />
          </div>
          <div className="form-group">
            <label>U Size</label>
            <input type="number" min="1" max="25" value={uSize} onChange={(e) => setUSize(Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={isSystem} onChange={(e) => setIsSystem(e.target.checked)} style={{ marginRight: 6 }} />
              This is a computer system (has components, games)
            </label>
          </div>
          {isSystem ? (
            <div className="form-group">
              <label>User</label>
              <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="e.g. Craig" />
            </div>
          ) : (
            <div className="form-group">
              <label>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as DeviceType)}>
                <option value="utility">Utility</option>
                <option value="network">Network</option>
                <option value="power">Power</option>
                <option value="cooling">Cooling</option>
                <option value="storage">Storage</option>
              </select>
            </div>
          )}
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
}
