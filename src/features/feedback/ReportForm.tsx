import { Button, Chip, Icon, SemanticColor, Stack, Text, TextField } from '@beezyworks/design'
import React, { useState } from 'react'

import { FeedbackRejectedError, feedback } from './index'
import { reportSettings } from './settingsSnapshot'

export type ReportKind = 'text' | 'definition' | 'translation' | 'bug' | 'idea' | 'other'

const KIND_LABELS: Record<ReportKind, string> = {
  text: 'Error in the text',
  definition: 'Wrong definition',
  translation: 'Translation',
  bug: 'Something’s broken',
  idea: 'Suggestion',
  other: 'Other',
}

export interface ReportFormProps {
  /** Offered in this order; the first is selected unless `initialKind`, so put the generic one
   * ('other') first: most people won't touch the picker. */
  kinds: ReportKind[]
  initialKind?: ReportKind
  /** Where the user was and what they were looking at; goes with the report. */
  where?: Record<string, unknown>
  /** One line for the user saying what the report is about. */
  summary?: string
  /** After "Done" on the thank-you. */
  onDone?: () => void
  /** Cancel: closes without sending. */
  onCancel?: () => void
}

type Phase =
  { name: 'editing'; error?: string } | { name: 'sending' } | { name: 'done'; queued: boolean }

/** What's wrong, and an optional way to reply (as Siddur's, which also has accounts). Every report
 * also carries the reading settings that shaped what the user saw. */
export function ReportForm({
  kinds,
  initialKind,
  where,
  summary,
  onDone,
  onCancel,
}: ReportFormProps) {
  const [kind, setKind] = useState<ReportKind>(initialKind ?? kinds[0] ?? 'other')
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [phase, setPhase] = useState<Phase>({ name: 'editing' })

  const send = async () => {
    setPhase({ name: 'sending' })
    try {
      const result = await feedback.submit({
        kind,
        message,
        context: { where: where ?? null, ...reportSettings() },
        contact,
      })
      setPhase({ name: 'done', queued: result.status === 'queued' })
    } catch (e) {
      setPhase({
        name: 'editing',
        error:
          e instanceof FeedbackRejectedError && e.httpStatus === 429
            ? 'Too many reports from here for now. Please try again later.'
            : 'Couldn’t send. Please try again.',
      })
    }
  }

  if (phase.name === 'done') {
    return (
      <Stack gap="md" align="center" padding="lg">
        <Icon name="check" size={32} color={SemanticColor.TextAccent} />
        <Text variant="headline" align="center">
          Thank you
        </Text>
        <Text variant="detail" align="center" color={SemanticColor.TextSecondary}>
          {phase.queued
            ? 'You’re offline. Your report will be sent when you’re back online.'
            : 'Your report was sent.'}
        </Text>
        {onDone ? <Button title="Done" variant="outline" fullWidth onPress={onDone} /> : null}
      </Stack>
    )
  }

  const sending = phase.name === 'sending'
  const attached = [summary, 'your settings and app version'].filter(Boolean).join(' · ')
  return (
    <Stack gap="md" padding="lg">
      {kinds.length > 1 ? (
        <Stack gap="xs">
          <Text variant="detail" color={SemanticColor.TextSecondary}>
            Topic
          </Text>
          <Stack direction="row" gap="xs" wrap>
            {kinds.map((k) => (
              <Chip
                key={k}
                label={KIND_LABELS[k]}
                selected={k === kind}
                onPress={() => !sending && setKind(k)}
              />
            ))}
          </Stack>
        </Stack>
      ) : null}
      <TextField
        variant="boxed"
        multiline
        autoFocus
        value={message}
        onChangeText={setMessage}
        placeholder="What’s wrong? The more specific, the better."
        accessibilityLabel="Your report"
        editable={!sending}
        testID="report-message"
      />
      <TextField
        variant="boxed"
        value={contact}
        onChangeText={setContact}
        placeholder="Email, if you’d like a reply (optional)"
        accessibilityLabel="Email, if you’d like a reply (optional)"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        editable={!sending}
      />
      <Text variant="caption" color={SemanticColor.TextSecondary}>
        Attached: {attached}
      </Text>
      {phase.name === 'editing' && phase.error ? (
        <Text variant="detail" color={SemanticColor.TextDanger}>
          {phase.error}
        </Text>
      ) : null}
      <Stack direction="row" justify="spaceBetween" gap="sm">
        <Button title="Cancel" variant="ghost" onPress={onCancel} disabled={sending} />
        <Button
          title="Send report"
          onPress={send}
          loading={sending}
          disabled={sending || !message.trim()}
          testID="report-send"
        />
      </Stack>
    </Stack>
  )
}
