import {
  Button,
  QRCode,
  type QRCodeHandle,
  SemanticColor,
  Stack,
  Text,
  formatGematriya,
} from '@beezyworks/design'
import * as Clipboard from 'expo-clipboard'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, Share } from 'react-native'

import { useSheet } from '../sheet/SheetRoot'
import { type SeifLocation, seifLabel } from '../halacha/types'
import { seifUrl, shareMessage } from './link'

/** The QR's exported image, in pixels a side (web; native exports at the rendered size). */
const QR_EXPORT_PX = 1024

/** The link to a seif: its QR code (the app's logo in the middle), the link itself, and
 * Share / Copy / the QR as an image. */
export function ShareCard({ location }: { location: SeifLocation }) {
  const url = seifUrl(location)
  const label = seifLabel(location)
  const qr = useRef<QRCodeHandle>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(t)
  }, [copied])

  const share = async () => {
    const message = shareMessage(location, url)
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: label, text: label, url }).catch(() => {})
        return
      }
      await Clipboard.setStringAsync(message)
      setCopied(true)
      return
    }
    // iOS puts `url` beside the message; Android only sends `message`, so it carries the link.
    await Share.share(
      Platform.OS === 'ios' ? { message: label, url } : { message, title: label },
    ).catch(() => {})
  }

  const copy = async () => {
    await Clipboard.setStringAsync(url)
    setCopied(true)
  }

  const shareQr = async () => {
    const base64 = await qr.current?.toBase64(QR_EXPORT_PX).catch(() => undefined)
    if (!base64) return
    if (Platform.OS === 'web') {
      const a = document.createElement('a')
      a.href = `data:image/png;base64,${base64}`
      a.download = `${location.sefer}-${location.siman}-${location.seif}.png`
      a.click()
      return
    }
    await Share.share({ url: `data:image/png;base64,${base64}`, title: label }).catch(() => {})
  }

  return (
    <Stack padding="lg" gap="lg" align="center">
      <Text variant="title" rtl align="center">
        {label}
      </Text>
      <Stack radius="lg" overflow="hidden">
        <QRCode ref={qr} value={url} size={232} />
      </Stack>
      <Text
        variant="caption"
        color={SemanticColor.TextSecondary}
        align="center"
        numberOfLines={2}
        accessibilityLabel={`Link: ${url}`}
      >
        {url}
      </Text>
      <Stack gap="sm" alignSelf="stretch">
        <Button title="Share link" icon="share" variant="primary" fullWidth onPress={share} />
        <Button
          title={copied ? 'Copied' : 'Copy link'}
          icon={copied ? 'check' : 'copy'}
          variant="secondary"
          fullWidth
          onPress={copy}
        />
        {/* Android's share sheet takes text only, so the QR image is iOS and web. */}
        {Platform.OS !== 'android' ? (
          <Button
            title={Platform.OS === 'web' ? 'Download QR code' : 'Share QR code'}
            icon="scan-qr"
            variant="ghost"
            fullWidth
            onPress={shareQr}
          />
        ) : null}
      </Stack>
    </Stack>
  )
}

/** Opens a seif's share card in the sheet. `overlay`: over a sheet already open (the seif viewer). */
export function useShareSeif({ overlay = false }: { overlay?: boolean } = {}) {
  const sheet = useSheet()
  return useCallback(
    (location: SeifLocation) => {
      const config = {
        title: `שיתוף · סימן ${formatGematriya(location.siman)} סעיף ${formatGematriya(location.seif)}`,
        content: <ShareCard location={location} />,
      }
      if (overlay) sheet.showOverlay(config)
      else sheet.show(config)
    },
    [sheet, overlay],
  )
}
