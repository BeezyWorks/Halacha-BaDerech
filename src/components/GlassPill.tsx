import { GlassSurface } from '@beezyworks/design'
import React from 'react'

/**
 * Related header actions grouped in one glass capsule, as the DL `Header`
 * groups its trailing actions: one control surface instead of loose icons.
 * Its buttons are `IconButton`s at size 20, padding `sm` (see `glassIcon`).
 */
export function GlassPill({ children }: { children: React.ReactNode }) {
  return (
    <GlassSurface direction="row" align="center" radius="full" height={40}>
      {children}
    </GlassSurface>
  )
}

/** The size and padding of an `IconButton` inside a `GlassPill`. */
export const glassIcon = { size: 20, padding: 'sm' } as const
