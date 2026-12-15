# -*- coding: utf-8 -*-
"""《武经总要》part_4（待定编号）S2 覆盖自检：知识稿覆盖表与录文是否齐 28 个半叶、漏页 0。

用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B099-武经总要/coverage.py [PDF 路径]
给 PDF 路径时另核 PDF 页数＝14（每页一个对开＝2 个半叶）。有不合退出码 1。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
t = open(os.path.join(ROOT, 'docs/knowledge/liuren/B099-武经总要-出军择日占候.md'), encoding='utf8').read()
want = [f'{i:02d}{s}' for i in range(1, 15) for s in 'RL']
table = dict(re.findall(r'^\| (\d\d[RL]) \|.*\| ([^|]+) \|$', t, re.M))
body = t[t.index('## 一、录文'):t.index('## 二、')]
lu = re.findall(r'^\*\*(\d\d[RL])\*\*', body, re.M)
errs = []
if list(table) != want: errs.append(f'覆盖表半叶不齐：缺 {sorted(set(want) - set(table))}，多 {sorted(set(table) - set(want))}')
if lu != want: errs.append(f'录文半叶不齐：缺 {sorted(set(want) - set(lu))}')
st = [v.strip() for v in table.values()]
n_lu, n_kong = sum(s.startswith('已录') for s in st), sum(s == '空白' for s in st)
if n_lu + n_kong != 28: errs.append(f'状态不全：已录 {n_lu}＋空白 {n_kong}≠28')
if len(sys.argv) > 1:
    import pymupdf
    n = pymupdf.open(sys.argv[1]).page_count
    if n * 2 != 28: errs.append(f'PDF {n} 页×2≠28')
    print(f'PDF {n} 页＝{n * 2} 个半叶')
print(f'覆盖表 {len(table)} 个半叶（已录 {n_lu}、空白 {n_kong}），录文 {len(lu)} 段；' + ('漏页 0，全部相合' if not errs else '；'.join(errs)))
sys.exit(1 if errs else 0)
