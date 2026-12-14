#!/bin/sh
# 用法：./run.sh <脚本.ts> [参数…]——esbuild 打包到 out/*.mjs 再用 node 跑（Node 26 下 vite-node 读不进时的写法）
set -e
D=/private/tmp/claude-501/s/346655218260/scratchpad/D0028-calc
B=/Users/masonliu/Documents/wh-r1300/apps/huangli/node_modules
f=$1; shift
o=$D/out/$(basename $f .ts).mjs
NODE_PATH=$B $B/.bin/esbuild $D/$f --bundle --platform=node --format=esm --log-level=error --loader:.jsonl=text --outfile=$o --banner:js="import {createRequire} from 'module';const require=createRequire(import.meta.url);"
node --stack-size=8000 $o "$@"
