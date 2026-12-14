#!/usr/bin/env bash
# Builds on this machine with `eas build --local` (no EAS build credits) and
# submits the artifacts to TestFlight / Google Play. iOS and Android build and
# submit in parallel (serial with --interactive). Run it as `pnpm ship`.
#
# EAS is still the source of truth for signing credentials and build numbers
# (appVersionSource: remote + autoIncrement), so the counters never diverge.
#
# It only builds semver release tags (vX.Y.Z), from a throwaway git
# worktree, so your working tree (dirty or not) is never touched.
#
# Usage: scripts/build-local.sh [ios|android|all] [options]
#   --profile <name>   EAS build profile (default: production)
#   --ref <vX.Y.Z>    semver release tag to build (default: latest)
#   --android-track <profile>
#                      EAS submit profile for Android (default: production,
#                      i.e. the Play internal track; iOS uses --profile)
#   --no-submit        build only; leave artifacts in .build-local/
#   --keep             keep the worktree afterwards (for debugging)
#   --interactive      let EAS prompt (Apple login, capability sync); needed
#                      after adding entitlements such as Associated Domains
set -euo pipefail

PLATFORM="all"
PROFILE="production"
ANDROID_SUBMIT_PROFILE="production"
REF=""
SUBMIT=1
KEEP=0
INTERACTIVE=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    ios|android|all) PLATFORM="$1" ;;
    --profile) PROFILE="$2"; shift ;;
    --android-track) ANDROID_SUBMIT_PROFILE="$2"; shift ;;
    --ref) REF="$2"; shift ;;
    --no-submit) SUBMIT=0 ;;
    --keep) KEEP=1 ;;
    --interactive) INTERACTIVE=1 ;;
    -h|--help) sed -n '2,21p' "$0"; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
  shift
done

REPO="$(git rev-parse --show-toplevel)"
OUT="$REPO/.build-local"
EAS=(npx --yes eas-cli)
mkdir -p "$OUT"

# Only production builds are store-bound; internal profiles have no submit profile.
[[ "$PROFILE" != "production" ]] && SUBMIT=0

# App Store Connect API key (shared with EAS) for direct TestFlight uploads.
if [[ -z "${EXPO_ASC_KEY_ID:-}" && -f "$HOME/.appstoreconnect/eas.env" ]]; then
  set -a; . "$HOME/.appstoreconnect/eas.env"; set +a
fi
ASC_KEY_ID="${ASC_KEY_ID:-${EXPO_ASC_KEY_ID:-}}"
ASC_ISSUER_ID="${ASC_ISSUER_ID:-${EXPO_ASC_ISSUER_ID:-}}"
ASC_KEY_PATH="${ASC_KEY_PATH:-${EXPO_ASC_API_KEY_PATH:-}}"
ANDROID_PACKAGE="$(node -p "require('$REPO/app.json').expo.android?.package || ''" 2>/dev/null || true)"
# Optional Play service-account key for direct Android uploads (gitignored).
[[ -f "$REPO/.submit.env" ]] && { set -a; . "$REPO/.submit.env"; set +a; }


want() { [[ "$PLATFORM" == "all" || "$PLATFORM" == "$1" ]]; }
die() { echo "error: $*" >&2; exit 1; }

# EAS asks for the Apple Team ID on every iOS build even with an API key stored;
# answer it from app.json so builds run unattended.
if [[ -z "${EXPO_APPLE_TEAM_ID:-}" ]]; then
  EXPO_APPLE_TEAM_ID="$(node -p "require('$REPO/app.json').expo.ios.appleTeamId || ''" 2>/dev/null || true)"
  [[ -n "$EXPO_APPLE_TEAM_ID" ]] && export EXPO_APPLE_TEAM_ID
fi

# --- toolchain defaults (Homebrew: openjdk@17 + android-commandlinetools) ---
if [[ -z "${JAVA_HOME:-}" && -d /opt/homebrew/opt/openjdk@17 ]]; then
  export JAVA_HOME=/opt/homebrew/opt/openjdk@17
  export PATH="$JAVA_HOME/bin:$PATH"
fi
if [[ -z "${ANDROID_HOME:-}" && -d /opt/homebrew/share/android-commandlinetools ]]; then
  export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
fi

