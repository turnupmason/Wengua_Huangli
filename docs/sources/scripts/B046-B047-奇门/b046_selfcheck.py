# B046《奇门遁甲统宗》机读表自检（STANDARD S5）：格数、干支合法、推法推得之格与表比对、与已收他书同表互核、两套起局程序互核。
# 用法：python3 -X utf8 -P -E b046_selfcheck.py [奇门遁甲统宗.docx]   （读 docs/sources/data/B046-*.json 与他书数据；给了 docx 再加逐项对原文 3 项）
# 每项打印「✓ 项名（细目）」；有一项不过即以非零退出。结果写进 docs/sources/books/B046.md「自检」一节。
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, json, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import qimen_core as Q

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
SRV = os.path.join(ROOT, 'apps', 'huangli', 'server', 'data')
SHA = '84ad7f5d3bc14d692d52600f36ddda529e04aa10d6e3a3ef07b24d27e5edc251'
J = lambda n: json.load(open(os.path.join(DATA, n), encoding='utf-8'))
GAN, ZHI, JZ = Q.GAN, Q.ZHI, Q.JZ
ok_items, fail = [], []


def check(name, cond, detail=''):
    (ok_items if cond else fail).append(name)
    print(('✓ ' if cond else '✗ ') + name + (f'（{detail}）' if detail else ''))


# ---------------------------------------------------------------- 0 文件
files = sorted(f for f in os.listdir(DATA) if f.startswith('B046-') and f.endswith('.json'))
check('B046 机读表 10 份且各有同名 .txt', len(files) == 10 and all(os.path.exists(os.path.join(DATA, f[:-5] + '.txt')) for f in files), ', '.join(f[5:-5] for f in files))
src_ok = all(J(f)['来源']['sha256'] == SHA and J(f)['来源']['段数'] == 221 for f in files if '来源' in J(f))
check('各表来源 sha256 与段数＝交付本（221 段）', src_ok)
check('各表带状态标记（授权默认审定）', all('授权默认审定' in json.dumps(J(f), ensure_ascii=False)[:20000] for f in files))

# ---------------------------------------------------------------- 1 起局（qiju）
qj = J('B046-qiju.json')
t = qj['节气局数']['表']
check('节气局数 24 气×上中下，局 1–9', len(t) == 24 and all(1 <= t[k][y] <= 9 for k in t for y in '上中下'))
check('冬至至芒种阳遁、夏至至大雪阴遁', all(t[k]['遁'] == ('阳' if i < 12 else '阴') for i, k in enumerate(Q.QI24)))
check('节气局数＝qimen_core.JU（推法用表）', all([t[k][y] for y in '上中下'] == list(Q.JU[k]) for k in Q.QI24))
cnt = {}
for k in Q.QI24:
    for y in '上中下':
        cnt[t[k]['遁'] + str(t[k][y])] = cnt.get(t[k]['遁'] + str(t[k][y]), 0) + 1
check('阴阳 18 局各用 4 次（72 元）', len(cnt) == 18 and set(cnt.values()) == {4})
check('三元上中下局数相差 6（三元同宫三局）', all(len({(t[k]['上'] - 1) % 3, (t[k]['中'] - 1) % 3, (t[k]['下'] - 1) % 3}) == 1 for k in t))
old = J('B046-qimen-tables.json')['节气局数']
check('与旧表 qimen-tables 节气局数一致', all(old[k] == [t[k][y] for y in '上中下'] for k in Q.QI24 if k in old) and sum(k in old for k in Q.QI24) == 24)
b47 = J('B047-qimen-tables.json')
d18 = qj['地盘十八局（推）']['表'] if '表' in qj['地盘十八局（推）'] else {k: v for k, v in qj['地盘十八局（推）'].items() if k[:1] in '阳阴'}
check('地盘十八局 18 局、每局九宫恰为戊己庚辛壬癸丁丙乙', len(d18) == 18 and all(sorted(v.values()) == sorted(Q.SEQ) for v in d18.values()))
check('地盘十八局＝qimen_core.dipan', all({int(g): s for g, s in d18[k].items()} == Q.dipan(k[0] == '阳', int(k[1])) for k in d18))

