import { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useDroppable } from '@dnd-kit/core';
import { useStore } from '../../store/store';
import { useRackDnd } from './RackDndContext';
import { RackDndWrapper } from './RackDndWrapper';
import { RackDevice } from './RackDevice';
import { RackRailSegment } from './RackRail';
import { GhostPlaceholder } from './GhostPlaceholder';
import { DropZoneGap } from './DropZoneGap';
import { RAIL_W, SVG_W, RACK_SPACING_PX } from './rack-constants';
import { buildRackSegments } from '../../lib/rack-preview';
import type { Device } from '../../types';

function RackRow({
  uSize,
  startU,
  children,
}: {
  uSize: number;
  startU: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="grid min-w-0"
      style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
    >
      <RackRailSegment uSize={uSize} startU={startU} side="left" />
      <div
        className="bg-rack-bg"
        style={{
          paddingLeft: RACK_SPACING_PX,
          paddingRight: RACK_SPACING_PX,
          paddingTop: RACK_SPACING_PX / 2,
          paddingBottom: RACK_SPACING_PX / 2,
        }}
      >
        {children}
      </div>
      <RackRailSegment uSize={uSize} startU={startU} side="right" />
    </div>
  );
}

/** Droppable wrapper for each device row */
function DroppableDeviceRow({
  device,
  isSelected,
  startU,
  onSelect,
}: {
  device: Device;
  isSelected: boolean;
  startU: number;
  onSelect: () => void;
}) {
  const { setNodeRef } = useDroppable({ id: device.id });

  return (
    <div ref={setNodeRef} data-device-id={device.id}>
      <RackRow uSize={device.uSize} startU={startU}>
        <RackDevice
          device={device}
          isSelected={isSelected}
          onClick={onSelect}
        />
      </RackRow>
    </div>
  );
}

function RackContent() {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const setTotalU = useStore((s) => s.setTotalU);

  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  const { draggedDeviceId, previewSlots } = useRackDnd();

  // During drag, render from preview layout (with dragged device removed if no preview yet)
  const displaySlots = (() => {
    if (!draggedDeviceId) return rack.slots;
    if (previewSlots) return previewSlots;
    return rack.slots.filter((s) => s.deviceId !== draggedDeviceId);
  })();

  const segments = buildRackSegments(displaySlots, devices, rack.totalU);

  const usedU = rack.slots.reduce((sum, slot) => {
    const dev = devices[slot.deviceId];
    return sum + (dev ? dev.uSize : 0);
  }, 0);

  function handleUSubmit() {
    const val = parseInt(uInput, 10);
    if (!isNaN(val) && val >= usedU && val <= 50) {
      setTotalU(val);
    } else {
      setUInput(String(rack.totalU));
    }
    setEditingU(false);
  }

  return (
    <ScrollArea.Root className="flex-1 min-h-0">
      <ScrollArea.Viewport className="h-full w-full">
        <div className="p-5 pb-0">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] uppercase tracking-widest text-text-muted">
              {editingU ? (
                <form
                  className="inline-flex items-center gap-0.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUSubmit();
                  }}
                >
                  <input
                    type="number"
                    min={usedU || 1}
                    max="50"
                    value={uInput}
                    onChange={(e) => setUInput(e.target.value)}
                    onBlur={handleUSubmit}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setUInput(String(rack.totalU));
                        setEditingU(false);
                      }
                    }}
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
                  onClick={() => {
                    setUInput(String(rack.totalU));
                    setEditingU(true);
                  }}
                  aria-label={`Rack size: ${rack.totalU}U, ${usedU}U used. Click to edit`}
                >
                  {rack.totalU}U Rack — {usedU}U Used
                </button>
              )}
            </span>
            <button
              type="button"
              className="px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
              onClick={() => startCreatingDevice()}
            >
              + Add Device
            </button>
          </div>
        </div>
        <div
          className="flex flex-col items-center px-4 py-8 md:px-6 md:py-12 min-h-full before:flex-1 after:flex-1 before:content-[''] after:content-[''] transition-transform duration-300 ease-out"
          style={{
            transform:
              selectedDeviceId || creatingDevice
                ? 'translateX(-220px)'
                : 'translateX(0)',
          }}
        >
          <div className="w-full max-w-125">
            <div
              className="flex flex-col border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
              style={{
                paddingTop: RACK_SPACING_PX / 2,
                paddingBottom: RACK_SPACING_PX / 2,
              }}
            >
              <span className="sr-only">
                Drag devices to rearrange them in the rack
              </span>
              {segments.map((segment) => {
                if (segment.type === 'gap') {
                  return (
                    <DropZoneGap
                      key={`gap-${segment.startU}`}
                      startU={segment.startU}
                      uCount={segment.uCount}
                      onClickU={(u) => startCreatingDevice(u)}
                    />
                  );
                }
                const { slot, device } = segment;

                // During drag, the dragged device in previewSlots renders as ghost
                if (draggedDeviceId === device.id && previewSlots) {
                  return (
                    <div key={device.id}>
                      <RackRow uSize={device.uSize} startU={slot.startU}>
                        <GhostPlaceholder
                          uSize={device.uSize}
                          deviceName={device.name}
                        />
                      </RackRow>
                    </div>
                  );
                }

                return (
                  <DroppableDeviceRow
                    key={device.id}
                    device={device}
                    isSelected={selectedDeviceId === device.id}
                    startU={slot.startU}
                    onSelect={() => selectDevice(device.id)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        orientation="vertical"
        className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary"
      >
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}

export function RackView() {
  return (
    <RackDndWrapper>
      <RackContent />
    </RackDndWrapper>
  );
}
