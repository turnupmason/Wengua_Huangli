"""B095 PDF p253–p294 自检：卦象取名用字（p253）与附录字库开头（p275）。

用法：python -X utf8 -I check_p253_p294.py [仓库根]
断言：卦序 53–64 连续、节号＝卦序＋1、六爻＝下卦＋上卦且与通行卦象一致；每卦至少 1 字；
每条有字、笔画正整数、五行只取金木水火土、页码在段内；字库按页递增、按画数组不减、各页都有字；
卦中用字与字库同字时笔画、五行、男女标注一致（禹 重出另列）。
另打印本段与同书其他分段（p169、p211）同字不一致处，供知识稿疑点引用（不断言）。
本段无完整姓名例题，没有五格可回验。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
WX = ('金', '木', '水', '火', '土')

g = json.loads((DATA / 'B095-六十四卦起名用字-p253.json').read_text(encoding='utf-8'))
z = json.loads((DATA / 'B095-zidian-p275.json').read_text(encoding='utf-8'))
for d in (g, z):
    for k in ('source', 'pages', 'stroke_basis', 'note'):
        assert d.get(k), k

# 通行本卦序 53–64 六爻（自下而上，1＝阳），独立写出
STD = {53: '001011', 54: '110100', 55: '101100', 56: '001101', 57: '011011', 58: '110110',
       59: '010011', 60: '110010', 61: '110011', 62: '001100', 63: '101010', 64: '010101'}
assert [x['king_wen'] for x in g['gua']] == list(range(53, 65))
for x in g['gua']:
    assert x['section'] == x['king_wen'] + 1 and x['lines_bottom_up'] == STD[x['king_wen']], x['name']
    assert 253 <= x['pdf_page'] <= 274 and x['book_page'] == x['pdf_page'] - 10
secs = {x['section'] for x in g['gua']}
assert secs == {c['section'] for c in g['chars']}, '有卦没有用字'
gseen = {}
for c in g['chars']:
    assert len(c['char']) == 1 and isinstance(c['strokes'], int) and c['strokes'] > 0, c
    assert c['wuxing'] in WX and c['gender'] in ('', '男', '女'), c
    assert 253 <= c['pdf_page'] <= 274, c
    assert gseen.setdefault(c['char'], (c['strokes'], c['wuxing'])) == (c['strokes'], c['wuxing']), c

# 字库
E = z['entries']
assert z['count'] == len(E) and len(E) > 400
assert len(z['fanli']['字形五行歌']) > 20
pages = [e['页码'] for e in E]
assert pages == sorted(pages) and set(pages) == set(range(276, 295)), '页码缺漏或乱序'
groups = [e['笔画'] for e in E]
assert groups == sorted(groups) and groups[0] == 2 and groups[-1] == 10
for e in E:
    assert len(e['字']) == 1 and isinstance(e['笔画'], int) and e['笔画'] > 0, e
    assert e['五行'] in WX and e['性别'] in ('', '男', '女') and e['要点'], e
    assert e['书页'] == e['页码'] - 10
zmap = {}
for e in E:
    zmap.setdefault(e['字'], []).append(e)
dups = {k: v for k, v in zmap.items() if len(v) > 1}
assert set(dups) == {'禹'}, dups  # 禹 p291 木、p294 土，书中重出

# 卦中用字 × 字库：同字一致
both = 0
for c in g['chars']:
    for e in zmap.get(c['char'], []):
        both += 1
        assert (c['strokes'], c['wuxing']) == (e['笔画'], e['五行']), (c['char'], c['strokes'], c['wuxing'], e['笔画'], e['五行'])
        assert c['gender'] == e['性别'], (c['char'], c['gender'], e['性别'])

# 与同书其他分段比较（只打印）
others = {}
for f, ck, sk, wk in (('B095-guazi-p169.json', '字', '笔画', '五行'), ('B095-六十四卦起名用字-p211.json', 'char', 'strokes', 'wuxing')):
    p = DATA / f
    if p.exists():
        d = json.loads(p.read_text(encoding='utf-8'))
        for r in d.get('entries') or d.get('chars'):
            others.setdefault(r[ck], set()).add((r[sk], r[wk], f.split('-')[-1].replace('.json', '')))
mine = {c['char']: (c['strokes'], c['wuxing']) for c in g['chars']}
mine.update({e['字']: (e['笔画'], e['五行']) for e in E})
diff = [(k, mine[k], sorted(v, key=str)) for k, v in others.items() if k in mine and any((s, w) != mine[k] for s, w, _ in v)]
print(f"卦象取名：{len(g['gua'])} 卦、{len(g['chars'])} 条用字；字库：{len(E)} 条（{len(zmap)} 字），卦字与字库重合 {both} 处一致")
print('与同书其他分段同字不一致：' + ('；'.join(f"{k} 本段{m} 他段{v}" for k, m, v in diff) or '无'))
print('自检通过')
