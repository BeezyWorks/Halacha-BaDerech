import {
  Grid,
  Icon,
  RtlScope,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
} from '@beezyworks/design'
import React from 'react'

interface SimanPillProps {
  siman: number
  seif: number
  seifim: readonly number[]
  /** Seifim with a bookmark or note: a dot in the grid. */
  marked: ReadonlySet<number>
  gridOpen: boolean
  onToggleGrid: () => void
  onPickSiman: () => void
  onSeif: (seif: number) => void
  onPrevious?: () => void
  onNext?: () => void
  /** The caller draws the seif grid (`SeifGrid`) itself, e.g. under a pill in a header. */
  gridElsewhere?: boolean
}

function Arrow({
  name,
  label,
  onPress,
}: {
  name: 'chevron-left' | 'chevron-right'
  label: string
  onPress?: () => void
}) {
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
    >
      <Stack
        width={36}
        height={36}
        radius="full"
        align="center"
        justify="center"
        background={SemanticColor.SurfaceHighlight}
        opacity={onPress ? 1 : 0.35}
      >
        <Icon name={name} size={18} color={SemanticColor.TextAccent} />
      </Stack>
    </Touchable>
  )
}

function Half({
  caption,
  value,
  active,
  label,
  onPress,
}: {
  caption: string
  value: string
  active: boolean
  label: string
  onPress: () => void
}) {
  const ink = active ? SemanticColor.TextOnAccent : undefined
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: active }}
      onPress={onPress}
    >
      <Stack
        align="center"
        paddingHorizontal="md"
        paddingVertical="xs"
        radius="full"
        minHeight={40}
        justify="center"
        background={active ? SemanticColor.AccentPrimary : undefined}
      >
        <Text variant="caption" color={ink ?? SemanticColor.TextSecondary}>
          {caption}
        </Text>
        <Text variant="headline" bold color={ink}>
          {value}
        </Text>
      </Stack>
    </Touchable>
  )
}

/** The siman's seifim as a grid (the pill's סעיף half opens it). */
export function SeifGrid({
  siman,
  seif,
  seifim,
  marked,
  onSeif,
}: Pick<SimanPillProps, 'siman' | 'seif' | 'seifim' | 'marked' | 'onSeif'>) {
  return (
    <Stack
      background={SemanticColor.SurfaceCard}
      radius="lg"
      padding={12}
      gap={12}
      shadow="raised"
      width="100%"
      maxWidth={420}
    >
      {/* Which siman and how many seifim, the notes legend, then the grid. Other simanim: the pill's סימן half. */}
      <Stack direction="row" align="center" justify="spaceBetween">
        {marked.size ? (
          <Stack direction="row" align="center" gap="xs">
            <Stack width={6} height={6} radius="full" background={SemanticColor.AccentPrimary} />
            <Text variant="caption" color={SemanticColor.TextSecondary}>
              your notes
            </Text>
          </Stack>
        ) : (
          <Stack />
        )}
        <Text variant="label" bold>
          {`סימן ${formatGematriya(siman)} · ${seifim.length} סעיפים`}
        </Text>
      </Stack>
      <RtlScope>
        <Grid columns={9} gap={6} rtl>
          {seifim.map((n) => {
            const on = n === seif
            return (
              <Touchable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`סעיף ${formatGematriya(n)}`}
                onPress={() => onSeif(n)}
              >
                <Stack
                  align="center"
                  justify="center"
                  height={36}
                  radius="md"
                  background={on ? SemanticColor.AccentPrimary : SemanticColor.SurfaceHighlight}
                >
                  <Text
                    variant="label"
                    bold={on}
                    color={on ? SemanticColor.TextOnAccent : undefined}
                  >
                    {formatGematriya(n)}
                  </Text>
                  {marked.has(n) ? (
                    <Stack
                      position="absolute"
                      top="xs"
                      width={4}
                      height={4}
                      radius="full"
                      background={on ? SemanticColor.SurfaceCard : SemanticColor.AccentPrimary}
                    />
                  ) : null}
                </Stack>
              </Touchable>
            )
          })}
        </Grid>
      </RtlScope>
    </Stack>
  )
}

/**
 * The reader's floating pill: previous/next seif either side of two halves —
 * the siman (opens the siman picker) and the seif (opens a grid of the siman's
 * seifim above the pill).
 */
export function SimanPill({
  siman,
  seif,
  seifim,
  marked,
  gridOpen,
  onToggleGrid,
  onPickSiman,
  onSeif,
  onPrevious,
  onNext,
  gridElsewhere,
}: SimanPillProps) {
  return (
    // Stretch across the screen so the grid's card can take the full width; the pill stays centered.
    <Stack align="center" alignSelf="stretch" gap="sm" paddingHorizontal="md">
      {gridOpen && !gridElsewhere ? (
        <SeifGrid siman={siman} seif={seif} seifim={seifim} marked={marked} onSeif={onSeif} />
      ) : null}
      <Stack
        direction="row"
        align="center"
        gap="sm"
        padding="xs"
        radius="full"
        background={SemanticColor.SurfaceCard}
        shadow="raised"
      >
        {/* Hebrew order: the previous seif is on the right. */}
        <Arrow name="chevron-left" label="Next seif" onPress={onNext} />
        <Stack direction="row" align="center">
          <Half
            caption="סעיף"
            value={formatGematriya(seif)}
            active={gridOpen}
            label="Choose a seif"
            onPress={onToggleGrid}
          />
          <Stack width={1} height={28} background={SemanticColor.BorderDefault} />
          <Half
            caption="סימן"
            value={formatGematriya(siman)}
            active={false}
            label="Choose a siman"
            onPress={onPickSiman}
          />
        </Stack>
        <Arrow name="chevron-right" label="Previous seif" onPress={onPrevious} />
      </Stack>
    </Stack>
  )
}
