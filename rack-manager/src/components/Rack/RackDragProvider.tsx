import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { RackSlot, Device } from '../../types'
import { computePreview } from '../../lib/rack-preview'

interface DragState {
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

interface DragContextValue extends DragState {
  onPointerDownDevice: (e: React.PointerEvent, deviceId: string) => void
  setOverlayEl: (el: HTMLDivElement | null) => void
}

const initialDragState: DragState = {
  draggedDeviceId: null,
  targetU: null,
  previewSlots: null,
  overlayStyle: null,
  pixelsPerU: 0,
}

const DragContext = createContext<DragContextValue | null>(null)

export function useDragContext(): DragContextValue {
  const ctx = useContext(DragContext)
  if (!ctx) throw new Error('useDragContext must be used within RackDragProvider')
  return ctx
}

interface Props {
  children: ReactNode
  slots: RackSlot[]
  devices: Record<string, Device>
  totalU: number
  rackGridRef: React.RefObject<HTMLDivElement | null>
  onDrop: (
    deviceId: string,
    targetStartU: number,
    pushDirection: 'up' | 'down',
  ) => boolean
}

const DRAG_THRESHOLD = 5

export function RackDragProvider({
  children,
  slots,
  devices,
  totalU,
  rackGridRef,
  onDrop,
}: Props) {
  const [dragState, setDragState] = useState<DragState>(initialDragState)

  // Refs for per-frame tracking (no re-renders)
  const isDraggingRef = useRef(false)
  const startPointerRef = useRef({ x: 0, y: 0 })
  const grabOffsetRef = useRef({ x: 0, y: 0 })
  const deviceIdRef = useRef<string>('')
  const originalStartURef = useRef<number>(0)
  const targetURef = useRef<number>(0)
  const pushDirectionRef = useRef<'up' | 'down'>('down')
  const deviceRectRef = useRef<DOMRect | null>(null)
  const overlayElRef = useRef<HTMLDivElement | null>(null)
  const previewSlotsRef = useRef<RackSlot[] | null>(null)

  // Refs for latest props (avoid stale closures)
  const slotsRef = useRef(slots)
  slotsRef.current = slots
  const devicesRef = useRef(devices)
  devicesRef.current = devices
  const totalURef = useRef(totalU)
  totalURef.current = totalU
  const onDropRef = useRef(onDrop)
  onDropRef.current = onDrop
  const rackGridRefRef = useRef(rackGridRef)
  rackGridRefRef.current = rackGridRef

  // Store bound listeners so they can be removed
  const listenersRef = useRef<{
    move: ((e: PointerEvent) => void) | null
    up: ((e: PointerEvent) => void) | null
    key: ((e: KeyboardEvent) => void) | null
  }>({ move: null, up: null, key: null })

  const removeListeners = useCallback(() => {
    if (listenersRef.current.move) {
      document.removeEventListener('pointermove', listenersRef.current.move)
    }
    if (listenersRef.current.up) {
      document.removeEventListener('pointerup', listenersRef.current.up)
    }
    if (listenersRef.current.key) {
      document.removeEventListener('keydown', listenersRef.current.key)
    }
    listenersRef.current = { move: null, up: null, key: null }
  }, [])

  const resetDragState = useCallback(() => {
    isDraggingRef.current = false
    previewSlotsRef.current = null
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    setDragState(initialDragState)
  }, [])

  const computeTargetU = useCallback(
    (pointerY: number): { targetU: number; pushDirection: 'up' | 'down' } => {
      const gridEl = rackGridRefRef.current.current
      if (!gridEl) return { targetU: originalStartURef.current, pushDirection: 'down' }

      const gridRect = gridEl.getBoundingClientRect()
      const pixelsPerU = gridRect.height / totalURef.current
      const relativeY = pointerY - gridRect.top - grabOffsetRef.current.y

      const device = devicesRef.current[deviceIdRef.current]
      const maxU = totalURef.current - (device?.uSize ?? 1) + 1
      const rawU = relativeY / pixelsPerU + 1
      const clampedU = Math.max(1, Math.min(maxU, Math.round(rawU)))

      // Find which device (if any) the pointer is over, check which half
      // Use preview slots if available (devices may have been displaced from original positions)
      const activeSlots = previewSlotsRef.current ?? slotsRef.current
      const currentSlots = activeSlots.filter((s) => s.deviceId !== deviceIdRef.current)
      const pointerU = (pointerY - gridRect.top) / pixelsPerU + 1

      let pushDirection: 'up' | 'down' = 'down'
      for (const slot of currentSlots) {
        const dev = devicesRef.current[slot.deviceId]
        if (!dev) continue
        const slotEnd = slot.startU + dev.uSize
        if (pointerU >= slot.startU && pointerU < slotEnd) {
          // Pointer is over this device -- check which half
          const center = slot.startU + dev.uSize / 2
          pushDirection = pointerU < center ? 'down' : 'up'
          break
        }
      }

      return { targetU: clampedU, pushDirection }
    },
    [],
  )

  const setOverlayEl = useCallback((el: HTMLDivElement | null) => {
    overlayElRef.current = el
  }, [])

  const onPointerDownDevice = useCallback(
    (e: React.PointerEvent, deviceId: string) => {
      e.preventDefault()

      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      const device = devicesRef.current[deviceId]
      if (!device) return

      const slot = slotsRef.current.find((s) => s.deviceId === deviceId)
      if (!slot) return

      deviceIdRef.current = deviceId
      deviceRectRef.current = rect
      startPointerRef.current = { x: e.clientX, y: e.clientY }
      grabOffsetRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      }
      originalStartURef.current = slot.startU
      targetURef.current = slot.startU
      isDraggingRef.current = false

      const handlePointerMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startPointerRef.current.x
        const dy = ev.clientY - startPointerRef.current.y
        const distance = Math.sqrt(dx * dx + dy * dy)

        if (!isDraggingRef.current) {
          if (distance < DRAG_THRESHOLD) return

          // Threshold just crossed -- initiate drag
          isDraggingRef.current = true
          document.body.style.cursor = 'grabbing'
          document.body.style.userSelect = 'none'

          const r = deviceRectRef.current!
          // Measure pixelsPerU from the grid element at drag start
          const gridEl = rackGridRefRef.current.current
          const measuredPixelsPerU = gridEl
            ? gridEl.getBoundingClientRect().height / totalURef.current
            : 0
          // Set initial preview to current slots (device hasn't moved yet)
          previewSlotsRef.current = slotsRef.current
          setDragState({
            draggedDeviceId: deviceIdRef.current,
            targetU: targetURef.current,
            previewSlots: slotsRef.current,
            overlayStyle: {
              top: r.top,
              left: r.left,
              width: r.width,
              height: r.height,
            },
            pixelsPerU: measuredPixelsPerU,
          })
        }

        // Update overlay position via direct DOM mutation
        if (overlayElRef.current) {
          const r = deviceRectRef.current!
          overlayElRef.current.style.top = `${ev.clientY - grabOffsetRef.current.y}px`
          overlayElRef.current.style.left = `${r.left}px`
        }

        // Compute target U
        const { targetU: newTargetU, pushDirection: newPushDirection } =
          computeTargetU(ev.clientY)

        if (newTargetU !== targetURef.current || newPushDirection !== pushDirectionRef.current) {
          const preview = computePreview(
            slotsRef.current,
            devicesRef.current,
            totalURef.current,
            deviceIdRef.current,
            newTargetU,
            newPushDirection,
          )

          // Only update if valid; keep last valid preview and targetU if move is rejected
          if (preview) {
            targetURef.current = newTargetU
            pushDirectionRef.current = newPushDirection
            previewSlotsRef.current = preview

            setDragState((prev) => ({
              ...prev,
              targetU: newTargetU,
              previewSlots: preview,
            }))
          }
        }
      }

      const handlePointerUp = (ev: PointerEvent) => {
        removeListeners()
        document.body.style.cursor = ''
        document.body.style.userSelect = ''

        if (
          isDraggingRef.current &&
          targetURef.current !== originalStartURef.current
        ) {
          // Only commit if pointer is inside the rack grid
          const gridEl = rackGridRefRef.current.current
          const rect = gridEl?.getBoundingClientRect()
          const isInsideRack =
            rect &&
            ev.clientX >= rect.left &&
            ev.clientX <= rect.right &&
            ev.clientY >= rect.top &&
            ev.clientY <= rect.bottom

          if (isInsideRack) {
            onDropRef.current(
              deviceIdRef.current,
              targetURef.current,
              pushDirectionRef.current,
            )
          }
        }

        isDraggingRef.current = false
        previewSlotsRef.current = null
        setDragState(initialDragState)
      }

      const handleKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape') {
          removeListeners()
          resetDragState()
        }
      }

      listenersRef.current = {
        move: handlePointerMove,
        up: handlePointerUp,
        key: handleKeyDown,
      }

      document.addEventListener('pointermove', handlePointerMove)
      document.addEventListener('pointerup', handlePointerUp)
      document.addEventListener('keydown', handleKeyDown)
    },
    [computeTargetU, removeListeners, resetDragState],
  )

  const contextValue: DragContextValue = {
    ...dragState,
    onPointerDownDevice,
    setOverlayEl,
  }

  return (
    <DragContext.Provider value={contextValue}>{children}</DragContext.Provider>
  )
}
