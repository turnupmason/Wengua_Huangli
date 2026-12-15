# B008《御定星历考原》机读数据自检（S5）：格数、干支合法、可推的格与推法比对、与已收他书同表互核。
# 用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/check.py
# 只读：docs/sources/data/B008-*.json、B007-nianbiao.json、B007-j35.json、apps/huangli/server/data/duizhao-720.json（协纪月表 720 格）、
#       apps/huangli/server/yuxiaji.ts（现行常量）、docs/knowledge/zeri/B007/04-卷四-义例二.md（协纪卷四立成表）。
# 输出：每项 OK／DIFF 与条数；DIFF 都是「已知且已在 books/B008/yiwu.md 逐条核定」的，脚本末尾用 EXPECT 表断言，不在表里的新差异会让脚本失败。
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
D = lambda p: os.path.join(ROOT, 'docs/sources/data', p)
load = lambda p: json.load(open(p, encoding='utf8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
JIAN = '寅卯辰巳午未申酉戌亥子丑'
ok_gz = lambda s: s in GZ
res = {}  # 名 -> (格数, 差异列表)


def rep(name, n, diffs):
    res[name] = (n, diffs)
    print(('OK  ' if not diffs else 'DIFF') + f' {name}：{n} 格' + ('' if not diffs else f'，差异 {len(diffs)}：' + '；'.join(map(str, diffs[:12]))))


# ===== 卷一 象数（xiangshu + juan12-bu）
xs, bu = load(D('B008-xiangshu.json')), load(D('B008-juan12-bu.json'))
WX = '木火土金水'
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
UNIT_WX = {1: '水', 6: '水', 2: '火', 7: '火', 3: '木', 8: '木', 4: '金', 9: '金', 5: '土', 0: '土'}
QS = bu['dayan_nayin']['qishu']
cn = lambda s: (lambda t: t)(int(s)) if s.isdigit() else None
NUM = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}


def cnum(s):
    if s == '十': return 10
    if s.startswith('十'): return 10 + NUM[s[1]]
    if '十' in s:
        a, b = s.split('十')
        return NUM[a] * 10 + (NUM[b] if b else 0)
    return NUM[s]


def nayin_dayan(gz1, gz2):
    s = QS[gz1[0]] + QS[gz1[1]] + QS[gz2[0]] + QS[gz2[1]]
    return SHENG[UNIT_WX[(49 - s) % 10]], s, 49 - s


d = []
for i in range(0, 60, 2):
    calc = nayin_dayan(GZ[i], GZ[i + 1])[0]
    for g in (GZ[i], GZ[i + 1]):
        if xs['nayin']['table'].get(g) != calc: d.append(f'{g} 表{xs["nayin"]["table"].get(g)} 推{calc}')
rep('卷一 纳音表 60 格 × 大衍推法', len(xs['nayin']['table']), d)
d = []
for r in bu['dayan_nayin']['rows']:
    a, b = r['pair'][:2], r['pair'][2:]
    ny, s, rem = nayin_dayan(a, b)
    if cnum(r['sum']) != s or cnum(r['rem']) != rem or cnum(r['unit']) % 10 != rem % 10 or r['nayin'] != ny or UNIT_WX[cnum(r['unit']) % 10] != r['unit_wx']:
        d.append(r['pair'])
rep('卷一 大衍纳音原文 30 组逐数验算（段 104）', len(bu['dayan_nayin']['rows']), d)
d = [k for k, v in xs['wuhudun']['map'].items() if v != G[(2 * (G.index(k[0]) % 5) + 2) % 10] + '寅'] + \
    [k for k, v in xs['wushudun']['map'].items() if v != G[(2 * (G.index(k[0]) % 5)) % 10] + '子']
rep('卷一 五虎遁、五鼠遁 × 推法', 10, d)
d = [p for p in xs['liuhe']['map'] if (Z.index(p[0]) + Z.index(p[1])) % 12 != 1] + \
    [k for k, v in xs['sanhe']['map'].items() if not ((Z.index(v[1]) - Z.index(v[0])) % 12 == 4 == (Z.index(v[2]) - Z.index(v[1])) % 12)]
rep('卷一 六合（两支序数和≡1）、三合（相隔四位）', 10, d)
RING = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
jq = list(xs['jieqi_fangwei']['map'].items())
d = [f'{q}{p}' for k, (q, p) in enumerate(jq) if p != RING[(RING.index('艮') + k) % 24]]
rep('卷一 二十四气应方位（自艮起顺行 24 位）', len(jq), d + ([] if ''.join(xs['ershisi_fangwei']['order']) == RING else ['二十四方位次序']))
nz = {**bu['najia_nazhi']['table'], **bu['najia_nazhi']['derived']}
d = []
for gua, yao in nz.items():
    if not all(ok_gz(x) for x in yao): d.append(gua + '非法干支')
    zs = [Z.index(x[1]) for x in yao]
    step = [(zs[k + 1] - zs[k]) % 12 for k in range(5)]
    yang = gua in '乾震坎艮'
    if gua in '乾坤':
        continue
    if any(s != (2 if yang else 10) for s in step): d.append(gua + '阳顺阴逆不合')
start = {g: Z.index(nz[g][0][1]) for g in nz}
if not (start['乾'] == start['震'] == 0 and start['坎'] == 2 and start['艮'] == 4 and start['坤'] == 7 and start['巽'] == 1 and start['离'] == 3 and start['兑'] == 5):
    d.append('起支不合「老长中少每差一位、坤起未」')
rep('卷一 纳甲纳支 8 卦 × 6 爻（阳顺阴逆、起支）', 48, d)
hou = bu['qishier_hou']['rows']
rep('卷一 七十二候（24 气 × 3 候）', len(hou), [] if len(hou) == 72 and all(sum(1 for h in hou if h['jieqi'] == q) == 3 for q in {h['jieqi'] for h in hou}) else ['格数'])
rep('卷一 律吕配支、将名、次名（各 12）', 36, [x for x in ('lvlv_peizhi', 'jiangming') if len(bu[x]['map']) != 12] + ([] if len(bu['jiangming']['ciming']) == 12 else ['次名']))
# 十二辟卦、月将：月将＝与月建六合之支
yb = xs['yuejian_bigua']
d = [f'{k + 1}月' for k, c in enumerate(yb['ciming_yuejiang']) if (Z.index(JIAN[k]) + Z.index(re.search(r'\((.)\)', c).group(1))) % 12 != 1]
rep('卷一 十二月辟卦与月将（月将与月建六合）', 24, d)

# ===== 卷二 年神（nianshen）× 推法 × 协纪年表（B007-nianbiao）
ns = load(D('B008-nianshen.json'))
by = {e['name'].split('（')[0]: e for e in ns['by_year_branch']}
zi = lambda k: lambda y: Z[(Z.index(y) + k) % 12]
SANHE_OF = {y: [s for s in ('申子辰', '亥卯未', '寅午戌', '巳酉丑') if y in s][0] for y in Z}
WEI = {'寅卯辰': 'E', '巳午未': 'S', '申酉戌': 'W', '亥子丑': 'N'}
fang = lambda y: [v for k, v in WEI.items() if y in k][0]
RULES = {
    '太岁': zi(0), '岁破': zi(6), '太阴': zi(-2), '丧门': zi(2), '吊客': zi(-2), '官符': zi(4), '白虎': zi(-4), '病符': zi(-1), '死符': zi(5),
    '岁杀': lambda y: {'寅午戌': '丑', '巳酉丑': '辰', '申子辰': '未', '亥卯未': '戌'}[SANHE_OF[y]],
    '劫杀': lambda y: {'寅午戌': '亥', '亥卯未': '申', '申子辰': '巳', '巳酉丑': '寅'}[SANHE_OF[y]],
    '灾杀': lambda y: {'寅午戌': '子', '亥卯未': '酉', '申子辰': '午', '巳酉丑': '卯'}[SANHE_OF[y]],
    '大杀': lambda y: {'申子辰': '子', '巳酉丑': '酉', '寅午戌': '午', '亥卯未': '卯'}[SANHE_OF[y]],
    '黄幡': lambda y: SANHE_OF[y][2], '豹尾': lambda y: Z[(Z.index(SANHE_OF[y][2]) + 6) % 12],
    '大将军': lambda y: {'E': '子', 'S': '卯', 'W': '午', 'N': '酉'}[fang(y)],
    '奏书': lambda y: {'E': '艮', 'S': '巽', 'W': '坤', 'N': '乾'}[fang(y)], '博士': lambda y: {'E': '坤', 'S': '乾', 'W': '艮', 'N': '巽'}[fang(y)],
    '力士': lambda y: {'E': '巽', 'S': '坤', 'W': '乾', 'N': '艮'}[fang(y)], '蚕室': lambda y: {'E': '乾', 'S': '艮', 'W': '巽', 'N': '坤'}[fang(y)],
    '蚕官': lambda y: {'E': '戌', 'S': '丑', 'W': '辰', 'N': '未'}[fang(y)], '蚕命': lambda y: {'E': '亥', 'S': '寅', 'W': '巳', 'N': '申'}[fang(y)],
    '五鬼': lambda y: Z[(4 - Z.index(y)) % 12], '飞廉': lambda y: '申酉戌巳午未寅卯辰亥子丑'[Z.index(y)],
    '岁刑': lambda y: '卯戌巳子辰申午丑寅酉未亥'[Z.index(y)], '岁枝德': zi(5),
}
d, n = [], 0
for name, f in RULES.items():
    e = by[name]
    for y in Z:
        n += 1
        v = e['by_year'][y]
        if f(y) not in v: d.append(f'{name}{y}年 表{v} 推{f(y)}')
rep('卷二 年支诸神 × 推法（%d 神）' % len(RULES), n, d)
# 协纪年表互核：协纪 60 年表里同名神（取地支年）
nb = load(D('B007-nianbiao.json'))


def flat(x, p=''):
    for k, v in x.items():
        if isinstance(v, dict): yield from flat(v, k + '/')
        else: yield k, v


XJ_NAME = {'太岁': '太岁', '岁破': '岁破', '奏书': '奏书', '博士': '博士', '力士': '力士', '蚕室': '蚕室', '蚕官': '蚕官', '蚕命': '蚕命', '大将军': '大将军', '岁刑': '岁刑',
           '黄幡': '黄幡', '豹尾': '豹尾', '飞廉': '飞廉', '丧门': '丧门', '吊客': '吊客', '白虎': '白虎', '五鬼': '五鬼', '病符': '病符', '死符': '死符', '大杀': '大煞', '岁枝德': '岁支德'}
d, n = [], 0
for yr in nb['years']:
    y = yr['year'][1]
    fl = dict(flat({'j': yr['ji_text'], 'x': yr['xiong_text']}))
    for b8, b7 in XJ_NAME.items():
        if b7 not in fl: continue
        n += 1
        v8, v7 = by[b8]['by_year'][y], str(fl[b7])
        if v8 not in v7 and v7 not in v8: d.append(f'{yr["year"]}{b8} 考原{v8} 协纪{v7}')
rep('卷二 年支诸神 × 协纪年表 60 年（B007-nianbiao）', n, d)
# 年干神
bs = {e['name']: e['by_stem'] for e in ns['by_year_stem']}
d = []
for g in G:
    i = G.index(g)
    if bs['岁德'][g] != (g if i % 2 == 0 else G[(i + 5) % 10]): d.append('岁德' + g)
    if bs['岁德合'][g] != G[(G.index(bs['岁德'][g]) + 5) % 10]: d.append('岁德合' + g)
    if bs['破败五鬼'][g] != {'甲': '巽', '壬': '巽', '乙': '艮', '癸': '艮', '丙': '坤', '丁': '震', '戊': '离', '己': '坎', '庚': '兑', '辛': '乾'}[g]: d.append('破败五鬼' + g)
    # 金神：五虎遁起寅，遇庚辛干之支 ＋ 纳音金之支
    s0 = (2 * (i % 5) + 2) % 10
    zs = [Z[(2 + k) % 12] for k in range(12) if G[(s0 + k) % 10] in '庚辛' or xs['nayin']['table'][G[(s0 + k) % 10] + Z[(2 + k) % 12]] == '金']
    jin = [v for k, v in bs['金神'].items() if g in k][0]  # 金神按「甲己」等五组给
    if set(zs) != set(jin): d.append(f'金神{g} 表{jin} 推{"".join(zs)}')
for g in G:
    fl = dict(flat({'j': nb['years'][G.index(g)]['ji_text'], 'x': nb['years'][G.index(g)]['xiong_text']}))
    for b8, b7 in (('岁德', '岁德'), ('岁德合', '岁德合'), ('金神', '金神'), ('破败五鬼', '破败五鬼')):
        v8 = [v for k, v in bs[b8].items() if g in k][0]
        if b7 in fl and set(str(fl[b7])) != set(v8) and str(fl[b7]) != v8:
            d.append(f'{g}年{b8} 考原{v8} 协纪{fl[b7]}')
rep('卷二 年干神（岁德、岁德合、金神、破败五鬼）× 推法 × 协纪年表', 40, d)
# 三元九星
STAR = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫']
yt = ns['jiuxing']['year_table']
d = [f'{gz}{yuan}' for k, gz in enumerate(GZ) for yuan, s0 in (('上元', 0), ('中元', 3), ('下元', 6)) if yt[gz][yuan] != STAR[(s0 - k) % 9]]
rep('卷二 三元年九星 60 年 × 3 元（甲子一白／四绿／七赤逐年逆退）', 180, d)
mt = ns['jiuxing']['month_table']
d = [f'{k}{m + 1}月' for k, s0 in (('上元（子午卯酉年）', 7), ('中元（辰戌丑未年）', 4), ('下元（寅申巳亥年）', 1)) for m in range(12) if mt[k][m] != STAR[(s0 - m) % 9]]
rep('卷二 三元月九星 3 × 12（八白／五黄／二黑起逐月逆退）', 36, d)
# 协纪年表三元紫白互核（甲子年：上元一白在中）
d = []
for k, yr in enumerate(nb['years']):
    cz = yr['ji_text'].get('三元紫白') or {}
    for yuan, s0 in (('上元', 0), ('中元', 3), ('下元', 6)):
        if yuan in cz and '一白' in cz[yuan]:
            center = STAR[(s0 - k) % 9]
            # 入中之星顺飞：中→乾→兑→艮→离→坎→坤→震→巽；一白落宫
            order = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽']
            pos = order[(0 - STAR.index(center)) % 9]
            if cz[yuan]['一白'] != pos: d.append(f'{yr["year"]}{yuan}一白 协纪{cz[yuan]["一白"]} 推{pos}')
rep('卷二 三元年九星 × 协纪年表「一白」落宫 60 年 × 3 元', 180, d)
cy = ns['taisui_chuyou']['days']
rep('卷二 太岁出游 5 方 × 5 日', sum(len(v) for v in cy.values()), [k for k, v in cy.items() if len(v) != 5 or not all(map(ok_gz, v))])
# 五姓修宅：按规则重算
CS = {'木': '亥', '火': '寅', '金': '巳', '水': '申', '土': '申'}
SHENG_K = {'木': '土', '火': '金', '土': '水', '金': '木', '水': '火'}  # 我克
ZWX = {z: w for w, zs in (('木', '寅卯'), ('火', '巳午'), ('金', '申酉'), ('水', '亥子'), ('土', '辰戌丑未')) for z in zs}
xz = ns['wuxing_xiuzhai']['table']
d = []
KE = SHENG_K  # 我克
for yin, tb in xz.items():
    w = yin[2]
    cs = Z.index(CS[w])
    pos = {Z[(cs + 9) % 12]: '气绝', Z[(cs + 10) % 12]: '白虎', Z[(cs + 8) % 12]: '大墓', Z[(cs + 2) % 12]: '小墓'}  # 绝、胎、墓、墓之冲
    want = {}
    for z in Z:
        zw = ZWX[z]
        rel = '大通' if zw == w else '害财' if KE[w] == zw else '鬼贼' if KE[zw] == w else '小通'
        if z in pos:  # 位置类优先；本书只对绝胎位兼注「鬼贼」，不兼注「害财」（段 270）
            want[z] = {pos[z]} | ({'鬼贼'} if rel == '鬼贼' and pos[z] in ('气绝', '白虎') else set())
        else:
            want[z] = {rel}
    got = {}
    for k, v in tb.items():
        for z in v:
            got.setdefault(z, set()).update(k.split('/'))
    for z in Z:
        if got.get(z) != want[z]: d.append(f'{yin}{z} 表{got.get(z)} 推{want[z]}')
rep('卷二 五姓修宅 5 姓 × 12 岁支（按「长生十二宫＋生克」重算）', 60, d)

# ===== 卷三、四 月神（yueshen）× 协纪月表 720 格（duizhao-720）× 现行常量
ys = load(D('B008-yueshen.json'))
DZ = load(os.path.join(ROOT, 'apps/huangli/server/data/duizhao-720.json'))['months']
cnt = sum(12 for e in ys['monthly'] if e['months']) + sum(4 for e in ys['seasonal'])
bad = []
for e in ys['monthly']:
    if not e['months']: continue
    assert len(e['months']) == 12, e['name']
    for v in e['months']:
        for t in (v if isinstance(v, list) else [v]):
            if t is None: continue
            if not (t in Z or t in G or t in GZ or t in '乾坤艮巽' or t in ('东', '南', '西', '北', '东南', '西南', '东北', '西北')): bad.append(f'{e["name"]}:{t}')
rep('卷三四 逐月神 %d 神 × 12 月＋四时 %d 神 × 4 季（值合法）' % (len([e for e in ys['monthly'] if e['months']]), len(ys['seasonal'])), cnt, bad)
norm = lambda s: s.replace('杀', '煞').replace('元武', '玄武').replace('金柜', '金匮')
d, n = [], 0
skip_names = set()
for e in ys['monthly']:
    if not e['months']: continue
    names = [norm(x) for x in re.split(r'[（）、]', e['name']) if x]
    main = names[0]
    for m in range(12):
        v = e['months'][m]
        cell = DZ[str(m + 1)]
        allnames = {gz: {norm(x) for x in cell[gz]['xieji']['jishen'] + cell[gz]['xieji']['xiongshen']} for gz in GZ}
        if not any(main in s for s in allnames.values()):
            skip_names.add(main)
            break
        for gz in GZ:
            vs = v if isinstance(v, list) else [v]
            pred = any(t == gz or t == gz[1] or t == gz[0] for t in vs if t)
            has = main in allnames[gz]
            n += 1
            if pred != has: d.append(f'{main}{m + 1}月{gz} 考原{"有" if pred else "无"} 协纪{"有" if has else "无"}')
diffnames = sorted({x.split('月')[0].rstrip('0123456789十一二') for x in d})
rep('卷三四 逐月神 × 协纪月表 720 格同名神', n, d)
liang = [x for x in d if re.match(r'(天火|地囊|天愿)\d', x) and not x.startswith('天火7月')]
if os.environ.get('B008_D720'):  # 给 s7_compare.py 算这些格落到哪些日子
    json.dump([x for x in d if x not in liang], open(os.environ['B008_D720'], 'w', encoding='utf8'), ensure_ascii=False)
n12 = sum(re.search(r'\D12月', x) is not None for x in d if x not in liang)
print(f'     其中本书与协纪两说：天火 {sum(x.startswith("天火") for x in liang)}、地囊 {sum(x.startswith("地囊") for x in liang)}、天愿 {sum(x.startswith("天愿") for x in liang)}（yiwu Y20、Y21、Y12）；'
      f'协纪月表单格数据误 {len(d) - len(liang)}（2 月乙丑 {sum("2月乙丑" in x for x in d)}、12 月 {n12}，yiwu Y40）')
print('     协纪月表无此名、未互核的神：', '、'.join(sorted(skip_names)))
# 现行常量（只读 yuxiaji.ts）
ts = open(os.path.join(ROOT, 'apps/huangli/server/yuxiaji.ts'), encoding='utf8').read()
cst = lambda k: re.search(rf"const {k}[^=]*= '([^']+)'", ts).group(1)
mon = {e['name'].split('（')[0]: e['months'] for e in ys['monthly'] if e['months']}
d = []
for k, b in (('YUEYAN', '月厌'), ('XUEJI', '血忌'), ('WANGWANG', '往亡'), ('TIANGANG', '天罡'), ('HEKUI', '河魁')):
    if ''.join(mon[b]) != cst(k): d.append(b)
if ''.join(mon['归忌'][:3]) != cst('GUIJI'): d.append('归忌')
if ''.join(mon['月杀'][:4]) != cst('YUESHA'): d.append('月杀')
tufu = dict(re.findall(r"(\S): '(\S)'", re.search(r'const TUFU[^{]*\{([^}]*)\}', ts).group(1)))
if [tufu[j] for j in JIAN] != mon['土符']: d.append('土符')
sifei = re.findall(r"'(\S+)'", re.search(r'const SIFEI = \[([^\]]*)\]', ts).group(1))
sea = {e['name']: e for e in ys['seasonal']}
if sifei != [sea['四废'][s] for s in ('spring', 'summer', 'autumn', 'winter')]: d.append('四废')
if ''.join(mon['天贼']) == '辰酉寅未子巳戌卯申丑午亥': d.append('天贼同通书（不应）')
rep('卷三四 月神 × 现行 yuxiaji.ts 常量（月厌、血忌、往亡、天罡、河魁、归忌、月杀、土符、四废）', 9, d)
print('     天贼：考原正丑逆行（官修）≠ 现行通书正辰排法（R11 已裁），属已知两说')

# ===== 卷三至五 日表（rishen）
rs = load(D('B008-rishen.json'))
dl = {e['name'].split('（')[0]: e['days'] for e in rs['day_lists']}
n = sum(len(v) for v in dl.values())
d = [f'{k}:{x}' for k, v in dl.items() for x in v if not (ok_gz(x) or re.fullmatch(r'[子丑寅卯辰巳午未申酉戌亥]日', x))]  # 五合、除神、五离、重日按支日
GW = lambda g: '木火土金水'[G.index(g) // 2]
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
for name, f in (('宝日', lambda g, z: SHENG[GW(g)] == ZWX[z]), ('义日', lambda g, z: SHENG[ZWX[z]] == GW(g)), ('制日', lambda g, z: KE[GW(g)] == ZWX[z]),
                ('伐日', lambda g, z: KE[ZWX[z]] == GW(g)), ('专日', lambda g, z: GW(g) == ZWX[z])):
    calc = [x for x in GZ if f(x[0], x[1])]
    if set(calc) != set(dl[name]): d.append(f'{name} 表{len(dl[name])} 推{len(calc)} 差{sorted(set(calc) ^ set(dl[name]))}')
for name, k in (('天恩', 15), ('大明', 15), ('七圣日', 37), ('九丑', 10), ('八专', 5), ('鸣吠日', 14), ('鸣吠对日', 10), ('五离', None)):
    if k and len(dl[name]) != k: d.append(f'{name}应{k}得{len(dl[name])}')
rep('卷三至五 干支日表 %d 种（合法、个数、宝义制伐专五种按干支五行重算）' % len(dl), n, d)
# 不将：推法重算
RING24 = '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'
gpos = {g: RING24.index(c) for g, c in zip(G, '甲乙丙丁艮坤庚辛壬癸')}
YAN = '戌酉申未午巳辰卯寅丑子亥'
d, n = [], 0
for m, row in enumerate(rs['bujiang']['months'] if 'months' in rs['bujiang'] else rs['bujiang']['table']):
    p = RING24.index(YAN[m])
    gs = sorted(G, key=lambda g: (p - gpos[g]) % 24)[:5]
    zs = [Z[(Z.index(YAN[m]) + k) % 12] for k in range(1, 6)]
    calc = {g + z for g in gs for z in zs if G.index(g) % 2 == Z.index(z) % 2}
    src = row['source'] if isinstance(row, dict) else row
    n += len(src)
    for x in sorted(set(src) ^ calc): d.append(f'{m + 1}月{x}{"(原表有推无)" if x in src else "(推有原表无)"}')
rep('卷三 阴阳不将立成 12 月（原表 × 推法）', n, d)
# 大会小会：所领日＝从本会日逆数至上一会（含），不含本会日
dh, xh = rs['yinyang_dahui']['rows'], rs['yinyang_xiaohui']['rows']
idx = GZ.index
allhui = sorted({idx(r['day']) for r in dh + xh})
d = []
for r, pool in [(r, sorted(idx(x['day']) for x in dh)) for r in dh] + [(r, allhui) for r in xh]:
    i = idx(r['day'])
    prev = max([p for p in pool if p < i], default=max(pool) - 60)
    want = [GZ[k % 60] for k in range(prev, i)]
    if r['ling'] != want: d.append(f'{r["month"]}月{r["day"]} 表{len(r["ling"])}日 推{len(want)}日 多{[x for x in r["ling"] if x not in want]} 少{[x for x in want if x not in r["ling"]]}')
rep('卷五 阴阳大会、小会所领日 16 行（逆数至上一会）', sum(len(r['ling']) for r in dh + xh), d)
SEA = lambda m: (m - 1) // 3
LAB = {0: '岁位', 1: '岁后', 2: '岁对', 3: '岁前'}  # 正文：本季岁位、下一季岁后、冲季岁对、上一季岁前
d, swap = [], 0
for r in dh + xh:
    labs = r.get('labels') or r.get('cols')
    if not labs: continue
    labs = list(labs.values()) if isinstance(labs, dict) else labs
    for c in range(4):
        want = LAB[(SEA(r['month']) - c) % 4]
        if labs[c] != want:
            d.append(f'{r["month"]}月{"春夏秋冬"[c]}')
            if {labs[c], want} == {'岁前', '岁后'}: swap += 1
rep('卷五 大小会立成季标签 × 正文段 655、659 定义', 64, d)
if d: print(f'     其中「岁前／岁后」互换 {swap} 格，岁位、岁对全合（见 yiwu.md Y33）')
# 长短星 × 现行 LONG_SHORT
cd = rs['changduan_xing']
ls = {int(k): sorted(map(int, re.findall(r'\d+', v))) for k, v in re.findall(r'(\d+): \[([^\]]*)\]', re.search(r'const LONG_SHORT[^{]*\{([^}]*)\}', ts).group(1))}
d = [m for m in range(1, 13) if sorted(cd['long'][str(m)] + cd['short'][str(m)]) != ls[m]]
rep('卷四 长星短星 12 月 × 现行 LONG_SHORT', 24, d)
# 气往亡 × 现行 QI_WANG
qw = rs['qi_wangwang']['days']
cur = list(map(int, re.search(r'const QI_WANG = \[([^\]]*)\]', ts).group(1).split(',')))
d = [] if list(qw.values()) == cur else ['日数']
rep('卷四 气往亡 12 节 × 现行 QI_WANG（日数）', 12, d)
print('     节名：考原原文第 12 节作「小雪」，现行与协纪作「小寒」——据推法与协纪改作小寒（yiwu.md Y22）' if '小雪' in qw else '     节名：已据推法与协纪作小寒（yiwu.md Y22）')
# 上朔重算：阳年年干加寅顺数至亥、阴年加丑顺数至巳
d = []
for g, v in rs['shangshuo']['derived'].items():
    i = G.index(g)
    want = G[(i + (9 if i % 2 == 0 else 4)) % 10] + ('亥' if i % 2 == 0 else '巳')
    if v != want: d.append(f'{g} 表{v} 推{want}')
rep('卷四 上朔 10 年干 × 推法', 10, d)
# 日游神 60 日循环
ry = rs['riyou']['table']
days = [x for v in ry.values() for x in v]
rep('卷五 日游神 %d 日（在房内）＋出游 44 日＝60' % len(days), len(days), [] if len(days) + 44 == 60 and len(set(days)) == len(days) and all(map(ok_gz, days)) else ['合计不为 60'])
# 人神 × 协纪卷三十五逐日人神（B007-j35）
j35 = load(D('B007-j35.json'))
xj_rs = next(t for t in (j35 if isinstance(j35, list) else j35.get('tables', [])) if t.get('table') == '逐日人神所在')['rows']
rn = rs['renshen']['by_lunar_day']
d = []
for k in range(1, 31):
    a, b = rn[str(k)], xj_rs[str(k)]
    core = re.sub(r'（[^）]*）|在|分', '', a)
    if not core or (b[:2] not in core and core[:2] not in b): d.append(f'{k}日 考原{a} 协纪{b}')
rep('卷五 逐日人神 30 日 × 协纪卷三十五', 30, d)
# 阴阳不足诸日 × 协纪卷四立成（书页 166，见 B007 知识库）
md = open(os.path.join(ROOT, 'docs/knowledge/zeri/B007/04-卷四-义例二.md'), encoding='utf8').read()
tb = md[md.index('### p188'):md.index('### p189')]
xj = {}
for line in tb.split('\n'):
    cells = [c.strip() for c in line.strip().strip('|').split('|')]
    if len(cells) == 13 and cells[0] not in ('名', '---'):
        xj[cells[0].replace('行狠', '行狼')] = {str(m + 1): c for m, c in enumerate(cells[1:]) if c}
d, n = [], 0
for name, mv in rs['yinyang_buzu']['items'].items():
    key = name.split('（')[0]
    if key not in xj: continue
    for m in set(mv) | set(xj[key]):
        n += 1
        a = set(re.findall('|'.join(GZ), mv.get(m, '')))
        b = set(re.findall('|'.join(GZ), xj[key].get(m, '')))
        if key in ('绝阴', '绝阳'):
            continue  # 考原记「所领日」，协纪立成记会日本身，体例不同
        if a != b: d.append(f'{key}{m}月 考原{"".join(sorted(a)) or "无"} 协纪{"".join(sorted(b)) or "无"}')
rep('卷五 阴阳不足诸日（行狼至绝阳）× 协纪卷四立成', n, d)
# 现行 YANGCUO/YINCUO
yc = re.findall(r"'(\S+)'", re.search(r'const YANGCUO = \[([^\]]*)\]', ts).group(1))
yi = re.findall(r"'(\S+)'", re.search(r'const YINCUO = \[([^\]]*)\]', ts).group(1))
it = rs['yinyang_buzu']['items']
ya = [v for k, v in it.items() if k.startswith('阳错')][0]
yb_ = [v for k, v in it.items() if k.startswith('阴错')][0]
d = [f'阳错{m}' for m, v in ya.items() if yc[int(m) - 1] != v] + [f'阴错{m}' for m, v in yb_.items() if yi[int(m) - 1] != v]
rep('卷五 阳错阴错 × 现行 YANGCUO/YINCUO', len(ya) + len(yb_), d)

# ===== 卷六 用事（yongshi）：宜忌名目能否在本书神表里找到推法
yo = load(D('B008-yongshi.json'))
known = set()
for e in ys['monthly']: known |= {x for x in re.split(r'[（）、]', e['name']) if x}
for e in ys['seasonal']: known |= {x for x in re.split(r'[（）、]', e['name']) if x}
known |= {x for e in rs['day_lists'] for x in re.split(r'[（）、]', e['name']) if x}
known |= set('建除满平定执破危成收开闭') | {'八龙', '七鸟', '九虎', '六蛇', '天府', '雷公', '天棒', '飞流', '蚩尤', '土勃', '阴私', '时德', '四时天德', '月建', '土府', '小时', '大耗', '月虚', '咸池', '大败', '招摇', '游祸', '致死', '独火', '六害',
                                        '不将', '反支', '上朔', '四离', '四绝', '气往亡', '神在日', '鸣吠日', '鸣吠对日', '黄道日', '人神所在', '日游神所在之方', '晦朔望', '晦日', '伏社', '土王用事后', '日月蚀日', '四杀', '五合', '五离', '九丑', '八专', '专日', '伐日', '宝日', '义日', '制日', '天恩', '除神'}
n, un = 0, set()
for e in yo['items']:
    for t in e.get('yi', []) + e.get('ji', []):
        n += 1
        core = re.sub(r'^（[^）]*）', '', t)
        if core in known or core in ('长星', '短星', '神在') or re.match(r'[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]日', core) or re.search(r'六癸日', core) or re.search(r'月|每|日$|前|后|周堂|无翁姑|同|上吉', core):
            continue
        if not any(k and k in core for k in known): un.add(core)
rep('卷六 用事 %d 事宜忌名目 × 本书推法' % len(yo['items']), n, sorted(un))
print('     （以上未找到推法的：密日本书无推法；无翘、章光方向不明；见 yiwu.md）' if un else '')

# ===== 刻本第 3 册对勘
kb = load(D('B008-kanben-juan4.json'))
pages = kb['pages']
d = [] if len(pages) == 42 and [p['pdf'] for p in pages] == list(range(1, 43)) else ['页数']
halves = [h for p in pages for h in p['halves'] if h['state'] == '已对勘']
if len(halves) != 76: d.append(f'正文半页{len(halves)}≠76')
segs_cov = sorted({s for h in halves for s in range(h['seg'][0], h['seg'][1] + 1)})
if segs_cov != list(range(401, 533)): d.append('段 401–532 未全覆盖')
rep('刻本第 3 册 42 页／76 个正文半页 × 段 401–532', len(halves), d)
vs = kb['variants']
rep('刻本第 3 册异文 %d 条（逐条有结论）' % len(vs), len(vs), [v['no'] for v in vs if not v.get('jielun')])

EXPECT = {  # 已知差异：都在 books/B008/yiwu.md 有结论；数目变了就要回头看
    '卷一 大衍纳音原文 30 组逐数验算（段 104）': 1,  # Y03
    '卷二 年支诸神 × 协纪年表 60 年（B007-nianbiao）': 10,  # Y40
    '卷二 年干神（岁德、岁德合、金神、破败五鬼）× 推法 × 协纪年表': 2,  # Y40
    '卷二 三元年九星 × 协纪年表「一白」落宫 60 年 × 3 元': 4,  # Y40
    '卷三四 逐月神 × 协纪月表 720 格同名神': 149,  # Y12、Y20、Y21、Y40
    '卷三 阴阳不将立成 12 月（原表 × 推法）': 3,  # Y14
    '卷五 阴阳大会、小会所领日 16 行（逆数至上一会）': 1,  # Y32
    '卷五 大小会立成季标签 × 正文段 655、659 定义': 32,  # Y33
    '卷五 逐日人神 30 日 × 协纪卷三十五': 3,  # Y29
    '卷五 阴阳不足诸日（行狼至绝阳）× 协纪卷四立成': 6,  # Y34
}
# 疑误表：每条都有结论，不留空白用语
yw = open(os.path.join(ROOT, 'docs/sources/books/B008/yiwu.md'), encoding='utf8').read()
yrows = [r.split('|') for r in yw.split('\n') if re.match(r'\| Y\d\d \|', r)]
bad = [r[1].strip() for r in yrows if len(r) < 8 or not r[5].strip() or re.search(r'照录|待核|待人工|待定|存疑', r[5])]
rep('疑误表 yiwu.md %d 条（逐条有结论、无空白用语）' % len(yrows), len(yrows), bad)
fail = [k for k, (n, dd) in res.items() if dd and k not in EXPECT]
fail += [k for k, v in EXPECT.items() if len(res.get(k, (0, []))[1]) != v]
print('\n合计', len(res), '项；有差异', sum(1 for v in res.values() if v[1]), '项（均为已知、已核定）' if not fail else '')
if fail:
    print('未预期的差异：', fail)
    sys.exit(1)
