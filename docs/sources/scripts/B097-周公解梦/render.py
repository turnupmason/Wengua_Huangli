"""
B097《周公解梦》：由 docs/sources/data/B097-zhougong.json 生成
  docs/dianji/B097-表.md（全书逐条，按门类；典籍频道「全部表格」）
并在终端印出逐门类盘点表（门类、条数、吉凶、起止原句），抄进 docs/sources/books/B097.md。
  python -X utf8 -I docs/sources/scripts/B097-周公解梦/render.py [输出路径]
不给输出路径就写 docs/dianji/B097-表.md；给路径（如草稿区）可先比对再覆盖。
原句后的旁注（NOTE）是典籍频道现行页面上的读者注（第三轮 J-17 起陆续加），2026-12-14 照现行页面收进本脚本，
重跑与现行页面逐字一致；疑误核定的新结论见 docs/sources/data/B097-zhougong-yiwu.json，旁注与改字照 D-0047 第 174 条②。
"""
import json, sys
from collections import Counter
from pathlib import Path

# 现行页面旁注：原句 → 注（不含括号）
NOTE = {
    '天愈铙益寿命吉': '字义不明',
    '笏硫忧凶三不祥': '字义不明',
    '裁衣著孛衣皆吉': '字义不明',
    '众人著紫主情毙': '字义不明',
    '与人与斫大吉庆': '《解梦灵书》作「与人相斫」',
    '死央瓦落妇争斗': '字义不明',
    '毛肩忽持官事至': '字义不明',
    '棳盆脱底主财散': '字义不明',
    '人砍头脑中二吉': '字义不明',
    '禾苗豊熟富贵长': '「豊」即「丰」',
    '手中把榖主福禄': '「榖」即「谷」',
    '得禾榖者主大吉': '「榖」即「谷」',
    '涓麹必主枉屈事': '字义不明',
}

# 字形印错、意思不变的，页面直接用改正后的字，不加注（D-0047 第 174 条②；依据见 docs/sources/data/B097-zhougong-yiwu.json）
FIX = {
    '失去冠帽去退职': '失去冠帽主退职',
    '钟磐有声远人来': '钟磬有声远人来',
    '钟豉大鸣福禄至': '钟鼓大鸣福禄至',
    '见鼓不呜凶必至': '见鼓不鸣凶必至',
    '入仓库中大吉昂': '入仓库中大吉昌',
    '自吹臼中妻妾亡': '自炊臼中妻妾亡',
    '铅与钖者主得财': '铅与锡者主得财',
    '寻丝绢主进入口': '寻丝绢主进人口',
    '缓印改迁生贵子': '绶印改迁生贵子',
    '老君真入皆主吉': '老君真人皆主吉',
    '手措折者主子病': '手指折者主子病',
    '杀猪豖者大吉利': '杀猪豕者大吉利',
    '入狱爱灾主荣贵': '入狱受灾主荣贵',
    '枷销临身疾病至': '枷锁临身疾病至',
    '乔麦面饼官事迁': '荞麦面饼官事迁',
    '众人闱炉和合吉': '众人围炉和合吉',
    '蛇蛟人主得大财': '蛇咬人主得大财',
    '蚤飞不茧主小吉': '蚕飞不茧主小吉',
    '蜓蚰主有小财吉': '蜒蚰主有小财吉',
    '蝇汸人衣必有谗': '蝇污人衣必有谗',
}

MEN_NOTE = {'田园五榖耕种': '田园五榖（谷）耕种'}  # 现行页面门类标题的读者注

root = Path(__file__).resolve().parents[3]
d = json.loads((root / 'sources/data/B097-zhougong.json').read_text(encoding='utf-8'))
es = d['entries']
order = [m['name'] for m in d['men']]
out = ['# 《周公解梦》全书逐条', '',
       f'全书 {len(es)} 条，分 {len(order)} 门，按原书次序排列。每条七个字：前半是梦见的景象，后半是断语。「吉凶」一栏按断语的字面归类：说好事的记「吉」，说坏事的记「凶」，好坏各半或只说有某事的记「平」。', '']
rows = ['| 门类 | 条数 | 吉 | 凶 | 平 | 起句（段号） | 止句（段号） |', '|---|---|---|---|---|---|---|']
for i, m in enumerate(order, 1):
    g = [e for e in es if e['men'] == m]
    c = Counter(e['jx'] for e in g)
    rows.append(f"| {m} | {len(g)} | {c['吉']} | {c['凶']} | {c['平']} | {g[0]['ju']}（¶{g[0]['line']}） | {g[-1]['ju']}（¶{g[-1]['line']}） |")
    out += [f'## {i}. {MEN_NOTE.get(m, m)}（{len(g)} 条）', '', '| 原句 | 吉凶 |', '|---|---|']
    out += [f"| {FIX.get(e['ju'], e['ju'])}{'（' + NOTE[e['ju']] + '）' if e['ju'] in NOTE else ''} | {e['jx']} |" for e in g]
    out.append('')
(Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'dianji/B097-表.md').write_text('\n'.join(out), encoding='utf-8')
c = Counter(e['jx'] for e in es)
print('\n'.join(rows))
print(f"| 合计 | {len(es)} | {c['吉']} | {c['凶']} | {c['平']} | | |")
