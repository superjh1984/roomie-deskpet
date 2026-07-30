#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h:h}"
APP_PATH="$($ROOT_DIR/scripts/build_app.sh | tail -1)"

"$APP_PATH/Contents/MacOS/PhotoCrawlPet" --self-test
FRAME_COUNT="$(find "$APP_PATH/Contents/Resources/Assets/people" -type f -name '*.png' | wc -l | tr -d ' ')"
[[ "$FRAME_COUNT" -ge 3 ]] || {
  echo "素材数量错误：至少需要 3 张，实际 $FRAME_COUNT" >&2
  exit 1
}
lipo "$APP_PATH/Contents/MacOS/PhotoCrawlPet" -verify_arch x86_64 arm64
echo "可执行文件架构：$(lipo -archs "$APP_PATH/Contents/MacOS/PhotoCrawlPet")"
codesign --verify --deep --strict "$APP_PATH"
plutil -lint "$APP_PATH/Contents/Info.plist"
echo "透明素材数量：$FRAME_COUNT"
echo "__APP_NAME__ 私人 Demo 自检全部通过"
