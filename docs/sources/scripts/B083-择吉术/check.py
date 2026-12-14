r"""B083《择吉术》自检（S1、S2、S4、S5）。只读，不改任何文件；结果打印到屏幕（盘点 docs/sources/books/B083.md「五、自检」照抄本输出）。
用法：python -X utf8 -P -E check.py [footer-read.tsv 路径，默认同目录]
各项：
  C1 页码：footer-read.tsv（看图逐页读出的页脚印码）与「书页 = PDF − 23」逐页比对
  C2 覆盖：整理稿 B083-择吉术.md 附一逐页覆盖 356 行，PDF 1–356 各一行、无漏无重
  C3 机读表结构：各表每行格数＝表头格数；干支合法（阳干配阳支、阴干配阴支）
  C4 协纪月神逐月表（B083-biao-2-yili.json 中按正月至十二月排的行）与 B007《协纪辨方书》月神立成（B007-yueshen.py 的 M12）逐格互核
  C5 阴阳不将：B083 两处表（义例 PDF 207、附录 fulu）与 B007-yueshen.bujiang() 推法逐日比对
  C6 禽星：B083 七元时禽七张表（588 格）与公式「时禽＝将头＋12d＋h」、与 B043《禽星易见》时禽表逐格互核；二十八宿七曜禽名与公式
  C7 长星短星、彭祖百忌：与现行 apps/huangli/server/yuxiaji.ts（LONG_SHORT、PENGZU_GAN/ZHI）逐格比对
  C8 推法表：五虎遁（年上起月）、五鼠遁（日上起时）、日干十二运、五不遇时、黄道黑道、贵登天门时（以本书天乙贵人表＋月将推）
  C9 奇门三元局数表与 B046《奇门遁甲统宗》节气局数逐格比对；本书阴遁地盘布法与通行布法对应关系
  C10 用事、附录计数：七十二事、御用／民用／通书事目数；嫁娶周堂推得的值夫妇日
"""
import json, re, sys, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent; R = HERE.parents[3]
D = R / 'docs/sources/data'; K = R / 'docs/knowledge/zeri'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
J = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
fails = []
def say(tag, ok, msg):
    print(f'[{tag}] {"OK " if ok else "NG "} {msg}')
    if not ok: fails.append(tag)

def eff(c):
    """格内有「（应X）」「当为X」「＝X」括注时取校正后的读法，否则去掉括注。"""
    m = re.search(r'[（(](?:应|当为|当作|=|＝|→)\s*([^）)]+)[）)]', c)
    if m: return m.group(1).strip()
    return re.sub(r'[（(][^）)]*[）)]', '', c).strip()

# C1
tsv = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'footer-read.tsv'
rows = [l.split('\t') for l in tsv.read_text(encoding='utf-8').splitlines() if l and not l.startswith('#')]
bad = [(p, v) for p, v, *_ in rows if 24 <= int(p) <= 355 and v.strip() and int(v) != int(p) - 23]
blank = [p for p, v, *_ in rows if 24 <= int(p) <= 355 and not v.strip()]
toc = [(p, v) for p, v, *_ in rows if 4 <= int(p) <= 23 and v.strip() and int(v) != int(p) - 3]
say('C1', len(rows) == 356 and not bad and not toc, f'页脚 {len(rows)} 页；正文 PDF 24–355 印码与 PDF−23 不符 {len(bad)} 处；无印码 {len(blank)} 页 {blank}；目录 PDF 4–23 印「目 1–20」不符 {len(toc)}')

# C2
cov = [l for l in (K / 'B083-择吉术.md').read_text(encoding='utf-8').splitlines() if re.match(r'^- p\d{3}', l)]
pp = [int(l[3:6]) for l in cov]
say('C2', sorted(pp) == list(range(1, 357)), f'逐页覆盖 {len(cov)} 行；PDF 1–356 缺 {sorted(set(range(1,357))-set(pp))}，重 {len(pp)-len(set(pp))}；状态「已录」{sum("已录" in l for l in cov)} 行')

# C3
GZ = re.compile(f'([{GAN}])([{ZHI}])')
tot = width = 0; illegal = []
for p in sorted(D.glob('B083-*.json')):
    o = J(p.name); s = json.dumps(o, ensure_ascii=False)
    for m in GZ.finditer(s):
        if GAN.index(m.group(1)) % 2 != ZHI.index(m.group(2)) % 2:
            ctx = s[max(0, m.start() - 12):m.end() + 6]
            illegal.append((p.name, m.group(0), ctx))
    for t in o.get('tables', []):
        tot += 1; n = len(t['header'])
        for r in t['rows']:
            if len(r) != n: width += 1
