"""把逐格对图的改格（docs/sources/books/B081/duitu-fix.tsv）落到整理稿表格，再由 build.py 重出 json／txt。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/duitu_apply.py && python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/build.py
定位：json 每表的 md_line 是整理稿里该表表头行（从 1 起）；数据行 k 为表头后第 k 个非分隔行。
每格先核现值 = 「原值」才改；现值已 = 「改为」则跳过（可重复跑）；都不是就报错停下。
"""
import csv, glob, json, re

MD = 'docs/knowledge/zeri/B081-中华择吉.md'
FIX = 'docs/sources/books/B081/duitu-fix.tsv'
T = {t['id']: t for f in glob.glob('docs/sources/data/B081-ch*.json') for t in json.load(open(f, encoding='utf-8'))['tables']}
L = open(MD, encoding='utf-8').read().split('\n')
SEP = re.compile(r'^\|[\s|:-]+\|$')


def rows_of(t):
    i = t['md_line'] - 1
    assert L[i].lstrip().startswith('|'), t['id']
    idx = []
    while i < len(L) and L[i].lstrip().startswith('|'):
        if not SEP.match(L[i].strip()):
            idx.append(i)
        i += 1
    return idx[1:]  # 去表头


fixes = [r for r in csv.reader(open(FIX, encoding='utf-8'), delimiter='\t')][1:]
done = skip = 0
for tid, r, c, old, new, *_ in fixes:
    li = rows_of(T[tid])[int(r) - 1]
    parts = L[li].split('|')  # parts[0] 为行首空，格 c 在 parts[c]
    cur = parts[int(c)].strip()
    if cur == new:
        skip += 1
        continue
    assert cur == old, f'{tid} r{r}c{c} 现值「{cur}」≠ 原值「{old}」'
    parts[int(c)] = f' {new} '
    L[li] = '|'.join(parts)
    done += 1
open(MD, 'w', encoding='utf-8', newline='\n').write('\n'.join(L))
print(f'改 {done} 格，已改过跳过 {skip} 格，共 {len(fixes)} 条')