# --- preflight -------------------------------------------------------------
command -v pnpm >/dev/null || die "pnpm not found"
"${EAS[@]}" whoami >/dev/null 2>&1 || die "not logged in to EAS (run: npx eas-cli login, or set EXPO_TOKEN)"

if want ios; then
  command -v xcodebuild >/dev/null || die "Xcode command line tools missing"
  command -v pod >/dev/null || die "CocoaPods missing (brew install cocoapods)"
  command -v fastlane >/dev/null || die "fastlane missing (brew install fastlane) -- required by eas build --local"
fi
if want android; then
  command -v java >/dev/null || die "JDK missing (Android Studio bundles one; set JAVA_HOME)"
  [[ -n "${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}" ]] || die "ANDROID_HOME not set (usually ~/Library/Android/sdk)"
fi

# --- machine-wide lock -----------------------------------------------------
# One build at a time on this Mac across every app that uses this script
# (shared Xcode, CPU, caches). Others wait their turn; a lock left by a dead
# process is taken over. Released on exit.
LOCK="${SHIP_LOCK:-$HOME/.ship.lock}"
HAVE_LOCK=0
acquire_lock() {
  local holder waited=0
  while ! mkdir "$LOCK" 2>/dev/null; do
    holder="$(cat "$LOCK/pid" 2>/dev/null || true)"
    if [[ -n "$holder" ]] && ! kill -0 "$holder" 2>/dev/null; then
      echo "==> clearing stale build lock (pid $holder gone)"; rm -rf "$LOCK"; continue
    fi
    if (( waited % 300 == 0 )); then
      echo "==> waiting for another build: $(cat "$LOCK/owner" 2>/dev/null || echo unknown)"
    fi
    sleep 15; waited=$((waited + 15))
  done
  HAVE_LOCK=1
  echo $$ > "$LOCK/pid"
  echo "$(basename "$REPO") ${REF:-latest}" > "$LOCK/owner"
}

# --- source tree -----------------------------------------------------------
WORKTREE=""
cleanup() {
  [[ $HAVE_LOCK -eq 1 ]] && rm -rf "$LOCK"
  if [[ -n "$WORKTREE" && $KEEP -eq 0 ]]; then
    git -C "$REPO" worktree remove --force "$WORKTREE" 2>/dev/null || true
  fi
}
trap cleanup EXIT

# Every artifact must come from a semver release tag (vX.Y.Z), so any build
# in a store maps back to an exact commit and changelog entry.
git -C "$REPO" fetch --tags --quiet || echo "warning: could not fetch tags, using local ones"
if [[ -z "$REF" ]]; then
  REF="$(git -C "$REPO" tag --list 'v*' --sort=-v:refname | head -1)"
  [[ -n "$REF" ]] || die "no release tag found"