print(f'[C3]     表集共 {tot} 张；行宽与表头不等 {width} 行（多为说明性表格的合并格）')
print(f'[C3]     非法干支组合 {len(illegal)} 处（均应为原书印误或叙述文字里相邻的干、支，逐处列出供 S6 核定）：')
for x in illegal: print('        ', x[0], x[1], '｜', x[2].replace('\n', ' '))

# C4
sp = importlib.util.spec_from_file_location('b007y', D / 'B007-yueshen.py'); Y = importlib.util.module_from_spec(sp); sp.loader.exec_module(Y)
ALIAS = {'九坎/九焦': '九坎', '月煞／月虚': '月煞', '大时／大败／咸池': '大时', '天吏／致死': '天吏', '驿马／天后': '驿马', '天贼（协纪）': '天贼',
         '灾煞（＝天狱，逆行四仲）': '灾煞', '天火（协纪定：亦应逆行四仲）': '天火', '天德': '天德', '天道方': '天道', '三合日': '三合', '临日': '临日',
         '月厌（地火）': '月厌', '厌对（六仪、招摇）': '厌对', '天德合': '天德合', '复日（《地理新书》）': None}
yili = J('B083-biao-2-yili.json')['tables']
agree = dis = 0; dis_list = []
for t in yili:
    h = t['header']
    if '正' not in ''.join(h[:3]) and not any(x.startswith('正') for x in h): continue
    i0 = next((k for k, x in enumerate(h) if x.startswith('正')), None)
    if i0 is None or len(h) - i0 != 12: continue
    for r in t['rows']:
        name = r[0]; key = ALIAS.get(name, eff(name).split('（')[0])
        if t['id'].endswith('094'): key = '宝光' if name == '天德' else name
        if not key or key not in Y.M12: continue
        for m in range(12):
            a = eff(r[i0 + m]).replace('、', '').replace('—', '').replace(' ', ''); b = Y.M12[key][m].replace('/', '')
            a = a.replace('西北', '西北').replace('本北', '北')
            if a == b or sorted(a) == sorted(b): agree += 1
            else: dis += 1; dis_list.append((t['id'], name, m + 1, r[i0 + m], Y.M12[key][m]))
say('C4', True, f'协纪逐月神煞与 B007 立成互核：一致 {agree} 格，不一致 {dis} 格（逐格列出，结论见 yiwu.md）')
for x in dis_list: print('        ', x)

# C5
def readbj(cells):
    return {g for g in re.findall(f'[{GAN}][{ZHI}]', re.sub(r'（原印[^）]*）', '', cells))}
bj1 = {r[0]: readbj(r[2]) for r in next(t for t in yili if t['id'].endswith('025'))['rows']}
MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
c5 = [m for k, m in enumerate(MON) if bj1.get(m) != Y.bujiang(k + 1)]
fu = J('B083-xieji-fulu.json')['yinyang_bujiang']['阴阳不将']['tables'][0]
bj2 = {r[0]: readbj(r[2]) for r in fu[1:]} if len(fu[0]) > 2 else {}
c5b = [m for k, m in enumerate(MON) if bj2 and bj2.get(m) != Y.bujiang(k + 1)]
say('C5', not c5 and not c5b, f'阴阳不将 12 月 × 两处（义例表 {sum(len(v) for v in bj1.values())} 日、附录表 {sum(len(v) for v in bj2.values())} 日）与推法不符月份：{c5 or "无"}／{c5b or "无"}')

# C6
Q = J('B083-qinxing.json'); XIU = [x['xiu'] for x in Q['ershiba_xiu']]
YAO = '木金土日月火水'
c6a = [x for k, x in enumerate(Q['ershiba_xiu']) if x['yao'] != YAO[k % 7]]
tabs = Q['sections']['6.4 七张时禽起例表（照印本逐格转录；括号内为印本小注）']['tables']
B043 = J('B043-shiqin.json')
cells = mis_f = 0; mis_list = []
YO = '日月火水木金土'
for e, tb in enumerate(tabs, 1):
    head = tb[0][1:]
    for r in tb[1:]:
        h = ZHI.index(r[0][0])
        for c, y in enumerate(head):
            cells += 1
            printed = re.sub(r'[*（(].*', '', r[c + 1].replace('**', '')).strip()
            z = B043['zishi_by_yao'][str(e)][y]; want = XIU[(XIU.index(z) + h) % 28]
            if printed != want: mis_f += 1; mis_list.append(f'{e}元{r[0]}时{y}:{r[c+1]}→{want}')
