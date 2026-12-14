import { GlassBackButton, GlassSurface, RtlScope, SemanticColor, Stack, Text } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

export interface PageTopProps {
  title: string
  subtitle?: string
  /** A quiet count or note on the far side from the back button ("103 סימנים"). */
  caption?: string
  /** Hebrew title: set right to left. */
  rtl?: boolean
  /** The Siddur's davening header: the title in a glass pill centered beside the back button,
   * instead of a large title under it. */
  compact?: boolean
}

/** Back button, the title pill centered on the bar, and the button's width on the far side to balance it. */
function CompactTop({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <Stack direction="row" align="center" justify="spaceBetween">
      <GlassBackButton inline accessibilityLabel="Back" onPress={onBack} />
      <GlassSurface direction="row" align="center" radius="full" height={44} paddingHorizontal="lg">
        <Text variant="headline" numberOfLines={1}>
          {title}
        </Text>
      </GlassSurface>
      <Stack width={40} />
    </Stack>
  )
}

/** Limud's page top: a back pill on the left (the chrome is English), then the page's title and subtitle. */
export function PageTop({ title, subtitle, caption, rtl, compact }: PageTopProps) {
  const router = useRouter()
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'))
  if (compact) return <CompactTop title={title} onBack={back} />
  const heading = (
    <Stack gap="xs">
      <Text variant="displayMedium">{title}</Text>
      {subtitle ? (
        <Text variant="body" color={SemanticColor.TextSecondary}>
          {subtitle}
        </Text>
      ) : null}
    </Stack>
  )
  return (
    <Stack gap="md">
      <Stack direction="row" align="center" justify="spaceBetween">
        <GlassBackButton
          inline
          accessibilityLabel="Back"
          onPress={back}
        />
        {caption ? (
          <Text variant="label" color={SemanticColor.TextSecondary}>
            {caption}
          </Text>
        ) : null}
      </Stack>
      {rtl ? <RtlScope>{heading}</RtlScope> : heading}
    </Stack>
  )
}