# ---------------------------------------------------------------- 2 1 080 盘两套程序互核
pj = J('B046-qimen-1080ju.json')
n_pan, diff = 0, []
for ju, JJ in pj['局'].items():
    yang, k = ju[0] == '阳', int(ju[1])
    for sh, P in JJ['时'].items():
        n_pan += 1
        p = Q.pan(yang, k, Q.JZI[sh])
        for g, cell in P['宫'].items():
            g = int(g)
            if g == 5:
                continue
            di, tian, men, shen = cell.split('/')
            mine = p['di'][g] + '/' + p['tian'][g][0] + p['tian'][g][1] + '/' + p['men'][g] + '/' + p['shen'][g]
            if cell != mine:
                diff.append((ju, sh, g, cell, mine))
        if P['值符'] != p['zhifu'] or P['值使'] != p['zhishi']:
            diff.append((ju, sh, '符使', P['值符'], P['值使']))
check('1 080 盘：18 局×60 时', n_pan == 1080 and len(pj['局']) == 18)
check('1 080 盘：知识库 qimen_pan.py 旧算与 qimen_core.py 新算逐宫逐时全同（地盘、星、天盘干、门、神、符使）', not diff, f'{n_pan * 8} 宫格，不合 {len(diff)}' + (f'，首例 {diff[0]}' if diff else ''))
check('1 080 盘旧自检 35 项全过', all(x['通过'] for x in pj['自检']) and len(pj['自检']) == 35, str(len(pj['自检'])))

# ---------------------------------------------------------------- 3 格局（geju）
gj = J('B046-geju.json')
check('四十格 40 格', gj['格数'] == 40 and len(gj['四十格']) == 40)
check('四十格每格有类别与原文条件（只「十干之符」有名无文，类别未详，Y46-07）', [g['名'] for g in gj['四十格'] if not (g['类'] in ('吉', '凶') and g['原文条件'])] == ['十干之符'])

# ---------------------------------------------------------------- 4 凶时（xiongshi）
xs = J('B046-xiongshi.json')
KE, SH = Q.KE, Q.SHENG
wby = xs['五不遇时']['推（时干克日干、阳克阳阴克阴）']
check('五不遇：十干按「时干克日干、阴阳同」推', all(KE[Q.WX_GAN[wby[g]]] == Q.WX_GAN[g] and GAN.index(wby[g]) % 2 == GAN.index(g) % 2 for g in GAN))
check('五不遇：歌所列五干（甲庚乙辛丙壬丁癸戊甲）合推法', all(wby[g] == v for g, v in xs['五不遇时']['歌所列'].items()))
x7 = json.load(open(os.path.join(SRV, 'B007-p269-305.json'), encoding='utf-8'))
r7 = x7['五不遇时']
check('五不遇：与《协纪》（B007 p289）克日之时干逐干相同', [wby[g] for g in r7['cols']] == r7['rows']['克日之时干'])
check('五不遇：五鼠遁所得时辰与《协纪》同（协纪附表己日漏乙亥，本表全举）', all(set(h[1] for h in xs['五不遇时']['时辰（五鼠遁全举）'][g]) >= set(r7['rows']['五鼠遁所得时辰(笔记者推算)'][i]) for i, g in enumerate(GAN)))
MU = {'木': '未', '火': '戌', '金': '丑', '水': '辰'}
check('时干入墓四时＝五行墓（木未火戌金丑水辰）', all(MU[Q.WX_GAN[g[0]]] == g[1] for g in xs['时干入墓']['表']) and len(xs['时干入墓']['表']) == 4)
DOOR_WX = {'休': '水', '生': '土', '伤': '木', '杜': '木', '景': '火', '死': '土', '惊': '金', '开': '金'}
po = {m: sorted(g for g in (1, 2, 3, 4, 6, 7, 8, 9) if KE[DOOR_WX[m]] == Q.WX_GONG[g]) for m in DOOR_WX}
check('门迫「推」＝门五行克宫五行', all(sorted(xs['门迫']['推（门克宫）'][m]) == po[m] for m in po))
check('门迫原文表只缺伤临二、景临七（Y46-12）', all(set(xs['门迫']['表'][m]) <= set(po[m]) for m in po) and [(m, g) for m in po for g in po[m] if g not in xs['门迫']['表'][m]] == [('伤', 2), ('景', 7)])
pz = xs['十干迫制']['表']
check('十干迫制＝宫五行克干五行', all(sorted(v) == sorted(g for g in (1, 2, 3, 4, 6, 7, 8, 9) if KE[Q.WX_GONG[g]] == Q.WX_GAN[k[0]]) for k, v in pz.items()))
XING = {'子': '卯', '丑': '戌', '寅': '巳', '卯': '子', '辰': '辰', '巳': '申', '午': '午', '未': '丑', '申': '寅', '酉': '酉', '戌': '未', '亥': '亥'}
ZG = {'子': 1, '丑': 8, '寅': 8, '卯': 3, '辰': 4, '巳': 4, '午': 9, '未': 2, '申': 2, '酉': 7, '戌': 6, '亥': 6}
check('六仪击刑：旬首支所刑之支所在宫', all(ZG[XING[x[1]]] == g for x, g in xs['六仪击刑']['表'].items()))
sd = x7['四大吉时(四煞没时)']['rows']
fixed = xs['太阳临时（四煞没时）']['据B007改']
check('太阳临时（据 Y46-22 改作甲庚丙壬后）与《协纪》四大吉时孟仲季逐月同', all(set(sd[m][1]) == set(fixed['四孟月' if i % 3 == 0 else '四仲月' if i % 3 == 1 else '四季月']) for i, m in enumerate(sd)))
check('太阳临时原文「甲申丙壬」与改作只差一字', sum(a != b for a, b in zip(xs['太阳临时（四煞没时）']['表（原文）']['四孟月'], fixed['四孟月'])) == 1)

