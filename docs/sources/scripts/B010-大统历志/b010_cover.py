# B010《大统历志》逐行覆盖表与疑误表核对（S2、S6）
# 用法：python -X utf8 -P -E b010_cover.py <仓库根> <大统历.docx 路径>
# 核：
#  1. books/B010.md 第三节覆盖表：各段首尾相接覆盖行 1–678，无漏无重；题署段只含卷题、撰人、空行；
#     95 个书目标记都落在「表缺」段、题署段（卷末）或第一节所列句末单个标记行；引用的知识稿节号（§X、§X.N）与数据表（data:名）都存在。
#  2. books/B010/yiwu.md：Y01–Y92 各一条、无空号；数据表 json 里出现的疑误号都在表中；结论按第一项分类复点。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import collections, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b010_text import lines_of  # noqa: E402

ROOT, DOCX = sys.argv[1], sys.argv[2]
L = lines_of(DOCX)
assert len(L) == 678, len(L)
book = open(os.path.join(ROOT, 'docs/sources/books/B010.md'), encoding='utf8').read()
know = open(os.path.join(ROOT, 'docs/knowledge/tianwen/B010-大统历志.md'), encoding='utf8').read()
bad = []

# ---------------------------------------------------------------- 1 覆盖表
sec = book.split('## 三、逐行覆盖表')[1].split('\n## ')[0]
rows = []
for ln in sec.split('\n'):
    m = re.match(r'\| (\d+)(?:–(\d+))? \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|', ln)
    if m:
        a = int(m.group(1)); b = int(m.group(2) or a)
        rows.append((a, b, m.group(3).strip(), m.group(4).strip(), m.group(5).strip(), m.group(6).strip()))
nxt = 1
for a, b, *_ in rows:
    if a != nxt:
        bad.append(f'覆盖表在行 {nxt} 处断开或重叠（下一段起 {a}）')
    nxt = b + 1
if nxt != 679:
    bad.append(f'覆盖表止于 {nxt - 1}，应止于 678')
covered = sum(b - a + 1 for a, b, *_ in rows)
st = collections.Counter()
for a, b, juan, what, s, where in rows:
    st[s] += b - a + 1
    if s not in ('已录', '题署', '表缺'):
        bad.append(f'行 {a}–{b} 状态「{s}」不在三类内')
    if s == '题署':
        for i in range(a, b + 1):
            t = re.sub(r'<子部[^>]*>', '', L[i - 1]).strip('﻿ ').strip()
            if t and not re.fullmatch(r'钦定四库全书|大统历志卷.|宣城梅文鼎撰|大统历法一|法源', t):
                bad.append(f'题署段行 {i} 有正文：{t[:20]}')
    if s == '已录' and where == '—':
        bad.append(f'已录段行 {a}–{b} 没写去向')
    for d in re.findall(r'data:(\w+)', where):
        if not os.path.exists(os.path.join(ROOT, 'docs/sources/data', f'B010-{d}.json')):
            bad.append(f'行 {a}–{b} 引用的 data:{d} 不存在')
    for big, small in re.findall(r'§([一二三四五六七八九十]+)(?:\.(\d+))?', where):
        part = re.split(r'\n## ', know)
        hit = [p for p in part if p.startswith(f'{big}、')]
        if not hit:
            bad.append(f'行 {a}–{b} 引用知识稿 §{big} 不存在')
        elif small and not re.search(rf'\n### {small}\.', hit[0]):
            bad.append(f'行 {a}–{b} 引用知识稿 §{big}.{small} 不存在')
# 书目标记
tail = {33, 46, 69, 99, 224}
nmk = 0
for i, l in enumerate(L, 1):
    n = l.count('<子部')
    if not n:
        continue
    nmk += n
    s = next(r[4] for r in rows if r[0] <= i <= r[1])
    if s not in ('表缺', '题署') and i not in tail:
        bad.append(f'行 {i} 有书目标记却在「{s}」段且未列为句末标记')
print('== 1 覆盖表')
print(f'段数 {len(rows)}；覆盖行数 {covered}（应 678）；按状态：' + '，'.join(f'{k} {v} 行' for k, v in st.items()) + f'；书目标记 {nmk} 个')

# ---------------------------------------------------------------- 2 疑误表
yw = open(os.path.join(ROOT, 'docs/sources/books/B010/yiwu.md'), encoding='utf8').read()
yrows = [l for l in yw.split('\n') if re.match(r'\| Y\d\d ', l)]
ids = [re.match(r'\| (Y\d\d)', l).group(1) for l in yrows]
miss = sorted({f'Y{i:02d}' for i in range(1, 93)} - set(ids))
dup = sorted({i for i in ids if ids.count(i) > 1})
if miss or dup:
    bad.append(f'疑误号缺 {miss} 重 {dup}')
used = set()
for f in glob.glob(os.path.join(ROOT, 'docs/sources/data/B010-*.json')):
    used |= set(re.findall(r'"yw": "(Y\d\d)"', open(f, encoding='utf8').read()))
if used - set(ids):
    bad.append(f'数据表疑误号不在 yiwu.md：{sorted(used - set(ids))}')
cat = collections.Counter()
for l in yrows:
    m = re.search(r'\*\*(据本书他处改作|据本书他处补作|据推算改作|据推算核过无误|两说并存|无从核定)', l.split('|')[-2])
    cat[m.group(1) if m else '无结论'] += 1
    if re.search(r'照录待|待人工|待核', l):
        bad.append(f'{l[:8]} 含待核字样')
if cat['无结论']:
    bad.append(f"无结论 {cat['无结论']} 条")
print('== 2 疑误表')
print(f'条数 {len(yrows)}（Y01–Y92 无空号无重号）；数据表用到的疑误号 {len(used)} 个全在表中；结论：' + '，'.join(f'{k} {v}' for k, v in cat.items()))

print('\n' + ('全部通过' if not bad else '不合：\n  ' + '\n  '.join(bad)))
sys.exit(1 if bad else 0)
