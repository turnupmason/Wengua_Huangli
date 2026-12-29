#!/usr/bin/env bash
# 在 iPhone 模拟器里用真手指把系统控件点一遍（.github/workflows/ios-tap.yml）：tap.sh web｜app。图和读到的界面树在 $OUT/图。
set -u
KIND="$1"; NAME="${TAP_DEVICE:-iPhone 17}"; ID=com.wengualabs.huangli; cd "$(dirname "$0")/../.."; mkdir -p "$OUT"
udid=$(xcrun simctl list devices available | grep -E "^ +$NAME \(" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
[ -n "$udid" ] || { echo "没有机型：$NAME"; exit 1; }
start() { # 云端开机偶尔卡死：每次最多等 6 分钟，关掉重开（同 e2e/ios-sim-shots.sh）
  for try in 1 2 3; do
    xcrun simctl boot "$udid" 2>/dev/null
    perl -e 'alarm 360; exec @ARGV' xcrun simctl bootstatus "$udid" -b >/dev/null && return 0
    echo "第 $try 次开机没成"; xcrun simctl shutdown "$udid" 2>/dev/null; sleep 5
  done; exit 1
}
start
# 系统换成简体中文：键盘、滚轮、弹窗照用户手机上那样
xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLanguages -array zh-Hans-CN; xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLocale -string zh_CN
xcrun simctl shutdown "$udid"; start
xcrun simctl status_bar "$udid" override --time 10:05 --batteryState charged --batteryLevel 100 2>/dev/null
for k in DidShowContinuousPathIntroduction DidShowGestureKeyboardIntroduction KeyboardDidShowProductivityTutorial; do for d in com.apple.Preferences com.apple.keyboard.preferences; do xcrun simctl spawn "$udid" defaults write "$d" "$k" -bool true; done; done
bad=''
# 先叫醒两台开发服务器：头一回算书目、往后的日子要十几秒，别的请求全堵着，页面会说「没连上网」（App 编译完 vite 会重载，所以放在这里）
for p in 5198 5199; do curl -fs -m 180 -o /dev/null "http://127.0.0.1:$p/api/knowledge/index"; curl -fs -m 180 -o /dev/null "http://127.0.0.1:$p/api/almanac/digest?d=$(TZ=Asia/Shanghai date +%F)"; done
run() { # $1 这一段的名字，后面是 -only-testing 之类
  local n="$1"; shift
  TEST_RUNNER_TAP_DARK="${DARK:-}" TEST_RUNNER_TAP_APP="$([ "$KIND" = app ] && echo 1)" xcodebuild test-without-building -project e2e/ios-tap/TapWalk.xcodeproj -scheme TapWalk "$@" -destination "id=$udid" \
    -derivedDataPath buildtest -resultBundlePath "$RUNNER_TEMP/$n.xcresult" > "$OUT/$n.log" 2>&1; local code=$?
  xcrun xcresulttool export attachments --path "$RUNNER_TEMP/$n.xcresult" --output-path "$OUT/图/$n" >/dev/null 2>&1
  grep -aE "error:|^第一下|Test Case.*(passed|failed)" "$OUT/$n.log" | sed 's/.*TapWalk.swift/TapWalk.swift/' | cut -c1-240; return $code
}
TAP_ONLY="${TAP_ONLY:-$(git log -1 --format=%B | sed -n 's/^只走：//p')}" # 推上来的提交里写一行「只走：test13Paper」就只走那几段
T=TapWalk/TapWalk; ONLY=(); for t in ${TAP_ONLY//test13Paper/}; do ONLY+=("-only-testing:$T/$t"); done
SKIP14="-skip-testing:$T/test14FirstTap"; [[ "$TAP_ONLY" == *test14* ]] && SKIP14=''; [[ "$TAP_ONLY" == *test15* ]] || SKIP14="$SKIP14 -skip-testing:$T/test15PrintNow" # 也要十几分钟，点名才走
if [ "$KIND" = web ]; then
  xcrun simctl launch "$udid" com.apple.mobilesafari >/dev/null 2>&1; sleep 8; xcrun simctl openurl "$udid" "http://127.0.0.1:5198/#/dianji" & op=$!; sleep 25; kill "$op" 2>/dev/null
  run 关提示 "-only-testing:TapWalk/QuietSafari/testQuiet" || echo '✗ Safari 的提示没关干净，接着走'
  xcrun simctl terminate "$udid" com.apple.mobilesafari; sleep 2 # 「···」那条新手提示记成看过了（同 e2e/safari/ios-walk.sh 的 moretip）
  xcrun simctl spawn "$udid" defaults write "$(xcrun simctl get_app_container "$udid" com.apple.mobilesafari data)/Library/Preferences/com.apple.mobilesafari" WBSOnboardingStatesDefaultsKeyV0.2 -dict-add TipForMoreButton -int 3
  [ "$TAP_ONLY" = test13Paper ] || run 网页 "${ONLY[@]:-"-only-testing:$T"}" "-skip-testing:$T/test11Denied" "-skip-testing:$T/test13Paper" $SKIP14 || bad="$bad 网页"
else
  put() { xcrun simctl uninstall "$udid" "$ID" 2>/dev/null; xcrun simctl install "$udid" build/Build/Products/Debug-iphonesimulator/App.app; }
  put; [ "$TAP_ONLY" = test13Paper ] || run App "${ONLY[@]:-"-only-testing:$T"}" "-skip-testing:$T/test11Denied" "-skip-testing:$T/test13Paper" $SKIP14 || bad="$bad App"
  if [ -z "$TAP_ONLY" ]; then
  xcrun simctl ui "$udid" appearance dark; put; DARK=1 run 深色 "-only-testing:$T/test04Settings" || bad="$bad 深色"; xcrun simctl ui "$udid" appearance light # App 跟着系统深浅
  put; run 不允许 "-only-testing:$T/test11Denied" || bad="$bad 不允许" # 重装过，系统才会再问一次
  fi
fi
# 美国手机：地区、时区都换成美国，打印默认是信纸（test13Paper 只在这里走；要十几分钟，点名才走）
if [[ "$TAP_ONLY" == *test13Paper* ]]; then
  xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLocale -string en_US; sudo systemsetup -settimezone America/Los_Angeles >/dev/null 2>&1; xcrun simctl shutdown "$udid"; start
  run 美国 "-only-testing:$T/test13Paper" || bad="$bad 美国"
fi
echo "没过的：${bad:-没有}"; [ -z "$bad" ]
