import os
import sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data_shensha import *
from data_zhifu import ZF, GENERAL_164
from data_tables import *
R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '..')) + '/'
SRC = '〔清〕王维德《永宁通书》团结出版社李非白话注评本（docx 扫描图；台账 B012），书页 '
REV = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
IMG = lambda p: 'd%03d' % (p // 2 + 13)

def dump(name, obj):
    s = json.dumps(obj, ensure_ascii=False, indent=1)
    open(R + 'docs/sources/data/' + name, 'w', encoding='utf-8').write(s + '\n')

def sh_table(title, rows):
    pages = sorted({r[0] for r in rows})
    out = []
    for p, name, yj, pyj, an, pname in rows:
        row = {'name': name, 'cells': [yj, str(p)]}
        if an: row['an'] = {'宜忌': '按：' + an}
        pr = {}
        if pyj: pr['宜忌'] = pyj
        if pr: row['printed'] = pr
        out.append(row)
    return {'title': title, 'pages': pages, 'images': sorted({IMG(p) for p in pages}),
            'axis': '每行一条（原书一行可并列数个神煞名，照原印不拆）；宜忌＝原书括号内文字逐字录（含句末「。」）',
            'columns': ['宜忌', '书页'], 'rows': out}

SH = [('年家吉神注', NJ_JI), ('年家凶神注', NJ_XIONG), ('月家吉神注', YJ_JI),
      ('月家凶神注', YJ_XIONG), ('日家吉神注', RJ_JI), ('日家凶神注', RJ_XIONG)]
dump('B012-dj1a-shensha-zhu.json', {
 '_source': SRC + '131–144', '_review': REV,
 '_note': '地集一卷年家、月家、日家吉神注与凶神注六篇。原书每条格式为「神煞名（所宜所忌）」，此处 name＝神煞名（原书一行并列数名者照原印合为一行，不拆），宜忌＝括号内原文逐字录。各神煞的排法（逐年、逐月、逐日所临）本段不载，原书另见《太岁天干／地支吉凶神所临之方定局》《逐年月家吉凶神临方定局》《日家吉神定局》《日家凶神杂忌定局》（书页 166 起）。原印明显错者 cells 写改正后的值，printed 记原印，an 写依据；名称有疑者 名称原印记在 an。',
 'tables': [sh_table(t, r) for t, r in SH]})

dump('B012-dj1a-zhifu.json', {
 '_source': SRC + '145–165', '_review': REV,
 '_note': '制伏诸家凶神，共三十七篇（简释书页 165 亦云「以上共计三十七条」）。每篇一行：原文＝古文全段逐字录（书页 162–163 为小图，〔〕内为扫描不清处）；所忌＝原文中此煞所忌所主的归纳；制法＝原文所列制化之法的归纳；简释指向＝白话注评所说此煞见于哪张定局表哪一项（定局表在书页 166 以后，不在本段）。',
 'tables': [{'title': '制伏诸家凶神（三十七篇）', 'pages': list(range(145, 166)),
   'images': ['d085', 'd086', 'd087', 'd088', 'd089', 'd090', 'd091', 'd092', 'd093', 'd094', 'd095'],
   'axis': '每篇一行，按书中次序', 'columns': ['书页', '原文', '所忌', '制法', '简释指向'],
   'rows': [dict({'name': t, 'cells': [p, yw, sj, zf, js]}, **({'an': {'原文': '按：' + an}} if an else {}))
            for t, p, yw, sj, zf, js, jx, an in ZF]
            + [{'name': '凡制凶神（总则，接赤口篇后）', 'cells': ['164', GENERAL_164, '—', '酌其轻重，不得煞日生旺；煞属木春令忌用，并忌亥卯未日时；用午字木煞死、申字煞绝，余类推', '—']}]}]})

def mk(rows, group, sep):
    out = []
    for name, cells, pr, an in rows:
        r = {'name': group + '·' + name, 'cells': [s(c) if sep else c for c in cells]}
        if an: r['an'] = an
        if pr: r['printed'] = pr
        out.append(r)
    return out
rows = mk(SX, '升玄雷霆吉曜局', True) + mk(HL, '撼龙帝星吉曜', False) + mk(OTHER[:2], '', False) + mk(OTHER[2:], '', True)
for r in rows: r['name'] = r['name'].lstrip('·')
dump('B012-dj1a-taisui-tiangan-jishen.json', {
 '_source': SRC + '166–167', '_review': REV,
 '_note': '太岁天干吉神所临之方定局。原表题注「横看是岁干，竖推是吉方」：列＝当年太岁天干甲…癸，行＝吉神，格＝该神所临的山方。升玄雷霆吉曜局、岁德方、岁德合、天官星方的格中每字一山，用「、」分隔（如「兑、丁、巳、丑」）；撼龙帝星吉曜的格是双山（如「艮寅」＝艮、寅同宫一位），照原印不拆。「中」＝中宫，「无」＝原印「无」。书页 167 无表头，列次承书页 166。本扫描件书页 167 岁德方、岁德合有前人手写批注，不录入格内，记于 an。规律（整理者核）：升玄雷霆各行甲庚、乙辛、丙壬、丁癸四对列（唯丙乙行甲庚一对除外）逐格相同；格值都是「卦＋所纳天干＋三合二支」（乾甲、坤乙、艮丙、兑丁巳丑、午壬寅戌、卯庚亥未、坎癸申辰、巽辛），据此改正误刻。',
 'tables': [{'title': '太岁天干吉神所临之方定局', 'pages': [166, 167], 'images': ['d096'],
   'axis': '横看是岁干（列），竖推是吉方（行）', 'columns': G, 'rows': rows}]})

rows = []
names = ['贵人（一）', '贵人（二）', '马（右栏）', '马（左栏）', '禄']
for y, ls in P130.items():
    for i, l in enumerate(ls):
        cells = list(l); r = {'name': y + '年·' + names[i], 'cells': cells}
        an, pr = {}, {}
        for j, g in enumerate(G):
            if (y, i, g) in P130_FIX:
                v, p, a = P130_FIX[(y, i, g)]; assert cells[j] == p; cells[j] = v; pr[g] = p; an[g] = a
            if (y, i, g) in P130_AN: an[g] = P130_AN[(y, i, g)]
        if an: r['an'] = an
        if pr: r['printed'] = pr
        rows.append(r)
dump('B012-dj1a-minghuo-p130.json', {
 '_source': SRC + '130', '_review': REV,
 '_note': '天集卷三末「定定子新补命活禄马贵人定局」的最后一页（辛酉、壬戌、癸亥三年）。docx 本每年一格五行十列：行依次为贵人两栏、马（右栏＝申子辰／亥卯未命）、马（左栏）、禄；列为命干甲…癸（自左而右）。行名据石印本 PDF p48–p55 表式与本仓库 B012-minghuo-lumaguiren.tsv 对定（docx 本页无表头）。已与石印本 PDF p54、p55 逐格对过。',
 'tables': [{'title': '命活禄马贵人定局（辛酉、壬戌、癸亥）', 'pages': [130], 'images': ['d078'],
   'axis': '行＝作事之年·栏目，列＝命干', 'columns': G, 'rows': rows}]})
print('json ok')
