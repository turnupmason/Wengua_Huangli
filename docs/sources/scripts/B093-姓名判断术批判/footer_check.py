"""B093 S1 页码对应自检：读 footer_read.txt（逐页看页脚拼图读出的书页），断言「书页 ＝ PDF 页 − 5」。

用法：python -X utf8 -I footer_check.py
- 清、残页：读数必须等于 PDF 页 − 5。
- 裁页（页码整行被扫描裁去）：前后最近的可读页都要合 −5，且与正文接续（覆盖表逐页已录）——此处只断言前后可读页。
- 另断言 p006–p269 共 264 行、不缺不重，与 p270 数字图书馆信息页「页数=264」相合。
"""
import pathlib

rows = {}
for ln in (pathlib.Path(__file__).parent / 'footer_read.txt').read_text(encoding='utf-8').splitlines():
    if not ln or ln.startswith('#'):
        continue
    p, v, st = ln.split('\t')
    p = int(p[1:])
    assert p not in rows, f'p{p:03d} 重复'
    rows[p] = (v, st)
assert sorted(rows) == list(range(6, 270)), '应为 p006–p269'
cnt = {'清': 0, '残': 0, '裁': 0}
for p, (v, st) in rows.items():
    cnt[st] += 1
    if st == '裁':
        lo = max(q for q in rows if q < p and rows[q][1] != '裁')
        hi = min(q for q in rows if q > p and rows[q][1] != '裁')
        assert int(rows[lo][0]) == lo - 5 and int(rows[hi][0]) == hi - 5, p
    else:
        assert int(v) == p - 5, f'p{p:03d} 读 {v}，应 {p - 5}'
cut = [f'p{p:03d}' for p, (_, st) in rows.items() if st == '裁']
print(f'B093 页脚：264 页（p006–p269＝书页 1–264）全合「书页＝PDF−5」；清 {cnt["清"]}、残 {cnt["残"]}、裁 {cnt["裁"]}（{"、".join(cut)}，按前后页夹定）')
