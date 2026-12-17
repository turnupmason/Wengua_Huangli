#!/bin/bash
# iOS 发版：构建网页 → 同步 → 打包 → 修正微信组件的最低系统版本 → 上传 App Store Connect（构建号由苹果自动加一）。
# 用法：cd apps/huangli && bash scripts/ios-release.sh [输出目录]
# 需要：这台 Mac 的 Xcode 已登录团队 MQCLK7GGD2 的账号。上传前先得到创始人同意。
set -euo pipefail
OUT="${1:-$(mktemp -d)}"
ARCHIVE="$OUT/Huangli.xcarchive"

npm run build:app
npx cap sync ios
git checkout -- ios/App/CapApp-SPM/Package.swift # cap sync 会改写这个文件，改回仓库里的版本

xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
  DEVELOPMENT_TEAM=MQCLK7GGD2 -allowProvisioningUpdates archive

# 微信 OpenSDK 是静态库，Xcode 打包时把它包成一个动态的小外壳，程序要求 iOS 15，
# 配置文件却仍写 12.0；两处不一致，苹果会退回上传（2026-12-16 实际遇到）。改成和程序一致。
fix_min_os() {
  local fw="$1" bin minos
  bin="$fw/$(basename "$fw" .framework)"
  [ -f "$bin" ] && [ -f "$fw/Info.plist" ] || return 0
  minos=$(xcrun vtool -show-build "$bin" 2>/dev/null | awk '/minos/ {print $2; exit}')
  [ -n "$minos" ] || return 0
  /usr/libexec/PlistBuddy -c "Set :MinimumOSVersion $minos" "$fw/Info.plist"
  echo "已把 $(basename "$fw") 的最低系统版本对齐为 $minos"
}
for fw in "$ARCHIVE"/Products/Applications/App.app/Frameworks/*.framework; do fix_min_os "$fw"; done

cat > "$OUT/upload.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>MQCLK7GGD2</string>
<key>signingStyle</key><string>automatic</string>
<key>manageAppVersionAndBuildNumber</key><true/>
</dict></plist>
PLIST

# 上传时会重新签名，前面改过的配置文件一并签进去
xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportOptionsPlist "$OUT/upload.plist" \
  -exportPath "$OUT/export" -allowProvisioningUpdates
echo "已上传。输出目录：$OUT"