# ---------------------------------------------------------------- 5 旺相（wangxiang）
wx = J('B046-wangxiang.json')
bm = wx['八门八节旺相']
seq, doors = bm['序'], list('休生伤杜景死惊开')
check('八门八节旺相：冬至行与原文同，余七节依次轮转', all(bm['推（全表）'][j][doors[(i + k) % 8]] == seq[k] for i, j in enumerate(['冬至', '立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬']) for k in range(8)) and bm['推（全表）']['冬至'] == bm['原文冬至行'])
MW = {'正、二月': '木', '四、五月': '火', '七、八月': '金', '十、十一月': '水', '三六九十二月': '土'}
STAR_WX = {'天蓬': '水', '天芮': '土', '天冲': '木', '天辅': '木', '天禽': '土', '天心': '金', '天柱': '金', '天任': '土', '天英': '火'}
inv = {v: k for k, v in MW.items()}
ok = True
for s, row in wx['九星旺相']['推（全表）'].items():
    w = STAR_WX[s]
    want = {'旺（子月，我生）': inv[SH[w]], '相（本月，同类）': inv[w], '死（父母月，生我）': inv[[a for a in SH if SH[a] == w][0]], '囚（鬼月，克我）': inv[[a for a in KE if KE[a] == w][0]], '废（妻月，我克）': inv[KE[w]]}
    ok &= row == want
check('九星旺相九星×五气按「子月旺、本月相、父母月死、鬼月囚、妻月废」推，天蓬与原文例同', ok and len(wx['九星旺相']['推（全表）']) == 9)
ZW = {'亥子': '水', '寅卯': '木', '巳午': '火', '申酉': '金', '辰戌丑未': '土'}
zinv = {v: k for k, v in ZW.items()}
yq = wx['八门余气（卷十一）']['推（全表）']
check('八门余气：当时旺、我生相、我克休、克我囚、生我废（休门与原文例同）', all(yq[m + '门'] == {'旺（当时）': zinv[w], '相（我生）': zinv[SH[w]], '休（我克）': zinv[KE[w]], '囚（克我）': zinv[[a for a in KE if KE[a] == w][0]], '废（生我）': zinv[[a for a in SH if SH[a] == w][0]]} for m, w in DOOR_WX.items()))
wt = wx['五行四时旺相休囚（卷三）']['表']
SEA = {'春': '木', '夏': '火', '秋': '金', '冬': '水'}
check('五行四时：本书相＝当令、旺＝当令所生（与段 46 体系一贯，Y46-32）', all(wt[s]['相'] == w and wt[s]['旺'] == SH[w] for s, w in SEA.items()))

