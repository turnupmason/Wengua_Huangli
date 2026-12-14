# B011 逐段覆盖表自检：docs/sources/books/B011/cov-*.tsv 合起来必须把三册每一段（上 30090、中 82330、下 41915）各覆盖一次，漏 0、叠 0。
# 停用（2026-12-14）：交付本 docx 不在本机，创始人 2026-12-14 决定不再补，docx 逐段覆盖表不做；康熙本逐页覆盖见 kangxi_cov.py。本脚本留作日后再得 docx 时用。
# cov-*.tsv 每行：册<TAB>起段<TAB>止段<TAB>状态<TAB>去向<TAB>小题（# 开头为注释）。
# 状态：已录（内容收进知识库／机读表／盘点，去向必填）、空白（空段）、噪声（页眉页脚、页码花框、饰图、目录重排碎段）、
#       重复（OCR 重排的同文，去向写它重复的段）、乱码（OCR 无法辨读，去向写如何处理：据他书补／据本书他处补／无从核定）。
# 运行：python -X utf8 docs/sources/scripts/B011-象吉通书/cov_check.py
import collections, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
N = {'上': 30090, '中': 82330, '下': 41915}
OK = {'已录', '空白', '噪声', '重复', '乱码'}
rows, bad = [], []
for f in sorted((ROOT / 'docs/sources/books/B011').glob('cov-*.tsv')):
    for k, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        if not line.strip() or line.startswith('#'):
            continue
        c = line.split('\t')
        if len(c) < 6 or c[0] not in N or c[3] not in OK or not c[1].isdigit() or not c[2].isdigit():
            bad.append(f'{f.name}:{k} 格式不对：{line[:80]}')
            continue
        a, b = int(c[1]), int(c[2])
        if a > b or (c[3] in ('已录', '重复', '乱码') and not c[4].strip()):
            bad.append(f'{f.name}:{k} 起止或去向不对：{line[:80]}')
        rows.append((c[0], a, b, c[3], f.name))
stat = collections.Counter()
for vol, n in N.items():
    r = sorted(x for x in rows if x[0] == vol)
    pos = 1
    for _, a, b, st, fn in r:
        if a != pos:
            bad.append(f'{vol} 段 {pos}–{a - 1} 漏' if a > pos else f'{vol} 段 {a}–{pos - 1} 重叠（{fn}）')
        pos = max(pos, b + 1)
        stat[(vol, st)] += b - a + 1
    if pos != n + 1:
        bad.append(f'{vol} 段 {pos}–{n} 漏')
for (vol, st), k in sorted(stat.items()):
    print(vol, st, k)
print('总段', sum(stat.values()), '应为', sum(N.values()))
if bad:
    print('\n'.join(bad[:50]))
    sys.exit(1)
print('覆盖自检通过：漏 0，叠 0')