b043_tab_ok = '0 处不符' in B043['rule']
say('C6', not c6a, f'二十八宿七曜 28 宿与「木金土日月火水」循环不符 {len(c6a)}；时禽 {cells} 格与公式（子时起宿取 B043 zishi_by_yao，B043 自身 588 格已与公式核过：{b043_tab_ok}）不符 {mis_f} 格：{"；".join(mis_list)}')

# C7
ts = (R / 'apps/huangli/server/yuxiaji.ts').read_text(encoding='utf-8')
ls = {int(k): [int(x) for x in v.split(',')] for k, v in re.findall(r'(\d+): \[([\d, ]+)\]', re.search(r'const LONG_SHORT[^;]+;', ts).group(0))}
CN = {v: k for k, v in enumerate(['零', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七', '二十八', '二十九', '三十'])}
F = J('B083-xieji-fulu.json')['sections']
lst = next(v for k, v in F.items() if k.startswith('3.5'))['tables'][0]
c7 = []
for k, r in enumerate(lst[1:], 1):
    days = sorted(CN[x] for x in (r[1] + '、' + r[2]).split('、'))
    if days != sorted(ls[k]): c7.append((k, days, ls[k]))
pz = dict(re.findall(r"(\S): '\S不(\S\S)", re.search(r'PENGZU_GAN[^}]+}', ts).group(0) + re.search(r'PENGZU_ZHI[^}]+}', ts).group(0)))
bj = next(v for k, v in F.items() if k.startswith('3.6'))['tables'][0]
book = {}
for r in bj[1:]:
    if r[0]: book[r[0]] = r[1][1:]
    if r[2]: book[r[2]] = r[3][1:]
c7b = {k: (book.get(k), v) for k, v in pz.items() if book.get(k) != v}
say('C7', not c7, f'长短星 12 月与现行 LONG_SHORT 不符 {len(c7)} 月 {c7}；彭祖百忌 22 条与现行不同 {len(c7b)} 条 {c7b}')

# C8
z1 = {t['id']: t for t in J('B083-biao-1-zhushu.json')['tables']}
def wuhu(g, zi): return GAN[((GAN.index(g) % 5) * 2 + 2 + (ZHI.index(zi) - 2) % 12) % 10] + zi
def wushu(g, zi): return GAN[((GAN.index(g) % 5) * 2 + ZHI.index(zi)) % 10] + zi
n = d8 = 0
for r in z1['biao-1-zhushu-022']['rows']:
    for k, g in enumerate('甲乙丙丁戊'):
        n += 1; v = eff(r[2 + k])
        if v != wuhu(g, r[1]): d8 += 1; print('         五虎遁', r[:2], g, r[2 + k], '→', wuhu(g, r[1]))
for r in z1['biao-1-zhushu-023']['rows']:
    for k, g in enumerate('甲乙丙丁戊'):
        n += 1; v = eff(r[2 + k])
        if v != wushu(g, r[0]): d8 += 1; print('         五鼠遁', r[0], g, r[2 + k], '→', wushu(g, r[0]))
say('C8a', True, f'五虎遁、五鼠遁 {n} 格与推法不符 {d8} 格（见上）')
CS = {'甲': 11, '丙': 2, '戊': 2, '庚': 5, '壬': 8, '乙': 6, '丁': 9, '己': 9, '辛': 0, '癸': 3}
YUN = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养']
t = z1['biao-1-zhushu-034']; n = d = 0
for k, r in enumerate(t['rows']):
    for c, g in enumerate(t['header'][1:]):
        n += 1; yang = GAN.index(g) % 2 == 0
        want = ZHI[(CS[g] + (k if yang else -k)) % 12]; v = eff(r[c + 1])
        if v != want: d += 1; print('         十二运', r[0][:4], g, r[c + 1], '→', want)
say('C8b', True, f'日干十二运 {n} 格（阳干顺、阴干逆；阴干长生 乙午 丁酉 己酉 辛子 癸卯）不符 {d} 格（见上）')
t = next(x for x in yili if x['id'].endswith('107')); d = []
for c, g in enumerate(t['header'][1:]):
    kg = GAN[(GAN.index(g) + 6) % 10]  # 克日干、与日干同阴阳之干
    hs = [wushu(g, z) for z in ZHI if wushu(g, z)[0] == kg]
    got = re.findall(f'[{GAN}][{ZHI}]', t['rows'][0][c + 1])
    if sorted(got) != sorted(hs): d.append((g, got, hs))
say('C8c', not d, f'五不遇时 10 干与「时干克日干、同阴阳」全推（己、庚日各有两时）不符 {d}')
hd = next(x for x in yili if x['id'].endswith('094')); d = 0
for k, r in enumerate(hd['rows']):
    for m in range(12):
        if r[2 + m] != ZHI[((m % 6) * 2 + k) % 12]: d += 1
say('C8d', d == 0, f'黄道黑道 12 神 × 12 月与「寅申月青龙起子，逐月进二辰」推法不符 {d} 格')
g98 = next(x for x in yili if x['id'].endswith('098'))
gui = {r[0]: dict(zip(g98['header'][1:], r[1:])) for r in g98['rows']}
tm = next(x for x in yili if x['id'].endswith('106')); n = d = 0; dl = []
for r in tm['rows']:
    g = r[0]
    for c, hh in enumerate(tm['header'][1:]):
        jiang = hh[-2]
        for half, kind in ((0, '阳贵'), (1, '阴贵')):
            v = r[c + 1].split('／')[half]
            if v == '—': continue
            want = ZHI[(ZHI.index(jiang) + ZHI.index('亥') - ZHI.index(gui[kind][g])) % 12]
            n += 1
            if v != want: d += 1; dl.append(f'{g}{hh}{kind}:{v}→{want}')
say('C8e', d == 0, f'贵登天门时（书印有时的 {n} 格）与「月将加时、贵人临亥」推法不符 {d} 格 {dl}')

# C9
B46 = J('B046-qimen-tables.json')['节气局数']
d = []
for r in z1['biao-1-zhushu-069']['rows']:
    if [int(x) for x in r[2:5]] != B46[r[1]]: d.append(f'{r[1]} 本书{"".join(r[2:5])}／B046 {"".join(map(str, B46[r[1]]))}')
say('C9', True, f'奇门三元局数 24 气 × 3 元与 B046 不符 {len(d)} 气：{d}')
def book_yin(n): return {((n - 1 + k) % 9) + 1: '癸壬辛庚己戊乙丙丁'[k] for k in range(9)}  # 本书：从局数宫起依宫数顺布
def std_yin(n): return {((n - 1 - k) % 9) + 1: '戊己庚辛壬癸丁丙乙'[k] for k in range(9)}  # B046：戊起局数宫逆布
mp = {n: next(m for m in range(1, 10) if std_yin(m) == book_yin(n)) for n in range(1, 10)}
say('C9b', all(mp[n] == (n + 4) % 9 + 1 for n in mp), f'本书阴遁第 n 局地盘＝通行阴遁第 (n+5) 局（模 9）：{mp}；书例阴四局＝通行阴九局，故甲子戊在离九（通行阴四局戊在巽四）')
def book_yang(n): return {((n - 1 + k) % 9) + 1: '戊己庚辛壬癸丁丙乙'[k] for k in range(9)}
def std_yang(n): return {((n - 1 + k) % 9) + 1: '戊己庚辛壬癸丁丙乙'[k] for k in range(9)}
say('C9c', all(book_yang(n) == std_yang(n) for n in range(1, 10)), '本书阳遁地盘（戊起局数宫顺布）与 B046 九局全同')

# C10
ys = J('B083-xieji-yongshi.json')
cnt = {k: len([x for x in re.split('[、，,]', re.sub(r'（[^）]*）|\([^)]*\)', '', v)) if x.strip('。 ')]) for k, v in ys['lists'].items()}  # 先去括注（括注里的逗号、yuyong67 末注不计）
say('C10', len(ys['events']) == 72, f'用事 {len(ys["events"])} 事；事目数（按顿号数）{cnt}（原称御用 67、民用 37、通书 60）')
zt = []
for days, start, step in ((30, 0, 1), (29, 6, -1)):
    zt.append(sorted(dd for dd in range(1, days + 1) if '夫姑堂翁第灶妇厨'[(start + step * (dd - 1)) % 8] in '夫妇'))
say('C10b', zt[0] == zt[1] == [1, 7, 9, 15, 17, 23, 25], f'嫁娶周堂推得值夫妇日：大月 {zt[0]}，小月 {zt[1]}（现行提醒 1、7、9、15、17、23、25）')
# C11 附录逐月吉日、入棺入殓吉时、寿木与 B007 卷三十五（B007-j35.json，协纪刻本影像逐表核过）逐格互核
J35 = {t['table']: t for t in J('B007-j35.json')['tables']}
def toks(s): return re.findall(f'[{GAN}][{ZHI}]', re.sub(r'（[^）]*）|\([^)]*\)', '', s))
PAIR = {'3.11': '起工架马吉日', '3.12': '定磉扇架吉日', '3.13': '修厨吉日', '3.14': '逐月造门吉日', '3.16': '逐月塑绘神像吉日',
        '3.18': '逐月作牛栏吉日', '3.19': '逐月作马枋吉日', '3.20': '养蚕作茧吉日', '3.22': '斩草吉日'}
n11 = 0; d11 = []
for sec, name in PAIR.items():
    tb = next(v for k, v in F.items() if k.startswith(sec + ' '))['tables'][0]
    for r in tb[1:]:
        m = r[0][:3] if r[0].startswith('十') else r[0][:2]
        if m == '十月' and '十二月' in r[0]: m = '十二月'
        cells = r[1:] if len(r) > 2 else r[1].split('外：') if '外：' in r[1] else [r[1]]
        a = set(toks(cells[0])) | (set(toks(cells[1])) if len(cells) > 1 else set())
        b = set(J35[name]['rows'][m]['正']) | set(J35[name]['rows'][m]['外'])
        n11 += 1
        if a != b: d11.append(f'{name}{m}: 本书多{sorted(a-b)} 少{sorted(b-a)}')
for sec, name, col in (('3.25', '逐月成服吉日', 0), ('3.25', '逐月除服吉日', 1)):
    tb = next(v for k, v in F.items() if k.startswith(sec + ' '))['tables'][col]
    for r in tb[1:]:
        m = re.match(r'(十[一二]?月|[正二三四五六七八九]月)', r[0]).group(1)
        a = set(toks(' '.join(r[1:]))); b = set(J35[name]['rows'][m]['正']) | set(J35[name]['rows'][m]['外'])
        n11 += 1
        if a != b: d11.append(f'{name}{m}: 本书多{sorted(a-b)} 少{sorted(b-a)}')
rk = next(v for k, v in F.items() if k.startswith('3.24 '))['tables'][0]
lian = {}
for r in rk[1:]:
    for k in range(0, len(r), 2): lian[r[k]] = ''.join(re.findall(r'[子丑寅卯辰巳午未申酉戌亥]|日出|日入', re.sub(r'（[^）]*）', '', r[k + 1])))
d11 += [f'入殓{g}: 本书{v}／B007 {J35["入殓吉时"]["rows"][g]}' for g, v in lian.items() if v != J35['入殓吉时']['rows'][g]]
rg = next(v for k, v in F.items() if k.startswith('3.23 '))['tables'][0]
for r in rg[1:]:
    for k in range(0, len(r), 2):
        z = r[k][0]; v = re.sub(r'（[^）]*）|、', '', r[k + 1])
        if v != J35['入棺吉时']['rows'][z]: d11.append(f'入棺{z}日: 本书{v}／B007 {J35["入棺吉时"]["rows"][z]}')
say('C11', True, f'附录逐月表 {n11} 行（起工架马、定磉、修厨、造门、塑绘、牛栏、马坊、养蚕、斩草、成服、除服）＋入殓 60 日＋入棺 12 支与 B007 卷三十五互核，不同 {len(d11)} 处：')
for x in d11: print('        ', x)
# C12 门光星（fix-fulu.py 改正后的 30 格）与现行 MENGUANG_SMALL／MENGUANG_BIG
mg = next(v for k, v in F.items() if k.startswith('3.15 '))['tables']
cells = mg[0][2][1:] + mg[1][2][1:]
white = [i + 1 for i, c in enumerate(cells) if c.startswith('白')]
small = [n for n in range(1, 30) if n in white]; big = sorted(31 - c for c in white)
cur = {k: [int(x) for x in v.split(',')] for k, v in re.findall(r'MENGUANG_(BIG|SMALL) = \[([\d, ]+)\]', ts)}
say('C12', len(cells) == 30 and small == cur['SMALL'] and big == cur['BIG'], f'门光星 {len(cells)} 格；小月白日 {small}，大月白日 {big}；与现行两表一致：{small == cur["SMALL"] and big == cur["BIG"]}')
print('\n未过项：', fails or '无')
