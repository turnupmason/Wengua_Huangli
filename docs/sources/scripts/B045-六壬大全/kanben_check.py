# B045 刻本逐页覆盖表自检（S2）：49 页齐全连续、状态合法、卷之一叶号连续（只缺叶十二）、底本段 0–717 首尾相接无缺无叠。
# 用法：python3 -X utf8 -P -E kanben_check.py <docs/sources/books/B045/kanben.tsv> [PDF]（给 PDF 时另核页数）
import sys, re
rows = [l.rstrip('\n').split('\t') for l in open(sys.argv[1], encoding='utf-8') if not l.startswith('#')]
err = []
pages = [int(r[0]) for r in rows]
if pages != list(range(1, 50)): err.append(f'PDF 页不是 1–49 连续（{len(pages)} 行）')
if len(sys.argv) > 2:
    import fitz
    n = len(fitz.open(sys.argv[2]))
    if n != len(rows): err.append(f'PDF 实有 {n} 页，表 {len(rows)} 行')
ST = {'已录', '空白', '字小已放大'}
for r in rows:
    if r[5] not in ST: err.append(f'p{r[0]} 状态「{r[5]}」不合法')
CN = {c: i for i, c in enumerate('〇一二三四五六七八九')}
def yi(s):
    s = s.replace('廿', '二十').replace('卅', '三十')
    if '十' in s:
        a, _, b = s.partition('十'); return (CN[a] if a else 1) * 10 + (CN[b] if b else 0)
    return CN[s]
ye = [yi(r[2][1:]) for r in rows if r[1] == '卷之一']
if ye != [y for y in range(1, 40) if y != 12]: err.append('卷之一叶号不是一至卅九（缺十二）')
segs = sorted({tuple(map(int, r[4].split('-'))) if '-' in r[4] else (int(r[4]), int(r[4])) for r in rows if re.match(r'^\d', r[4])})
pos = 0
for a, b in segs:
    if a != pos: err.append(f'底本段 {pos} 起有缺或叠（下一段 {a}）')
    pos = b + 1
if pos != 718: err.append(f'底本段止于 {pos - 1}，应止于 717')
cnt = {s: sum(r[5] == s for r in rows) for s in ST}
print('页数', len(rows), '状态', cnt, '对应底本段 0–%d' % (pos - 1), '错误', len(err)); [print(' ', e) for e in err]
sys.exit(1 if err else 0)
