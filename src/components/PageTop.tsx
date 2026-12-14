import { GlassBackButton, RtlScope, SemanticColor, Stack, Text } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

export interface PageTopProps {
  title: string
  subtitle?: string
  /** A quiet count or note on the far side from the back button ("103 סימנים"). */
  caption?: string
  /** Hebrew title: set right to left. */
  rtl?: boolean
}

/** Limud's page top: a back pill on the left (the chrome is English), then the page's title and subtitle. */
export function PageTop({ title, subtitle, caption, rtl }: PageTopProps) {
  const router = useRouter()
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
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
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
