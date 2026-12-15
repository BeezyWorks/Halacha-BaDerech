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
  /** The `key` of a span to wash in its work's tint (the comment being read beside the text). */
  activeKey?: string
}

/**
 * One unit's text as running Hebrew: hagah runs set apart, commentary spans
 * underlined and tinted in their work's color with a small raised label after
 * them. Spans and the unit are nested `Text`s (not buttons), so tapping a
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
  activeKey,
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
        const style: WordStyle = {
          content: true,
          secondary: muted || (run.hagah && !hagahInRashi),
          rashiScript: run.hagah && hagahInRashi,
          typeface: run.hagah && !hagahInRashi ? hagahTypeface : undefined,
          color,
          highlight: activeKey && run.span?.key === activeKey ? run.span.color.tint : undefined,
        }
        const onPressRun = run.span && onPressSpan ? () => onPressSpan(run.span!) : undefined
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
                highlight={span.key === activeKey ? span.color.tint : undefined}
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
