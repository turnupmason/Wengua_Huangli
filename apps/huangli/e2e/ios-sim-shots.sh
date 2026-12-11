#!/usr/bin/env bash
# 在 Mac 的 Xcode iOS 模拟器里，用真 Safari（真 iOS 字体与排版）逐页截图，给显示类检查（首屏、折行、溢出、字号、颜色）当准绳。
# 用法：bash apps/huangli/e2e/ios-sim-shots.sh [App 网页版地址，默认 https://wengualabs.com/huangli/app/] [输出目录，默认 ios-shots] [官网根，默认 https://wengualabs.com]
# 测本次推上去的最新代码：第一个参数给本机开发服务器（模拟器和 Mac 共用网络，http://127.0.0.1:5198/ 即可）
# 机型：SIM_DEVICES 环境变量可改（逗号分隔，名字照 `xcrun simctl list devicetypes`）；默认 iPhone 17、17 Pro、17 Pro Max（18 系列尺寸相同，创始人 2026-12-11）。
# 找不到的机型写进 missing.txt，不悄悄跳过。只读打开页面，不登录、不付款。
set -u
APP="${1:-https://wengualabs.com/huangli/app/}"; APP="${APP%/}/"
OUT="${2:-ios-shots}"
SITE="${3:-https://wengualabs.com}"; SITE="${SITE%/}/"
IFS=',' read -r -a DEVS <<< "${SIM_DEVICES:-iPhone 17,iPhone 17 Pro,iPhone 17 Pro Max}"
# 要看的页面（不填「我家」的状态；填了我家的最挤情况由 Playwright 在 Mac 上跑 today-fold.cjs 核）
PAGES=(
  "app:#/today?d=2026-12-13|今日-月忌"
  "app:#/today?d=2026-12-22|今日-冬至月破"
  "app:#/today?d=2027-01-05|今日-交节"
  "app:#/today?d=2027-02-06|今日-春节"
  "app:#/pick?e=chuxing&m=2027-01|选日子-出行"
  "app:#/pick?e=jiaqu&m=2027-03|选日子-婚嫁"
  "app:#/pick?e=banjia&m=2027-01&d=2027-01-23|选日子-搬家详情"
  "app:#/pick?e=anzang&m=2027-01|选日子-安葬"
  "app:#/pro|日课单"
  "app:#/tuisuan|推算"
  "app:#/dianji|典籍"
  "site:huangli/|黄历介绍页"
  "site:|公司首页"
)
FOLD_DAYS=(2026-12-13 2026-12-22 2026-12-31 2027-01-05 2027-02-04 2027-02-06)
mkdir -p "$OUT"; : > "$OUT/missing.txt"
for name in "${DEVS[@]}"; do
  udid=$(xcrun simctl list devices available | grep -E "^ +${name} \(" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
  if [ -z "$udid" ]; then
    type=$(xcrun simctl list devicetypes | grep -E "^${name} \(" | head -1 | sed -E 's/.*\((com\.apple[^)]*)\).*/\1/')
    rt=$(xcrun simctl list runtimes | grep -E '^iOS' | tail -1 | sed -E 's/.* - (com\.apple[^ ]*).*/\1/')
    if [ -n "$type" ] && [ -n "$rt" ]; then udid=$(xcrun simctl create "$name" "$type" "$rt"); fi
  fi
  if [ -z "$udid" ]; then echo "$name" >> "$OUT/missing.txt"; echo "没有机型：$name"; continue; fi
  echo "== $name ($udid)"
  xcrun simctl shutdown all 2>/dev/null
  xcrun simctl boot "$udid" 2>/dev/null; xcrun simctl bootstatus "$udid" -b >/dev/null
  dir="$OUT/$(echo "$name" | tr ' ' '_')"; mkdir -p "$dir"
  # 先开一次 Safari（第一次会停在起始页），之后每页用 openurl 打开；launch 带的网址 Safari 不认（2026-12-11 云端第二版全是起始页）
  xcrun simctl launch "$udid" com.apple.mobilesafari >/dev/null 2>&1; sleep 8
  for item in "${PAGES[@]}"; do
    path="${item%%|*}"; label="${item##*|}"
    case "$path" in app:*) url="$APP${path#app:}";; site:*) url="$SITE${path#site:}";; esac
    # openurl 偶尔不返回（弹窗等），放后台、12 秒后不管它
    xcrun simctl openurl "$udid" "$url" & op=$!; sleep 12; kill "$op" 2>/dev/null
    # 开发服务器头一回编译慢（云端第五次今日页截到「正在排这一天的宜忌…」）：每页再等 8 秒
    sleep 8
    xcrun simctl io "$udid" screenshot "$dir/$label.png" >/dev/null 2>&1 && echo "  $label"
  done
  # 首屏四样（真 Safari 量）：页面带 ?fold= 时自己量、发回开发服务器（src/devFold.ts、vite.config.ts；开发服务器要设 HUANGLI_FOLD_OUT）。
  # safaridriver 在云端连不上模拟器（第五到七次都「Could not find Simulator.app」），改走这条。机型名＋我家＋日子当标签
  if [ -n "${FOLD:-}" ]; then
    short=$(echo "$name" | tr -d ' ')
    while IFS='|' read -r jn enc; do
      for d in "${FOLD_DAYS[@]}"; do
        url="${APP%/}/?fold=${short}_${jn}_${d}&jia=${enc}#/today?d=${d}"
        xcrun simctl openurl "$udid" "$url" & op=$!; sleep 22; kill "$op" 2>/dev/null
        xcrun simctl io "$udid" screenshot "$dir/首屏-${jn}-${d}.png" >/dev/null 2>&1 && echo "  首屏 $jn $d"
      done
    done < <(node -e '
      const J = { 无: null, 一个人: { name: "我", single: true, sex: "男", birth: "1998-05-16" },
        夫妻孕妇: { name: "我们家", birth: "1990-03-02", nvBirth: "1997-08-09", lead: "妻子", pregnant: true, shan: "子", kids: [{ name: "大宝", birth: "2021-06-01" }] },
        带孩子长辈: { name: "我", single: true, sex: "男", birth: "2002-05-16", kids: [{ name: "小宝", birth: "2026-11-20" }], elders: [{ name: "奶奶", year: 1948 }, { name: "姥爷", year: 1963 }] } };
      for (const [n, v] of Object.entries(J)) console.log(n + "|" + (v ? encodeURIComponent(JSON.stringify({ cur: 0, sets: [v] })) : "none"));')
  fi
  xcrun simctl shutdown "$udid"
done
echo "截图在 $OUT/；缺的机型见 $OUT/missing.txt"
