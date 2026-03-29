import { createContext, useContext } from 'react';
import type { RackSlot } from '../../types';

export interface RackDndState {
  /** ID of the device currently being dragged, or null */
  draggedDeviceId: string | null;
  /** Preview layout slots when hovering over a drop zone, or null */
  previewSlots: RackSlot[] | null;
  /** Whether the current preview is a valid drop (fits in rack) */
  previewValid: boolean;
  /** The target U for the current preview */
  previewTargetU: number | null;
}

const RackDndCtx = createContext<RackDndState>({
  draggedDeviceId: null,
  previewSlots: null,
  previewValid: true,
  previewTargetU: null,
});

export const RackDndProvider = RackDndCtx.Provider;

export function useRackDnd(): RackDndState {
  return useContext(RackDndCtx);
}
