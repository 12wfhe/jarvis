#!/bin/bash
export PATH="$HOME/.cargo/bin:$PATH"
# Syncs the shared web files into dist/, then bundles with the Tauri CLI.
# ./build.sh        release bundle (Jarvis.app on macOS, the installer on Windows, .AppImage/.deb/.rpm on Linux)
# ./build.sh dev    debug binary only, faster
set -euo pipefail
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist
cp ../desktop.html dist/
cp -R ../jarvis ../onboarding ../panel dist/
../tauri/sidecar/bundle.sh
NODE_PATH=sidecar/node_modules sidecar/node_modules/.bin/esbuild ../jarvis/gesture-control.js --bundle --platform=browser --format=iife --target=es2020 --outfile=dist/jarvis/gesture-control.js --log-level=warning
mkdir -p dist/jarvis/vision
cp -R sidecar/node_modules/@mediapipe/tasks-vision/wasm/. dist/jarvis/vision/
cp sidecar/node_modules/@mediapipe/tasks-vision/LICENSE sidecar/node_modules/@mediapipe/tasks-vision/NOTICE dist/jarvis/vision/
# Cache the pinned hand tracking model for offline rebuilds.
HAND_MODEL=src-tauri/binaries/hand_landmarker.task
HAND_HASH=fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1
hand_hash() {
  if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1
}
if [ ! -f "$HAND_MODEL" ] || [ "$(hand_hash "$HAND_MODEL")" != "$HAND_HASH" ]; then
  mkdir -p "$(dirname "$HAND_MODEL")"
  HAND_TMP="$(mktemp "$(dirname "$HAND_MODEL")/hand-landmarker.XXXXXX")"
  trap 'rm -f "$HAND_TMP"' EXIT
  curl --fail --location --silent --show-error --retry 3 "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" -o "$HAND_TMP"
  if [ "$(hand_hash "$HAND_TMP")" != "$HAND_HASH" ]; then echo "Hand tracking model checksum mismatch" >&2; exit 1; fi
  mv -f "$HAND_TMP" "$HAND_MODEL"
  trap - EXIT
fi
cp "$HAND_MODEL" dist/jarvis/vision/hand_landmarker.task
# Ship a Node.js runtime with the app, for the target being built (--target <triple>, else this machine).
TARGET=""; prev=""; for a in "$@"; do [ "$prev" = "--target" ] && TARGET="$a"; prev="$a"; done

#../tauri/sidecar/fetch-node.sh ${TARGET:+"$TARGET"}
PATH="$HOME/.cargo/bin:$PATH" bash ../tauri/sidecar/fetch-node.sh ${TARGET:+"$TARGET"}
# Windows helpers: voice (Parakeet speech on the PC) and hands (windows, capture, UI Automation, OCR); macOS
# builds its Swift twins in build.rs. Linux has the voice helper only (the same Rust one as Windows).
# Always optimised: a debug voice build is far too slow at reading speech.

TRIPLE="${TARGET:-$(rustc -vV | sed -n 's/^host: //p')}"
#TRIPLE="${1:-$(/c/Users/Hikarihikari/.cargo/bin/rustc -vV | sed -n 's/^host: //p')}"
case "$TRIPLE" in
  *-windows-*)
    mkdir -p src-tauri/binaries
    # ONNX Runtime in the voice helper needs the Visual C++ runtime, which a fresh Windows can lack (#121): it's
    # installed beside the helpers (app-local, as Microsoft allows), copied from this build machine.
    mkdir -p src-tauri/vcruntime
    sys32="$(cygpath -u "${SYSTEMROOT:-C:\\Windows}")/System32"
    for dll in msvcp140.dll msvcp140_1.dll vcruntime140.dll vcruntime140_1.dll; do cp "$sys32/$dll" src-tauri/vcruntime/; done
    for h in voice hands; do
      cargo build --release --locked --manifest-path "src-tauri/$h-win/Cargo.toml" --target "$TRIPLE"
      cp "src-tauri/$h-win/target/$TRIPLE/release/jarvis-$h.exe" "src-tauri/binaries/jarvis-$h-$TRIPLE.exe"
    done ;;
  *-linux-*)
    mkdir -p src-tauri/binaries
    cargo build --release --locked --manifest-path src-tauri/voice-win/Cargo.toml --target "$TRIPLE"
    cp "src-tauri/voice-win/target/$TRIPLE/release/jarvis-voice" "src-tauri/binaries/jarvis-voice-$TRIPLE" ;;
esac
cd src-tauri
# macOS signing: APPLE_SIGNING_IDENTITY if set, else the first Developer ID Application certificate in
# the keychain, else the "Jarvis Self-Signed" certificate (by its SHA-1, so a duplicate import isn't ambiguous), else
# ad-hoc. A stable identity keeps macOS permissions across rebuilds: the designated requirement names the certificate,
# not the build's cdhash. The self-signed one isn't trusted, so `find-identity -v` hides it; it's looked up without -v.
# Tauri signs the app and every externalBin helper with this identity, the hardened runtime and Jarvis.entitlements.
if [ "$(uname)" = "Darwin" ] && [ -z "${APPLE_SIGNING_IDENTITY:-}" ]; then
  APPLE_SIGNING_IDENTITY="$(security find-identity -v -p codesigning 2>/dev/null | sed -n 's/.*"\(Developer ID Application: [^"]*\)".*/\1/p' | head -1)"
  [ -n "$APPLE_SIGNING_IDENTITY" ] || APPLE_SIGNING_IDENTITY="$(security find-identity -p codesigning 2>/dev/null | sed -n 's/^ *[0-9]*) \([0-9A-F]\{40\}\) "Jarvis Self-Signed".*/\1/p' | head -1 || true)"
  export APPLE_SIGNING_IDENTITY="${APPLE_SIGNING_IDENTITY:--}"
fi
# ./build.sh release --target <triple> builds for one target (used by the release workflow).
MODE="${1:-}"; [ $# -gt 0 ] && shift
if [ "$MODE" = "dev" ]; then cargo build; else cargo tauri build ${TAURI_BUNDLES:+--bundles $TAURI_BUNDLES} "$@"; fi
