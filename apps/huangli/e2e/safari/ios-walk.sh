#!/usr/bin/env bash
# 在 iOS 模拟器里把每一屏、每个结果页走一遍：真 Safari，或装进模拟器的真 App（页面自己走、自己量，这里只管开机、截图、卡住了接着走）。
# 用法：ios-walk.sh <机型> <这一套的名字> <查询串，如 fs=超大&shots=2> <开发服务器 HUANGLI_WALK_OUT 那个目录> [App.app 的路径，给了就在 App 里走]
# 结果：<目录>/结果-<套>.txt、<目录>/图/<套>-<序号>-<屏名>-<第几段>.jpg（宽 603，够看清字和间距）。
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
go() { # 从第 $1 屏走起
  if [ -n "$APPDIR" ]; then
    node "$HERE/walk.cjs" "$APPDIR/public" "walk=$1&$ARGS"; xcrun simctl terminate "$udid" com.wengualabs.huangli 2>/dev/null
    xcrun simctl install "$udid" "$APPDIR"; xcrun simctl launch "$udid" com.wengualabs.huangli >/dev/null
  else
    xcrun simctl terminate "$udid" com.apple.mobilesafari 2>/dev/null; sleep 1
    xcrun simctl openurl "$udid" "$BASE/?walk=$1&$ARGS" & op=$!; ( sleep 40; kill "$op" 2>/dev/null ) &
  fi
}
# 第一次开 Safari 会停在起始页、弹新功能提示：先空开一页热一热
[ -n "$APPDIR" ] || { xcrun simctl launch "$udid" com.apple.mobilesafari >/dev/null 2>&1; sleep 8; xcrun simctl openurl "$udid" "$BASE/#/dianji" & op=$!; sleep 30; kill "$op" 2>/dev/null; }
cur=0; n=$(wc -l < "$LIST"); go 0; quiet=0; again=0
while ! grep -qx '完' "$RES"; do
  if [ "$(wc -l < "$LIST")" -gt "$n" ]; then
    n=$((n + 1)); f="$(sed -n "${n}p" "$LIST")"
    xcrun simctl io "$udid" screenshot --type=png "$DIR/图/$f.png" >/dev/null 2>&1; : > "$DIR/截好/$n"
    ( sips -Z 1311 -s format jpeg -s formatOptions 72 "$DIR/图/$f.png" --out "$DIR/图/$f.jpg" >/dev/null 2>&1 && rm -f "$DIR/图/$f.png" ) & quiet=0; continue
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
echo "$SET：$(grep -c '^✓' "$RES") 屏没挑出毛病，$(grep -c '^✗' "$RES") 屏有"; grep -q '卡住太多' "$RES" && exit 1; exit 0
