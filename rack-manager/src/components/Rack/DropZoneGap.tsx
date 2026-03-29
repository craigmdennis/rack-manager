import { useDroppable } from '@dnd-kit/core';
import { RAIL_W, SVG_W, U_H, RACK_SPACING_PX } from './rack-constants';
import { RackRailSegment } from './RackRail';
import { useRackDnd } from './RackDndContext';
import { GhostPlaceholder } from './GhostPlaceholder';
import { useStore } from '../../store/store';

interface DropZoneGapProps {
  startU: number;
  uCount: number;
  onClickU: (u: number) => void;
}

export function DropZoneGap({ startU, uCount, onClickU }: DropZoneGapProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `gap-${startU}` });
  const { draggedDeviceId, previewTargetU } = useRackDnd();
  const devices = useStore((s) => s.devices);

  const draggedDevice = draggedDeviceId ? devices[draggedDeviceId] : null;
  const showGhost = isOver && draggedDevice && previewTargetU !== null;

  return (
    <div ref={setNodeRef}>
      {showGhost ? (
        <div
          className="grid min-w-0"
          style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
        >
          <RackRailSegment uSize={draggedDevice.uSize} startU={previewTargetU} side="left" />
          <div
            className="bg-rack-bg"
            style={{
              paddingLeft: RACK_SPACING_PX,
              paddingRight: RACK_SPACING_PX,
              paddingTop: RACK_SPACING_PX / 2,
              paddingBottom: RACK_SPACING_PX / 2,
            }}
          >
            <GhostPlaceholder uSize={draggedDevice.uSize} deviceName={draggedDevice.name} />
          </div>
          <RackRailSegment uSize={draggedDevice.uSize} startU={previewTargetU} side="right" />
        </div>
      ) : (
        Array.from({ length: uCount }, (_, i) => (
          <div
            key={i}
            className="grid min-w-0"
            style={{ gridTemplateColumns: `${RAIL_W}fr ${SVG_W}fr ${RAIL_W}fr` }}
          >
            <RackRailSegment uSize={1} startU={startU + i} side="left" />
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
                onClick={() => onClickU(startU + i)}
                aria-label={`Empty U${startU + i} - click to add device`}
              />
            </div>
            <RackRailSegment uSize={1} startU={startU + i} side="right" />
          </div>
        ))
      )}
    </div>
  );
}
