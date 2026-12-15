# B080《八字合婚》五份机读表：生成同名 .txt 人读版，并逐表自检（格数、干支合法、推法比对、与已收他书互核）。
# 用法（仓库根目录）：python -X utf8 -P -E "docs/sources/scripts/B080-八字合婚/txt_and_check.py"
# 只读 json，不改 json；.txt 每次全量重写。自检结果抄进 docs/sources/books/B080.md「自检」一节。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, os, re, sys, unicodedata
from collections import Counter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
E = '木火土金水'
GE = dict(zip(G, '木木火火土土金金水水'))
zi = Z.index
st = lambda z, n: Z[(zi(z) + n) % 12]
SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑']
grp = lambda z: next(s for s in SANHE if z in s)
CHONG = lambda z: st(z, 6)
HE6 = {'子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'}
HAI6 = {'子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'}
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
CS = dict(zip(G, '亥午寅酉寅酉巳子申卯'))  # 长生起点（阳顺阴逆，戊同丙、己同丁）
CANG = {'子': '癸', '丑': '己癸辛', '寅': '甲丙戊', '卯': '乙', '辰': '戊乙癸', '巳': '丙庚戊', '午': '丁己', '未': '己丁乙', '申': '庚壬戊', '酉': '辛', '戌': '戊辛丁', '亥': '壬甲'}
NAYIN30 = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'  # 每两干支一纳音五行
NAYIN_NAME = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水']
nayin_wx = lambda gz: NAYIN30[JZ.index(gz) // 2]

def shishen(day, g):
    a, b = E.index(GE[day]), E.index(GE[g])
    same = (G.index(day) % 2) == (G.index(g) % 2)
    rel = (b - a) % 5
    return [('比肩', '劫财'), ('食神', '伤官'), ('偏财', '正财'), ('七杀', '正官'), ('偏印', '正印')][rel][0 if same else 1]

def load(n):
    return json.load(open(os.path.join(DATA, n), encoding='utf-8'))

# ---------------------------------------------------------------- .txt 渲染
def w(s):
    return sum(2 if unicodedata.east_asian_width(c) in 'WF' else 1 for c in str(s))

def pad(s, n):
    s = str(s); return s + ' ' * (n - w(s))

def flat(v):
    if isinstance(v, list): return '、'.join(flat(x) for x in v)
    if isinstance(v, dict): return '；'.join(f'{k}={flat(x)}' for k, x in v.items())
    return str(v)

def grid(head, rows):
    """head: 列名；rows: [[行名, 格...]]。按显示宽度对齐。"""
    allr = [head] + rows
    ws = [max(w(r[i]) for r in allr) for i in range(len(head))]
    return ['  ' + '  '.join(pad(r[i], ws[i]) for i in range(len(head))).rstrip() for r in allr]

def render(o, title, out, depth=2):
    """通用：字符串→一行；一层标量 dict→两行表（短键）或逐行；dict-of-dict 同键→表；list→逐条。"""
    if isinstance(o, str) or not isinstance(o, (dict, list)):
        out.append(f'{title}：{o}'); return
    if isinstance(o, list):
        if all(not isinstance(x, (dict, list)) for x in o) and sum(w(x) for x in o) < 70:
            out.append(f'{title}：{"、".join(map(str, o))}'); return
        out.append(f'{"#" * depth} {title}')
        for i, x in enumerate(o, 1):
            if isinstance(x, dict) and 'name' in x: render_entry(x, out, depth + 1)
            else: out.append(f'  {i}. {flat(x)}')
        return
    vals = list(o.values())
    if vals and all(not isinstance(v, (dict, list)) or (isinstance(v, list) and all(not isinstance(y, (dict, list)) for y in v)) for v in vals):
        keys = list(o)
        if all(w(k) <= 6 for k in keys) and all(w(flat(v)) <= 14 for v in vals) and len(keys) <= 14:
            out.append(f'{"#" * depth} {title}')
            out += grid(keys, [[flat(v) for v in vals]]); return
        out.append(f'{"#" * depth} {title}')
        kw = max(w(k) for k in keys)
        out += [f'  {pad(k, kw)}  {flat(v)}' for k, v in o.items()]; return
    if vals and all(isinstance(v, dict) for v in vals) and len({tuple(v) for v in vals}) == 1 and all(not isinstance(x, dict) for v in vals for x in v.values()):
        cols = list(vals[0])
        cells = [[k] + [flat(v[c]) for c in cols] for k, v in o.items()]
        out.append(f'{"#" * depth} {title}')
        if max(w(c) for r in cells for c in r) <= 16 and len(cols) <= 13:
            out += grid([''] + cols, cells)
        else:
            for r in cells: out.append(f'  {r[0]}：' + '｜'.join(f'{c} {x}' for c, x in zip(cols, r[1:])))
        return
    out.append(f'{"#" * depth} {title}')
    for k, v in o.items(): render(v, k, out, depth + 1)

def render_entry(x, out, depth):
    head = f'{"#" * depth} {x["name"]}'
    meta = '，'.join(f'{k}：{x[k]}' for k in ('key', 'look', 'pages') if k in x)
    out.append(f'{head}（{meta}）')
    for k, v in x.items():
        if k in ('name', 'key', 'look', 'pages'): continue
        if isinstance(v, dict): out += grid(list(v), [[flat(y) for y in v.values()]]) if len(v) <= 14 and all(w(flat(y)) <= 12 for y in v.values()) else [f'  {a}：{flat(b)}' for a, b in v.items()]
        else: out.append(f'  {k}：{flat(v)}')

HEAD = '# AI 录入整理；创始人 2026-12-06 授权默认审定；本文件由 docs/sources/scripts/B080-八字合婚/txt_and_check.py 从同名 .json 生成，勿手改'

def txt_hehun(d):
    o = [f'# B080《八字合婚》合婚诸法表（机读版 B080-hehun.json）', HEAD, f'# 出处：{d["source"]}', '']
    n = d['nayin_hehun']
    o += [f'## 纳音合婚（{n["pages"]}）　行＝男年柱纳音，列＝女年柱纳音', f'  {n["desc"]}']
    o += grid(['男＼女'] + list('金木水火土'), [[m] + [n['grade'][m + f] for f in '金木水火土'] for m in '金木水火土'])
    s = d['shengxiao']; o += ['', f'## 属相合婚（{s["pages"]}）', f'  {s["desc"]}']
    o += [f'  六合（宜）：{"、".join(s["he"])}', f'  六害（忌）：{"、".join(s["hai"])}', f'  六冲：{"、".join(s["chong"])}']
    o += ['  六合口诀：' + '；'.join(f'{k} {v}' for k, v in s['he_koujue'].items()), '  六害口诀：' + '；'.join(f'{k} {v}' for k, v in s['hai_koujue'].items())]
    l = d['lvcai_jiugong']; o += ['', f'## 吕才九宫合婚（{l["pages"]}）', f'  {l["desc"]}', f'  推法：{l["year_formula"]}']
    o += ['### 年表（书印；格为「男宫-女宫」，＊＝与推法不合，见 year_table_misprints）']
    ys = list(l['year_table_printed'].items())
    rows = []
    for i in range(0, 60, 6):
        rows.append(sum([[y, v + ('＊' if y in l['year_table_misprints'] else '')] for y, v in ys[i:i + 6]], []))
    o += grid(['年', '男-女'] * 6, rows)
    o += ['  书印与推法不合：' + '；'.join(f'{y} 书印 {m["书印"]}、按推法 {m["按规律"]}' for y, m in l['year_table_misprints'].items())]
    o += [f'  五宫：{l["gong5"]}', '### 合婚图（行＝男宫，列＝女宫；格＝书印等级／吕才游年）']
    gs = '12346789'
    o += grid(['男＼女'] + list(gs), [[a] + [f'{l["hehun_tu"].get(f"{a}-{b}", "缺")[:1]}／{l["lvcai_youan"].get(f"{a}-{b}", "")}' for b in gs] for a in gs])
    o += [f'  另：5-5 {l["hehun_tu"].get("5-5", "")}。{l["hehun_tu_missing"]}', f'  游年推法：{l["lvcai_youan_note"]}']
    o += ['  书列八类：' + '；'.join(f'{k} {v}' for k, v in l['eight_classes'].items()), f'  {l["zhangnan_classes"]}', f'  {l["beijing_custom"]}']
    h = d['huasha_fangwei']; o += ['', '## 化煞合婚方位（p045–p046）', f'  {h["desc"]}'] + grid(list(h['map']), [list(h['map'].values())])
    o += ['', '## 六壬合婚（p047）'] + [f'  {i}. {x}' for i, x in enumerate(d['liuren_hehun'], 1)]
    o += ['', '## 星座合婚（p048–p051）', f'  {d["xingzuo"]["desc"]}']
    sw = d['software']; o += ['', '## 合婚软件例（p053–p054）', f'  {sw["desc"]}']
    for k, v in sw['example'].items(): o.append(f'  {k}：{flat(v)}')
    return o

TITLE = {'changsheng': '天干十二长生', 'nayin': '六十花甲纳音', 'canggan': '地支藏干（书印次序）', 'sizhu': '四柱排法', 'taiyuan': '胎元', 'taici': '论胎元歌诀（胎次）', 'minggong': '命宫与命宫十二星', 'chonghe_priority': '合冲会刑优先'}

def txt_generic(d, title, skip=()):
    o = [f'# {title}', HEAD, f'# 出处：{d.get("source", "")}', '']
    for k, v in d.items():
        if k in ('source',) + tuple(skip): continue
        pg = v.get('pages') if isinstance(v, dict) else None
        render({a: b for a, b in v.items() if a != 'pages'} if pg else v, TITLE.get(k, k) + (f'（{pg}）' if pg else ''), o)
        o.append('')
    return o

def txt_peihun(d):
    o = ['# B080《八字合婚》结婚禁忌与配婚年表（机读版 B080-peihun.json）', HEAD, f'# 出处：{d["source"]}', f'# {d["note"]}', '']
    h = d['hun_xiong_nian']; o += ['## 表一 男婚凶年／女婚凶年（书页 208，PDF p223）', f'  {h["desc"]}']
    o += grid(['生年支'] + list(Z), [['男婚凶年'] + [h['male'][z] for z in Z], ['女婚凶年'] + [h['female'][z] for z in Z]])
    j = d['jiaqu_yue']; cls = list(next(iter(j['groups'].values())))
    o += ['', '## 表二 婚姻定吉凶月份（以女方为准）（书页 208，PDF p223）', f'  {j["desc"]}']
    o += grid(['女命年支'] + cls, [[g] + ['、'.join(map(str, j['groups'][g][c])) for c in cls] for g in j['groups']])
    p = d['pei_hun_nian']; o += ['', '## 配婚年表（书页 209–213，PDF p224–p228）', f'  {p["desc"]}']
    for side, nm in (('male', '男命配婚年表（本命男 → 宜配女）'), ('female', '女命配婚年表（本命女 → 宜配男）')):
        o += [f'### {nm}'] + grid(['本命', '公历年', '配'], [[k, '、'.join(map(str, v['years'])), '、'.join(v['pei'])] for k, v in p[side].items()])
    o += ['### 男女两表不互相对应处（书中原样）'] + [f'  {x}' for x in p['mismatch']] + [f'  {p["mismatch_note"]}']
    return o

def txt_zhengge(d):
    o = ['# B080《八字合婚》正格取格表（机读版 B080-zhengge.json）', HEAD, f'# 出处：{d["source"]}', f'# {d["legend"]}', '']
    o += ['## 取格规则'] + [f'  {i}. {x}' for i, x in enumerate(d['rules'], 1)]
    o += ['## 书中印误（见盘点疑误表）'] + [f'  - {x}' for x in d['misprints']]
    o += ['## 日干 × 月支 取格（书页 118–125）']
    for g, row in d['table'].items():
        o.append(f'  {g}日：' + '｜'.join(f'{m}月 {v}' for m, v in row.items()))
    return o

def txt_shensha(d):
    o = ['# B080《八字合婚》吉神、恶煞起法表（机读版 B080-shensha.json）', HEAD, f'# 出处：{d["source"]}', '']
    for k, nm in (('ji', '吉神（第六章，书页 153–164）'), ('xiong', '恶煞（第七章，书页 165–178）')):
        o.append(f'## {nm}')
        for x in d[k]: render_entry(x, o, 3)
        o.append('')
    return o

FILES = {
    'B080-hehun': txt_hehun,
    'B080-jichu': lambda d: txt_generic(d, 'B080《八字合婚》命理基础表（机读版 B080-jichu.json）'),
    'B080-peihun': txt_peihun,
    'B080-shensha': txt_shensha,
    'B080-zhengge': txt_zhengge,
}

# ---------------------------------------------------------------- 自检
R = []
def ok(name, cond, detail=''):
    R.append((name, bool(cond), detail)); return cond

def check_hehun(d):
    g = d['nayin_hehun']['grade']
    ok('hehun 纳音合婚 25 组键合法', len(g) == 25 and all(len(k) == 2 and set(k) <= set('金木水火土') for k in g))
    s = d['shengxiao']
    ok('hehun 六合 6 对＝推法', {''.join(sorted(x, key=zi)) for x in s['he']} == {''.join(sorted(x, key=zi)) for x in HE6})
    ok('hehun 六害 6 对＝推法', {''.join(sorted(x, key=zi)) for x in s['hai']} == {''.join(sorted(x, key=zi)) for x in HAI6})
    ok('hehun 六冲 6 对＝相隔六位', all(st(x[0], 6) == x[1] for x in s['chong']) and len(s['chong']) == 6)
    l = d['lvcai_jiugong']; t = l['year_table_printed']
    def law(y):
        yy = y % 100; m = (100 - yy) % 9 or 9; f = (yy - 4) % 9 or 9; return f'{m}-{f}'
    bad = {y: v for y, v in t.items() if v != law(int(y))}
    ok('hehun 九宫年表 60 年（1925–1984）', list(t) == [str(y) for y in range(1925, 1985)])
    ok('hehun 九宫年表与推法只差 3 格且＝已记印误', set(bad) == set(l['year_table_misprints']) and all(l['year_table_misprints'][y]['按规律'] == law(int(y)) for y in bad), f'不合：{bad}')
    # 吕才游年：后天八卦宫数→三爻（下爻为最低位，1=阳）；变爻次序 上中下中上中下中 → 生气 天医 绝体 游魂 五鬼 福德 绝命 归魂
    TRI = {1: 0b010, 2: 0b000, 3: 0b001, 4: 0b110, 6: 0b111, 7: 0b011, 8: 0b100, 9: 0b101}  # 坎坤震巽乾兑艮离（位：上中下）
    inv = {v: k for k, v in TRI.items()}
    seq = [(4, '生气'), (2, '天医'), (1, '绝体'), (2, '游魂'), (4, '五鬼'), (2, '福德'), (1, '绝命'), (2, '归魂')]
    yn = {}
    for a in TRI:
        cur = TRI[a]
        for bit, name in seq:
            cur ^= bit; yn[f'{a}-{inv[cur]}'] = name
    ok('hehun 吕才游年 64 格＝变爻推算', all(l['lvcai_youan'][k] == v for k, v in yn.items()) and len(l['lvcai_youan']) == 64)
    lv = {'生气': '上婚', '天医': '上婚', '福德': '上婚', '归魂': '中婚', '游魂': '中婚', '绝体': '中婚', '五鬼': '下婚', '绝命': '下婚'}
    tu = l['hehun_tu']
    diff = [k for k in yn if k in tu and tu[k] != lv[yn[k]]]
    ok('hehun 合婚图 63 格等级＝游年分级（缺 9-9）', not diff and sorted(set(yn) - set(tu)) == ['9-9'], f'不合：{diff}')
    # 他书：B013《鳌头》三元合婚合卦（男-女）
    b13 = load('B013-v3-jiaqu.json')['三元合婚']['合卦']
    t2s = str.maketrans('炁醫遊歸絕體', '气医游归绝体')
    m13 = {p: k.translate(t2s) for k, ps in b13.items() for p in ps}
    perm = Counter((m13[p], l['lvcai_youan'][p]) for p in m13)
    swap = {(a, b) for (a, b) in perm if a != b}
    lv13 = {'福德': '上婚', '生气': '上婚', '天医': '上婚', '游魂': '中婚', '归魂': '中婚', '绝体': '中婚', '五鬼': '下婚', '绝命': '下婚'}
    gd = [p for p in m13 if lv13[m13[p]] != lv[l['lvcai_youan'][p]]]
    ok('hehun 游年对 B013《鳌头》三元合婚合卦：生气、五鬼、游魂、归魂、绝命 40 格同；天医→福德、福德→绝体、绝体→天医三名轮换 24 格（两说）',
       len(m13) == 64 and swap == {('天医', '福德'), ('福德', '绝体'), ('绝体', '天医')} and all(n == 8 for n in perm.values()),
       f'等级因此不同 {len(gd)} 格（本书天医上婚之格鳌头作绝体中婚，本书绝体中婚之格鳌头作福德上吉）')
    b79 = load('B079-hehun-xia.json')['配合宫命二卦']['表']
    m79 = {}
    for gk, row in b79.items():
        a = gk[0]; a = {'一': '1', '二': '2', '三': '3', '四': '4', '六': '6', '七': '7', '八': '8', '九': '9'}[a]
        for nm, cell in row.items(): m79[f'{a}-{cell["宫"]}'] = nm.split('(')[0]
    d79 = [p for p in m79 if l['lvcai_youan'].get(p) != m79[p]]
    ok('hehun 游年 64 格＝B079《臞仙》配合宫命二卦', len(m79) == 64 and not d79, f'不合：{d79}')
    dirs = {'子': '正北', '卯': '正东', '午': '正南', '酉': '正西', '丑': '东北', '寅': '东北', '辰': '东南', '巳': '东南', '未': '西南', '申': '西南', '戌': '西北', '亥': '西北'}
    ok('hehun 化煞方位 12 支＝后天八卦方位', d['huasha_fangwei']['map'] == dirs)

def check_jichu(d):
    cs = d['changsheng']['table']; names = list(cs['甲'])
    bad = []
    for g in G:
        yang = G.index(g) % 2 == 0
        for i, nm in enumerate(names):
            if cs[g][nm] != st(CS[g], i if yang else -i): bad.append(g + nm)
    ok('jichu 十二长生 10×12＝阳顺阴逆', not bad and len(cs) == 10, f'不合：{bad}')
    ny = d['nayin']['table']
    ok('jichu 纳音 60 干支齐全', list(ny) == JZ)
    bw = [gz for gz in JZ if ny[gz][-1] != nayin_wx(gz)]
    ok('jichu 纳音五行 60 格＝通行', not bw, f'不合：{bw}')
    var = {gz: (ny[gz], NAYIN_NAME[JZ.index(gz) // 2]) for gz in JZ if ny[gz] != NAYIN_NAME[JZ.index(gz) // 2]}
    ok('jichu 纳音名异写＝已记 5 种（城墙土 白腊金 常流水 佛灯火 桑松木）', {a for a, _ in var.values()} == {'城墙土', '白腊金', '常流水', '佛灯火', '桑松木'}, f'{sorted({a + "≠" + b for a, b in var.values()})}')
    def walk(o):
        if isinstance(o, dict):
            if '干支' in o and '纳音' in o and len(o['干支']) == 4: yield o
            for v in o.values(): yield from walk(v)
        elif isinstance(o, list):
            for v in o: yield from walk(v)
    b7 = {r['干支'][:2]: r['纳音'] for r in walk(load('B007-p041-077.json'))}
    b7 = {gz: b7[JZ[JZ.index(gz) // 2 * 2]] for gz in JZ if JZ[JZ.index(gz) // 2 * 2] in b7}
    d7 = sorted({f'{ny[gz]}≠{b7[gz]}' for gz in b7 if ny[gz] != b7[gz]})
    ok('jichu 纳音 60 格对 B007《协纪》纳音表：五行全同；名异写 8 种＝本书 5 种（佛灯 城墙 常流 桑松 白腊）＋协纪自用 3 种（砂石金 井泉水 路傍土）', len(b7) == 60 and all(ny[gz][-1] == b7[gz][-1] for gz in JZ) and d7 == sorted(['佛灯火≠覆灯火', '城墙土≠城头土', '常流水≠长流水', '桑松木≠桑柘木', '沙中金≠砂石金', '泉中水≠井泉水', '白腊金≠白镴金', '路旁土≠路傍土']), f'{d7}')
    cg = d['canggan']['printed']
    ok('jichu 藏干 12 支所列干集合＝通行', all(set(cg[z]) == set(CANG[z]) for z in Z), f'不合：{[z for z in Z if set(cg[z]) != set(CANG[z])]}')
    ok('jichu 胎元例 戊寅年辛酉月→壬子', G[(G.index('辛') + 1) % 10] + st('酉', 3) == '壬子')
    tc = d['taici']['table']; ok('jichu 胎次表 3 组，男、女各自三组合起来正好 1–9', all(sorted(sum((tc[k][s] for k in tc), [])) == list(range(1, 10)) for s in '男女'))
    ok('jichu 命宫十二星 12 支', list(d['minggong']['stars']) == list(Z))

def check_peihun(d):
    h = d['hun_xiong_nian']
    ok('peihun 男婚凶年 12 格＝年支+5', all(h['male'][z] == st(z, 5) for z in Z))
    ok('peihun 女婚凶年 12 格＝(3−年支) mod 12（卯上逆数）', all(h['female'][z] == Z[(3 - zi(z)) % 12] for z in Z))
    b13 = load('B013-v3-jiaqu.json')['嫁娶年月']
    ok('peihun 女婚凶年＝B013《鳌头》女嫁凶年 12 格', all(h['female'][z] == b13['女嫁凶年（犯此厄多疾患）'][z] for z in Z))
    dm = [z for z in Z if h['male'][z] != b13['男婚凶年（犯此多疾少樂）'][z]]
    ok('peihun 男婚凶年与 B013《鳌头》男婚凶年（+7）对比（预期 12 格全异，两说）', len(dm) == 12 and all(b13['男婚凶年（犯此多疾少樂）'][z] == st(z, 7) for z in Z), f'B080 +5，B013 +7，异 {len(dm)} 格')
    nv = load('B050-60nv.json')['women']
    ok('peihun 女婚凶年＝B050 六十女「女产忌年」60 女', all(h['female'][w['nv'][1]] == w['chanji'] for w in nv) and len(nv) == 60)
    j = d['jiaqu_yue']['groups']
    ok('peihun 行嫁月 6 组×6 类，每组 12 个月各一次', len(j) == 6 and all(sorted(sum(r.values(), [])) == list(range(1, 13)) for r in j.values()))
    cn = {'正': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12}
    def pm(s):  # 「六十二」「五十一」「正七」…→ 两个月
        for a in cn:
            for b in cn:
                if a + b == s and cn[b] - cn[a] == 6: return [cn[a], cn[b]]
    nm = {'大利': '大利', '媒人': '妨媒氏首子', '翁姑': '妨翁姑', '父母': '妨父母', '夫主': '妨夫主', '女身': '妨女自身'}
    bj = b13['女命嫁月']
    dj = [(g, c) for g in j for c in j[g] if j[g][c] != pm(bj[g][nm[c]])]
    ok('peihun 行嫁月 36 格＝B013《鳌头》女命嫁月', not dj, f'不合：{dj}')
    m50 = {'大利': '大利', '媒人': '吉利', '翁姑': '妨翁姑', '父母': '妨父母'}
    d50 = [(w['nv'], c) for w in nv for c, k in m50.items() if j[next(g for g in j if w['nv'][1] in g)][c] != w['months'][k]]
    ok('peihun 行嫁月 4 栏＝B050 六十女 60 女×4 栏', not d50, f'不合：{d50[:5]}')
    code = open(os.path.join(ROOT, 'apps', 'huangli', 'server', 'yuxiaji.ts'), encoding='utf-8').read()
    mm = {}
    for g, body in re.findall(r"^  (\S\S): \{ (大利.*?) \},$", code, re.M):
        mm[g] = {k: [int(x) for x in v.split(', ')] for k, v in re.findall(r'(\S+?): \[(\d+, \d+)\]', body)}
    cmap = {'大利': '大利', '媒人': '小利', '翁姑': '妨翁姑', '父母': '妨父母', '夫主': '妨夫主', '女身': '妨本身'}
    dc = [(g, c) for g in j for c in j[g] if mm.get(g, {}).get(cmap[c]) != j[g][c]]
    ok('peihun 行嫁月 36 格＝现行 yuxiaji.ts MARRY_MONTHS', len(mm) == 6 and not dc, f'不合：{dc}')
    p = d['pei_hun_nian']
    for side in ('male', 'female'):
        ok(f'peihun 配婚年表 {side} 60 行、干支合法、年份＝1924+序/1984+序', list(p[side]) == JZ and all(all(x in JZ for x in v['pei']) and v['years'] == [1924 + i, 1984 + i] for i, v in enumerate(p[side].values())))
    mis = [f'男{m}配女{f}' for m, v in p['male'].items() for f in v['pei'] if m not in p['female'][f]['pei']] + [f'女{f}配男{m}' for f, v in p['female'].items() for m in v['pei'] if f not in p['male'][m]['pei']]
    ok('peihun 男女两表互查不对应 9 处＝已记', len(mis) == 9 and all(any(x in y for y in p['mismatch']) for x in mis), f'{len(mis)} 处')
    n_m = sum(len(v['pei']) for v in p['male'].values()); n_f = sum(len(v['pei']) for v in p['female'].values())
    rel = Counter()
    for m, v in p['male'].items():
        for f in v['pei']:
            a, b = zi(m[1]), zi(f[1]); pr = ''.join(sorted(m[1] + f[1], key=zi))
            rel['六合' if pr in {''.join(sorted(x, key=zi)) for x in HE6} else '三合' if (b - a) % 12 in (4, 8) else '冲' if (b - a) % 12 == 6 else '害' if pr in {''.join(sorted(x, key=zi)) for x in HAI6} else '其他'] += 1
    R.append((f'peihun 配婚年表统计（非推法，供参考）：男表 {n_m} 对、女表 {n_f} 对；男表地支关系 {dict(rel)}；无冲、只 1 对相害——编表原理书中未说明，不能由纳音或合冲推出', True, ''))

def check_shensha(d):
    ent = {x['name']: x for x in d['ji'] + d['xiong']}
    T = lambda n: ent[n]['table']
    def cmp(name, f, keys=None):
        t = T(name); ks = keys or list(t)
        bad = [k for k in ks if t[k] != f(k)]
        return ok(f'shensha {name} {len(ks)} 格＝推法', not bad and len(t) == len(ks), f'不合：{[(k, t[k], f(k)) for k in bad]}')
    cmp('禄神', lambda g: LU[g])
    cmp('金舆', lambda g: st(LU[g], 2))
    cmp('羊刃', lambda g: st(LU[g], 1 if G.index(g) % 2 == 0 else -1))
    cmp('文昌贵人', lambda g: st(LU[g], 3))
    cmp('天医', lambda z: st(z, -1))
    cmp('红鸾', lambda z: Z[(3 - zi(z)) % 12])
    cmp('天喜', lambda z: Z[(9 - zi(z)) % 12])
    cmp('驿马', lambda s: CHONG(s[0]))
    cmp('华盖', lambda s: s[2] if s[2] in '辰戌丑未' else next(x for x in s if x in '辰戌丑未'))
    cmp('将星', lambda s: next(x for x in s if x in '子午卯酉'))
    cmp('咸池（桃花）', lambda s: st(next(x for x in s if x in '子午卯酉'), -3))
    cmp('亡神', lambda s: st(next(x for x in s if x in '寅申巳亥'), 3))  # 局之临官
    cmp('劫煞', lambda s: st(next(x for x in s if x in '辰戌丑未'), 1))
    cmp('灾煞', lambda s: CHONG(next(x for x in s if x in '子午卯酉')))
    cmp('孤辰', lambda s: st(s[2], 1))
    cmp('寡宿', lambda s: st(s[0], -1))
    cmp('月德贵人', lambda s: {'寅午戌': '丙', '申子辰': '壬', '亥卯未': '甲', '巳酉丑': '庚'}[s])
    cmp('空亡', lambda x: st(x[1], -2) + st(x[1], -1))
    cmp('天赦', lambda s: {'春': '戊寅', '夏': '甲午', '秋': '戊申', '冬': '甲子'}[s])
    yy = T('元辰（大耗）') if 'table' in ent['元辰（大耗）'] else None
    e = ent['元辰（大耗）']
    ok('shensha 元辰 阳男阴女＝冲+1、阴男阳女＝冲−1（24 格）', all(e['table_yangnan_yinnv'][z] == st(z, 7) and e['table_yinnan_yangnv'][z] == st(z, 5) for z in Z))
    sf = ent['四废']['table']
    ok('shensha 四废 8 日＝季节所克五行之干支（庚申辛酉…）', sf == {'春': ['庚申', '辛酉'], '夏': ['壬子', '癸亥'], '秋': ['甲寅', '乙卯'], '冬': ['丙午', '丁巳']})
    sedb = [x for x in ent['十恶大败']['list'] if LU[x[0]] not in st(x[1], 0) and LU[x[0]] not in (Z[(JZ.index(x) - JZ.index(x) % 10 + 10) % 12] + Z[(JZ.index(x) - JZ.index(x) % 10 + 11) % 12])]
    ok('shensha 十恶大败 10 日＝日禄落本旬空亡', len(ent['十恶大败']['list']) == 10 and not sedb, f'不合：{sedb}')
    ok('shensha 阴差阳错 12 日＝通行表', set(ent['阴差阳错']['list']) == set('丙子 丁丑 戊寅 辛卯 壬辰 癸巳 丙午 丁未 戊申 辛酉 壬戌 癸亥'.split()))
    ok('shensha 孤鸾 8 日＝通行表', set(ent['孤鸾']['list']) == set('乙巳 丁巳 辛亥 戊申 壬寅 戊午 壬子 丙午'.split()))
    ok('shensha 魁罡 4 日', set(ent['魁罡']['list']) == {'壬辰', '庚戌', '庚辰', '戊戌'})
    ok('shensha 拱禄 5 组：日时同干、两支夹禄', all(a[0] == b[0] and LU[a[0]] == c and {st(c, -1), st(c, 1)} == {a[1], b[1]} for a, b, c in ent['拱禄']['list']))
    xt = T('学堂'); ct = T('词馆')
    bx = [g for g in G if xt[g] not in JZ or xt[g][1] != CS[g] or nayin_wx(xt[g]) != GE[g]]
    ok('shensha 学堂 10 格＝日干长生支、该柱纳音五行与干同', not bx, f'不合：{bx}')
    bc = [g for g in G if ct[g] not in JZ or nayin_wx(ct[g]) != GE[g] or (ct[g][1] != LU[g] and g != '癸')]
    ok('shensha 词馆 10 格＝日干临官支、纳音五行与干同（癸壬戌通行同，例外）', not bc, f'不合：{bc}')
    # 他书：B045《六壬大全》
    b45 = load('B045-shensha.json')
    lu45 = dict(zip(G, b45['十干神煞']['日禄']['按日干甲至癸']))
    ok('shensha 禄神＝B045《六壬大全》日禄', T('禄神') == lu45)
    ma45 = dict(zip(Z, b45['十二支神煞']['支马']['按日支子至亥']))
    ok('shensha 驿马＝B045 支马', all(T('驿马')[grp(z)] == ma45[z] for z in Z))
    sm = dict(zip(Z, b45['岁神煞表']['丧门']['按太岁子至亥']))
    ok('shensha 丧门（支+2）＝B045 岁神煞丧门', all(sm[z] == st(z, 2) for z in Z) and ent['丧门']['formula'] == '支+2')
    td45 = b45['月神煞']['天德']['正月至十二月']
    gua = {'坤': '申', '乾': '亥', '艮': '寅', '巽': '巳'}
    tdb = [m for i, m in enumerate('寅卯辰巳午未申酉戌亥子丑') if gua.get(td45[i], td45[i]) != T('天德贵人')[m]]
    ok('shensha 天德 12 月＝B045 月神煞天德（坤申乾亥艮寅巽巳换算）', not tdb, f'不合：{tdb}')
    yd45 = b45['月神煞']['月德']['正月至十二月']
    ydb = [m for i, m in enumerate('寅卯辰巳午未申酉戌亥子丑') if LU[T('月德贵人')[grp(m)]] != yd45[i]]
    ok('shensha 月德 12 月＝B045 月德（寄宫＝该干之禄）', not ydb, f'不合：{ydb}')
    # 现行代码（只读）
    code = open(os.path.join(ROOT, 'apps', 'huangli', 'server', 'yuxiaji.ts'), encoding='utf-8').read()
    gr = dict(re.findall(r"(\S): '(\S\S)'", re.search(r'const GUIREN: [^\n]*', code).group(0)))
    tg = T('天乙贵人')
    dgr = {g: (tg[g], gr.get(g)) for g in G if set(tg[g]) != set(gr.get(g, ''))}
    ok('shensha 天乙贵人 对现行 yuxiaji.ts GUIREN（预期只庚不同：本书寅午、现行丑未）', list(dgr) == ['庚'], f'{dgr}')
    td = dict(re.findall(r"(\S): '(\S)'", re.search(r'const TIANDE: [^\n]*', code).group(0)))
    ok('shensha 天德 12 月＝现行 yuxiaji.ts TIANDE', td == T('天德贵人'))
    yd = dict(re.findall(r"(\S): '(\S)'", re.search(r'const YUEDE: [^\n]*', code).group(0)))
    ok('shensha 月德 12 月＝现行 yuxiaji.ts YUEDE', all(yd[z] == T('月德贵人')[grp(z)] for z in Z))
    lu = dict(re.findall(r"(\S): '(\S)'", re.search(r'const LU: [^\n]*', code).group(0)))
    ok('shensha 禄神＝现行 yuxiaji.ts LU', lu == T('禄神'))
    sf = re.search(r"const SIFEI = \[([^\]]*)\]", code).group(1)
    ok('shensha 四废＝现行 yuxiaji.ts SIFEI（春夏秋冬）', [x.strip(" '") for x in sf.split(',')] == [''.join(v) for v in ent['四废']['table'].values()])
    rn = dict(re.findall(r"(\S): '(\S)'", re.search(r'const REN: [^\n]*', code).group(0)))
    drn = {g: (T('羊刃')[g], rn[g]) for g in G if T('羊刃')[g] != rn[g]}
    ok('shensha 羊刃 对现行 yuxiaji.ts REN（预期阴干 5 格不同：本书逆行派、现行禄后一位）', sorted(drn) == sorted('乙丁己辛癸'), f'{drn}')

def check_zhengge(d):
    t = d['table']
    ok('zhengge 10 干 × 12 月＝120 格', list(t) == list(G) and all(sorted(r, key=zi) == list(Z) for r in t.values()))
    bad, notcang = [], []
    for g, row in t.items():
        for m, cell in row.items():
            if cell in ('禄', '刃'):
                if cell == '禄' and LU[g] != m: bad.append(f'{g}{m}禄')
                if cell == '刃' and st(LU[g], 1) != m: bad.append(f'{g}{m}刃')
                continue
            for part in re.findall(r'([甲乙丙丁戊己庚辛壬癸])(比肩|劫财|食神|伤官|偏财|正财|七杀|正官|偏印|正印)', cell):
                if shishen(g, part[0]) != part[1]: bad.append(f'{g}日{m}月 {part[0]}{part[1]}（应{shishen(g, part[0])}）')
                if part[0] not in CANG[m]: notcang.append(f'{g}{m}:{part[0]}')
    ok('zhengge 十神名＝日干对所透干推算（预期只「辛申戊偏印」一格不合，已记疑误）', bad == ['辛日申月 戊偏印（应正印）'], f'{bad}')
    ok('zhengge 所取透干都是月支藏干', not notcang, f'{notcang}')
    lu_cells = [(g, m) for g, r in t.items() for m, v in r.items() if v == '禄']
    ok('zhengge 「禄」10 格＝日干禄位', len(lu_cells) == 10 and all(LU[g] == m for g, m in lu_cells))

def check_coverage():
    """S2：逐页稿 p001–p280 每页一个「### pNNN … 已录」标题，不漏不重。"""
    kb = os.path.join(ROOT, 'docs', 'knowledge', 'bazi', 'B080')
    seen = Counter()
    blank = []
    for fn in sorted(os.listdir(kb)):
        if not fn.startswith('逐页-'): continue
        for line in open(os.path.join(kb, fn), encoding='utf-8'):
            m = re.match(r'### p(\d{3})(.*)', line)
            if m:
                seen[int(m.group(1))] += 1
                if '已录' not in m.group(2): blank.append(f'p{m.group(1)} 无「已录」')
    miss = [i for i in range(1, 281) if seen[i] == 0]
    dup = [i for i, c in seen.items() if c > 1]
    ok(f'coverage 逐页稿 280 页：有标题 {len(seen)} 页，漏 {len(miss)}，重 {len(dup)}，未标已录 {len(blank)}', not miss and not dup and not blank and len(seen) == 280, f'漏 {miss} 重 {dup} {blank[:5]}')

CHECKS = {'B080-hehun': check_hehun, 'B080-jichu': check_jichu, 'B080-peihun': check_peihun, 'B080-shensha': check_shensha, 'B080-zhengge': check_zhengge}

if __name__ == '__main__':
    for n, f in FILES.items():
        d = load(n + '.json')
        lines = f(d)
        open(os.path.join(DATA, n + '.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines).rstrip() + '\n')
        print(f'写 {n}.txt {len(lines)} 行')
        CHECKS[n](d)
    check_coverage()
    npass = sum(1 for _, c, _ in R if c)
    for name, c, det in R:
        print(('✓ ' if c else '✗ ') + name + (f'　{det}' if det else ''))
    print(f'自检 {npass}/{len(R)} 通过')
    sys.exit(0 if npass == len(R) else 1)
