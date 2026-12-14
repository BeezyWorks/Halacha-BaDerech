#!/usr/bin/env bash
# Runs scripts/build-local.sh inside the logged-in user's GUI (Aqua) launchd
# domain instead of the calling shell. Over SSH the build has no GUI session,
# so codesign cannot reach the keychain and the watchOS widget fails with
# errSecInternalComponent. Needs the Mac to be logged in (screen may be locked).
#
# Each app+tag gets its own launchd label, and build-local.sh serializes builds
# machine-wide with a lock, so concurrent ships queue instead of killing each other.
#
# Usage:
#   EXPO_TOKEN=... scripts/ship-gui.sh vX.Y.Z          blocks until the build ends,
#                                                      streams the log, exits with
#                                                      the build's status
#   EXPO_TOKEN=... scripts/ship-gui.sh --start vX.Y.Z  launches the build and returns
#   scripts/ship-gui.sh --poll vX.Y.Z OFFSET           prints the log from byte OFFSET,
#                                                      then "@@ship-offset=N" and
#                                                      "@@ship-status=running|done:RC"
#
# --start/--poll exist for CI: the GitHub runner used to hold one SSH session open
# for the whole build, and an hour-long session over the tailnet would get dropped
# even though the build had finished. Now it launches, then polls with short calls.
set -euo pipefail
MODE=block
case "${1:-}" in --start) MODE=start; shift ;; --poll) MODE=poll; shift ;; esac
REF="${1:?usage: ship-gui.sh [--start|--poll] vX.Y.Z [OFFSET]}"
OFFSET="${2:-0}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
APP="$(basename "$REPO")"
LOG="$HOME/Library/Logs/$APP-ship-$REF.log"
DONE="$HOME/Library/Logs/$APP-ship-$REF.exit"
LABEL="com.beezyworks.ship.$APP.${REF//[^A-Za-z0-9.]/_}"
UIDN="$(id -u)"

if [[ $MODE == poll ]]; then
  # Read the exit file first so the final log chunk is never cut short.
  RC=""; [[ -s "$DONE" ]] && RC="$(cat "$DONE")"
  SIZE=0; [[ -f "$LOG" ]] && SIZE="$(stat -f%z "$LOG")"
  if (( SIZE > OFFSET )); then tail -c +"$((OFFSET + 1))" "$LOG" | head -c "$((SIZE - OFFSET))"; fi
  echo
  echo "@@ship-offset=$SIZE"
  if [[ -n "$RC" ]]; then
    launchctl bootout "gui/$UIDN/$LABEL" 2>/dev/null || true
    echo "@@ship-status=done:$RC"
  else
    echo "@@ship-status=running"
  fi
  exit 0
fi
PLIST="$(mktemp "${TMPDIR:-/tmp}/$LABEL.XXXXXX.plist")"
# Single-platform scripts (iOS only) take no platform argument.
if grep -q "ios|android|all" "$REPO/scripts/build-local.sh"; then PLAT="all "; else PLAT=""; fi
chmod 600 "$PLIST"
: > "$LOG"
rm -f "$DONE"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>RunAtLoad</key><true/>
  <key>WorkingDirectory</key><string>$REPO</string>
  <key>EnvironmentVariables</key><dict>
    <key>EXPO_TOKEN</key><string>${EXPO_TOKEN:-}</string>
    <key>HOME</key><string>$HOME</string>
    <key>PATH</key><string>$PATH</string>
  </dict>
  <key>ProgramArguments</key><array>
    <string>/bin/zsh</string><string>-lc</string>
    <string>caffeinate -i scripts/build-local.sh ${PLAT}--ref $REF; echo \$? &gt; $DONE</string>
  </array>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict></plist>
PL
launchctl bootout "gui/$UIDN/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$UIDN" "$PLIST"
rm -f "$PLIST"
if [[ $MODE == start ]]; then echo "started $LABEL"; exit 0; fi
tail -f "$LOG" & TAIL=$!
while [[ ! -s "$DONE" ]]; do sleep 15; done
sleep 2; kill $TAIL 2>/dev/null || true
launchctl bootout "gui/$UIDN/$LABEL" 2>/dev/null || true
RC="$(cat "$DONE")"; rm -f "$DONE"
exit "$RC"
