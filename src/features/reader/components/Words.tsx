import { Text, type TextProps } from '@beezyworks/design'
import {
  segmentText,
  useIsActiveWord,
  useLongPress,
  useOpenWord,
  type WordRequestBase,
} from '@beezyworks/dictionary'
import React, { useMemo, useState } from 'react'

/** The look of the text the words sit in. A nested DL `Text` sets its whole style again, so each
 * word repeats its run's props to look exactly like it. */
export type WordStyle = Pick<
  TextProps,
  | 'content'
  | 'secondary'
  | 'bold'
  | 'rashiScript'
  | 'typeface'
  | 'color'
  | 'underline'
  | 'highlight'
>

/** What long-pressing a word in this text looks up: a unique `scope` per rendered copy (so only
 * the pressed word lights up) and the request's ref and label. */
export interface WordsTarget {
  scope: string
  base: WordRequestBase
}

interface WordsProps extends WordsTarget {
  text: string
  style: WordStyle
  /** A plain tap on a word. A word takes the touch, so this must be the tap the surrounding text
   * would have handled (a span's, the unit's), or the tap is lost. */
  onPress?: () => void
}

interface WordProps {
  text: string
  wordKey: string
  style: WordStyle
  onLongPress: () => void
  onPress?: () => void
}

/** One long-pressable word. While it is held, and while its card is open, it fades to half its
 * color (as in the Siddur): no box, so nothing clips the nikud, and colored text fades in its hue. */
const Word = React.memo(function Word({ text, wordKey, style, onLongPress, onPress }: WordProps) {
  const active = useIsActiveWord(wordKey)
  const [pressed, setPressed] = useState(false)
  // DL gap (as in the package's WordText): `Text` types only `onPress`; the DL spreads the rest
  // to the native Text, and react-native-web forwards the pointer events.
  const handlers = useLongPress(onLongPress, onPress, setPressed) as unknown as TextProps
  return (
    <Text {...style} faded={active || pressed} {...handlers}>
      {text}
    </Text>
  )
})

/**
 * Text as the same string it always was, with each word its own
 * long-pressable span (web: hold or right-click) that opens the shared
 * dictionary's card. The gaps between words stay plain, inheriting the
 * parent. Must sit inside a `Text`.
 */
export const Words = React.memo(function Words({ text, scope, base, style, onPress }: WordsProps) {
  const openWord = useOpenWord()
  const segments = useMemo(() => segmentText(text), [text])
  return (
    <>
      {segments.map((seg, i) => {
        if (seg.index === null) return seg.text
        const index = seg.index
        const wordKey = `${scope}:${index}`
        return (
          <Word
            key={i}
            text={seg.text}
            wordKey={wordKey}
            style={style}
            onPress={onPress}
            onLongPress={() => openWord({ ...base, wordKey, text: seg.text, index })}
          />
        )
      })}
    </>
  )
}, sameWords)

const sameFields = (a: object, b: object) => {
  const x = a as Record<string, unknown>
  const y = b as Record<string, unknown>
  const keys = new Set([...Object.keys(x), ...Object.keys(y)])
  for (const k of keys) if (x[k] !== y[k]) return false
  return true
}

// By value of `base` and `style`, so a parent that rebuilds them each render doesn't redo every span.
function sameWords(a: WordsProps, b: WordsProps) {
  return (
    a.text === b.text &&
    a.scope === b.scope &&
    a.onPress === b.onPress &&
    sameFields(a.base, b.base) &&
    sameFields(a.style, b.style)
  )
}
