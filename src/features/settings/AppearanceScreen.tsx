import {
  type FontOption,
  FontSwatchPicker,
  GlassIconButton,
  LatinTypeface,
  Screen,
  ScrollStack,
  SemanticColor,
  SettingsCard,
  SettingsStackedRow,
  Stack,
  Text,
  ThemeSwatchPicker,
  ToggleSetting,
  Typeface,
} from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { SliderRow } from '@/components/SliderRow'
import { EnglishScope } from '../halacha/reader/EnglishText'
import { useCommentaryStore } from './store/commentaryStore'
import {
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  LEADING_MAX,
  LEADING_MIN,
  usePreferencesStore,
} from './store/preferencesStore'

// Display labels are the app's; the values are the DL's persisted option strings.
const TYPEFACE_LABELS: Record<Typeface, string> = {
  [Typeface.Frank]: 'פרנק',
  [Typeface.David]: 'דוד',
  [Typeface.Ezra]: 'עזרא',
  [Typeface.Hadasim]: 'הדסים',
  [Typeface.MekorotVilna]: 'מקורות וילנא',
  [Typeface.Cardo]: 'קרדו',
  [Typeface.Shofar]: 'שופר',
  [Typeface.FrankRuhlLibre]: 'פרנק ריהל',
  [Typeface.NotoSerifHebrew]: 'נוטו סריף',
  [Typeface.Rubik]: 'רוביק',
}
const HEBREW_OPTIONS: FontOption<Typeface>[] = Object.values(Typeface).map((t) => ({
  key: t,
  label: TYPEFACE_LABELS[t],
  typeface: t,
}))
const LATIN_OPTIONS: FontOption<LatinTypeface>[] = Object.values(LatinTypeface).map((t) => ({
  key: t,
  label: t,
  typeface: t,
}))

// Orach Chaim 1:1 with its Rema and a line of English: sefer text, not UI copy.
const PREVIEW_TEXT = 'יתגבר כארי לעמוד בבוקר לעבודת בוראו, שיהא הוא מעורר השחר.'
const PREVIEW_HAGAH = 'הגה: ויהיה ראשית מחשבתו בקומו מיד.'
const PREVIEW_ENGLISH = 'One should strengthen oneself like a lion to rise in the morning to serve one’s Creator.'

/** The reading text as the settings below set it, pinned above them. */
function Preview() {
  const rashi = useCommentaryStore((s) => s.remaInRashi)
  const commentaryTypeface = usePreferencesStore((s) => s.commentaryTypeface)
  return (
    <Stack background={SemanticColor.SurfaceCard} radius="lg" padding="md" gap="sm" shadow="card">
      <Text content>
        <Text content bold color={SemanticColor.TextMarker}>
          {'א '}
        </Text>
        {`${PREVIEW_TEXT} `}
        <Text content secondary={!rashi} rashiScript={rashi} typeface={rashi ? undefined : commentaryTypeface}>
          {PREVIEW_HAGAH}
        </Text>
      </Text>
      <EnglishScope>
        <Text content="latin" secondary>
          {PREVIEW_ENGLISH}
        </Text>
      </EnglishScope>
    </Stack>
  )
}

