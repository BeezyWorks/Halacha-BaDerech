import { KeyboardAvoider, ScrollStack } from '@beezyworks/design'
import React, { useCallback } from 'react'

import { useSheet } from '../sheet/SheetRoot'
import { ReportForm, type ReportFormProps } from './ReportForm'

export type ReportOptions = Omit<ReportFormProps, 'onDone' | 'onCancel'>

/** Opens the report form over whatever is showing (it replaces a word's card, as in Siddur): full
 * screen, so the keyboard lifts it. Every report also carries the reading settings and app version
 * (see `settingsSnapshot`). */
export function useReportIssue() {
  const { showOverlay, dismissOverlay } = useSheet()
  return useCallback(
    (options: ReportOptions) =>
      showOverlay({
        title: 'Report an issue',
        fullScreen: true,
        content: (
          <KeyboardAvoider>
            <ScrollStack>
              <ReportForm {...options} onDone={dismissOverlay} onCancel={dismissOverlay} />
            </ScrollStack>
          </KeyboardAvoider>
        ),
      }),
    [showOverlay, dismissOverlay],
  )
}
