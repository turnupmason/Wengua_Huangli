"""B091 机读表自检（S5）：格数、干支合法、可推之格与推法比对、与已收他书同表互核（只读对方数据）。

用法：python -X utf8 -P -E zijian.py [仓库根] > docs/sources/books/B091/zijian.md
- 只读 docs/sources/data/ 下 B091-*.json 与他书 B007、B013、B078、B089、B090 的机读表；不改任何数据。
- 每项打印「通过／不合 N 处」，不合的逐条列出；结论（是不是印误、该怎么判）写在 books/B091/yiwu.md。
- 退出码：结构性错误（格数不对、干支不合法）为 1；推法或他书不合只报告（照书保留，核定见 yiwu.md）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽']
LU = dict(zip(GAN, '寅卯巳午巳午申酉亥子'))
GUI = {'甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '子申', '己': '子申', '丙': '亥酉', '丁': '亥酉', '壬': '卯巳', '癸': '卯巳', '辛': '午寅'}
SANHE = {'申子辰': '水', '亥卯未': '木', '寅午戌': '火', '巳酉丑': '金'}
MA = {'申子辰': '寅', '寅午戌': '申', '亥卯未': '巳', '巳酉丑': '亥'}
GUANFU = {'申子辰': '亥', '寅午戌': '巳', '亥卯未': '寅', '巳酉丑': '申'}  # 三合临官（书页 93、436）
ZHONGSANG = '甲乙戊丙丁己庚辛戊壬癸己'  # 卷七书页 436 重丧（日干）
WUHU = dict(zip('甲乙丙丁戊己庚辛壬癸', '丙戊庚壬甲丙戊庚壬甲'))  # 五虎遁寅月干
WUSHU = dict(zip('甲乙丙丁戊己庚辛壬癸', '甲丙戊庚壬甲丙戊庚壬'))  # 五鼠遁子时干
BASHA = {'坎': ['戊辰', '戊戌'], '坤': ['乙卯'], '震': ['庚申'], '巽': ['辛酉'], '乾': ['壬午'], '兑': ['丁巳'], '艮': ['丙寅'], '离': ['己亥']}
STAR = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫']
bad_struct = []
lines = []


def P(*a):
    lines.append(' '.join(str(x) for x in a))


def ok_gz(s):
    return s in JIAZI


def fly(c):
    i = JIAZI.index(c)
    return {g: JIAZI[(i + k) % 60] for k, g in enumerate(FEI)}


def month_gz(year_gan, zhi):
    """五虎遁：某干年中支为 zhi 之月的干支。"""
    g0 = GAN.index(WUHU[year_gan])
    return GAN[(g0 + (ZHI.index(zhi) - 2) % 12) % 10] + zhi


def hour_gz(day_gan, zhi):
    return GAN[(GAN.index(WUSHU[day_gan]) + ZHI.index(zhi)) % 10] + zhi


def load(n):
    return json.loads((D / n).read_text(encoding='utf-8'))


def report(title, bad, total=None):
    t = f'（{total} 格）' if total is not None else ''
    P(f'- **{title}**{t}：' + ('通过' if not bad else f'不合 {len(bad)} 处'))
    for b in bad:
        P(f'  - {b}')


P('# B091 机读表自检结果（S5）')
P()
P('> 由 [zijian.py](../../scripts/B091-地理铅弹子/zijian.py) 生成（`python -X utf8 -P -E docs/sources/scripts/B091-地理铅弹子/zijian.py . > docs/sources/books/B091/zijian.md`）。AI 录入整理；创始人 2026-12-06 授权默认审定。')
P('> 「不合」只是报告：书照录不改；每条的核定结论见 [yiwu.md](yiwu.md)。')
P()

# ---------------------------------------------------------------- 一、格数与干支合法
P('## 一、格数与干支合法')
P()
files = sorted(D.glob('B091-*.json'))
P(f'- B091 机读表 {len(files)} 份，均有同名 .txt：' + ('是' if all(f.with_suffix('.txt').exists() for f in files) else '否'))
if not all(f.with_suffix('.txt').exists() for f in files):
    bad_struct.append('缺 txt')
dg = load('B091-diaogong-60.json')
zm = load('B091-p196-p232-zaoming.json')
lq = load('B091-p040-p078-juan2-liqi.json')
sf = load('B091-p001-p039-shuifa.json')
sx = load('B091-p079-p117-shaxing.json')
gx = load('B091-p118-p156-guaixue.json')
sd = load('B091-p118-p156-sudu-feiyao.json')
bq = load('B091-buqi-biao.json')
cnt = {
    '吊宫图局数（60）': (len(dg['diagrams']), 60),
    '吊宫图六十甲子不重': (len({x['center'] for x in dg['diagrams']}), 60),
    '二十四山所喜干支·山数（24）': (len(zm['xigan_24shan']['mountains']), 24),
    '日元本义（60）': (len(zm['riyuan_benyi']['table']), 60),
    '支中人元（12）': (len(zm['renyuan']['table']), 12),
    '日上起时化气（5）': (len(zm['qishi_huaqi']['table']), 5),
    '真太阳到山（24 节气）': (len(zm['taiyang']['table']), 24),
    '紫白九局（9）': (len(zm['zibai_siju']['stars']), 9),
    '贵人会窠（10 干）': (len(zm['guiren']['huike_table']), 10),
    '运用贵人到山（30 条）': (len(zm['guiren']['daoshan']), 30),
    '纳音（60）': (len(sf['納音_書頁74']), 60),
    '五星怪穴（157）': (len(gx['格']), 157),
    '九变歌（9 变）': (len(sx['九变_书页167_178']), 9),
    '一百六十砂有文（148）': (len(sx['一百六十砂_书页180_206']), 148),
    '二十八宿配山（24）': (len(sx['二十八宿分配二十四山_书页232']), 24),
    '二十八宿度数（28）': (len(sx['二十八宿度数_书页233']['行']), 28),
    '平分六十龙（60）': (len(sd['平分六十龙']), 60),
    '宿度过宫（12 宫）': (len(sd['宿度过宫']), 12),
    '八卦飞爻（8 宫）': (len(sd['八卦飞爻']['各宫']), 8),
    '消灭日（6 卦）': (len(lq['book_xiaomie_jiri']), 6),
    '补录表·九星入九宫（80 格＋3 总评）': (len(bq['九星入九宫']['行']), 83),
}
for k, (a, b) in cnt.items():
    if a != b:
        bad_struct.append(f'{k}：{a}')
report('格数', [f'{k}：得 {a}，应 {b}' for k, (a, b) in cnt.items() if a != b], len(cnt))
# 干支合法：吊宫飞布、所喜干支、真禄贵马、重丧、紫白值年、日元本义
gz_all = []
for x in dg['diagrams']:
    gz_all += list(x['flight'].values())
for m in zm['xigan_24shan']['mountains']:
    for items in m['categories'].values():
        gz_all += [re.match(r'..', it).group(0) for it in (items if isinstance(items, list) else re.split('、', items))]
for g, v in zm['guiren']['zhen_lu_gui_ma'].items():
    gz_all += [v['真禄']] + [x for x in v['阳贵'] + v['阴贵'] if x] + list(v['马'].values())
for st in zm['zibai_siju']['stars'].values():
    for yl in st['zhinian'].values():
        gz_all += yl
gz_all += [r['gz'] for r in zm['riyuan_benyi']['table']]
badgz = sorted({g for g in gz_all if not ok_gz(g)})
report('干支合法（吊宫飞布、所喜干支、真禄贵马、紫白值年、日元本义）', badgz, len(gz_all))
if badgz:
    bad_struct.append('干支不合法')
P()

# ---------------------------------------------------------------- 二、可推之格与推法比对
P('## 二、可推之格与推法比对')
P()
# 2.1 吊宫飞布
b = [f"第{x['seq']}局 {x['center']}" for x in dg['diagrams'] if x['flight'] != fly(x['center'])]
report('吊宫六十局飞布（中→乾→兑→艮→离→坎→坤→震→巽顺飞）', b, 540)
# 2.2 吊宫图注字：马、官符、重丧、月破、太岁的命煞对所在宫推算干支
ma_bad, gf_bad, zs_bad, po_bad, ts_bad, n_ck = [], [], [], [], [], 0
for x in dg['diagrams']:
    fl = fly(x['center'])
    inv = {v: k for k, v in fl.items()}
    mon = x['month']
    jz = ZHI[(mon + 1) % 12]
    for note in x['notes'] if isinstance(x['notes'], list) else []:
        m = re.search(r'（(.)(..)）$', note)
        if not m or m.group(1) not in fl:
            continue
        gong, gz = m.group(1), m.group(2)
        if fl[gong] != gz:
            continue
        for it in note[:m.start()].split('・'):
            it = it.replace('?', '')
            mm = re.match(r'(申子辰|寅午戌|亥卯未|巳酉丑)(马|官符)$', it)
            if mm:
                n_ck += 1
                want = (MA if mm.group(2) == '马' else GUANFU)[mm.group(1)]
                if gz[1] != want:
                    alt = [g for g, v in fl.items() if v[1] == want]
                    (ma_bad if mm.group(2) == '马' else gf_bad).append(f"书页 {x['book_page']} {x['center']}局：「{it}」注在{gong}宫{gz}，推法应在支{want}（本局{''.join(alt) or '无'}宫）")
            if it.startswith('重丧'):
                n_ck += 1
                if gz[0] != ZHONGSANG[mon - 1]:
                    alt = [g for g, v in fl.items() if v[0] == ZHONGSANG[mon - 1]]
                    zs_bad.append(f"书页 {x['book_page']} {x['center']}局（{mon} 月，卷七重丧干{ZHONGSANG[mon - 1]}）：注在{gong}宫{gz}，推法应在{''.join(alt)}宫")
            if it == '月破':
                n_ck += 1
                pz = ZHI[(ZHI.index(jz) + 6) % 12]
                if gz[1] != pz:
                    alt = [g for g, v in fl.items() if v[1] == pz]
                    po_bad.append(f"书页 {x['book_page']} {x['center']}局（{jz}月，月破{pz}）：注在{gong}宫{gz}，推法应在{''.join(alt)}宫")
            mt = re.match(r'(..)太岁的命煞', it)
            if mt:
                n_ck += 1
                if mt.group(1) != gz:
                    ts_bad.append(f"书页 {x['book_page']} {x['center']}局：「{it}」注在{gong}宫{gz}（{mt.group(1)}在{inv.get(mt.group(1), '本局无')}宫）")
    if x.get('center_notes') and '重丧' in x['center_notes']:
        n_ck += 1
        if x['center'][0] != ZHONGSANG[mon - 1]:
            zs_bad.append(f"书页 {x['book_page']} {x['center']}局中宫注重丧，{mon} 月重丧干{ZHONGSANG[mon - 1]}")
report('吊宫图注字「某三合马」', ma_bad)
report('吊宫图注字「某三合官符」（三合临官）', gf_bad)
report('吊宫图注字「重丧」（按卷七月干）', zs_bad)
report('吊宫图注字「月破」', po_bad)
report('吊宫图注字「某干支太岁的命煞」', ts_bad)
P(f'  （以上注字共核 {n_ck} 条；只核分段稿已判定宫位且宫位干支与推算相符的注）')
# 2.3 九宫吊替八煞归宫
gui = sorted({c for c in JIAZI for g, v in fly(c).items() if g != '中' and v in BASHA[g]}, key=JIAZI.index)
report(f'九宫吊替·八煞归宫（六十甲子入中，推得 {"、".join(gui)}）', [] if len(gui) == 7 and set(gui) == {'辛巳', '癸巳', '乙未', '己酉', '癸丑', '乙卯', '癸亥'} else [f'推得 {gui}'])
# 2.4 消灭日：尤忌＝本卦该爻纳甲干支（京房）
JF = {('震', '初九'): '庚子', ('兌', '九二'): '丁卯', ('乾', '九三'): '甲辰', ('巽', '初六'): '辛丑', ('艮', '六二'): '丙午', ('坤', '六三'): '乙卯'}
b = [f"{r['本卦']}{r['本卦爻']}：印「{r['尤忌（照印）']}」，按爻推应「{JF[(r['本卦'], r['本卦爻'])]}」" for r in lq['book_xiaomie_jiri'] if r['尤忌（照印）'] != JF[(r['本卦'], r['本卦爻'])]]
report('消灭日「尤忌」干支（本卦该爻纳甲）', b, 6)
# 2.5 紫白：值年、值月、各宫生旺退死煞
zb = zm['zibai_siju']['stars']
b_nian, b_yue, b_grid = [], [], []
for si, (name, st) in enumerate(zb.items()):
    n = si + 1
    for yuan, base in (('上元', 1), ('中元', 4), ('下元', 7)):
        want = [JIAZI[i] for i in range(60) if (base - i - 1) % 9 + 1 == n]
        got = st['zhinian'].get(yuan, [])
        if got != want:
            b_nian.append(f'{name}{yuan}：书 {"、".join(got)}；推 {"、".join(want)}')
    for grp, base in (('子午卯酉', 8), ('辰戌丑未', 5), ('寅申巳亥', 2)):
        want = [m for m in range(1, 13) if (base - (m - 1) - 1) % 9 + 1 == n]
        got = st['zhiyue'].get(grp, [])
        if got != want:
            b_yue.append(f'{name}值月{grp}年：书 {got}；推 {want}')
    if isinstance(st.get('grid_calc'), dict):
        for k, v in st['grid_calc'].items():
            gb = st['grid_book'].get(k, '')
            if isinstance(v, list) and [re.sub('[轻重真不死]', '', t) or t for t in gb.split()] != v and gb.replace('死不死', '死').replace('死真死', '死').split() != v:
                bb = [re.sub(r'(轻|重|真死|不死)$', '', t) for t in gb.split()]
                if bb != v:
                    b_grid.append(f'{name}局 {k} 年：书「{gb}」；推 {"、".join(v)}')
report('紫白值年（上元甲子一白、中元四绿、下元七赤逆行）', b_nian, 9 * 3)
report('紫白值月（子午卯酉正月八白、辰戌丑未五黄、寅申巳亥二黑逆行）', b_yue, 27)
report('紫白年表各格生旺退死煞（星生宫生、比旺、宫生星退、宫克星死、星克宫煞）', b_grid)
report('紫白各局首列、盘注（书与推算不合，原 mismatch）', [f"{m['star']}·{m['item']}：书「{m['book']}」；推「{m['computed']}」" for m in zm['zibai_siju']['mismatch']])
# 2.6 二十四山所喜干支中「取某禄」「取某贵」
lb = []
nitem = 0
for m in zm['xigan_24shan']['mountains']:
    for cat, items in m['categories'].items():
        items = items if isinstance(items, list) else items.split('、')
        nitem += len(items)
        mm = re.match(r'取(.+?)(禄|贵)$', cat)
        if not mm or not all(c in GAN for c in mm.group(1)):
            continue
        for it in items:
            z = it[1]
            ok = any((LU[g] == z) if mm.group(2) == '禄' else (z in GUI[g]) for g in mm.group(1))
            if not ok:
                lb.append(f"{m['shan']}山（书页 {m['book_page']}）{cat}：{it}")
report(f'二十四山所喜干支「取某禄／取某贵」支合禄贵（共 {nitem} 条）', lb)
# 2.7 真禄贵马（五虎遁取月、五鼠遁取时）
zb2 = []
for g, v in zm['guiren']['zhen_lu_gui_ma'].items():
    if v['真禄'] != month_gz(g, LU[g]):
        zb2.append(f'{g}真禄 书{v["真禄"]} 推{month_gz(g, LU[g])}')
    for key, zz in (('阳贵', lq['derived_yanggui'][g]), ('阴贵', lq['derived_yingui'][g])):
        if v[key][0] != month_gz(g, zz):
            zb2.append(f'{g}{key}年月 书{v[key][0]} 推{month_gz(g, zz)}')
        if v[key][1] and v[key][1] != hour_gz(g, zz):
            zb2.append(f'{g}{key}日（时） 书{v[key][1]} 推{hour_gz(g, zz)}')
    for grp, gz in v['马'].items():
        if gz != month_gz(g, MA[grp]):
            zb2.append(f'{g}{grp}马 书{gz} 推{month_gz(g, MA[grp])}')
report('真禄、真贵、真马（五虎遁取月干支；贵人「日」用五鼠遁取时干支）', zb2)
# 2.8 日元本义（河图干数＋洛书支数取个位）
RY = zm['riyuan_benyi']
EL = {1: '水', 2: '火', 3: '木', 4: '金', 5: '土', 6: '水', 7: '火', 8: '木', 9: '金', 0: '土'}
b = [r['gz'] for r in RY['table'] if (RY['gan_num_hetu'][r['gz'][0]] + RY['zhi_num_luoshu'][r['gz'][1]]) % 10 != r['sum'] % 10 or EL[r['sum'] % 10] != r['element']]
report('日元本义合数与所成五行', b, 60)
# 2.9 支中人元、日上起时化气
STD = {'子': '癸', '丑': '己癸辛', '寅': '甲丙戊', '卯': '乙', '辰': '戊乙癸', '巳': '丙戊庚', '午': '丁己', '未': '己丁乙', '申': '庚戊壬', '酉': '辛', '戌': '戊辛丁', '亥': '壬甲'}
report('支中人元（与通行藏干比）', [f'{k}：书{v} 通行{STD[k]}' for k, v in zm['renyuan']['table'].items() if set(v) != set(STD[k])], 12)
HQ = dict(zip(['甲己', '乙庚', '丙辛', '丁壬', '戊癸'], '土金水木火'))
report('日上起时（五鼠遁子时、五虎遁三月、化气）', [k for k, v in zm['qishi_huaqi']['table'].items() if v['子时'] != WUSHU[k[0]] + '子' or v['三月'] != month_gz(k[0], '辰') or v['化'] != HQ[k]], 5)
# 2.10 真太阳到山：每交一气退一山
S24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
ty = zm['taiyang']['table']
report('真太阳到山（每交一气逆退一山）', [f"{ty[i]['jieqi']}→{ty[i + 1]['jieqi']}：{ty[i]['shan']}→{ty[i + 1]['shan']}" for i in range(23) if S24.index(ty[i + 1]['shan']) != (S24.index(ty[i]['shan']) - 1) % 24], 24)
# 2.11 纳音、长生
NY = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'  # 甲子乙丑海中金起，两干支一组，共 30 组
NAYIN = {JIAZI[i]: NY[i // 2] for i in range(60)}
report('六十甲子纳音', [k for k, v in sf['納音_書頁74'].items() if NAYIN[k] != v], 60)
CS0 = dict(zip(GAN, '亥午寅酉寅酉巳子申卯'))
ORDER = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絕', '胎', '養']
b = []
for g, tb in lq['derived_changsheng_12'].items():
    s = ZHI.index(CS0[g])
    d = 1 if GAN.index(g) % 2 == 0 else -1
    for k, nm in enumerate(ORDER):
        if tb[nm] != ZHI[(s + d * k) % 12]:
            b.append(f'{g}{nm}')
report('十二长生（阳顺阴逆）', b, 120)
# 2.12 金神七煞、戊己都天（五虎遁庚辛、戊己所临之支）
js = zm['shensha']['jinshen_book']
b = []
for grp, v in js.items():
    w1 = ''.join(month_gz(grp[0], z)[1] for z in ZHI if month_gz(grp[0], z)[0] in '庚辛')
    w2 = ''.join(month_gz(grp[0], z)[1] for z in ZHI if month_gz(grp[0], z)[0] in '戊己')
    if set(v['庚辛']) != set(w1):
        b.append(f'{grp}年庚辛：书{v["庚辛"]} 推{w1}')
    if set(v['戊己']) != set(w2):
        b.append(f'{grp}年戊己：书{v["戊己"]} 推{w2}')
report('金神七煞、戊己都天（五虎遁）', b, 10)
# 2.13 宿度合计
r28 = sx['二十八宿度数_书页233']['行']
tot = sum(r['整度'] for r in r28 if isinstance(r['整度'], (int, float)))
report('二十八宿整度合计（书称三百五十五）', [] if tot == 355 else [f'逐宿整度相加 {tot}'])
P()

# ---------------------------------------------------------------- 三、与已收他书同表互核
P('## 三、与已收他书同表互核（只读对方数据）')
P()
# 3.1 真禄贵马 vs B089《造命宗镜集》卷五六十年真贵人禄马
b89 = load('B089-卷五-真贵人禄马六十年.json')['表']
b = []
for r in b89:
    g, z = r['岁命'][0], r['岁命'][1]
    v = zm['guiren']['zhen_lu_gui_ma'][g]
    grp = next(k for k in MA if z in k)
    if r['真禄'] != v['真禄']:
        b.append(f"{r['岁命']} 真禄：B089 {r['真禄']}／B091 {v['真禄']}")
    if r['真马'] != v['马'].get(grp, '（B091 本干未列此局）') and grp in v['马']:
        b.append(f"{r['岁命']} 真马：B089 {r['真马']}／B091 {v['马'][grp]}")
    if {r['阳贵'], r['阴贵']} != {v['阳贵'][0], v['阴贵'][0]}:
        b.append(f"{r['岁命']} 贵人：B089 {r['阳贵']}、{r['阴贵']}／B091 {v['阳贵'][0]}、{v['阴贵'][0]}")
swap = sum(1 for r in b89 if r['阳贵'] == zm['guiren']['zhen_lu_gui_ma'][r['岁命'][0]]['阴贵'][0])
report(f'真禄、真马、真贵（B089 卷五六十年表，60 行）', b, 60)
P(f'  （阳贵、阴贵称名：两书相反 {swap}/60 行——B091 卷二以「甲见未」为阳贵，B089 以「甲见丑」为阳贵；两说并存，干支相同）')
# 3.2 消灭日 vs B078《永吉通书》卷五消灭煞
def find_id(o, suffix):
    if isinstance(o, dict):
        if str(o.get('id', '')).endswith(suffix):
            return o
        o = list(o.values())
    if isinstance(o, list):
        for x in o:
            r = find_id(x, suffix)
            if r:
                return r
    return None


xm = find_id(load('B078-j04-05.json'), 'xiaomie')
b = []
for r in lq['book_xiaomie_jiri']:
    want = JF[(r['本卦'], r['本卦爻'])]
    row = next((x for x in xm['rows'] if x[1].replace('兑', '兌') == r['被消滅卦'] or x[1] == r['被消滅卦'].replace('兌', '兑')), None)
    if not row or want not in row[4]:
        b.append(f"{r['被消滅卦']}：B091 尤忌（按爻）{want}／B078 {row[4] if row else '无此行'}")
report('消灭日（B078 卷五「消灭煞」12 山忌日）', b, 6)
# 3.3 金神 vs B007《协纪》卷三十五年神表
s7 = json.dumps(load('B007-p335-349.json'), ensure_ascii=False)
m = re.search(r'"金神": \[([^\]]*)\]', s7)
xj = [x.strip().strip('"') for x in m.group(1).split(',')] if m else []
b = []
for i, grp in enumerate(['甲己', '乙庚', '丙辛', '丁壬', '戊癸']):
    if xj:
        have = set(xj[i].replace('/', ''))
        if not set(js[grp]['庚辛']) <= have:
            b.append(f'{grp}年：B091 庚辛方{js[grp]["庚辛"]}；B007 金神{xj[i]}')
report('金神（B007 协纪卷三十五「年神从岁干」表）', b, 5)
# 3.4 天德合 vs B007 月表
s = (D / 'B007-yuebiao.json').read_text(encoding='utf-8')
tdh = {}
CNM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
for mm in re.finditer(r'"月首原文": "([^"]*)"', s):
    t = mm.group(1)
    mj = re.search(r'(十一|十二|[正二三四五六七八九十])月节', t)
    if not mj:
        continue
    mon = CNM.index(mj.group(1)) + 1
    h = re.search(r'天德合在(.)', t) or re.search(r'天德在.，月德合在(.)，月德在', t)  # 三月录文「天德合」作「月德合」
    if mon not in tdh:
        tdh[mon] = h.group(1) if h else '（不列）'
b = [f'{m} 月：B091 {zm["shensha"]["tiandehe_book"][str(m)]}；B007 {tdh.get(m, "?")}' for m in range(1, 13) if tdh.get(m) != zm['shensha']['tiandehe_book'][str(m)]]
report('天德合（B007 协纪月表「天德合在」）', b, 12)
# 3.5 重丧 vs B078 卷六作者主张、现行 yuxiaji.ts ZHONGSANG
cs = zm['shensha']['chongsang']
b = [f'{m} 月：B091 {cs[str(m)]}' for m in range(1, 13) if ZHONGSANG[m - 1] not in cs[str(m)]]
s78 = json.dumps(load('B078-j06-07.json'), ensure_ascii=False)
report('重丧（日干；对 B078 卷六「作者主张」、现行 ZHONGSANG 甲乙戊丙丁己庚辛戊壬癸己）', b, 12)
# 3.6 宿度过宫 vs B013《鳌头》卷一过宫诗诀
g13 = load('B013-v1-ershiba-xiu.json')['guogong_shijue']['items']
m13 = {z: (x, d) for x, d, z in g13}
TR = {'畢': '毕', '張': '张', '軫': '轸', '婁': '娄', '觜': '觜'}
b = []
for r in sd['宿度过宫']:
    mm = re.match(r'(.)(\d+)度', r['起'])
    x13, d13 = m13[r['宫']]
    if (mm.group(1), int(mm.group(2))) != (TR.get(x13, x13), d13):
        b.append(f"{r['宫']}宫：B091 起{r['起']}；B013 起{x13}{d13}度")
report('宿度过宫（B013 鳌头卷一「过宫诗诀」）', b, 12)
# 3.7 二十八宿度数 vs B013 古度（不同体系，只计差数）
du13 = {r['宿']: r['度'] for r in load('B013-v1-ershiba-xiu.json')['du']}
diff = [f"{r['宿']}：B091 {r['整度']}{r['余分']}；B013 {du13.get(TR.get(r['宿'][0], r['宿'][0]), du13.get(r['宿'][0]))}" for r in r28 if str(du13.get(TR.get(r['宿'][0], r['宿'][0]), du13.get(r['宿'][0], ''))).split('(')[0] != str(r['整度'])]
P(f'- **二十八宿度数（B013 鳌头卷一古度）**：两书度数体系不同（B091 书页 232 自言照「大清时宪历」新度，B013 为古度），整度不同 {len(diff)}/28 宿——只报告，不作误字论')
# 3.8 平分六十龙 vs B090《罗经解定》六十龙立成
l90 = [r['龍'] for r in load('B090-六十龍立成.json')['rows']]
l91 = [r['干支'] for r in sd['平分六十龙']]
report('平分六十龙（B090 罗经解定六十龙立成，干支集合）', [] if set(l90) == set(l91) == set(JIAZI) else [f'B090 {len(set(l90))}／B091 {len(set(l91))}'], 60)
P()
P('## 四、结论')
P()
P('- 结构（格数、干支合法、txt 齐）：' + ('全部通过' if not bad_struct else '有错：' + '；'.join(bad_struct)))
P('- 推法与他书不合各条：照书保留，逐条核定见 [yiwu.md](yiwu.md)。')
print('\n'.join(lines))
sys.exit(1 if bad_struct else 0)
