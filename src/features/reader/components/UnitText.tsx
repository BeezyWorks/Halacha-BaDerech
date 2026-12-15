import { SemanticColor, Text, type Typeface } from '@beezyworks/design'
import React from 'react'

import type { Run, SpanAnchor } from '../engine/types'
import { Words, type WordsTarget, type WordStyle } from './Words'

interface UnitTextProps {
  runs: Run[]
  /** A leading mark, e.g. the seif's Hebrew letter. */
  label?: string
  /** Quieter, smaller type for text that is context rather than the thing being read. */
  muted?: boolean
  /** Hagah runs in ktav Rashi (else just smaller regular type). */
  hagahInRashi?: boolean
  /** The face of hagah runs when they are not in ktav Rashi. */
  hagahTypeface?: Typeface
  onPress?: () => void
  /** Tapping the leading mark (when the unit itself is not tappable). */
  onPressLabel?: () => void
  onPressSpan?: (span: SpanAnchor) => void
  /** Makes every word long-pressable for the dictionary; `scope` must be unique per rendered copy. */
  words?: WordsTarget
  /** Tapping a run's text with every span covering it (two works on one dibur hamaschil); used
   * instead of `onPressSpan` for text, which still handles the raised labels. */
  onPressSpans?: (spans: SpanAnchor[]) => void
  /** The `key`s of spans to wash (the comments being read beside the text): a run takes the tint
   * of the first of its spans that is active. */
  activeKeys?: readonly string[]
}

/**
 * One unit's text as running Hebrew: hagah runs set apart, commentary spans
 * plain (tinted only while active) with a small raised label after them in
 * their work's color. Spans and the unit are nested `Text`s (not buttons), so tapping a
 * span runs its handler and not the unit's — on RN and RN Web alike.
 */
export const UnitText = React.memo(function UnitText({
  runs,
  label,
  muted,
  hagahInRashi = true,
  hagahTypeface,
  onPress,
  onPressLabel,
  onPressSpan,
  words,
  onPressSpans,
  activeKeys,
}: UnitTextProps) {
  const color = muted ? SemanticColor.TextSecondary : undefined
  return (
    <Text content secondary={muted} selectable={false} color={color} onPress={onPress}>
      {label ? (
        <Text
          content
          secondary={muted}
          bold
          color={SemanticColor.TextMarker}
          onPress={onPressLabel}
        >
          {`${label} `}
        </Text>
      ) : null}
      {runs.map((run, i) => {
        const covering = run.span ? [run.span, ...(run.also ?? [])] : []
        const lit = activeKeys?.length
          ? covering.find((s) => activeKeys.includes(s.key))
          : undefined
        const style: WordStyle = {
          content: true,
          secondary: muted || (run.hagah && !hagahInRashi),
          rashiScript: run.hagah && hagahInRashi,
          typeface: run.hagah && !hagahInRashi ? hagahTypeface : undefined,
          color,
          highlight: lit?.color.tint,
        }
        const onPressRun = !run.span
          ? undefined
          : onPressSpans
            ? () => onPressSpans(covering)
            : onPressSpan
              ? () => onPressSpan(run.span!)
              : undefined
        return (
          <React.Fragment key={i}>
            <Text {...style} onPress={onPressRun}>
              {words ? (
                <Words
                  text={run.text}
                  scope={`${words.scope}:${i}`}
                  base={words.base}
                  style={style}
                  onPress={onPressRun ?? onPress}
                />
              ) : (
                run.text
              )}
            </Text>
            {run.labels.map((span) => (
              <Text
                key={span.key}
                content
                superscript
                bold
                color={span.color.text}
                highlight={activeKeys?.includes(span.key) ? span.color.tint : undefined}
                onPress={onPressSpan ? () => onPressSpan(span) : undefined}
              >
                {` ${span.label} `}
              </Text>
            ))}
          </React.Fragment>
        )
      })}
    </Text>
  )
})
