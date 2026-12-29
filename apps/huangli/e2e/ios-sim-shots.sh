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
  # 第九轮 U6：四张「今日-」在本机开发服务器上由 devFold 翻到宜忌、时辰再截（首屏已由下面「首屏-none-某天」截过，原来两张一模一样）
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
)
# 黄历仓只含产品介绍；官网需明确提供同版预览地址。
# 其余各页（推算 20 项、选日子各类事、典籍书页与检索、家用版日课单）：只截图供人看，不量首屏（第八轮后「每一页都要在模拟器看过」）。
PAGES+=(
  "more:#/tuisuan/qiming|推算-qiming"
  "more:#/tuisuan/hehun|推算-hehun"
  "more:#/tuisuan/jiemeng|推算-jiemeng"
  "more:#/tuisuan/riqi|推算-riqi"
  "more:#/tuisuan/zuoxiang|推算-zuoxiang"
  "more:#/tuisuan/nianjing|推算-nianjing"
  "more:#/tuisuan/menshui|推算-menshui"
  "more:#/tuisuan/zuoqi|推算-zuoqi"
  "more:#/tuisuan/xiaoliuren|推算-xiaoliuren"
  "more:#/tuisuan/zhanyan|推算-zhanyan"
  "more:#/tuisuan/shendan|推算-shendan"
  "more:#/tuisuan/chuxing|推算-chuxing"
  "more:#/tuisuan/yingqin|推算-yingqin"
  "more:#/tuisuan/wenchang|推算-wenchang"
  "more:#/tuisuan/suyao|推算-suyao"
  "more:#/tuisuan/guansha|推算-guansha"
  "more:#/tuisuan/anzao|推算-anzao"
  "more:#/tuisuan/xiufang|推算-xiufang"
  "more:#/tuisuan/donggong|推算-donggong"
  "more:#/tuisuan/benming|推算-benming"
  "more:#/pick?e=kaiye&m=2027-01|选日子-开业"
  "more:#/pick?e=anchuang&m=2027-01|选日子-安床"
  "more:#/pick?e=titai&m=2027-01|选日子-剃胎头"
  "more:#/pick?e=manyue&m=2027-01|选日子-满月酒"
  "more:#/pick?e=zhuangxiu&m=2027-01|选日子-装修"
  "more:#/pick?e=kaoshi&m=2027-01|选日子-考试"
  "more:#/pick?e=dongtu&m=2027-01|选日子-动土"
  "more:#/pick?e=chubin&m=2027-01|选日子-出殡"
  "more:#/pick?e=jiaqu&m=2027-03&d=2027-03-14|选日子-婚嫁详情"
  "more:#/dianji/book?b=B007|典籍-一本书"
  "more:#/dianji/search?q=%E5%BC%80%E5%B8%82|典籍-检索"
  "app:#/pro?mode=family|日课单-家用版"
)
if [ "${PRODUCT_ONLY:-0}" != 1 ]; then PAGES+=("site:|公司首页"); fi
FOLD_DAYS=(2026-12-13 2026-12-22 2026-12-31 2027-01-05 2027-02-04 2027-02-06)
mkdir -p "$OUT"; : > "$OUT/missing.txt"
# 等到本次目标日期回传。只在没有回传时重试，越界结果照常保留。
open_measured() {
  local url="$1" report="$2" key="$3" secs="${4:-55}" attempt op i
  for attempt in 1 2; do
    xcrun simctl openurl "$udid" "$url" & op=$!
    for i in $(seq "$secs"); do
      sleep 1
      if grep -Fq "$key" "$report" 2>/dev/null; then
        kill "$op" 2>/dev/null
        sleep 2
        return 0
      fi
    done
    kill "$op" 2>/dev/null
    echo "未收到 $key 第 $attempt 次回传"
    if [ "$attempt" = 1 ]; then
      # 清掉可能在后台继续加载的旧标签，避免它在下一次打开后才回传。
      xcrun simctl terminate "$udid" com.apple.mobilesafari 2>/dev/null || true
    fi
  done
  # 预热（第 5 个参数 warm）只为让后面正式各页不抓到起始页：刚开机的第一台模拟器 openurl 常超时，记一句不算漏传；正式各页漏传照算
  if [ "${5:-}" = warm ]; then echo "预热 $key 未回传（不计）"; else echo "$key" >> "$OUT/未回传.txt"; fi
}
for name in "${DEVS[@]}"; do
  udid=$(xcrun simctl list devices available | grep -E "^ +${name} \(" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
  if [ -z "$udid" ]; then
    type=$(xcrun simctl list devicetypes | grep -E "^${name} \(" | head -1 | sed -E 's/.*\((com\.apple[^)]*)\).*/\1/')
    rt=$(xcrun simctl list runtimes | grep -E '^iOS' | tail -1 | sed -E 's/.* - (com\.apple[^ ]*).*/\1/')
    if [ -n "$type" ] && [ -n "$rt" ]; then udid=$(xcrun simctl create "$name" "$type" "$rt"); fi
  fi
  if [ -z "$udid" ]; then echo "$name" >> "$OUT/missing.txt"; echo "没有机型：$name"; continue; fi
  echo "== $name ($udid)"
  xcrun simctl shutdown "$udid" 2>/dev/null
  # 云端开机偶尔卡死（2026-12-22 一趟干等了 185 分钟）：每次最多等 6 分钟，卡住就关掉重开，三次都不行才放弃这台
  for try in 1 2 3; do
    xcrun simctl boot "$udid" 2>/dev/null
    perl -e 'alarm 360; exec @ARGV' xcrun simctl bootstatus "$udid" -b >/dev/null && break
    echo "$name 第 $try 次开机没成"; xcrun simctl shutdown "$udid" 2>/dev/null; sleep 5
    [ "$try" = 3 ] && echo "$name 开机卡住" >> "$OUT/missing.txt"
  done
  dir="$OUT/$(echo "$name" | tr ' ' '_')"; mkdir -p "$dir"
  # 先开一次 Safari（第一次会停在起始页），之后每页用 openurl 打开；launch 带的网址 Safari 不认（2026-12-11 云端第二版全是起始页）
  xcrun simctl launch "$udid" com.apple.mobilesafari >/dev/null 2>&1; sleep 8
  # 云端首次打开可能停在 Safari 起始页。先预热本次构建，避免第一张就抓到起始页。
  if [ -n "${FOLD_LOG:-}" ]; then
    xcrun simctl openurl "$udid" "${APP}#/today" & op=$!
    sleep 30; kill "$op" 2>/dev/null
    # 首次打开后 Safari 可能仍显示新功能提示，正式截图前再完整走一次跨页加载。
    if [[ "$APP" == http://127.0.0.1:5198/* ]]; then
      key="screen_warm${name// /}_dianji"
      open_measured "${APP}?fold=$key#/dianji" "$FOLD_LOG.ready" "$key" 55 warm
      sleep 6
    fi
  fi
  for item in "${PAGES[@]}"; do
    path="${item%%|*}"; label="${item##*|}"
    case "$path" in app:*) url="$APP${path#app:}";; more:*) url="$APP${path#more:}";; site:*) url="$SITE${path#site:}";; esac
    if [[ "$APP" == http://127.0.0.1:5198/* && -n "${FOLD_LOG:-}" && "$path" == 'app:#/today?d='* ]]; then
      key="page_${name// /}_${path##*=}"
      open_measured "${APP}?fold=$key${path#app:}" "$FOLD_LOG.ready" "$key"
    elif [[ "$APP" == http://127.0.0.1:5198/* && -n "${FOLD_LOG:-}" && "$path" == app:* ]]; then
      view="${path#app:#/}"
      case "$view" in
        pick*) event="${view#*e=}"; view="pick_${event%%&*}" ;;
        # 第九轮 U6：家用版日课单由 src/devFold.ts 在页面里走到客户单再报到（不再只截「选家用还是专业版」的入口页）
        'pro?mode=family') view="profamily" ;;
      esac
      key="screen_${name// /}_$view"
      # 家用版日课单要在页面里新建、定日、定稿再开客户单，慢的模拟器上 55 秒不够（两次 iOS 检查各有一台超时）
      open_measured "${APP}?fold=$key${path#app:}" "$FOLD_LOG.ready" "$key" "$([ "$view" = profamily ] && echo 150 || echo 55)"
    else
      xcrun simctl openurl "$udid" "$url" & op=$!; sleep 12; kill "$op" 2>/dev/null
      sleep 8
    fi
    xcrun simctl io "$udid" screenshot "$dir/$label.png" >/dev/null 2>&1 && echo "  $label"
  done
  # 首屏四样（真 Safari 量）：页面带 ?fold= 时自己量、发回开发服务器（src/devFold.ts、vite.config.ts；开发服务器要设 HUANGLI_FOLD_OUT）。
  # safaridriver 在云端连不上模拟器（第五到七次都「Could not find Simulator.app」），改走这条。机型名＋我家＋日子当标签
  if [ -n "${FOLD:-}" ]; then
    short=$(echo "$name" | tr -d ' ')
    # 我家用 devFold 的预设名（none 不填、single 一个人、couple 夫妻孕妇、kids 带孩子长辈）；长串 JSON 经 openurl 会被弄坏（第八次）
    for jn in none single couple kids couple5 kids5; do
      for d in "${FOLD_DAYS[@]}"; do
        url="${APP%/}/?fold=${short}_${jn}_${d}&jia=${jn}#/today?d=${d}"
        if [[ "$APP" == http://127.0.0.1:5198/* && -n "${FOLD_LOG:-}" ]]; then
          open_measured "$url" "$FOLD_LOG" "${short}_${jn}_${d} "
        else
          xcrun simctl openurl "$udid" "$url" & op=$!; sleep 22; kill "$op" 2>/dev/null
        fi
        xcrun simctl io "$udid" screenshot "$dir/首屏-${jn}-${d}.png" >/dev/null 2>&1 && echo "  首屏 $jn $d"
      done
    done
  fi
  xcrun simctl shutdown "$udid"
done
echo "截图在 $OUT/；缺的机型见 $OUT/missing.txt"
