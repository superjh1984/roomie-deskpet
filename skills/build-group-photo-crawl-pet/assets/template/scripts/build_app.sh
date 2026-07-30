#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h:h}"
APP_DIR="$ROOT_DIR/dist/__APP_NAME__.app"
BUILD_DIR="$ROOT_DIR/.build/universal-release"

cd "$ROOT_DIR"
mkdir -p "$BUILD_DIR"
xcrun --sdk macosx swiftc \
  -O \
  -target x86_64-apple-macosx12.0 \
  -framework AppKit \
  "$ROOT_DIR"/Sources/PhotoCrawlPet/*.swift \
  -o "$BUILD_DIR/PhotoCrawlPet-x86_64"
xcrun --sdk macosx swiftc \
  -O \
  -target arm64-apple-macosx12.0 \
  -framework AppKit \
  "$ROOT_DIR"/Sources/PhotoCrawlPet/*.swift \
  -o "$BUILD_DIR/PhotoCrawlPet-arm64"
lipo -create \
  "$BUILD_DIR/PhotoCrawlPet-x86_64" \
  "$BUILD_DIR/PhotoCrawlPet-arm64" \
  -output "$BUILD_DIR/PhotoCrawlPet"
lipo "$BUILD_DIR/PhotoCrawlPet" -verify_arch x86_64 arm64

rm -rf "$APP_DIR"
mkdir -p \
  "$APP_DIR/Contents/MacOS" \
  "$APP_DIR/Contents/Resources/Assets"
cp "$BUILD_DIR/PhotoCrawlPet" "$APP_DIR/Contents/MacOS/PhotoCrawlPet"
cp "$ROOT_DIR/packaging/Info.plist" "$APP_DIR/Contents/Info.plist"
if [[ -f "$ROOT_DIR/packaging/AppIcon.icns" ]]; then
  cp "$ROOT_DIR/packaging/AppIcon.icns" "$APP_DIR/Contents/Resources/AppIcon.icns"
fi
cp -R "$ROOT_DIR/Sources/PhotoCrawlPet/Assets/." "$APP_DIR/Contents/Resources/Assets/"
cp "$ROOT_DIR/PRIVATE_DEMO_NOTICE.md" "$APP_DIR/Contents/Resources/PRIVATE_DEMO_NOTICE.md"
codesign --force --sign - "$APP_DIR" >/dev/null
echo "$APP_DIR"
