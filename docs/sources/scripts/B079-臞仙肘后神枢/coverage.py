"""B079 逐叶覆盖核对（S2）：解析四篇整理稿的覆盖清单，核三册 128 页 256 叶每叶都有、状态明确、漏叶 0。
python -X utf8 -P -E coverage.py   （读 PDF 页数要 pymupdf；无书文件时用 PAGES 常量）
清单格式两种：「| p12 | 右叶状态 | 左叶状态 |」或「| p12 右 | 内容 | 状态 |」「| p12右 | 状态 | 内容 |」。"""
import re, sys, pathlib, collections, os
sys.stdout.reconfigure(encoding='utf-8')
K = pathlib.Path(__file__).resolve().parents[3] / 'knowledge' / 'zeri'
PAGES = {1: 45, 2: 36, 3: 47}
try:
    import fitz
    for v in PAGES:
        p = os.path.expanduser(rf'~/Desktop/Mac数据/Huangli/Recorded/臞仙肘後神樞{v}.pdf')
        if os.path.exists(p): assert fitz.open(p).page_count == PAGES[v], (v, '页数与登记不符')
    print('PDF 页数已对：', PAGES)
except ImportError: print('无 pymupdf，用登记页数', PAGES)
SRC = [(1, 'B079-上卷.md', None), (2, 'B079-下卷-候气神符鳌极.md', None),
       (3, 'B079-臞仙肘后神枢.md', range(1, 19)), (3, 'B079-下卷-合婚通天和天倪.md', range(19, 48))]
OK = re.compile(r'已录|已读|已核|空白|无字|无叶|版框|残')
seen = collections.defaultdict(list)
for v, fn, rng in SRC:
    text = (K / fn).read_text(encoding='utf-8').splitlines()
    start = next(i for i, l in enumerate(text) if '覆盖' in l and l.startswith('#'))
    i = start + 1
    while not text[i].startswith('|'): i += 1
    while i < len(text) and text[i].startswith('|'):
        cells = [c.strip() for c in text[i].strip('|').split('|')]
        m = re.fullmatch(r'p(\d+)\s*(右|左)?', cells[0])
        if m:
            p, side = int(m[1]), m[2]
            if rng is None or p in rng:
                if side: seen[(v, p, side)].append((fn, ' '.join(cells[1:])))
                else:
                    seen[(v, p, '右')].append((fn, cells[1])); seen[(v, p, '左')].append((fn, cells[2]))
        i += 1
miss, dup, unclear = [], [], []
for v, n in PAGES.items():
    for p in range(1, n + 1):
        for s in '右左':
            e = seen.get((v, p, s), [])
            if not e: miss.append((v, p, s))
            elif len(e) > 1: dup.append((v, p, s))
            elif not OK.search(e[0][1]): unclear.append((v, p, s, e[0][1][:40]))
total = sum(PAGES.values()) * 2
print(f'应有 {total} 叶（{"＋".join(f"{v}.pdf {n}页" for v, n in PAGES.items())}，每页两叶）；清单收 {len(seen)} 叶')
for v in PAGES: print(f'  {v}.pdf：{sum(1 for k in seen if k[0] == v)} / {PAGES[v] * 2} 叶')
print('漏叶', len(miss), miss); print('重复', len(dup), dup); print('状态不明', len(unclear), unclear)
st = collections.Counter('空白/无字' if re.search(r'空白|无字|无叶|版框', e[0][1]) else '已录' for e in seen.values())
print('状态分布', dict(st))
assert not miss and not dup and not unclear and len(seen) == total
print('覆盖核对通过：漏叶 0')
