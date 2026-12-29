#!/usr/bin/env bash
# 商店图的原图，全在 iPhone 模拟器里拍（.github/workflows/ios-store.yml 分两步叫它）：
#   shoot.sh app    开机、摆小组件、逐屏打开 App 截图（简体一遍、繁体一遍）
#   shoot.sh widget 把这台 Mac 的钟拨到故事那天 9:41，拍桌面和锁屏上的小组件，马上拨回来
# 小组件和锁屏大钟走的是 Mac 自己的钟，只能真拨；App 里的钟由 scenes.cjs 塞进去的那段脚本拨，所以两步分开：拨钟出了岔子，前一步的图已经传走。
set -u
STEP="$1"; NAME="${STORE_DEVICE:-iPhone 17 Pro Max}"; ID=com.wengualabs.huangli
cd "$(dirname "$0")/../.."; mkdir -p "$OUT/简体" "$OUT/繁体" "$OUT/过程"
udid=$(xcrun simctl list devices available | grep -E "^ +$NAME \(" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
[ -n "$udid" ] || { echo "没有机型：$NAME"; exit 1; }
start() { # 云端开机偶尔卡死：每次最多等 6 分钟，关掉重开（同 e2e/ios-sim-shots.sh）
  for try in 1 2 3; do
    xcrun simctl boot "$udid" 2>/dev/null
    perl -e 'alarm 360; exec @ARGV' xcrun simctl bootstatus "$udid" -b >/dev/null && break
    echo "第 $try 次开机没成"; xcrun simctl shutdown "$udid" 2>/dev/null; [ "$try" != 3 ] || exit 1; sleep 5
  done
  bar
}
TIME='--time 9:41' # 拨了真钟的那一步不能再盖假时间：锁屏的日期会变成 2000 年 1 月 1 日
bar() { xcrun simctl status_bar "$udid" override $TIME --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --operatorName '' --batteryState discharging --batteryLevel 100; }
speak() { # 手机系统换语言，重开才生效
  xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLanguages -array "$1"; xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLocale -string "$2"
  xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleICUForce12HourTime -bool true # 中文系统是 24 小时制，状态栏会写成 09:41
  xcrun simctl shutdown "$udid"; start; sleep 10
}
ui() { # 跑一段界面测试，附件（图、读到的字）取到 $2
  rm -rf "$RUNNER_TEMP/r.xcresult"
  xcodebuild test-without-building -project e2e/ios-store/StoreShots.xcodeproj -scheme StoreShots -only-testing:"StoreShots/StoreShots/$1" -destination "id=$udid" \
    -derivedDataPath buildtest -resultBundlePath "$RUNNER_TEMP/r.xcresult" > "$OUT/过程/$1.log" 2>&1; local code=$?
  mkdir -p "$2"; xcrun xcresulttool export attachments --path "$RUNNER_TEMP/r.xcresult" --output-path "$2" >/dev/null 2>&1
  grep -E "error:|Test Case.*(passed|failed)" "$OUT/过程/$1.log" | head -5; return $code
}
open_scene() { # 打开一屏，等它自己说好了
  local say="$OUT/过程/结果-$1${2:+-繁}.txt"; rm -f "$say" "$OUT/过程/free/结果-$1${2:+-繁}.txt"
  SIMCTL_CHILD_HUANGLI_JS="$(node e2e/ios-store/scenes.cjs "$1" ${2:-})" xcrun simctl launch --terminate-running-process "$udid" "$ID" >/dev/null || return 1
  for i in $(seq 180); do [ -s "$say" ] && break; sleep 1; done
  head -1 "$say" 2>/dev/null | grep -q '^好了' || { echo "✗ $1${2:+-繁}：$(head -1 "$say" 2>/dev/null || echo 三分钟没停稳)"; return 1; }
}
scenes() { # $1 fan 或空，$2 放哪个目录
  local name look; while read -r name look <&3; do
    xcrun simctl ui "$udid" appearance "$look"; bar
    open_scene "$name" "$1" || open_scene "$name" "$1" || echo 1 > "$OUT/过程/没拍成"
    sleep 1; xcrun simctl io "$udid" screenshot --type=png "$OUT/$2/$name.png" >/dev/null 2>&1 && echo "✓ $2 $name"
  done 3< <(node e2e/ios-store/scenes.cjs list)
  xcrun simctl ui "$udid" appearance light
}
up() { python3 -c 'import time; print(int(time.monotonic()))'; }
if [ "$STEP" = app ]; then
  start; xcrun simctl install "$udid" build/Build/Products/Debug-iphonesimulator/App.app
  open_scene 8-分享图 || true; sleep 3 # 先开一次，小组件才有资料
  ui testAdd "$OUT/过程/摆小组件" || { echo "✗ 桌面小组件没摆成"; echo 1 > "$OUT/过程/没拍成"; }
  ui testLock "$OUT/过程/锁屏" || echo "✗ 锁屏小组件没摆成"
  speak zh-Hans-CN zh_CN; scenes '' 简体; scenes fan 繁体
else
  for z in ':简体:zh-Hans-CN:zh_CN' 'fan:繁体:zh-Hant-TW:zh_TW'; do
    IFS=: read -r fan dir lang loc <<< "$z"
    real=$(date +%s); at=$(up)
    sudo systemsetup -setusingnetworktime off >/dev/null 2>&1; sudo date -u 032901372027 >/dev/null
    TIME=; xcrun simctl status_bar "$udid" clear; speak "$lang" "$loc" # 先拨钟再重开，桌面上别家的小组件（日历）才跟着换到那天
    open_scene 8-分享图 $fan || true; sleep 15
    # 界面测试起步要几十秒，锁屏大钟会走过去：隔几秒按回 9:41
    (while :; do sudo date -u 032901412027.02 >/dev/null; sleep 8; done) & hold=$!
    ui testHomeShot "$OUT/过程/$dir-桌面"; ui testLockShot "$OUT/过程/$dir-锁屏"
    kill "$hold"; wait "$hold" 2>/dev/null
    group=$(xcrun simctl get_app_container "$udid" "$ID" group.com.wengualabs.huangli 2>/dev/null); cp "$group/almanac.json" "$OUT/过程/$dir-小组件资料.json" || echo "✗ App 没写出小组件资料"
    now=$((real + $(up) - at)); sudo date -u "$(date -u -r "$now" +%m%d%H%M%Y.%S)" >/dev/null; sudo systemsetup -setusingnetworktime on >/dev/null 2>&1; date
  done
fi
[ ! -f "$OUT/过程/没拍成" ]
