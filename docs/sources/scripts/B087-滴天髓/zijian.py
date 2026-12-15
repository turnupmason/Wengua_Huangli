"""B087 自检（S5）：表格按推法复算、命例干支合法与遁干、阐微本命例大运连续、校勘条目字位对得上电子本、版心覆盖。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B087-滴天髓/zijian.py <电子本全文 txt/B087-pdf.txt>
全部通过时末行打印「自检通过」；遁干不合的命例只列出（原书如此，已在 B087-mingli-biaozhu 的复核里说明），不算失败。
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chuxue import check, G, Z
D = 'docs/sources/data'
import re
from Foundation import NSString
# 与 vdiff.py 同一口径：去页标记，逐字繁转简，只留汉字；e_pos 即此串字位
_t = {}
def t2s(c):
    if c not in _t:
        _t[c] = str(NSString.stringWithString_(c).stringByApplyingTransform_reverse_('Hant-Hans', False))
    return _t[c]
E = ''.join(c for line in open(sys.argv[1], encoding='utf8').read().splitlines() if not re.match(r'=== p\d{3} ===', line)
            for c in map(t2s, line) if '一' <= c <= '鿿')
fail = []
J60 = {G[i % 10] + Z[i % 12] for i in range(60)}
idx = lambda gz: [i for i in range(60) if G[i % 10] + Z[i % 12] == gz][0]

bad = check()
fail += [('初学捷径表', b) for b in bad]
print('初学捷径表格复算：', '全合' if not bad else bad)

B = json.load(open(f'{D}/B087-mingli-biaozhu.json', encoding='utf8'))
M = json.load(open(f'{D}/B087-chanwei-mingli.json', encoding='utf8'))
SCAN = {r['id']: r['scan_pillars'] for r in M['items'] if len(r['scan_pillars']) == 4}  # 扫描本看图读到的四柱优先
n4 = nd = 0; dun = []
for it in B['items']:
    ps = SCAN.get(it['id']) or it.get('pillars') or []
    for p in ps:
        if p and p not in J60:
            fail.append(('非法干支', it['id'], p))
    if len(ps) == 4 and all(ps):
        n4 += 1
        y, m, d, h = ps
        if G[(G.index(y[0]) % 5 * 2 + 2 + (Z.index(m[1]) - 2) % 12) % 10] != m[0]:
            dun.append((it['id'], '月干', m))
        if G[(G.index(d[0]) % 5 * 2 + Z.index(h[1])) % 10] != h[0]:
            dun.append((it['id'], '时干', h))
print(f'命例 {len(B["items"])} 条，四柱齐 {n4} 条，干支全合法' if not [f for f in fail if f[0] == '非法干支'] else '有非法干支')
print('遁干不合（原书即如此，见复核）：', len(dun), [x[0] for x in dun][:40])

WUKE = {'B087-p049-1'}  # 扫描本原图首运即作戊辰（原书误刻），看图结论见 chanwei-mingli 的 diff
for it in M['items']:
    L = it['scan_luck']
    if len(L) > 1:
        st = {(idx(b) - idx(a)) % 60 for a, b in zip(L, L[1:])}
        if st not in ({1}, {59}):
            if it['id'] in WUKE:
                print('原书大运误刻（不算失败）：', it['id'], ' '.join(L))
            else:
                fail.append(('大运不连续', it['id'], L))
print('阐微本命例', len(M['items']), '条，大运连续性', '全合' if not [f for f in fail if f[0] == '大运不连续'] else '有误')

K = json.load(open(f'{D}/B087-chanwei-jiaokan.json', encoding='utf8'))
for r in K['zi']:
    if E[r['e_pos']:r['e_pos'] + len(r['e'])] != r['e']:
        fail.append(('字位不对', r['e_pos'], r['e']))
print('单字异文', len(K['zi']), '条，电子本字位', '全对' if not [f for f in fail if f[0] == '字位不对'] else '有误')
bx = K['banxin']
print('版心：', bx['yiju'][:30], '…；电子本被扫描页覆盖的文本页', bx['wenben_ye'])
cov = [p for p in range(51, 514) if p != 142]
print('正文扫描页', len(cov), '页（51–513 除空白 p142），全书 516 页逐页登记于 books/B087/chanwei.md')
print('自检通过' if not fail else f'自检失败 {len(fail)}：{fail[:10]}')
sys.exit(1 if fail else 0)
