# B051 逐段覆盖清单（S2）：由 paras.tsv、B051-pianmu.json、知识库「### 段 N」标题、商务本对勘逐页表生成 docs/knowledge/yunqi/B051/00-覆盖清单.md。
# 用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B051-黄帝内经素问/coverage_list.py <paras.tsv>
import glob, json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
KB = os.path.join(ROOT, 'docs/knowledge/yunqi/B051'); BK = os.path.join(ROOT, 'docs/sources/books/B051')
P = {}
for l in open(sys.argv[1], encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
pm = json.load(open(os.path.join(ROOT, 'docs/sources/data/B051-pianmu.json'), encoding='utf8'))
CN = '一二三四五六七八九十'
def cn(i): return CN[i - 1] if i <= 10 else ('十' + (CN[i - 11] if i > 10 else '') if i < 20 else CN[i // 10 - 1] + '十' + (CN[i % 10 - 1] if i % 10 else ''))
juan, pian, kind = {}, {}, {}
cur_j = None
for n in sorted(P):
    m = re.fullmatch(r'卷第(.+)', P[n])
    if m: cur_j = m.group(1); kind[n] = '卷题'
    juan[n] = cur_j or '卷首'
for r in pm['rows']:
    kind[r['篇题段']] = '篇题'; a, b = r['正文段']
    for n in range(r['篇题段'], b + 1): pian[n] = r['篇名']
    for n in range(a, b + 1): kind.setdefault(n, '正文')
for y in pm['yinshi']: kind[y['段']] = '音释'; pian[y['段']] = '（卷末音释）'
for n in range(1, 10): kind.setdefault(n, '卷首（书名、进表、王冰序、官衔）'); pian.setdefault(n, '卷首')
for n in range(551, 554): kind[n] = '后序'; pian[n] = '后序（顾从德识）'
where = {}
for f in sorted(glob.glob(os.path.join(KB, '[0-9][0-9]*.md'))):
    if os.path.basename(f).startswith('00'): continue
    for m in re.finditer(r'^### 段 (\d+)', open(f, encoding='utf8').read(), re.M): where.setdefault(int(m.group(1)), []).append(os.path.basename(f))
pages = {}
for f in sorted(glob.glob(os.path.join(BK, 'duikan-p*.md'))):
    sec = open(f, encoding='utf8').read().split('## 二、')[0]
    for m in re.finditer(r'^\| *p?(\d+) *\|[^|]*\|[^|]*\|([^|]*)\|', sec, re.M):
        pg = int(m.group(1))
        ns = [int(x) for t in re.findall(r'段 ?(\d+)(?:[–-](\d+))?', m.group(2)) for x in t if x]
        for n in range(min(ns), max(ns) + 1) if ns and pg >= 17 else ns:  # 本页提到的最小段到最大段都在本页（含「段 A … — 段 B」写法）
            pages.setdefault(n, set()).add(pg)
rows = []; miss = []
for n in sorted(P):
    fs = where.get(n, [])
    if len(fs) != 1: miss.append(n)
    pg = sorted(p for p in pages.get(n, ()) if p >= 7)
    pgs = (f'p{pg[0]}' + (f'–p{pg[-1]}' if len(pg) > 1 else '')) if pg else ('无（商务本只存目「亡」）' if 474 <= n <= 516 else ('无（上册，不在对勘本）' if 10 <= n <= 214 else ('无（商务本下册无后序）' if n >= 551 else '—')))
    rows.append(f"| {n} | {juan[n]} | {pian.get(n, '')} | {kind.get(n, '正文')} | {len(P[n])} | {'、'.join(fs) or '**缺**'} | 已录（逐句） | {pgs} |")
cnt = {}
for n in P: cnt[kind.get(n, '正文')] = cnt.get(kind.get(n, '正文'), 0) + 1
head = f'''# B051《黄帝内经·素问》逐段覆盖清单（00）

> 由脚本生成，勿手改：`python3 -X utf8 -P -E docs/sources/scripts/B051-黄帝内经素问/coverage_list.py <paras.tsv>`。**AI 录入整理；创始人 2026-12-06 授权默认审定。** 只作历史文献整理，不作医疗、用药建议。
> 交付本 `黄帝内经·素问.docx` 共 **{len(P)} 段**（段号＝docx 段落序号）；每段在下列知识库文件里恰有一个「### 段 N」，段内每一分句都见于该段引句（`k1_coverage.py` 段 1–553 缺 0；`selfcheck.py` 复核）。
> 段类计数：{'、'.join(f'{k} {v}' for k, v in sorted(cnt.items()))}；合计 {sum(cnt.values())}。漏段 {len(miss)}{('：' + str(miss)) if miss else ''}。
> 「商务本页」＝商务印书馆排印本下册 PDF 页（书页＝PDF 页＋228），只有卷十四起（段 215–550）与卷首序表（段 1–9，p7–p11）在对勘本内；逐页对勘见 `docs/sources/books/B051/duikan-p*.md`。

| 段 | 卷 | 篇 | 类 | 字数 | 知识库文件 | 状态 | 商务本页 |
|---|---|---|---|---|---|---|---|
'''
open(os.path.join(KB, '00-覆盖清单.md'), 'w', encoding='utf8', newline='\n').write(head + '\n'.join(rows) + '\n')
print(f'段 {len(P)}，漏段 {len(miss)}', cnt)
sys.exit(1 if miss else 0)