fi
[[ "$REF" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "--ref must be a semver tag like v1.5.0 (got '$REF')"
git -C "$REPO" rev-parse -q --verify "refs/tags/$REF" >/dev/null || die "tag $REF does not exist"
LABEL="$REF"

acquire_lock

WORKTREE="$(mktemp -d "${TMPDIR:-/tmp}/halacha-build.XXXXXX")"
echo "==> Building $REF in $WORKTREE"
git -C "$REPO" worktree add --detach "$WORKTREE" "$REF" >/dev/null
VERSION="$(node -p "require('$WORKTREE/package.json').version")"
[[ "v$VERSION" == "$REF" ]] || die "package.json version ($VERSION) does not match tag $REF"
git -C "$WORKTREE" submodule update --init --recursive --quiet
(cd "$WORKTREE" && pnpm install --frozen-lockfile)
SRC="$WORKTREE"

# --- submit ----------------------------------------------------------------
# Direct uploads (no EAS submit) when credentials are present, else `eas submit`:
#   iOS      ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_PATH (from ~/.appstoreconnect/eas.env) -> xcrun altool
#   Android  PLAY_JSON_KEY (service-account json, e.g. in .submit.env)                   -> fastlane supply
submit_ios_direct() {
  local ipa="$1" keydir="$HOME/.appstoreconnect/private_keys"
  mkdir -p "$keydir"
  [[ -f "$keydir/AuthKey_$ASC_KEY_ID.p8" ]] || cp "$ASC_KEY_PATH" "$keydir/AuthKey_$ASC_KEY_ID.p8"
  xcrun altool --upload-app --type ios --file "$ipa" \
    --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"
}

submit_android_direct() {
  local aab="$1" track status
  track="$(node -p "require('$SRC/eas.json').submit['$ANDROID_SUBMIT_PROFILE'].android.track || 'internal'")"
  status="$(node -p "require('$SRC/eas.json').submit['$ANDROID_SUBMIT_PROFILE'].android.releaseStatus || 'completed'")"
  fastlane supply --aab "$aab" --package_name "$ANDROID_PACKAGE" --track "$track" \
    --release_status "$status" --json_key "$PLAY_JSON_KEY" --skip_upload_metadata \
    --skip_upload_images --skip_upload_screenshots --skip_upload_changelogs
}

submit_artifact() {
  local platform="$1" artifact="$2"
  if [[ "$platform" == "ios" && -n "${ASC_KEY_ID:-}" && -n "${ASC_ISSUER_ID:-}" && -f "${ASC_KEY_PATH:-}" ]]; then
    echo "==> [ios] uploading with altool"; submit_ios_direct "$artifact"; return
  fi
  if [[ "$platform" == "android" && -n "$ANDROID_PACKAGE" && -f "${PLAY_JSON_KEY:-}" ]]; then
    echo "==> [android] uploading with fastlane supply"; submit_android_direct "$artifact"; return
  fi
  echo "==> [$platform] no direct-upload credentials, using eas submit"
  local submit_profile="$PROFILE"
  [[ "$platform" == "android" ]] && submit_profile="${ANDROID_SUBMIT_PROFILE:-$PROFILE}"
  (cd "$SRC" && "${EAS[@]}" submit --platform "$platform" --profile "$submit_profile" \
      --path "$artifact" $NI)
}

# --- build + submit --------------------------------------------------------
FAILED=()
NI="--non-interactive"
[[ $INTERACTIVE -eq 1 ]] && NI=""

build_and_submit() {
  local platform="$1" ext="$2"
  local artifact="$OUT/halacha-baderech-${LABEL}-${platform}-$(date +%Y%m%d-%H%M%S).${ext}"

  echo "==> [$platform] building ($PROFILE)"
  if ! (cd "$SRC" && "${EAS[@]}" build --platform "$platform" --profile "$PROFILE" \
        --local $NI --output "$artifact"); then
    FAILED+=("$platform build"); return
  fi
  echo "==> [$platform] artifact: $artifact"

  if [[ $SUBMIT -eq 1 ]]; then
    echo "==> [$platform] submitting"
    local submit_profile="$PROFILE"
    [[ "$platform" == "android" ]] && submit_profile="$ANDROID_SUBMIT_PROFILE"
    submit_artifact "$platform" "$artifact" || FAILED+=("$platform submit")
  fi
}

# Platforms run in parallel so a slow iOS submit never holds up the Android
# build. Each runs in a subshell, so failures are reported via files, and output
# is prefixed per platform. --interactive needs the terminal, so it stays serial.
if [[ $INTERACTIVE -eq 1 ]]; then
  want ios && build_and_submit ios ipa
  want android && build_and_submit android aab
else
  FAILDIR="$(mktemp -d "${TMPDIR:-/tmp}/halacha-fail.XXXXXX")"
  PIDS=()
  run_parallel() {
    local platform="$1" ext="$2"
    (
      build_and_submit "$platform" "$ext"
      [[ ${#FAILED[@]} -gt 0 ]] && printf '%s\n' "${FAILED[@]}" > "$FAILDIR/$platform"
      exit 0
    ) 2>&1 | sed -u "s/^/[$platform] /" &
    PIDS+=($!)
  }
  want ios && run_parallel ios ipa
  want android && run_parallel android aab
  wait "${PIDS[@]}" || true
  for f in "$FAILDIR"/*; do
    [[ -f "$f" ]] && FAILED+=("$(cat "$f")")
  done
  rm -rf "$FAILDIR"
fi

if [[ ${#FAILED[@]} -gt 0 ]]; then
  echo "==> FAILED: ${FAILED[*]}" >&2
  exit 1
fi
echo "==> Done. Artifacts in $OUT"
