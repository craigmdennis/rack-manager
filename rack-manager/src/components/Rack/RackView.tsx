import React, { useState } from 'react';
import { ScrollArea } from 'radix-ui';
import { useStore } from '../../store/store';
import { RackDevice } from './RackDevice';
import { RailCell } from './RackRail';
import { RAIL_W, SVG_W, U_H, RACK_SPACING_PX } from './rack-constants';
import { buildRackSegments } from '../../lib/rack-preview';

export function RackView() {
  const rack = useStore((s) => s.rack);
  const devices = useStore((s) => s.devices);
  const selectedDeviceId = useStore((s) => s.selectedDeviceId);
  const selectDevice = useStore((s) => s.selectDevice);
  const startCreatingDevice = useStore((s) => s.startCreatingDevice);
  const creatingDevice = useStore((s) => s.creatingDevice);
  const setTotalU = useStore((s) => s.setTotalU);

  const [editingU, setEditingU] = useState(false);
  const [uInput, setUInput] = useState(String(rack.totalU));

  const segments = buildRackSegments(rack.slots, devices, rack.totalU);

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
              className="grid border-y-2 border-rack-rail-bg rounded overflow-hidden bg-rack-rail-bg select-none [&_svg]:select-none [&_svg]:pointer-events-none [-webkit-touch-callout:none]"
              style={{
                paddingTop: RACK_SPACING_PX / 2,
                paddingBottom: RACK_SPACING_PX / 2,
                gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr`,
              }}
            >
              {segments.map((segment) => {
                if (segment.type === 'gap') {
                  return Array.from({ length: segment.uCount }, (_, i) => {
                    const u = segment.startU + i;
                    return (
                      <React.Fragment key={`empty-${u}`}>
                        <RailCell uSize={1} startU={u} side="left" />
                        <div
                          className="bg-rack-bg"
                          style={{
                            paddingLeft: RACK_SPACING_PX,
                            paddingRight: RACK_SPACING_PX,
                            paddingTop: RACK_SPACING_PX / 2,
                            paddingBottom: RACK_SPACING_PX / 2,
                          }}
                        >
                          <button
                            style={{ aspectRatio: `${SVG_W} / ${U_H}` }}
                            className="rounded-sm flex items-center justify-center cursor-pointer bg-transparent w-full border border-transparent hover:border-border-secondary transition-colors"
                            onClick={() => startCreatingDevice(u)}
                            aria-label={`Empty U${u} - click to add device`}
                          />
                        </div>
                        <RailCell uSize={1} startU={u} side="right" />
                      </React.Fragment>
                    );
                  });
                }
                const { slot, device } = segment;
                return (
                  <React.Fragment key={device.id}>
                    <RailCell uSize={device.uSize} startU={slot.startU} side="left" />
                    <div
                      className="bg-rack-bg"
                      data-device-id={device.id}
                      style={{
                        paddingLeft: RACK_SPACING_PX,
                        paddingRight: RACK_SPACING_PX,
                        paddingTop: RACK_SPACING_PX / 2,
                        paddingBottom: RACK_SPACING_PX / 2,
                      }}
                    >
                      <RackDevice
                        device={device}
                        isSelected={selectedDeviceId === device.id}
                        onClick={() => selectDevice(device.id)}
                      />
                    </div>
                    <RailCell uSize={device.uSize} startU={slot.startU} side="right" />
                  </React.Fragment>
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
