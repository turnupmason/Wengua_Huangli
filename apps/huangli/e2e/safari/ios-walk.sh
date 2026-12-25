#!/usr/bin/env bash
# 在 iOS 模拟器里把每一屏、每个结果页走一遍：真 Safari，或装进模拟器的真 App（页面自己走、自己量，这里只管开机、截图、卡住了接着走）。
# 用法：ios-walk.sh <机型> <这一套的名字> <查询串，如 fs=超大&shots=2> <开发服务器 HUANGLI_WALK_OUT 那个目录> [App.app 的路径，给了就在 App 里走]
# 结果：<目录>/结果-<套>.txt、<目录>/图/<套>-<序号>-<屏名>-<第几段>.jpg（宽 603，够看清字和间距）。
# 开拍前先把 Safari 自己的提示点掉（QuietSafari.swift，要先编译好，见 ios-walk.yml），拍一张「开拍前」认底栏那五个字，认不全就停；
# 每一屏的头一张再认一次有没有系统的东西盖着，有就从那一屏重开 Safari，再盖住就停：
# 2026-12-25 深色那套 1443 张全被一条提示挡住下半截；免费那套从第 174 屏起 88 张被没关掉的时间滚轮盖满。
set -u
NAME="$1"; SET="$2"; QS="$3"; DIR="$4"; APPDIR="${5:-}"
BASE="${WALK_BASE:-http://127.0.0.1:5198}"; HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$DIR/图" "$DIR/截好"; RES="$DIR/结果-$SET.txt"; LIST="$DIR/要截.txt"; touch "$RES" "$LIST"
udid=$(xcrun simctl list devices available | grep -E "^ +${NAME} \(" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
enc() { python3 -c 'import sys, urllib.parse as u; print(u.quote(sys.argv[1], safe="=&,"))' "$1"; } # 网址里的中文先编码，simctl openurl 会弄坏
ARGS="set=$(enc "$SET")&$(enc "$QS")"
[ -n "$udid" ] || { echo "没有机型：$NAME" | tee -a "$RES"; exit 1; }
start() { # 云端开机偶尔卡死：每次最多等 6 分钟，关掉重开（同 e2e/ios-sim-shots.sh）
  for try in 1 2 3; do
    xcrun simctl boot "$udid" 2>/dev/null
    perl -e 'alarm 360; exec @ARGV' xcrun simctl bootstatus "$udid" -b >/dev/null && return 0
    echo "$NAME 第 $try 次开机没成"; xcrun simctl shutdown "$udid" 2>/dev/null; sleep 5
  done; return 1
}
start || exit 1
# 手机系统语言换成简体中文（日期框、系统弹窗照用户手机上那样），重开才生效
xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLanguages -array zh-Hans-CN; xcrun simctl spawn "$udid" defaults write 'Apple Global Domain' AppleLocale -string zh_CN
xcrun simctl shutdown "$udid"; start || exit 1
xcrun simctl ui "$udid" appearance "${WALK_LOOK:-light}" 2>/dev/null
xcrun simctl status_bar "$udid" override --time 10:05 --batteryState charged --batteryLevel 100 2>/dev/null
visit() { # 在 Safari 里重开这个地址；openurl 有时不回来，40 秒后掐掉
  xcrun simctl terminate "$udid" com.apple.mobilesafari 2>/dev/null; sleep 1
  xcrun simctl openurl "$udid" "$1" & op=$!; ( sleep 40; kill "$op" 2>/dev/null ) &
}
go() { # 从第 $1 屏走起
  if [ -n "$APPDIR" ]; then
    node "$HERE/walk.cjs" "$APPDIR/public" "walk=$1&$ARGS"; xcrun simctl terminate "$udid" com.wengualabs.huangli 2>/dev/null
    xcrun simctl install "$udid" "$APPDIR"; xcrun simctl launch "$udid" com.wengualabs.huangli >/dev/null
  else
    visit "$BASE/?walk=$1&$ARGS"
  fi
}
READ="$DIR/read"; xcrun swiftc -O "$HERE/read.swift" -o "$READ" || { echo '认字的小程序编译不过' | tee -a "$RES"; exit 1; }
TIPS='查看书签|浏览器设置中更改|想给你发送通知|想要给你发送通知|滑行键入|滑行输入|翻译此网页|翻译网站' # 认到这些就是系统的提示盖在画面上
covered() { grep -qE "$TIPS" <<< "$1" || { grep -qE $'\t还原$' <<< "$1" && ! grep -q 典籍 <<< "$1"; }; } # 日期、时间滚轮左下角是「还原」，底栏也看不见
quiet_safari() { # 把 Safari 的提示点掉，重开还出来就再点；过程图留在「关提示」里
  xcodebuild test-without-building -project "$HERE/../ios-store/StoreShots.xcodeproj" -scheme StoreShots -only-testing:StoreShots/QuietSafari/testQuiet -destination "id=$udid" \
    -derivedDataPath buildtest -resultBundlePath "$DIR/关提示-$1.xcresult" > "$DIR/关提示-$1.log" 2>&1; local code=$?
  xcrun xcresulttool export attachments --path "$DIR/关提示-$1.xcresult" --output-path "$DIR/关提示/$1" >/dev/null 2>&1
  grep -aE '^第.回|error:' "$DIR/关提示-$1.log" | head; return $code
}
ready() { # 开今日页拍一张，底栏五个字都认得、没有系统提示才算好
  local pic="$DIR/图/开拍前-$SET.png" words w miss
  if [ -n "$APPDIR" ]; then xcrun simctl install "$udid" "$APPDIR"; xcrun simctl launch --terminate-running-process "$udid" com.wengualabs.huangli >/dev/null; else visit "$BASE/#/today"; fi
  for i in 1 2 3 4; do
    sleep 10; xcrun simctl io "$udid" screenshot --type=png "$pic" >/dev/null 2>&1; words="$("$READ" "$pic")"; miss=''
    for w in 今日 选日子 推算 日课单 典籍; do awk -F'\t' '$1 < 0.2' <<< "$words" | grep -q "$w" || miss="$miss $w"; done
    covered "$words" && miss="${miss}（有系统提示盖着）"
    [ -n "$miss" ] || { echo "开拍前：底栏五个字都认得，没有系统提示"; return 0; }
  done
  echo "开拍前：底栏认不出${miss}"; return 1
}
# 键盘头一次弹出来的「滑行输入」介绍，先记成看过了
for k in DidShowContinuousPathIntroduction DidShowGestureKeyboardIntroduction KeyboardDidShowProductivityTutorial; do xcrun simctl spawn "$udid" defaults write com.apple.Preferences "$k" -bool true; done
# 第一次开 Safari 会停在起始页、弹新功能提示：先空开一页热一热
[ -n "$APPDIR" ] || { xcrun simctl launch "$udid" com.apple.mobilesafari >/dev/null 2>&1; xcrun simctl io "$udid" screenshot --type=png "$DIR/图/热身前.png" >/dev/null 2>&1; sleep 8; xcrun simctl openurl "$udid" "$BASE/#/dianji" & op=$!; sleep 15; xcrun simctl io "$udid" screenshot --type=png "$DIR/图/热身中.png" >/dev/null 2>&1; sleep 15; kill "$op" 2>/dev/null; }
moretip() { # Safari 自己记着「···」那条新手提示给没给看过：1 是等着弹、3 是看过了；1 的时候翻着翻着就会弹出来。先关掉 Safari 再写，不然它退出时会盖回去
  xcrun simctl terminate "$udid" com.apple.mobilesafari 2>/dev/null; sleep 2
  xcrun simctl spawn "$udid" defaults write "$(xcrun simctl get_app_container "$udid" com.apple.mobilesafari data)/Library/Preferences/com.apple.mobilesafari" WBSOnboardingStatesDefaultsKeyV0.2 -dict-add TipForMoreButton -int "$1"
}
[ -n "$APPDIR" ] || { xcrun simctl io "$udid" screenshot --type=png "$DIR/图/热身完.png" >/dev/null 2>&1; echo "热身完：$("$READ" "$DIR/图/热身完.png" | grep -E "$TIPS|典籍")"; }
for try in 1 2 3; do
  if { [ -n "$APPDIR" ] || { quiet_safari "$try" && moretip 3; }; } && ready; then try=ok; break; fi
done
[ "$try" = ok ] || { echo "✗ ${SET}：系统的提示关不掉，或底栏看不见，没有往下拍（看 图/开拍前-$SET.png、关提示/）" | tee -a "$RES"; xcrun simctl shutdown "$udid"; exit 1; }
HID="$DIR/挡住-$SET.txt"; rm -f "$HID"; hid=''
cur=0; n=$(wc -l < "$LIST"); go 0; quiet=0; again=0
while ! grep -qx '完' "$RES"; do
  if [ -s "$HID" ]; then
    wait; at="$(sort "$HID" | head -1)"; rm -f "$HID"; [ "$at" != "$hid" ] || { hid=停; echo "✗ ${SET}：系统的东西盖住了画面，重开也不行，停在：$at" | tee -a "$RES"; break; }
    hid="$at"; echo "被系统的东西盖住，从这一屏重拍：$at" | tee -a "$RES"
    n=$(wc -l < "$LIST"); at="${at#"$SET"-}"; go "$((10#${at%%-*}))"; quiet=0; continue
  fi
  if [ "$(wc -l < "$LIST")" -gt "$n" ]; then
    n=$((n + 1)); f="$(sed -n "${n}p" "$LIST")"
    xcrun simctl io "$udid" screenshot --type=png "$DIR/图/$f.png" >/dev/null 2>&1; : > "$DIR/截好/$n"
    ( case "$f" in *-1) covered "$("$READ" "$DIR/图/$f.png")" && echo "$f" >> "$HID";; esac
      sips -Z 1311 -s format jpeg -s formatOptions 72 "$DIR/图/$f.png" --out "$DIR/图/$f.jpg" >/dev/null 2>&1 && rm -f "$DIR/图/$f.png" ) & quiet=0; continue
  fi
  last=$(grep -aoE '^[✓✗] [0-9]+' "$RES" | tail -1 | grep -oE '[0-9]+$'); last=${last:--1}
  if [ "$((last + 1))" -gt "$cur" ]; then cur=$((last + 1)); quiet=0; again=0; fi
  sleep 0.3; quiet=$((quiet + 1))
  # 两分半没动静：从这一屏重开一次；还不动就记下、跳过它
  if [ "$quiet" -gt 500 ]; then
    if [ "$again" -ge 1 ]; then echo "✗ $cur 卡住，跳过" >> "$RES"; cur=$((cur + 1)); again=0; else again=$((again + 1)); fi
    xcrun simctl io "$udid" screenshot --type=jpeg "$DIR/图/卡住-$SET-$cur-$again.jpg" >/dev/null 2>&1
    go "$cur"; quiet=0; [ "$(grep -c 卡住 "$RES")" -lt 25 ] || { echo '卡住太多，不走了' >> "$RES"; break; }
  fi
done
wait; xcrun simctl shutdown "$udid"
[ ! -s "$HID" ] || { hid=停; echo "✗ ${SET}：走到最后，这几屏被系统的东西盖住：$(sort "$HID" | tr '\n' ' ')" | tee -a "$RES"; }
echo "${SET}：$(grep -c '^✓' "$RES") 屏没挑出毛病，$(grep -c '^✗' "$RES") 屏有"; grep -q '卡住太多' "$RES" && exit 1; [ "$hid" != 停 ]
