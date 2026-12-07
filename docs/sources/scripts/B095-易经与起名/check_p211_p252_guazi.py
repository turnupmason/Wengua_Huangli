"""B095 PDF p211–p252 六十四卦起名用字自检。

用法：python -X utf8 -I check_p211_p252_guazi.py [仓库根]
断言：卦序 30–52 连续、节号＝卦序＋1、六爻＝下卦＋上卦且与通行卦象一致；每卦至少 1 字；
每条有字、笔画（正整数）、五行（金木水火土）、页码在段内；同字重出时笔画、五行前后一致。
本段无完整姓名例题，没有五格可回验。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
d = json.loads((ROOT / 'docs/sources/data/B095-六十四卦起名用字-p211.json').read_text(encoding='utf-8'))
for k in ('source', 'pages', 'stroke_basis', 'note'):
    assert d.get(k), k

# 通行本卦序 30–52 的六爻（自下而上，1＝阳），独立写出，用来核对上下卦录入
STD = {30: '101101', 31: '001110', 32: '011100', 33: '001111', 34: '111100', 35: '000101', 36: '101000',
       37: '101011', 38: '110101', 39: '001010', 40: '010100', 41: '110001', 42: '100011', 43: '111110',
       44: '011111', 45: '000110', 46: '011000', 47: '010110', 48: '011010', 49: '101110', 50: '011101',
       51: '100100', 52: '001001'}
gua = d['gua']
assert [g['king_wen'] for g in gua] == list(range(30, 53))
for g in gua:
    assert g['section'] == g['king_wen'] + 1, g['name']
    assert g['lines_bottom_up'] == STD[g['king_wen']], g['name']
    assert 211 <= g['pdf_page'] <= 252 and g['book_page'] == g['pdf_page'] - 10

secs = {g['section'] for g in gua}
seen = {}
for c in d['chars']:
    assert c['char'] and len(c['char']) == 1, c
    assert isinstance(c['strokes'], int) and c['strokes'] > 0, c
    assert c['wuxing'] in ('金', '木', '水', '火', '土'), c
    assert c['gender'] in ('', '男', '女'), c
    assert c['section'] in secs and 211 <= c['pdf_page'] <= 252, c
    prev = seen.setdefault(c['char'], (c['strokes'], c['wuxing']))
    assert prev == (c['strokes'], c['wuxing']), (c['char'], prev, c['strokes'], c['wuxing'])
assert secs == {c['section'] for c in d['chars']}, '有卦没有用字'
print(f"B095 p211–p252：{len(gua)} 卦、{len(d['chars'])} 条用字（{len(seen)} 个不同字）自检通过")
