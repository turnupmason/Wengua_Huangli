# B008 S2 逐段覆盖核对：把知识库各卷表格「段」列的范围展开，核 docx 切出的 819 段（0–818）是否段段有着落，输出逐段覆盖表。
# 用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/fugai.py <segs.txt> [输出 books/B008/fugai.md]
# segs.txt 由 extract.py 生成。卷首题、卷尾题、目录段单独标「题」。漏段非 0 时脚本失败。
import os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
segs = {}
for line in open(sys.argv[1], encoding='utf8'):
    m = re.match(r'\[(\d+)\] (.*)', line.rstrip('\n'))
    if m: segs[int(m.group(1))] = m.group(2)
assert len(segs) == 819
kb = open(os.path.join(ROOT, 'docs/knowledge/zeri/B008-星历考原.md'), encoding='utf8').read()
JUAN = [(1, 148, '卷一'), (149, 275, '卷二'), (276, 400, '卷三'), (401, 535, '卷四'), (536, 708, '卷五'), (709, 818, '卷六')]
juan_of = lambda n: next(j for a, b, j in JUAN if a <= n <= b) if n else '卷首'
own = {}  # 段 -> [条目]
for sec in re.split(r'\n## ', kb):
    jm = re.match(r'(卷.)', sec)
    if not jm: continue
    for row in sec.split('\n'):
        c = [x.strip() for x in row.split('|')]
        if len(c) < 5 or not re.match(r'\d+$', c[1]): continue
        for part in re.split(r'[、，,]', c[3]):
            r = re.match(r'(\d+)(?:[–-](\d+))?$', part.strip())
            if not r: continue
            a, b = int(r.group(1)), int(r.group(2) or r.group(1))
            for n in range(a, b + 1): own.setdefault(n, []).append(f'{jm.group(1)}#{c[1]} {c[2]}')
    for m in re.finditer(r'\*\*([^*]+)\*\*（(\d+)[–-](\d+)）', sec):  # 段落式条目，如「**选择总论**（711–713）」
        for n in range(int(m.group(2)), int(m.group(3)) + 1): own.setdefault(n, []).append(f'{jm.group(1)} {m.group(1)}')
rows, miss = [], []
for n in range(819):
    t = segs[n].replace('&lt;', '<').replace('&gt;', '>').strip('\ufeff ')
    if not t or re.fullmatch(r'(钦定四库全书|御定星历考原(卷.)?(<.*>)?|.{0,8}卷.)', t) or re.match(r'御定星历考原卷.<', t):
        st, where = '题', '卷首／卷尾题'
    elif n in own:
        st, where = '已录', '；'.join(own[n])
    elif len(t) <= 12:
        st, where = '题', '条目小题（正文在下一段）'
    else:
        st, where = '漏', ''
        miss.append(n)
    rows.append(f'| {n} | {juan_of(n)} | {len(t)} | {t[:10]} | {st} | {where} |')
out = ['# B008《御定星历考原》docx 逐段覆盖表（脚本生成，勿手改）', '',
       '> 由 `docs/sources/scripts/B008-御定星历考原/fugai.py` 生成：知识库 `docs/knowledge/zeri/B008-星历考原.md` 各卷表格「段」列展开，对 docx 819 段逐段核。AI 录入整理；创始人 2026-12-06 授权默认审定。', '',
       f'合计 {len(rows)} 段：已录 {sum(1 for r in rows if "| 已录 |" in r)}，题 {sum(1 for r in rows if "| 题 |" in r)}，漏 {len(miss)}。', '',
       '| 段 | 卷 | 字数 | 首 10 字 | 状态 | 着落（知识库卷#条） |', '|---|---|---|---|---|---|'] + rows
if len(sys.argv) > 2: open(sys.argv[2], 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('段', len(rows), '已录', sum(1 for r in rows if '| 已录 |' in r), '题', sum(1 for r in rows if '| 题 |' in r), '漏', len(miss), miss[:80])
sys.exit(1 if miss else 0)