# ---------------------------------------------------------------- 6 年月日家（nianyueri）
ny = J('B046-nianyueri.json')
nian = ny['年家奇门']['推（年干支所落宫＝年紫白入中星）']
STARS = '一二三四五六七八九'


def nian_zibai(year):  # 永宁通书年白：1864 上元甲子一白，逐年逆行（同 apps/huangli/server/yuxiaji.ts nianZibai 的规则，这里独立重写）
    return (0 - (year - 1864)) % 9 + 1


bad = [y for y in range(1864, 2044) if nian[['上元', '中元', '下元'][(y - 1864) // 60]][JZ[(y - 4) % 60]] != nian_zibai(y)]
check('年家奇门：年干支所落宫＝年紫白入中星（1864–2043 逐年 180 年）', not bad, f'不合 {len(bad)}')
yue = ny['月家奇门']['推（月建所落宫＝月紫白入中星）']
CM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
bad = [(g, m) for g in JZ for i, m in enumerate(CM) if yue[g][m]['入中星'] != ((({'子午卯酉': 8, '辰戌丑未': 5, '寅申巳亥': 2}[[k for k in ('子午卯酉', '辰戌丑未', '寅申巳亥') if g[1] in k][0]] - 1 - i) % 9) + 1)]
check('月家奇门（本书五年一段分三元）与通行月紫白（子午卯酉年正月八白、辰戌丑未五黄、寅申巳亥二黑，逆行）60 年×12 月：只戊癸年十一、十二月 24 格不同（Y46-51）', len(bad) == 24 and all(g[0] in '戊癸' and m in ('十一', '十二') for g, m in bad), f'不同 {len(bad)}')
ry = ny['月家奇门']['年分三元（每五年一段）']
grp = re.findall('(..)[至之](..)', ny['月家奇门']['原文'])
check('月家奇门原文 12 段年份与「每五年一段、上中下循环」逐年相合', len(grp) >= 12 and all(ry[a] == ry[b] and Q.JZI[b] - Q.JZI[a] == 4 for a, b in grp[:12]))
ql = ny['日奇起青龙（黄黑道）']['推（日支→时支→神）']
hd = x7['黄道黑道']
cols = [c.split('(')[0].replace('元武', '玄武') for c in hd['cols']]
bad = [(z, h) for z in ZHI for h in ZHI if ql[z][h] != cols[hd['rows'][[k for k in hd['rows'] if z in k][0]].index(h)]]
check('日奇起青龙（日支→时）与《协纪》黄道黑道表 12×12 逐格同', not bad, f'不合 {len(bad)}')
bz = ny['宝和义制伏']['推（六十干支）']
check('宝和义制伏 60 干支；原文例 10 个全合', len(bz) == 60 and all(bz[g] == c for c, gs in ny['宝和义制伏']['原文例'].items() for g in gs))
check('宝和义制伏各类数：宝义制伏各 12、和 12', sorted(list(bz.values()).count(c) for c in '宝和义制伏') == [12] * 5)
er = J('B066-erdun.json')['charts']
RT = {'宝': '宝', '义': '义', '专': '和', '和': '和', '制': '制', '伐': '伏', '伏': '伏'}
pairs = [(c['day'], RT.get(c['riti'], c['riti'])) for c in er]
check('宝和义制伏与 B066《八门九星阴阳二遁》120 图「日体」逐日同（专＝和、伐＝伏）', len(pairs) == 120 and all(bz[d] == r for d, r in pairs), f'{len(pairs)} 图')
su = json.load(open(os.path.join(SRV, 'B013-v3-jiri.json'), encoding='utf-8'))
s = json.dumps(su, ensure_ascii=False)
m = re.search(r'"六壬理訟":\s*\{[^{}]*\}', s)
lists = re.findall(r'\[([^\]]*)\]', m.group(0)) if m else []
if len(lists) >= 2:
    zr = set(re.findall('[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', lists[0]))
    fr = set(re.findall('[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', lists[1]))
    check('《鳌头》公庭诉讼六壬理讼制日、伐日（现行 yuxiaji.ts 所用）都落在本书「制」「伏」类', all(bz[g] == '制' for g in zr) and all(bz[g] == '伏' for g in fr), f'制 {len(zr)}、伐 {len(fr)}')
else:
    check('《鳌头》六壬理讼表找到', False)
dx = ny['德刑']['表']
d47 = b47['三甲刑德开阖']['刑德']
JIE = {'艮': '立春', '震': '春分', '巽': '立夏', '离': '夏至', '坤': '立秋', '兑': '秋分', '乾': '立冬', '坎': '冬至'}
check('德刑八宫与 B047「三甲刑德开阖」逐节同', all([dx[g]['德'], dx[g]['刑']] == d47[JIE[g]] for g in dx) and len(dx) == 8)
check('德刑：刑＝德之冲', all((ZHI.index(v['德']) - ZHI.index(v['刑'])) % 12 == 6 for v in dx.values()))
wf = ny['日奇布五符']['推（日干→十二支）']
LU = {'甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子'}
check('日奇布五符：本日干禄上起五符（十干禄与通行同）', all(wf[g][LU[g]] == '五行（符）' and len(wf[g]) == 12 for g in GAN))
rj = ny['日家奇门']['推（六十日）']
yangs = {c['day']: [p for p, v in c['palaces'].items() if v.get('men') == '休'][0] for c in er if c['dun'] == '阳'}
check('日家奇门休门所在宫与 B066 阳遁 60 图休门同（阴遁本书不分，Y46-19 并存）', all(Q.GONG[yangs[g]] == rj[g]['休门所在宫'] for g in yangs) and len(yangs) == 60)
ts = ny['太岁十二神（卷十二）']['推（岁支→方位支）']
check('太岁十二神：岁破＝冲太岁、太岁＝本支、十二神各一支', all(ts[z][z] == '太岁' and ts[z][ZHI[(ZHI.index(z) + 6) % 12]] == '岁破' and len(set(ts[z].values())) == 12 for z in ZHI))

# ---------------------------------------------------------------- 7 兵占（bingzhan）
bz2 = J('B046-bingzhan.json')
rows = bz2['年家孤虚方位']['行']
gu = lambda r: all((ZHI.index(r[0][i]) - ZHI.index(r[1][i])) % 12 == 1 for i in range(12))
check('年家孤虚：年孤＝年运前一位、年虚＝孤之冲', gu((rows['年运'], rows['年孤'])) and all((ZHI.index(a) - ZHI.index(b)) % 12 == 6 for a, b in zip(rows['年孤'], rows['年虚'])))
check('年家孤虚：月孤、日孤之虚亦为孤冲', all(all((ZHI.index(a) - ZHI.index(b)) % 12 == 6 for a, b in zip(rows[x + '孤'], rows[x + '虚'])) for x in '月日'))
check('游都鲁都对冲', all((ZHI.index(v['游都']) - ZHI.index(v['鲁都'])) % 12 == 6 for v in bz2['游都鲁都']['表'].values()))
check('天目＝旬中庚日、地耳＝旬中戊日', all(Q.JZI[v] // 10 == Q.JZI[k] // 10 and v[0] == '庚' for k, v in bz2['天目']['表'].items()) and all(Q.JZI[v] // 10 == Q.JZI[k] // 10 and v[0] == '戊' for k, v in bz2['地耳']['表'].items()))
check('旬中地丙日＝旬中丙日之支', all(JZ[Q.JZI[k] + 2][1] == v for k, v in bz2['旬中地丙日']['表'].items()))
dj = bz2['大将军']['表']
check('大将军四格照原文解析（寅卯辰巳、巳午未卯、申酉戌午、亥子丑酉；「巳」Y46-21 据 B047、协纪作子）', dj['巳午未'] == '卯' and dj['申酉戌'] == '午' and dj['亥子丑'] == '酉' and dj['寅卯辰'] == '巳')

# ---------------------------------------------------------------- 7b 旧表 qimen-tables 与新表互核；给了 docx 再逐项对原文
qt = J('B046-qimen-tables.json')
check('旧表门迫＝新表门迫原文表', all(qt['门迫'][m] == xs['门迫']['表'][m] for m in DOOR_WX))
check('旧表德刑＝新表德刑（八节）', all(qt['德刑'][JIE[g]] == [v['德'], v['刑']] for g, v in dx.items()))
check('旧表八门执事歌＝新表', {k: v for k, v in qt['八门执事歌'].items() if not k.startswith('_')} == bz2['八门执事歌']['表'])
check('旧表年家孤虚（年）＝新表年运、年孤、年虚', all(qt['年家孤虚']['年'][z] == [rows['年孤'][i], rows['年虚'][i]] for i, z in enumerate(rows['年运'])))
check('旧表太岁十二神序＝新表', qt['太岁十二神']['序'] == ny['太岁十二神（卷十二）']['序'])
check('旧表八门旺相当令门＝新表全表旺门', all(bm['推（全表）'][j][qt['八门旺相'][j]] == '旺' for j in bm['推（全表）']))
check('旧表八将会八门 8 将×8 门＝64 条', sum(len(v) for k, v in qt['八将会八门'].items() if not k.startswith('_')) == 64)
if len(sys.argv) > 1:
    from extract import read_docx
    TT = ''.join(read_docx(sys.argv[1])[0])

    def leaves(v):
        if isinstance(v, str):
            yield v
        elif isinstance(v, list):
            for x in v:
                yield from leaves(x)
        elif isinstance(v, dict):
            for k, x in v.items():
                if not k.startswith('_'):
                    yield from leaves(x)
    # 类神全录逐项照录名目；下列为录入时压缩的短语（义同原文、字有省并），逐条对过原文，列名在此
    GAI = {'中央土', '性清高厚重', '性虚伪巧诈', '钱货（得奇得门无妨）', '污秽臭气', '虚幻勾曲', '西方金', '阴佑之神，能为祯祥护持', '正直无私、性气难驯', '阴霖露雨', '霜雪冰冻',
           '东方木', '工巧技艺', '聪明躁急、巧辩反复', '坤（万物之母）', '乾金（万物之父）', '刚健不测', '首脑股肋', '旋转活动、有声有足之物', '（原文无，另有「必待秋风方能扶摇直上」）', '喜庆、迁官'}
    its = list(leaves(qt['类神全录']))
    nv = [x for x in its if x.split('（Y46-48')[0] not in TT]
    check('类神全录逐项见于交付本原文（除录入压缩短语 21 种，逐条对过）', set(nv) <= GAI, f'{len(its)} 项，原文逐字 {len(its) - len(nv)}，压缩 {len(nv)}' + (f'，未列名 {sorted(set(nv) - GAI)}' if set(nv) - GAI else ''))
    q3 = list(leaves(qt['三奇喜怒']))
    check('三奇喜怒象名见于原文（「玉兔暗风（入墓）」「乘旺火炎」为原文短句之省）', all(x in TT or x in ('玉兔暗风（入墓）', '乘旺火炎') for x in q3), f'{len(q3)} 项')
    TS = re.sub(r'\s+', ' ', TT)
    check('四十格原文条件逐格见于原文（空白归一）', all(g['原文条件'] in TS for g in gj['四十格'] if g['原文条件']))

# ---------------------------------------------------------------- 8 例盘（lipan）与疑误（yiwu）
lp = J('B046-lipan.json')
yw = J('B046-yiwu.json')
ids = {r['编号'] for r in yw['条目']}
check('例盘条数与全合数（31 条；不合者都指向疑误条）', lp['条数'] == 31 and all(r['全合'] or r.get('疑误') in ids for r in lp['例盘']), f"全合 {lp['全合条数']}")
check('例盘引文逐字见于原段', all('逐字见于段' in r['原文核对'] for r in lp['例盘']))
CATS = {'据他书改作', '据本书他处改作', '两说并存', '无从核定'}
check('疑误编号不重、类别只用四种', len(ids) == yw['条数'] and all(r['结论类别'] in CATS for r in yw['条目']), f"{yw['条数']} 条 {yw['分类']}")
check('疑误结论无「照录」「待人工」「待核」空白', not [r['编号'] for r in yw['条目'] if re.search('照录|待人工|待核', r['结论'])])
check('无从核定者都写明已看过之书', all(re.search('已看过|已查|已逐|无从核定（交付本', r['结论'] + r['依据']) for r in yw['条目'] if r['结论类别'] == '无从核定'))
check('缺字「*」36 处逐处有结论（Y46-48-01～36）', sum(1 for r in yw['条目'] if r['编号'].startswith('Y46-48-')) == 36)

print(f'\n合计 {len(ok_items) + len(fail)} 项：通过 {len(ok_items)}，不过 {len(fail)}')
sys.exit(1 if fail else 0)
