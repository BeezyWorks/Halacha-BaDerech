import { IconButton, SemanticColor } from '@beezyworks/design'
import React from 'react'

import { glassIcon } from '@/components/GlassPill'
import type { SeifLocation } from '../halacha/types'
import { useShareSeif } from './ShareSheet'

/** Opens a seif's link and QR code. `glass`: sized and tinted for a `GlassPill`;
 * `overlay`: it sits in a sheet (the seif viewer), so the share card opens over it. */
export function ShareButton({
  location,
  glass,
  overlay,
}: {
  location: SeifLocation
  glass?: boolean
  overlay?: boolean
}) {
  const shareSeif = useShareSeif({ overlay })
  return (
    <IconButton
      {...(glass ? glassIcon : null)}
      name="share"
      color={glass ? SemanticColor.TextAccent : SemanticColor.TextSecondary}
      accessibilityLabel="Share this seif"
      onPress={() => shareSeif(location)}
    />
  )
}
