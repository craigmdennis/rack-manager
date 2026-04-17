import { createContext, useContext } from 'react'
import type { RackSlot } from '../../types'

export interface DragState {
  draggedDeviceId: string | null
  targetU: number | null
  previewSlots: RackSlot[] | null
  overlayStyle: {
    top: number
    left: number
    width: number
    height: number
  } | null
  pixelsPerU: number
}

export interface DragContextValue extends DragState {
  onPointerDownDevice: (e: React.PointerEvent, deviceId: string) => void
  setOverlayEl: (el: HTMLDivElement | null) => void
}

export const initialDragState: DragState = {
  draggedDeviceId: null,
  targetU: null,
  previewSlots: null,
  overlayStyle: null,
  pixelsPerU: 0,
}

export const DragContext = createContext<DragContextValue | null>(null)

export function useDragContext(): DragContextValue {
  const ctx = useContext(DragContext)
  if (!ctx) throw new Error('useDragContext must be used within RackDragProvider')
  return ctx
}
