#!/usr/bin/env bash
# 下载香港天文台 1901–2100 公历农历对照表纯文字版（UTF-8 带 BOM，CRLF）到仓库外目录。
# 用法：bash scripts/hko/download.sh ~/hko-raw
# 礼貌限速：每个请求间隔 ≥0.4 秒；失败重试 4 次。原始 txt 不入库。
set -u
out="${1:?usage: download.sh <dir>}"; mkdir -p "$out"
for y in $(seq 1901 2100); do
  f="T${y}c.txt"
  [ -s "$out/$f" ] && continue
  for t in 1 2 3 4; do
    code=$(curl -s -o "$out/$f" -w "%{http_code}" "https://www.hko.gov.hk/tc/gts/time/calendar/text/files/$f")
    [ "$code" = 200 ] && break
    sleep $((t * 2))
  done
  echo "$y $code"
  sleep 0.4
done
