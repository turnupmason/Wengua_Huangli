"""B081《中华择吉》机读数据自检（S5）。在仓库根目录跑：
    python -X utf8 -P -E docs/sources/scripts/B081-中华择吉/check.py
查四类：①格数、干支合法；②可推的格与推法比对；③三份旧 json 与知识库表互核；④与已收他书同表互核
（B008 星历考原、B083 所收协纪用事、B013 鳌头不将、B084 择吉通书、现行 server/yuxiaji.ts 所据《玉匣记》等）。
「预期」项是书本身的印误或与他书两说，已在 books/B081.md 第六节逐条下结论；脚本只核对它们仍在、且没有别的意外差异。
"""
import glob, json, re
from collections import Counter

D = 'docs/sources/data/'
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
GZ = re.compile(f'[{G}][{Z}]')
WX_G = dict(zip(G, '木木火火土土金金水水'))
WX_Z = dict(zip(Z, '水土木木土火火土金金土水'))
NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'  # 每两干支一纳音（甲子乙丑海中金起）
ny = lambda gz: NAYIN[JZ.index(gz) // 2]
OUT, BAD = [], []


def ok(name, cond, detail=''):
    (OUT if cond else BAD).append(f"{'✓' if cond else '✗'} {name}{('：' + detail) if detail else ''}")


def T(tid):
    for f in glob.glob(D + 'B081-ch*.json'):
        for t in json.load(open(f, encoding='utf-8'))['tables']:
            if t['id'] == tid:
                return t
    raise KeyError(tid)


def row(t, name):
    return next(r for r in t['rows'] if r[0].startswith(name))


zi = lambda s: re.findall(f'[{Z}]', s)
gzs = lambda s: GZ.findall(s)

# ---------- ① 格数、干支合法
tot_t = tot_c = 0
for f in sorted(glob.glob(D + 'B081-*.json')):
    s = open(f, encoding='utf-8').read()
    d = json.loads(s)
    if 'tables' in d:  # 通天窍格内是「甲卯」之类二十四山名，不是干支，不查
        s = json.dumps([t for t in d['tables'] if '通天窍' not in t['title']], ensure_ascii=False)
    bad = [g for g in GZ.findall(s) if g not in JZ]
    if 'tables' in d:
        n = len(d['tables']); c = sum(len(r) for t in d['tables'] for r in t['rows'])
        tot_t += n; tot_c += c
        short = [t['id'] for t in d['tables'] if any(len(r) != len(t['header']) for r in t['rows'])]
        OUT.append(f"· {f.split('/')[-1]}：{n} 表，{c} 格；行宽与表头不齐的表 {short or '无'}")
    # 「己庚」等不成干支者不被正则抓到；这里只查抓到的两字组合阴阳是否相配
    ok(f"{f.split('/')[-1]} 干支阴阳相配", not bad, '、'.join(sorted(set(bad))))
OUT.append(f'· 章表合计 {tot_t} 表 {tot_c} 格')

# ---------- ② 推法比对
# 黄道十二时神（p92）：子午日青龙在申，每日进两位
SHEN = ['青龙', '明堂', '天刑', '朱雀', '金匮', '宝光', '白虎', '玉堂', '天牢', '元武', '司命', '勾陈']
start = lambda z: (Z.index('申') + 2 * (Z.index(z) % 6)) % 12
calc = {s: [Z[(start(z) + k) % 12] for z in Z] for k, s in enumerate(SHEN)}
t = T('B081-04-01')
ok('04-01 黄道时神 144 格 = 推法', all(row(t, s)[1:] == calc[s] for s in SHEN))
t = T('B081-05-09')
diff = [(s, Z[i]) for s in SHEN for i in range(12) if row(t, s)[i + 1] != calc[s][i]]
ok('05-09 p128 时神黄道 12 行与推法只差天刑、司命 8 格（预期印误，第六节 Y-c19）', sorted(diff) == sorted(
    [('天刑', z) for z in '寅卯申酉'] + [('司命', z) for z in '辰巳戌亥']), str(diff))
LIUHE = dict(zip(Z, '丑子亥戌酉申未午巳辰卯寅'))
HAI = dict(zip(Z, '未午巳辰卯寅丑子亥戌酉申'))
XING = dict(zip(Z, '卯戌巳子辰申午丑寅酉未亥'))
MA = {z: '寅亥申巳'[Z.index(z) % 4] for z in Z}
ok('05-09 日马/日合/日破/日害/日刑 = 推法', row(t, '日马')[1:] == [MA[z] for z in Z] and row(t, '日合')[1:] == [LIUHE[z] for z in Z]
   and row(t, '日破')[1:] == [Z[(i + 6) % 12] for i in range(12)] and row(t, '日害')[1:] == [HAI[z] for z in Z]
   and row(t, '日刑')[1:] == [XING[z] for z in Z] and row(t, '日建')[1:] == list(Z))
# 诸日起吉时歌（p158，整理者据口诀推）与 p92 表一致（天德=宝光、玄武=元武）
t = T('B081-06-11')
m = {'天德': '宝光', '玄武': '元武'}
good = all(calc[m.get(r[k], r[k])][Z.index(r[0][0])] == Z[k - 1] for r in t['rows'] for k in range(1, 13))
ok('06-11 吉时歌全表与 04-01 一致', good)
# 旬空
t = T('B081-04-05')
ok('04-05 旬空 = 推法', all(''.join(zi(r[1])) == Z[(Z.index(r[0][1]) - 2) % 12] + Z[(Z.index(r[0][1]) - 1) % 12] for r in t['rows']))
# 五鼠遁（日起子时）、五虎遁（年起寅月）
for tid in ('B081-02-07', 'B081-02-11'):
    t = T(tid)
    ok(f'{tid[5:]} 五鼠遁 = 推法', all(gzs(r[1])[0] == G[(G.index(r[0][0]) % 5) * 2] + '子' for r in t['rows']), str(t['rows']))
t = T('B081-02-10')
ok('02-10 五虎遁 = 推法', all(gzs(r[1])[0] == G[(G.index(r[0][0]) % 5 * 2 + 2) % 10] + '寅' for r in t['rows']), str(t['rows']))
# 六十甲子序号、纳音
t = T('B081-02-08')
seq = [c for r in t['rows'] for c in r[1:] if GZ.fullmatch(c)]
ok('02-08 六十甲子序号表 60 个依次', seq == JZ, f'{len(seq)} 个')
t = T('B081-02-09')
pairs = [(r[k], r[k + 1]) for r in t['rows'] for k in (0, 2) if GZ.search(r[k])]
nbad = [(g, n) for gg, n in pairs for g in gzs(gg) if ny(g) not in n]
ok('02-09 纳音表 = 标准纳音', not nbad and len({g for gg, _ in pairs for g in gzs(gg)}) == 60, str(nbad[:5]))
# 寄生十二宫：阳干顺、阴干逆
t = T('B081-02-18')
CS = {'甲': '亥', '丙': '寅', '戊': '寅', '庚': '巳', '壬': '申', '乙': '午', '丁': '酉', '己': '酉', '辛': '子', '癸': '卯'}
gans = [re.match(f'[{G}]', h).group() for h in t['header'][1:]]
bad = [(t['rows'][i][0], g, t['rows'][i][k + 1]) for i in range(12) for k, g in enumerate(gans)
       if t['rows'][i][k + 1][:1] != Z[(Z.index(CS[g]) + (i if G.index(g) % 2 == 0 else -i)) % 12]]
ok('02-18 寄生十二宫 120 格 = 阳顺阴逆推法', not bad, str(bad[:4]))
# 年三杀、三杀月：三合局所克之方
SAN = {'申子辰': '巳丙午丁未', '寅午戌': '亥壬子癸丑', '亥卯未': '申庚酉辛戌', '巳酉丑': '寅甲卯乙辰'}
t = T('B081-03-01')
bad = [r[0] for r in t['rows'] if ''.join(re.findall(f'[{G}{Z}]', r[1].split('（')[0])) != SAN[r[0][:3]]]
ok('03-01 年三杀印本只寅午戌一行首字不合（印「寅」应「亥」，预期 Y-b7）', bad == ['寅午戌年'], str(bad))
t = T('B081-03-02')
ok('03-02 三杀月 = 推法', all(''.join(re.findall(f'[{G}{Z}]', r[1])) == SAN[r[0][:3]] for r in t['rows']))
# 月将、四大吉时（协纪：将在孟甲丙庚壬，仲癸乙丁辛，季艮巽坤乾）
t = T('B081-04-02')
ok('04-02 月将 = 正月亥逆行', row(t, '月将')[1:] == [Z[(11 - i) % 12] for i in range(12)] and row(t, '月建')[1:] == [Z[(2 + i) % 12] for i in range(12)])
t = T('B081-04-03')
cls = lambda z: '孟' if z in '寅申巳亥' else ('仲' if z in '子午卯酉' else '季')
want = [{'孟': '甲丙庚壬', '仲': '癸乙丁辛', '季': '艮巽坤乾'}[cls(Z[(11 - i) % 12])] for i in range(12)]
ok('04-03 逐月四大吉时 = 协纪「将在孟仲季」（表对、正文孟仲季配支说反，预期 Y-c1）', all(sorted(t['rows'][0][i]) == sorted(want[i]) for i in range(12)))
# 动土凶日月表
t = T('B081-04-06')
mk = lambda f: [f(i) for i in range(12)]
ok('04-06 三邻亡/宅蛇/八十二神/飞鹿/鬼神尾造 = 推法',
   row(t, '三邻亡')[1:] == mk(lambda i: '亥寅午'[i % 3]) and row(t, '宅蛇')[1:] == mk(lambda i: '丑辰戌'[i % 3])
   and row(t, '八十二神')[1:] == mk(lambda i: Z[(7 + i) % 12]) and row(t, '飞鹿')[1:] == mk(lambda i: Z[(4 + i) % 12])
   and row(t, '鬼神尾造')[1:] == mk(lambda i: '申寅巳亥'[i // 3]))
# 刀砧血刃：年干五合同；年支表周期
t = T('B081-04-07')
ok('04-07 隐伏/千金血刃 甲己乙庚丙辛丁壬戊癸同', all(r[1 + k] == r[6 + k] for r in t['rows'] for k in range(5)))
t = T('B081-04-08')
ok('04-08 五子打劫六年一周、山家火血四年一周、刀砧八年一周', row(t, '五子打劫')[1:7] == row(t, '五子打劫')[7:13]
   and row(t, '山家火血')[1:5] * 3 == row(t, '山家火血')[1:13] and row(t, '山家刀砧')[1:5] == row(t, '山家刀砧')[9:13])
# 天一神、胎神、噩神天数
for tid, n in (('B081-04-09', 60), ('B081-04-11', 60), ('B081-04-13', 60)):
    t = T(tid)
    s = sum(int(re.match(r'\d+', r[-1]).group()) for r in t['rows'] if re.match(r'\d+', r[-1]))
    ok(f'{tid[5:]} 各段天数合计 {n}', s == n, str(s))
# 天一神各段起日相接
t = T('B081-04-09')
st = [gzs(r[0])[0] for r in t['rows']]; ds = [int(re.match(r'\d+', r[2]).group()) for r in t['rows']]
ok('04-09 天一神各段起日 = 前段起日＋天数', all(JZ[(JZ.index(st[i]) + ds[i]) % 60] == st[(i + 1) % len(st)] for i in range(len(st))))
t = T('B081-04-11')
st = [gzs(r[0])[0] for r in t['rows']]; ds = [int(re.match(r'\d+', r[2]).group()) for r in t['rows']]
ok('04-11 胎神各段起日相接（60 日一周）', all(JZ[(JZ.index(st[i]) + ds[i]) % 60] == st[(i + 1) % len(st)] for i in range(len(st))))
# 通天窍、走马六壬、四利三元
t = T('B081-04-14')
SHENG = {'寅午戌年': '寅', '巳酉丑年': '巳', '申子辰年': '申', '亥卯未年': '亥'}
ok('04-14 通天窍 迎财 = 三合长生、大吉 = 其冲', all(zi(row(t, '迎财')[k])[0] == SHENG[h] and zi(row(t, '大吉')[k])[0] == Z[(Z.index(SHENG[h]) + 6) % 12]
                                       for k, h in enumerate(t['header'][1:], 1)))
t = T('B081-04-15')
ok('04-15 走马六壬 子年起辰午申戌子寅、逐年退一', all(row(t, n)[1 + i] == Z[(Z.index(s0) - i) % 12] for n, s0 in zip(['天罡', '胜光', '传送', '河魁', '神后', '功曹'], '辰午申戌子寅') for i in range(12)))
t = T('B081-04-16')
r4 = t['rows']
ok('04-16 四利三元 太阳+1 太阴+3 龙德+7 福德+9', all(r4[j][1 + i] == Z[(i + o) % 12] for j, o in enumerate((1, 3, 7, 9)) for i in range(12)))
# 十二直、岁德、金神
t = T('B081-05-05')
JC = '建除满平定执破危成收开闭'
ok('05-05 十二直 144 格 = 推法', all(row(t, c)[1 + i] == Z[(2 + i + k) % 12] for k, c in enumerate(JC) for i in range(12)))
t = T('B081-05-03')
ok('05-03 岁德 阳干自处阴干取合', row(t, '岁德')[1:] == [g if G.index(g) % 2 == 0 else G[(G.index(g) + 5) % 10] for g in G])
t = T('B081-05-04')
ok('05-04 金神 五合干同', all(t['rows'][0][1 + k] == t['rows'][0][6 + k] for k in range(5)))
# 八专、十方墓 五行（干/支）
t = T('B081-05-07')
bad = [(g, r) for g, r in zip(t['header'][1:], t['rows'][0][1:]) if WX_G[g[0]] + WX_Z[g[1]] != r]
ok('05-07 八专 12 日五行 = 干支五行', not bad, str(bad))
t = T('B081-05-08')
bad = [(g, r) for g, r in zip(t['header'][1:], t['rows'][0][1:]) if WX_G[g[0]] + WX_Z[g[1]] != r[:2]]
ok('05-08 十方墓 只癸巳印「水土」（预期 Y-c18，应水火）', [b[0] for b in bad] == ['癸巳'], str(bad))
# 日干时神：日禄、五不遇、路空
t = T('B081-05-10')
LU = '寅卯巳午巳午申酉亥子'
ok('05-10 日禄', row(t, '日禄')[1:] == list(LU))
wby = []
for g in G:  # 时干克日干、同阴阳；五鼠遁取时支
    gk = G[(G.index(g) + 6) % 10]  # 克日干、同阴阳之干
    wby.append(next(Z[i] for i in range(12) if (G.index(G[(G.index(g) % 5) * 2]) + i) % 10 == G.index(gk)))
ok('05-10 五不遇时 = 时干克日干（五鼠遁）', row(t, '五不遇')[1:] == wby, str(wby))
LK = ['申酉', '午未', '辰巳', '寅卯', '子丑戌亥']
ok('05-10 路空 = 甲己申酉…戊癸子丑戌亥（与 B008 截路同，另多戌亥）', [''.join(sorted(zi(x), key=Z.index)) for x in row(t, '路空')[1:]] ==
   [''.join(sorted(LK[i % 5], key=Z.index)) for i in range(10)])
tg = [''.join(sorted(zi(x.split('（')[0]), key=Z.index)) for x in row(t, '天乙')[1:]]
ok('05-10 天乙贵人 只壬癸印「卯己」（预期 Y-c20）', [g for g, x in zip(G, tg) if len(x) != 2] == ['壬', '癸'], str(tg))
# 杨公忌：正月十三起每月退二日
t = T('B081-05-12')
CN = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十'] + ['十' + '一二三四五六七八九'[i] for i in range(9)] + ['二十'] + ['二十' + '一二三四五六七八九'[i] for i in range(9)]
want = ['十三', '十一', '初九', '初七', '初五', '初三', '初一、二十九', '二十七', '二十五', '二十三', '二十一', '十九']
ok('05-12 杨公忌 13 日 = 每月退二日', [r[1] for r in t['rows']] == want)
# 木建日：各月建日、纳音木
t = T('B081-05-13')
mj = t['rows'][0][1:]
bad = [(i + 1, g) for i, g in enumerate(mj) if g[1] != Z[(2 + i) % 12] or ny(g) != '木']
ok('05-13 合寿木木建日 只五月丙午非纳音木（预期 Y-d4，《选择求真》作壬午）', bad == [(5, '丙午')], str(bad))
# 婚嫁：大利月、禁婚年、当梁勾绞、三相
t = T('B081-06-02')
ok('06-02 大利月 = 阳前阴后＋其冲', all(sorted(int(x) for x in re.findall(r'\d+', re.sub('正', '1', r[1]).replace('月', ' ').replace('十二', '12').replace('十一', '11').replace('十', '10').replace('二', '2').replace('三', '3').replace('四', '4').replace('五', '5').replace('六', '6').replace('七', '7').replace('八', '8').replace('九', '9')))
                                    == sorted({((Z.index(z) + (1 if Z.index(z) % 2 == 0 else -1) - 2) % 12) + 1 for z in zi(r[0])} | {((Z.index(z) + (1 if Z.index(z) % 2 == 0 else -1) - 2 + 6) % 12) + 1 for z in zi(r[0])}) for r in t['rows']))
t = T('B081-06-04')
ok('06-04 男禁婚年 = 太岁+5', [zi(x)[0] for x in t['rows'][0][1:]] == [Z[(i + 5) % 12] for i in range(12)])
t = T('B081-06-05')
ok('06-05 女禁婚年 = 卯上起子逆数', [zi(x)[0] for x in t['rows'][0][1:]] == [Z[(3 - i) % 12] for i in range(12)])
t = T('B081-06-06')
ok('06-06 当梁(+3)勾绞(+9)', [''.join(sorted(x, key=Z.index)) for x in t['rows'][0][1:]] == [''.join(sorted(Z[(i + 3) % 12] + Z[(i + 9) % 12], key=Z.index)) for i in range(12)])
t = T('B081-06-07')
ok('06-07 送女客三相 = 太岁前一五九', all(set(zi(r[1])) == {Z[(Z.index(r[0][0]) + k) % 12] for k in (1, 5, 9)} for r in t['rows']))
# 九星：九图逐宫减一；月起例
t = T('B081-03-06')
nums = '一二三四五六七八九'
ok('03-06 九星九图中宫依次 五四三二一九八七六', [r[1][0] for r in t['rows']] == list('五四三二一九八七六'))
t = T('B081-03-08')
ok('03-08 月九星 正月起例 子午卯酉八白、辰戌丑未五黄、寅申巳亥二黑', [r[2] for r in t['rows']] == ['八白', '五黄', '二黑'])
# 六曜朔日
t = T('B081-03-19')
ok('03-19 六曜 正七月朔先胜、逐月进一', t['rows'][0][1:] == ['先胜', '友引', '先负', '佛灭', '大安', '赤口'])
# 五合五离
t = T('B081-10-03')
ok('10-03 五合 = 各干配寅卯、五离 = 配申酉', all(set(g[1] for g in gzs(r[1])) == ({'寅', '卯'} if '合' in r[0] else {'申', '酉'}) for r in t['rows']))
# 反支、血忌、八魁、同光历纳音、吉历截图时辰
t = T('B081-01-04')
ok('01-04 反支 戌亥朔初一…子丑朔初六', [''.join(zi(r[0])) for r in t['rows']] == ['戌亥', '申酉', '午未', '辰巳', '寅卯', '子丑'])
t = T('B081-01-05')
ok('01-05 血忌 奇月丑起、偶月未起顺行', t['rows'][0][1:] == [Z[(1 + i // 2) % 12] if i % 2 == 0 else Z[(7 + i // 2) % 12] for i in range(12)])
t = T('B081-01-08')
g108 = [r[1] if r[1] in JZ else gzs(r[1])[-1] for r in t['rows']]  # 第十日书脱「戌」，格内校记「应为戊戌」
ok('01-08 同光四年历 十日干支连续（第十日书印「戊」脱「戌」，取校记）、纳音相符', g108 == JZ[25:35] and all(ny(g) == r[2] for g, r in zip(g108, t['rows'])))
t = T('B081-01-07')
ok('01-07 吉历截图 庚午日十二时干支 = 五鼠遁、纳音五行相符', row(t, '时辰')[1:] == [JZ[(JZ.index('丙子') + i) % 60] for i in range(12)]
   and all(ny(g) == w for g, w in zip(row(t, '时辰')[1:], row(t, '五行')[1:])))
ok('01-07 吉历截图黄道行 = 午日起金匮于子（宝光作天德）', [{'天德': '宝光', '玄武': '元武'}.get(x, x) for x in row(t, '黄道')[1:]] ==
   [next(s for s in SHEN if calc[s][Z.index('午')] == Z[i]) for i in range(12)])

# ---------- ③ 旧三份 json 与知识库表互核
ja = json.load(open(D + 'B081-jiaqu-anzang.json', encoding='utf-8'))
MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
t = T('B081-06-12')
ok('jiaqu_jiri 与 06-12 逐月一致', all(gzs(r[1]) == ja['jiaqu_jiri'][r[0]] for r in t['rows']))
ok('嫁娶吉日个数 11/7/11/13/17/7/15/14/13/14/12/16（六月「己庚」不计）', [len(ja['jiaqu_jiri'][m]) for m in MON] == [11, 7, 11, 13, 17, 7, 15, 14, 13, 14, 12, 16])
t = T('B081-07-10')
ok('anzang_jiri 与 07-10 逐月一致', all(gzs(r[1]) == ja['anzang_jiri'][r[0]] for r in t['rows']))
dup = sorted((k[:2] + m, g) for k in ('jiaqu_jiri', 'anzang_jiri') for m in MON for g, n in Counter(ja[k][m]).items() if n > 1)
ok('重出只有嫁娶十二月戊寅、安葬五月壬寅（预期 Y-d14、Y-d18）', dup == sorted([('ji十二月', '戊寅'), ('an五月', '壬寅')]), str(dup))
jian = [(m, g) for i, m in enumerate(MON) for g in ja['anzang_jiri'][m] if g[1] == Z[(2 + i) % 12]]
po = [(m, g) for i, m in enumerate(MON) for g in ja['anzang_jiri'][m] if g[1] == Z[(8 + i) % 12]]
OUT.append(f'· 安葬吉日表含本月建日 {len(jian)} 个：{jian}；含月破日 {len(po)} 个')
t7, t8 = T('B081-07-07'), T('B081-07-08')
ok('大葬/鸣吠/小葬/鸣吠对 与 07-07、07-08 一致', gzs(row(t7, '大葬')[1]) == ja['dazang'] and gzs(row(t7, '鸣吠')[1]) == ja['mingfei']
   and gzs(row(t8, '小葬')[1]) == ja['xiaozang'] and gzs(row(t8, '鸣吠对')[1]) == ja['mingfei_dui'])
ok('鸣吠 − 大葬 = 庚午、庚寅（书自注）', set(ja['mingfei']) - set(ja['dazang']) == {'庚寅', '庚午'} and set(ja['dazang']) <= set(ja['mingfei']))
t = T('B081-07-09')
dl = {g: zi(r[1].split('（')[0]) for r in t['rows'] for g in gzs(r[0])}
ok('大殓吉时 60 日无重无漏，且与 dalian_hours 一致', len(dl) == 60 and dl == ja['dalian_hours'])
qf = json.load(open(D + 'B081-qifu60.json', encoding='utf-8'))
t = T('B081-09-16')
ok('qifu60 60 日判语与 09-16 一致', len(qf['days']) == 60 and all(qf['days'][g]['verdict'] == r[3] for r in t['rows'] for g in gzs(r[0])))
ok('神在日 35 日', len(qf['shenzai_days']) == 35 == len(set(qf['shenzai_days'])))
rs = json.load(open(D + 'B081-rishen.json', encoding='utf-8'))
ok('rishen 黄道时神 与 04-01 一致', all(rs['huangdao_shishen']['by_day_zhi'][s] == dict(zip(Z, calc[s])) for s in SHEN))
t = T('B081-04-06')
ok('rishen 动土凶日月表 与 04-06 一致', all(rs['dongtu_xiongri_by_month'][r[0]] == r[1:] for r in t['rows'] if not r[0].startswith('四季')))
ys = {y['event']: y for y in rs['yongshi_yiji']}
ok('rishen 用事宜忌 44 事', len(ys) == 44, str(len(ys)))

# ---------- ④ 与他书同表互核
b8 = json.load(open(D + 'B008-rishen.json', encoding='utf-8'))
b8n = json.load(open(D + 'B008-nianshen.json', encoding='utf-8'))
dlist = {x['name']: x['days'] for x in b8['day_lists']}
ok('神在日 = B008《星历考原》神在日', sorted(qf['shenzai_days']) == sorted(dlist['神在日']), str(set(qf['shenzai_days']) ^ set(dlist['神在日'])))
ok('鸣吠/鸣吠对 = B008', sorted(ja['mingfei']) == sorted(dlist['鸣吠日']) and sorted(ja['mingfei_dui']) == sorted(dlist['鸣吠对日']),
   str((set(ja['mingfei']) ^ set(dlist['鸣吠日']), set(ja['mingfei_dui']) ^ set(dlist['鸣吠对日']))))
wh = {g for r in T('B081-10-03')['rows'] if '合' in r[0] for g in gzs(r[1])}
wl = {g for r in T('B081-10-03')['rows'] if '离' in r[0] for g in gzs(r[1])}
ok('五合（寅卯日）、五离（申酉日）= B008《星历考原》', {g[1] + '日' for g in wh} == set(dlist['五合日']) and {g[1] + '日' for g in wl} == set(dlist['五离']))
OUT.append(f"· 七圣日：本书 p238 说 30 日（未列）；B008《星历考原》（贾耽）列 {len(dlist['七圣日'])} 日——两说并存（第六节 Y-f12）")
b8bz = sorted(dlist['八专'])
OUT.append(f"· 八专：B008《星历考原》作 {'、'.join(b8bz)}；本书 p249 作 壬子、甲寅、乙卯、丁巳、己未、庚申、辛酉、癸亥（两说并存，第六节 Y-c18a）")
ok('太岁出游 = B008 太岁出游（东南中西北各五日）', all(set(JZ[(JZ.index(gzs(r[0])[0]) + k) % 60] for k in range(5)) == set(b8n['taisui_chuyou']['days'][{'中': '中宫'}.get(r[1], r[1])]) for r in T('B081-04-10')['rows']))
order = b8['sili_sanyuan']['order']
ok('四利三元 = B008 李淳风十二神序（太阳 1、太阴 3、龙德 7、福德 9）', [order.index(n) for n in ('太阳', '太阴', '龙德', '福德')] == [1, 3, 7, 9])
ok('旬空 = B008', all(''.join(zi(r[1])) == b8['kongwang']['xunkong'][r[0][:2]] for r in T('B081-04-05')['rows']))
ty = b8['tianyi_guiren']['cao']
mine = dict(zip(G, [''.join(sorted(zi(x.split('（')[1] if '（' in x else x), key=Z.index)) for x in row(T('B081-05-10'), '天乙')[1:]]))
b8ty = {g: ''.join(sorted(zi(ty['阳贵（甲加丑逆行，昼）'][g]) + zi(ty['阴贵（甲加未顺行，夜）'][g]), key=Z.index)) for g in G}
ok('天乙贵人（壬癸改卯巳后）= B008 曹震圭阴阳贵合看', mine == b8ty, str({g: (mine[g], b8ty[g]) for g in G if mine[g] != b8ty[g]}))
# 协纪用事宜忌：与 B083 所收协纪用事表逐事比
b83 = {e['event']: e for e in json.load(open(D + 'B083-xieji-yongshi.json', encoding='utf-8'))['events']}
NOISE = ('原印', '书印', '书又', '存疑', '字小', '疑', '当为', '按', '注意', '与', '同', '不忌', '印本', '比', '宜少', '亦宜', '未列', 'p3', '缺', '残', '?', '`', '——')


def norm(s):
    s = re.sub(r'（[^）]*）|「[^」]*」|\([^)]*\)', '', s or '')
    out = []
    for x in re.split(r'[、，。；\s]+', s):
        x = re.sub('日$', '', x.strip()).replace('土王用事后', '土王用事')
        if x == '亥子':
            out += ['亥', '子']; continue
        if x and x != '无' and not any(n in x for n in NOISE):
            out.append(x)
    return out
diffs = []
for ev, y in ys.items():
    e = b83.get(ev) or b83.get(ev.split('（')[0]) or next((v for k, v in b83.items() if k.split('（')[0] == ev.split('（')[0]), None)
    if not e:
        diffs.append((ev, '协纪表无此名'))
        continue
    for side in ('yi', 'ji'):
        a, b = set(norm(y[side])), set(norm(e[side]))
        if a != b:
            diffs.append((ev, side, '本书多' + '、'.join(sorted(a - b)), '协纪多' + '、'.join(sorted(b - a))))
OUT.append(f'· 四十四事宜忌 vs B083 所收《协纪》用事：{len(ys) - len({d[0] for d in diffs})} 事全同，{len({d[0] for d in diffs})} 事有出入（见下，逐条结论在第六节 Y-c13 等）')
for d_ in diffs:
    OUT.append('    ' + ' | '.join(d_))

# 《协纪辨方书》卷十一原文（仓库 sources/text/，维基文库修订号 787353）逐事比：本书第五章自称即此卷
T2S = str.maketrans('徳願時隂陽後續聖護開臨災厭歲廢窮專離對將進歸滿閉執驛馬倉虛復鳴氣遊禍賊儀劵醫療製營宮豎倉鑄醞釀財貨産隄壊獵乘渡種畜攢啓冊頒詔覃㑹親學撫邊選訓師凖遷擇牀臨惸寃獄遠迴採醖沐壬盖蓋經絡無舉愛寃緩獄會帶結納問繕築興動庫補掃飾牆壞頭剃整樑隄', '德愿时阴阳后续圣护开临灾厌岁废穷专离对将进归满闭执驿马仓虚复鸣气游祸贼仪券医疗制营宫竖仓铸酝酿财货产堤坏猎乘渡种畜攒启册颁诏覃会亲学抚边选训师准迁择床临茕冤狱远回采酝沐壬盖盖经络无举爱冤缓狱会带结纳问缮筑兴动库补扫饰墙坏头剃整梁堤')
xj, cur_ev = {}, None
for ln in open('sources/text/xiejibianfangshu-juan11.wikisource-r787353.wiki', encoding='utf-8').read().splitlines()[79:]:
    x = re.sub(r'\{\{SK notes\|[^}]*\}\}', '', ln).replace('{{SK anchor|', '').replace('}}', '').strip().translate(T2S)
    if not x or x.startswith('=') or x.startswith('[['):
        continue
    if x[0] in '宜忌' and cur_ev:
        if x[0] == '宜' and '忌' in x:  # 安葬条宜忌同一行
            x, j = x.split('忌', 1)
            xj.setdefault(cur_ev, {})['忌'] = j
        xj.setdefault(cur_ev, {})[x[0]] = x[1:].split('又')[0]  # 「又……併者」附带条件另议
    elif len(x) <= 12:
        cur_ev = x
VOCAB = set()
for y in ys.values():
    VOCAB |= set(norm(y['yi'])) | set(norm(y['ji']))
VOCAB |= {'天恩', '六仪', '官', '守', '相', '王', '临', '建', '收', '满', '平', '闭', '危', '成', '开', '除', '定', '执', '破', '月害', '月虚', '大耗', '土符', '死神', '死气', '生气', '无', '又天恩与驿马天马建日并者', '止宜袭爵受封'}


def toks(s):
    s = re.sub('日', '', s).replace('土王用事后', '土王用事'); out, i = [], 0
    while i < len(s):
        w = next((s[i:i + n] for n in range(min(14, len(s) - i), 0, -1) if s[i:i + n] in VOCAB), None)
        if not w:
            out.append(s[i]); i += 1; continue
        out.append(w); i += len(w)
    return out


ALIAS = {'上册进表章（上册受封）': '上册进表章', '施恩惠恤孤茕': '施恩惠恤孤茕', '行惠爱、雪冤枉、缓刑狱': '行惠爱雪冤枉缓刑狱',
         '行幸遣使（出行同）': '行幸遣使', '移徙': '般移', '远回': '远回', '兴造动土（修造同）': '兴造动土', '开仓库、出货财': '开仓库出货财',
         '补垣塞穴': '补垣塞穴', '扫舍宇': '扫舍宇', '平治道途': '平治道涂', '破屋坏垣': '破屋坏垣', '筑堤防': '筑堤防', '整容剃头': '整容剃头'}
xdiff, nsame = [], 0
for ev, y in ys.items():
    k = ALIAS.get(ev, ev)
    e = xj.get(k) or next((v for kk, v in xj.items() if kk.startswith(k[:3])), None)
    if not e:
        xdiff.append((ev, '卷十一无此名')); continue
    d0 = []
    for side, cn in (('yi', '宜'), ('ji', '忌')):
        a, b = set(norm(y[side].split('书又说')[0].split('；书又')[0])), set(toks(e.get(cn, '无')))
        b.discard('无')
        if a != b:
            d0.append(f"{cn}：本书多{'、'.join(sorted(a - b)) or '—'}；卷十一多{'、'.join(sorted(b - a)) or '—'}")
    if d0:
        xdiff.append((ev,) + tuple(d0))
    else:
        nsame += 1
OUT.append(f'· 四十四事宜忌 vs 《协纪辨方书》卷十一原文（sources/text）：{nsame} 事全同，{len(xdiff)} 事有出入：')
for d_ in xdiff:
    OUT.append('    ' + ' | '.join(d_))
# 嫁娶吉日 vs B013《鳌头》逐月不将
b13 = json.load(open(D + 'B013-v3-jiaqu.json', encoding='utf-8'))['不將']['逐月不將吉日定局']
CNM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
inb = [sum(g in set(b13.get(c, {}).get('主', []) + b13.get(c, {}).get('外', [])) for g in ja['jiaqu_jiri'][m]) for c, m in zip(CNM, MON)]
OUT.append(f"· 嫁娶吉日落在 B013《鳌头》逐月不将（主＋外）里的个数：{dict(zip(CNM, inb))}／{sum(len(ja['jiaqu_jiri'][m]) for m in MON)}")
# 二十八宿吉凶 vs 现行《玉匣记》XIU、B084
src = open('apps/huangli/server/yuxiaji.ts', encoding='utf-8').read()
xiu = dict(re.findall(r"(\S): \{ name: '[^']+', luck: '(吉|凶)'", src))
mine = {r[1][0]: r[4][0] for r in T('B081-03-14')['rows']}
same = [k for k in mine if xiu.get(k) == mine[k]]
OUT.append(f"· 二十八宿吉凶 本书歌诀 vs 现行《玉匣记》XIU：同 {len(same)}／28，异 {sorted(set(mine) - set(same), key=list(mine).index)}")
b84 = json.load(open(D + 'B084-tables.json', encoding='utf-8'))['二十八宿吉凶断']
agree84 = [k for k in mine if (k in b84['吉宿'] and mine[k] == '吉') or (k in b84['大凶宿'] and mine[k] == '凶')]
OUT.append(f"· 同上 vs B084《择吉通书》吉宿/大凶宿（列了 18 宿）：同 {len(agree84)}，异 {[k for k in mine if (k in b84['吉宿'] + b84['大凶宿']) and k not in agree84]}")
# 大葬、小葬、祈福 vs 现行 yuxiaji
gl = lambda name: gzs(re.search(name + r" = ganzhiList\('([^']+)'\)", src).group(1))
ok('大葬日 = 现行 DAZANG', sorted(ja['dazang']) == sorted(gl('DAZANG')))
ok('小葬日 = 现行 XIAOZANG', sorted(ja['xiaozang']) == sorted(gl('XIAOZANG')))
qsrc = re.search(r'const QIFU[^=]*= \[(.*?)\n\];', src, re.S).group(1)
cur = {g: v for k, v in re.findall(r"\['([^']+)', '([^']+)'", qsrc) for g in gzs(k)}
OUT.append(f"· 祈福 现行 QIFU 收 {len(cur)} 日；本书有而现行无：{sorted(set(qf['days']) - set(cur), key=JZ.index)}")
vmap = {'大吉': '吉', '大利': '吉', '吉': '吉', '上吉大利': '吉', '大吉利': '吉', '小吉': '吉', '平平': '平', '大凶': '凶', '反致大凶': '凶'}
bk = {g: v['verdict'] for g, v in qf['days'].items()}
cmpv = [(g, bk[g], cur[g]) for g in cur if (vmap.get(bk[g], bk[g][:1]) or '')[:1] != cur[g][-1:] and not (bk[g][:1] in '吉大上小' and cur[g] in ('大吉', '吉'))]
OUT.append(f'· 祈福判语与现行（大吉/吉/平/凶）字面不同的：{cmpv}')
mj = re.search(r"const MU_JIAN = \[([^\]]+)\]", src).group(1)
OUT.append(f"· 木建日 现行 MU_JIAN（《选择求真》）：{''.join(gzs(mj))}；本书 p137：{''.join(T('B081-05-13')['rows'][0][1:])}（只五月不同）")
# 水痕 vs 现行
big = [int(x) for x in re.search(r'SHUIHEN_BIG = \[([^\]]+)\]', src).group(1).split(',')]
small = [int(x) for x in re.search(r'SHUIHEN_SMALL = \[([^\]]+)\]', src).group(1).split(',')]
OUT.append(f'· 水痕 现行（《玉匣记》）大月 {big} 小月 {small}；本书 p215 大月 [2, 7, 11, 17, 22, 30] 小月 [3, 7, 12, 26]')
# 五痕 vs B013《鳌头》卷七 p615（v7-shensha）：田痕大月本书「二十」，鳌头与 B085《选择》作二十二（第六节 Y-e18）
CN = {'初' + c: i + 1 for i, c in enumerate('一二三四五六七八九十')}
CN.update({'十' + c: 11 + i for i, c in enumerate('一二三四五六七八九')}); CN['二十'] = 20
CN.update({'二十' + c: 21 + i for i, c in enumerate('一二三四五六七八九')}); CN['三十'] = 30; CN['十一'] = 11
num = lambda s: [CN[x] for x in s.split('、')]
hen = {r[0]: (num(r[1]), num(r[2])) for t in ('B081-09-08', 'B081-09-10') for r in T(t)['rows'] if r[0] in ('水痕', '田痕', '土痕', '山痕', '金痕')}
b13 = {}


def walk(o):  # B013 v7-shensha 里按 name 找五痕
    if isinstance(o, dict):
        if o.get('name') in hen and 'values' in o:
            b13[o['name']] = (o['values']['大月'], o['values']['小月'])
        for v in o.values():
            walk(v)
    elif isinstance(o, list):
        for v in o:
            walk(v)


walk(json.load(open(D + 'B013-v7-shensha.json', encoding='utf-8')))
ok('五痕 本书 5 种齐、B013 5 种齐', len(hen) == 5 and len(b13) == 5, f'{sorted(hen)} / {sorted(b13)}')
for k in sorted(hen):
    a, b = hen[k], b13.get(k, ([], []))
    OUT.append(f"· {k} 本书 大{a[0]} 小{a[1]}｜B013 大{b[0]} 小{b[1]}｜{'同' if a == b else '异'}")
ok('田痕大月 本书 20 / B013 22（预期 Y-e18）', 20 in hen['田痕'][0] and 22 in b13['田痕'][0])

# 十二直治病 vs B052《千金要方》
try:
    b52 = json.load(open(D + 'B052-renshen.json', encoding='utf-8'))['jianchu']
    mine = {r[0]: r[1] for r in T('B081-09-12')['rows']}
    OUT.append('· 十二直不治（本书引《敦煌掇琐》）vs B052《千金要方》建除人神：' + '；'.join(f"{x['jianchu']} 本书{mine.get(x['jianchu'].replace('滿','满').replace('執','执').replace('閉','闭').replace('開','开').replace('危','危'), '?')}／千金{x['part']}" for x in b52['table']))
except Exception as e:
    OUT.append(f'· B052 建除人神读取失败 {e}')

print('\n'.join(OUT))
print('\n'.join(BAD) if BAD else '')
print(f'通过 {sum(o.startswith("✓") for o in OUT)} 项，未通过 {len(BAD)} 项')