/** Everything about how the text looks, full screen from the reader's Aa: Hebrew, English, theme and display. */
export function AppearanceScreen() {
  const router = useRouter()
  const p = usePreferencesStore()
  const rashi = useCommentaryStore((s) => s.remaInRashi)
  const setRashi = useCommentaryStore((s) => s.setRemaInRashi)

  return (
    <Screen width="content">
      <Stack direction="row" align="center" gap="sm" paddingHorizontal="md" paddingVertical="sm">
        <GlassIconButton
          inline
          name="close"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <Text variant="headline">Appearance</Text>
      </Stack>
      <Stack paddingHorizontal="md" paddingBottom="sm">
        <Preview />
      </Stack>
      <ScrollStack padding="md" gap="lg">
        <SettingsCard title="Hebrew">
          <SettingsStackedRow title="Typeface">
            <FontSwatchPicker
              script="hebrew"
              options={HEBREW_OPTIONS}
              selectedKey={p.content.typeface}
              onSelect={(key) => p.setTypeface(key as Typeface)}
              rtl
            />
          </SettingsStackedRow>
          <ToggleSetting title="Rema and nosei keilim in ktav Rashi" enabled={rashi} onSwitch={setRashi} />
          {rashi ? null : (
            <SettingsStackedRow title="For the רמ״א and נושאי כלים">
              <FontSwatchPicker
                script="hebrew"
                options={HEBREW_OPTIONS}
                selectedKey={p.commentaryTypeface}
                onSelect={(key) => p.setCommentaryTypeface(key as Typeface)}
                rtl
              />
            </SettingsStackedRow>
          )}
          <SliderRow
            label="Size"
            value={p.content.size}
            min={FONT_SIZE_MIN}
            max={FONT_SIZE_MAX}
            step={1}
            onChange={p.setContentSize}
          />
          <SliderRow
            label="Line spacing"
            value={p.content.leading}
            min={LEADING_MIN}
            max={LEADING_MAX}
            step={0.1}
            onChange={p.setLeading}
          />
        </SettingsCard>

        <SettingsCard title="English">
          <SettingsStackedRow title="Typeface">
            <FontSwatchPicker
              script="latin"
              options={LATIN_OPTIONS}
              selectedKey={p.content.latinTypeface ?? LatinTypeface.SourceSerif4}
              onSelect={(key) => p.setLatinTypeface(key as LatinTypeface)}
            />
          </SettingsStackedRow>
          <SliderRow
            label="Size"
            value={p.english.size}
            min={FONT_SIZE_MIN - 4}
            max={FONT_SIZE_MAX}
            step={1}
            onChange={p.setEnglishSize}
          />
          <SliderRow
            label="Line spacing"
            value={p.english.leading}
            min={LEADING_MIN}
            max={LEADING_MAX}
            step={0.1}
            onChange={p.setEnglishLeading}
          />
        </SettingsCard>

        <SettingsCard title="Theme">
          <ToggleSetting
            title="Match system theme"
            enabled={p.theme.matchSystem}
            onSwitch={(matchSystem) => p.setTheme({ matchSystem })}
          />
          {p.theme.matchSystem ? (
            <>
              <SettingsStackedRow title="Light">
                <ThemeSwatchPicker
                  value={p.theme.light}
                  onChange={(mode) => p.setTheme({ light: mode as 'light' | 'sepia' })}
                  modes={['light', 'sepia']}
                  glyph="א"
                />
              </SettingsStackedRow>
              <SettingsStackedRow title="Dark">
                <ThemeSwatchPicker
                  value={p.theme.dark}
                  onChange={(mode) => p.setTheme({ dark: mode as 'dark' | 'black' })}
                  modes={['dark', 'black']}
                  glyph="א"
                />
              </SettingsStackedRow>
            </>
          ) : (
            <SettingsStackedRow title="Theme">
              <ThemeSwatchPicker
                value={p.theme.mode}
                onChange={(mode) => mode !== 'system' && p.setTheme({ mode })}
                modes={['light', 'sepia', 'dark', 'black']}
                glyph="א"
              />
            </SettingsStackedRow>
          )}
        </SettingsCard>

        <SettingsCard title="Display">
          <ToggleSetting title="Color the נושאי כלים letters" enabled={p.colorLetters} onSwitch={p.setColorLetters} />
          <ToggleSetting
            title="Open them under every סעיף"
            enabled={p.openMarginalia}
            onSwitch={p.setOpenMarginalia}
          />
          <ToggleSetting title="ניקוד where available" enabled={p.nikud} onSwitch={p.setNikud} />
        </SettingsCard>
      </ScrollStack>
    </Screen>
  )
}
