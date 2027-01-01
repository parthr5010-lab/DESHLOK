#!/usr/bin/env bash
# Run from the checkout with Node 22+, JDK 17 and Android SDK 35 installed.
# The signing keystore is external. apksigner prompts for its password.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Point ANDROID_HOME at the Android SDK}"
: "${DESHLOK_KEYSTORE:?Provide an external Android keystore path}"
bt="$ANDROID_HOME/build-tools/${BUILD_TOOLS_VERSION:-35.0.0}"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
output="${1:-DESHLOK-v20.apk}"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
mkdir "$work/classes" "$work/dex"
node android/bundle.mjs "$work/assets"
"$bt/aapt2" compile --dir android/res -o "$work/res.zip"
"$bt/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml -A "$work/assets" -o "$work/base.apk" "$work/res.zip"
javac -source 17 -target 17 -classpath "$platform" -d "$work/classes" android/src/GameActivity.java
"$bt/d8" --lib "$platform" --min-api 26 --output "$work/dex" "$work"/classes/com/aarambhinteractive/deshlok/preview/*.class
zip -q -j "$work/base.apk" "$work/dex/classes.dex"
"$bt/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
"$bt/apksigner" sign --ks "$DESHLOK_KEYSTORE" --out "$output" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$output"
