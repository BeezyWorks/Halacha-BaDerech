import { BottomSheetModal, FloatingCard, ScrollStack, SheetHostContext } from '@beezyworks/design'
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

export interface SheetConfig {
  title?: string
  /** In place of `title`: a control for the header's middle (the seif viewer's pager pill). */
  titleNode?: React.ReactNode
  headerRight?: React.ReactNode
  content: React.ReactNode
  /** Wrap the content in a scroller (default). Pass false when the content
   * manages its own scrolling, like the pasuk panel's split pane. */
  scroll?: boolean
  /** `showOverlay` only: full screen (a word's full dictionary entry) instead
   * of a partial sheet. */
  fullScreen?: boolean
  /** `showOverlay` only: a small floating card over a scrim (a word's dictionary card). */
  card?: boolean
  /** Called once the sheet has fully closed. */
  onClosed?: () => void
}

interface SheetApi {
  show: (config: SheetConfig) => void
  dismiss: () => void
  /**
   * Opens a sheet *over* whatever `show` has open (a word's dictionary card
   * over a seif's sheet), leaving that underneath. Dismissing it returns to
   * the sheet below.
   */
  showOverlay: (config: SheetConfig) => void
  dismissOverlay: () => void
}

const SheetContext = createContext<SheetApi>({
  show: () => {},
  dismiss: () => {},
  showOverlay: () => {},
  dismissOverlay: () => {},
})

export const useSheet = () => useContext(SheetContext)

/**
 * Hosts one design-system `BottomSheetModal` at the app root — a bottom
 * sheet on phones, a right-docked panel on wide web (the DL switches at
 * SIDE_NAV_BREAKPOINT) — plus an overlay sheet over it. Same contract as
 * SiddurOneRN's `ModalRoot`: the sheet asks to close via `dismiss`, animates
 * out, then `onClosed` unmounts it.
 */
export function SheetRoot({
  children,
  Wrapper = React.Fragment,
}: {
  children: React.ReactNode
  /** Wraps the app *and* the sheets (they render here, as siblings of `children`), so a provider
   * that sheet content reads (the dictionary) must go here. It may call `useSheet()`. */
  Wrapper?: React.ComponentType<{ children: React.ReactNode }>
}) {
  const [config, setConfig] = useState<SheetConfig>()
  const [dismissed, setDismissed] = useState(false)

  const show = useCallback((next: SheetConfig) => {
    setDismissed(false)
    setConfig(next)
  }, [])
  const dismiss = useCallback(() => setDismissed(true), [])
  const onClosed = useCallback(() => {
    setConfig((current) => {
      current?.onClosed?.()
      return undefined
    })
  }, [])

  // The overlay is a second, independent host: its own dismissed/onClosed, so
  // closing it never touches the sheet beneath.
  const [overlay, setOverlay] = useState<SheetConfig>()
  const [overlayDismissed, setOverlayDismissed] = useState(false)
  // The open overlay, read outside a state updater: its `onClosed` updates other components (the
  // dictionary unfades its word), which React forbids while it is rendering this one.
  const overlayRef = useRef<SheetConfig | undefined>(undefined)
  const showOverlay = useCallback((next: SheetConfig) => {
    overlayRef.current = next
    setOverlayDismissed(false)
    setOverlay(next)
  }, [])
  const dismissOverlay = useCallback(() => setOverlayDismissed(true), [])
  const onOverlayClosed = useCallback(() => {
    const closing = overlayRef.current
    overlayRef.current = undefined
    setOverlay(undefined)
    closing?.onClosed?.()
  }, [])

  const api = useMemo(
    () => ({ show, dismiss, showOverlay, dismissOverlay }),
    [show, dismiss, showOverlay, dismissOverlay],
  )
  const host = useMemo(() => ({ dismissed, dismiss, onClosed }), [dismissed, dismiss, onClosed])
  const overlayHost = useMemo(
    () => ({ dismissed: overlayDismissed, dismiss: dismissOverlay, onClosed: onOverlayClosed }),
    [overlayDismissed, dismissOverlay, onOverlayClosed],
  )

  return (
    <SheetContext.Provider value={api}>
      <SheetHostContext.Provider value={host}>
        <Wrapper>
          {children}
          {config ? (
            <BottomSheetModal
              fullScreen
              title={config.title}
              titleNode={config.titleNode}
              headerRight={config.headerRight}
            >
              {config.scroll === false ? (
                config.content
              ) : (
                <ScrollStack>{config.content}</ScrollStack>
              )}
            </BottomSheetModal>
          ) : null}
          {overlay ? (
            <SheetHostContext.Provider value={overlayHost}>
              {overlay.card ? (
                <FloatingCard>{overlay.content}</FloatingCard>
              ) : (
                <BottomSheetModal fullScreen={overlay.fullScreen} title={overlay.title}>
                  {overlay.content}
                </BottomSheetModal>
              )}
            </SheetHostContext.Provider>
          ) : null}
        </Wrapper>
      </SheetHostContext.Provider>
    </SheetContext.Provider>
  )
}
