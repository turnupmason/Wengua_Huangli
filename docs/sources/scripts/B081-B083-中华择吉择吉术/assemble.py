"""Assemble reader notes into one knowledge doc: header + per-page coverage + body + 疑点.
usage: python assemble.py header.md out.md part1.md part2.md ...
"""
import re, sys

header, out, parts = sys.argv[1], sys.argv[2], sys.argv[3:]
cov, body, yi = [], [], []
PAGE = re.compile(r'^\s*[-*]?\s*`?p\d{3}')
for path in parts:
    tag = re.search(r'(B08\d-\w+)\.md$', path).group(1)
    lines = open(path, encoding='utf-8').read().splitlines()
    mode = 'head'
    for ln in lines[1:]:
        h2 = re.match(r'^## (.*)', ln)
        if h2:
            t = h2.group(1)
            if '疑点' in t:
                mode = 'yi'; yi.append(f'\n### 笔记 {tag}\n'); continue
            if '覆盖' in t:
                mode = 'head'; continue
            if mode != 'yi':
                mode = 'body'
        if mode == 'head':
            if PAGE.match(ln):
                cov.append(ln.strip())
        elif mode == 'body':
            if PAGE.match(ln) and '已录' in ln:
                cov.append(ln.strip()); continue
            body.append(ln)
        else:
            yi.append(ln)

import os
MODE = os.environ.get('MODE', 'all')  # all | cov (coverage list only) | body (no coverage list)
text = open(header, encoding='utf-8').read().rstrip() + '\n\n'
if MODE != 'body':
    text += f'## 附一、逐页覆盖清单（共 {len(cov)} 行；「已录」= 该页知识点已收入正文）\n\n' + '\n'.join(
        c if c.startswith('-') else '- ' + c for c in cov) + '\n\n'
if MODE != 'cov':
    text += '\n'.join(body).rstrip() + '\n\n## 附二、疑点汇总（按读书笔记分段）\n' + '\n'.join(yi).rstrip() + '\n'
text = text.replace('AI 整理，未经人工审定', 'AI 录入整理；创始人 2026-12-06 授权默认审定')
open(out, 'w', encoding='utf-8', newline='\n').write(text)
print(out, len(cov), 'coverage lines', len(text), 'chars')
