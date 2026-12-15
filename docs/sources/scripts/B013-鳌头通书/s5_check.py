"""B013 S5 自检：41 份 docs/sources/data/B013-*.json。
一、通查（每份）：能否解析、叶子格数、干支合法（相邻「干＋支」阴阳不配即报）、全干支列表内重出。
二、可推的格与推法比对：v6-months 建除／宝义专制伐／纳音／天德月德／杨公忌／长短星；v7-shijia 时干支（五鼠遁）／黄黑道／时破；
    v2-wannianli 朔干支按大小月首尾相接；v9 年序、二十四山数、太岁山、正阴府；v8-zaoming 五虎遁五鼠遁；v10-qimen-ju 奇门局数；
    v1-ershiba-xiu 宿度合计；v7-shensha 条数；v7-wuyin 单姓数。
三、与已收他书同表互核：v4-jiri 逐月表 × 象吉 B011-jiri.json 同名逐月表（逐月集合比对）。
用法：python -X utf8 -P -E s5_check.py [数据目录]  → 打印结果；盘点 books/B013/zijian.txt 存一份。"""
import json, os, sys, re, glob
from collections import Counter
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'data')
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
SHANPAIR = {'甲卯', '乙辰', '庚酉', '辛戌'}
L = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
out = []
def p(*a): out.append(' '.join(str(x) for x in a))

def leaves(v, path=''):
    if isinstance(v, dict):
        for k, x in v.items(): yield from leaves(x, f'{path}/{k}')
    elif isinstance(v, list):
        for i, x in enumerate(v): yield from leaves(x, f'{path}[{i}]')
    else:
        yield path, v

def lists(v, path=''):
    if isinstance(v, dict):
        for k, x in v.items(): yield from lists(x, f'{path}/{k}')
    elif isinstance(v, list):
        yield path, v
        for i, x in enumerate(v): yield from lists(x, f'{path}[{i}]')

# ---------- 一、通查
p('一、通查（41 份）')
files = sorted(os.path.basename(f) for f in glob.glob(os.path.join(D, 'B013-*.json')) if 'jiaozheng' not in f)
p('文件数', len(files))
bad_all, dup_all = {}, {}
for f in files:
    d = L(f)
    lv = list(leaves(d))
    bad = []
    for path, v in lv:
        if not isinstance(v, str): continue
        # 只查「日期型」格：按顿号、空格等切开后，过半是两字干支形的（二十四山「甲卯」「辛戌」等方位连写不算）
        toks = [t for t in re.split(r'[、，,\s；;/|]+', v) if t]
        gzs = [t for t in toks if len(t) == 2 and t[0] in G and t[1] in Z]
        if not gzs or len(gzs) * 2 < len(toks): continue
        for t in gzs:
            if t in SHANPAIR: continue  # 二十四山相邻两字（甲卯、乙辰、庚酉、辛戌），不会是日干支
            if G.index(t[0]) % 2 != Z.index(t[1]) % 2:
                bad.append((path, t, v[:40]))
    dups = []
    for path, arr in lists(d):
        if arr and all(isinstance(x, str) and len(x) == 2 and x in JZ for x in arr):
            c = [k for k, n in Counter(arr).items() if n > 1]
            if c: dups.append((path, c))
    bad_all[f], dup_all[f] = bad, dups
    p(f'  {f}: 叶子 {len(lv)}；非法干支 {len(bad)}；全干支列表重出 {len(dups)} 处')
NONDAY = re.compile('山|方|祿|禄|六親|宮|朔|竅|升玄|鑾|寶照|血刃|排山|發龍|发龙|財星|财星|leiting|shan')
p('  字面不成六十甲子的两字格：路径属山向、禄位、六亲、宫位的（干支连写表方位，不是日子）只计数；其余逐条列出，结论见 books/B013/yiwu.md「自检报出」一节：')
for f, bad in bad_all.items():
    nd = [b for b in bad if NONDAY.search(b[0])]
    if nd: p(f'    {f}：方位／禄位连写 {len(nd)} 处（如 {"、".join(sorted(set(b[1] for b in nd))[:8])}），合规')
    for path, g, ctx in bad:
        if not NONDAY.search(path): p(f'    待核 {f} {path} 「{g}」 …{ctx}…')
p('  全干支列表重出明细：')
for f, dups in dup_all.items():
    for path, c in dups: p(f'    {f} {path} 重出 {"、".join(c)}')

# ---------- 二、推法比对
p('\n二、可推的格与推法比对')
# v6-months
M = L('B013-v6-months.json')['months']
JIANCHU = '建除滿平定執破危成收開閉'
TIANDE = {'寅': '丁', '卯': '坤', '辰': '壬', '巳': '辛', '午': '乾', '未': '甲', '申': '癸', '酉': '艮', '戌': '丙', '亥': '乙', '子': '巽', '丑': '庚'}
YUEDE = {'寅': '丙', '午': '丙', '戌': '丙', '申': '壬', '子': '壬', '辰': '壬', '亥': '甲', '卯': '甲', '未': '甲', '巳': '庚', '酉': '庚', '丑': '庚'}
WX = {'甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
      '子': '水', '亥': '水', '寅': '木', '卯': '木', '巳': '火', '午': '火', '申': '金', '酉': '金', '辰': '土', '戌': '土', '丑': '土', '未': '土'}
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
def wxri(gz):
    a, b = WX[gz[0]], WX[gz[1]]
    if a == b: return '專'
    if SHENG[b] == a: return '義'   # 支生干
    if SHENG[a] == b: return '寶'   # 干生支
    if KE[a] == b: return '制'      # 干克支
    return '伐'                      # 支克干
NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'
def nayin(gz): return '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'[JZ.index(gz) // 2]
cells = 0; bad_jc, bad_wx, bad_ny, bad_de = [], [], [], []
for m in M:
    jian = m['jian']
    for gz, c in m['byGanzhi'].items():
        cells += 1
        want = JIANCHU[(Z.index(gz[1]) - Z.index(jian)) % 12]
        if c.get('jianchu') and c['jianchu'] != want: bad_jc.append(f"{m['month']}{gz} 印{c['jianchu']} 推{want}")
        if c.get('wuxingRi') and c['wuxingRi'] != wxri(gz): bad_wx.append(f"{m['month']}{gz} 印{c['wuxingRi']} 推{wxri(gz)}")
        if c.get('nayin') and c['nayin'] != nayin(gz): bad_ny.append(f"{m['month']}{gz} 印{c['nayin']} 推{nayin(gz)}")
    gd = m['general']
    if gd.get('天德', '')[:1] != TIANDE[jian] or gd.get('月德', '')[:1] != YUEDE[jian]:
        bad_de.append(f"{m['month']} 天德{gd.get('天德')} 月德{gd.get('月德')}（推 {TIANDE[jian]}/{YUEDE[jian]}）")
p(f'  v6-months：月 {len(M)}，六十甲子格 {cells}（应 720）')
p(f'    建除不合 {len(bad_jc)}：' + '；'.join(bad_jc))
p(f'    宝义专制伐不合 {len(bad_wx)}：' + '；'.join(bad_wx))
p(f'    纳音不合 {len(bad_ny)}：' + '；'.join(bad_ny))
p(f'    天德月德不合 {len(bad_de)}：' + '；'.join(bad_de))
YG = {1: [13], 2: [11], 3: [9], 4: [7], 5: [5], 6: [3], 7: [1, 29], 8: [27], 9: [25], 10: [23], 11: [21], 12: [19]}
LS = {1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25]}
DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十'] + ['十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十'] + ['廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
yg_bad, ls_bad = [], []
for mi, m in enumerate(M, 1):
    bl = m['byLunarDay']
    has = lambda name: sorted(DAYS.index(k) + 1 for k, v in bl.items() if any(name in x for x in v))
    yg = has('公忌')
    if yg != YG[mi]: yg_bad.append(f"{m['month']} 印{yg} 通例{YG[mi]}")
    ls = has('長星') + has('短星')
    if sorted(set(ls)) != LS[mi]: ls_bad.append(f"{m['month']} 印{sorted(ls)} 现行{LS[mi]}")
p(f'    杨公忌（按卷七 608 诗例，六月初三）不合 {len(yg_bad)}：' + '；'.join(yg_bad))
p(f'    长短星与现行 LONG_SHORT 不合 {len(ls_bad)}：' + '；'.join(ls_bad))

# v7-shijia
S = L('B013-v7-shijia.json')['sixty_day_hour_table']['days']
WUSHU = {'甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬'}
HD = ['青龍', '明堂', '天刑', '朱雀', '金櫃', '天德', '白虎', '玉堂', '天牢', '玄武', '司命', '勾陳']
HD_START = {'子': '申', '午': '申', '丑': '戌', '未': '戌', '寅': '子', '申': '子', '卯': '寅', '酉': '寅', '辰': '辰', '戌': '辰', '巳': '午', '亥': '午'}
n_h, bad_hgz, bad_hd, no_po = 0, [], [], []
for day in S:
    gz = day['day']; hrs = day['hours']
    if list(hrs) != [G[(G.index(WUSHU[gz[0]]) + i) % 10] + Z[i] for i in range(12)]:
        bad_hgz.append(gz)
    for i, (h, c) in enumerate(hrs.items()):
        n_h += 1
        want = HD[(i - Z.index(HD_START[gz[1]])) % 12]
        names = [x for x in c.get('吉', []) + c.get('凶', []) if any(x.startswith(t) for t in HD) and ('黃道' in x or '黑道' in x)]
        if not any(x.startswith(want) for x in names): bad_hd.append(f'{gz}{h}（推{want}，印{"/".join(names) or "无"}）')
        if Z[i] == Z[(Z.index(gz[1]) + 6) % 12] and not any('時破' in x for x in c.get('凶', [])): no_po.append(gz + h)
p(f'  v7-shijia：日 {len(S)}，时 {n_h}（应 720）；时干支不合五鼠遁 {len(bad_hgz)} 日 {bad_hgz}')
p(f'    黄黑道（青龙起子午申、丑未戌、寅申子、卯酉寅、辰戌辰、巳亥午）不合 {len(bad_hd)}：' + '；'.join(bad_hd))
p(f'    冲日之时未列「時破」{len(no_po)}：' + '、'.join(no_po))

# v2-wannianli
W = L('B013-v2-wannianli.json')['years']
seq_bad = []; nm = 0; prev = None
for y in W:
    if y['干支'] != JZ[(y['公历年'] - 4) % 60]: seq_bad.append(f"{y['公历年']} 年干支{y['干支']}")
    for mo in y['months']:
        nm += 1
        s = mo.get('朔', '')
        if s not in JZ: seq_bad.append(f"{y['干支']}{mo['月']}月 朔「{s}」不成干支"); prev = None; continue
        if prev:
            want = JZ[(JZ.index(prev[0]) + (30 if prev[1] == '大' else 29)) % 60]
            if s != want: seq_bad.append(f"{y['干支']}{mo['月']}月 朔{s}（上月{prev[0]}{prev[1]}，推{want}）")
        prev = (s, mo.get('大小'))
p(f'  v2-wannianli：年 {len(W)}，月 {nm}；年干支与朔按大小月首尾相接不合 {len(seq_bad)}：' + '；'.join(seq_bad))

# v9
V = L('B013-v9-60nian-24shan.json')['years']
SHAN = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
YINFU = {'甲': '艮巽', '己': '艮巽', '乙': '乾兌', '庚': '乾兌', '丙': '坤坎', '辛': '坤坎', '丁': '離', '壬': '離', '戊': '震', '癸': '震'}
order_bad = [k for i, k in enumerate(V) if k != JZ[i]]
ns = sum(len(y['shan']) for y in V.values())
miss = [f'{k}缺{s}' for k, y in V.items() for s in SHAN if s not in y['shan']]
ts_bad = [k for k, y in V.items() if not any('太歲' in x for x in y['shan'].get(k[1], {}).get('xiong', []))]
yf_bad = [k for k, y in V.items() if not any(('正陰府' + YINFU[k[0]]) in t.replace(' ', '') or ('正陰府' in t and all(ch in t for ch in YINFU[k[0]])) for t in y['top'])]
p(f'  v9-60nian-24shan：年 {len(V)}（序不合 {order_bad}），山条 {ns}（应 1440），缺 {miss}')
p(f'    年支之山凶神无「太歲」{len(ts_bad)}：{ts_bad}；上栏正阴府与年干推法（甲己艮巽、乙庚乾兑、丙辛坤坎、丁壬离、戊癸震）不合 {len(yf_bad)}：{yf_bad}')

# v8 五虎遁五鼠遁
Zm = L('B013-v8-zaoming.json')
wh = {k: v for k, v in Zm['五虎遁'].items() if len(k) == 2}
whb = [k for k, v in wh.items() if v != G[(G.index(WUSHU[k[0]]) + 2) % 10] + '寅']
wsb = [k for k, v in Zm['五鼠遁'].items() if len(k) == 2 and v != WUSHU[k[0]] + '子']
p(f'  v8-zaoming：五虎遁 {len(wh)} 组不合 {whb}；五鼠遁不合 {wsb}')

# v10 奇门局数
STD = {'冬至': (1, 7, 4), '驚蟄': (1, 7, 4), '小寒': (2, 8, 5), '大寒': (3, 9, 6), '春分': (3, 9, 6), '立春': (8, 5, 2), '雨水': (9, 6, 3),
       '清明': (4, 1, 7), '立夏': (4, 1, 7), '穀雨': (5, 2, 8), '小滿': (5, 2, 8), '芒種': (6, 3, 9), '夏至': (9, 3, 6), '白露': (9, 3, 6),
       '小暑': (8, 2, 5), '大暑': (7, 1, 4), '秋分': (7, 1, 4), '立秋': (2, 5, 8), '處暑': (1, 4, 7), '霜降': (5, 8, 2), '小雪': (5, 8, 2),
       '寒露': (6, 9, 3), '立冬': (6, 9, 3), '大雪': (4, 7, 1)}
QJ = L('B013-v10-qimen-ju.json')['局數']
qb = [f"{r['氣']} 印{(r['上元'], r['中元'], r['下元'])} 通行{STD[r['氣']]}" for r in QJ if (r['上元'], r['中元'], r['下元']) != STD.get(r['氣'])]
p(f'  v10-qimen-ju：局数 {len(QJ)} 气；与通行奇门局数（《协纪》卷三十六、烟波钓叟歌）不合 {len(qb)}：' + '；'.join(qb))

# v1 宿度
du = L('B013-v1-ershiba-xiu.json')['du']
nums = []
for r in du:
    x = r['度']; mnum = re.match(r'\d+(\.\d+)?', str(x))
    nums.append(float(mnum.group()) if mnum else (4 if str(x).startswith('四') else None))
p(f'  v1-ershiba-xiu：宿 {len(du)}；按所录度数合计 {sum(n for n in nums if n)}（原书称 365¼；斗作 4、危 15、觜 1 为原印，见 yiwu Y1-02）')

sh = L('B013-v7-shensha.json'); wy = L('B013-v7-wuyin.json')
p(f"  v7-shensha：count {sh['count']}，entries {len(sh['entries'])}（{'合' if sh['count'] == len(sh['entries']) == 349 else '不合'}）")
p(f"  v7-wuyin：单姓五音合计 {sum(wy['single_counts'].values())}（盘点记 518）{wy['single_counts']}")

# ---------- 三、他书互核
p('\n三、与已收他书同表互核：B013-v4-jiri 逐月吉日 × 象吉 B011-jiri.json')
B11 = L('B011-jiri.json')['表']
def norm(s): return re.sub(r'[（(].*?[）)]|逐月|吉日|考定|考正|选定|改正|新增补|·|定局|通用', '', s.replace('牆垣', '墙垣'))
v4m = L('B013-v4-jiri.json')['逐月吉日']
MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
tot_same = tot_a = tot_b = 0; rows = []
for name, t in v4m.items():
    if '月' not in t: rows.append(f'    {name}：按节气白星分表，与象吉体例不同，不比'); continue
    a = norm(name.split('·')[-1]) or norm(name.split('·')[0])
    cand = [x for x in B11 if a and norm(x['篇名']) and any(x['months'].get(mn) for mn in MN) and (norm(x['篇名']) == a or norm(x['篇名']) in a or a in norm(x['篇名']))]
    cand.sort(key=lambda x: (norm(x['篇名']) != a, not x['篇名'].startswith('逐月')))
    if not cand: rows.append(f'    {name}：象吉无同名表'); continue
    x = cand[0]; same = onlyA = onlyB = 0; diffm = []
    for mn in MN:
        A = set(t['月'].get(mn, {}).get('主', [])) | set(t['月'].get(mn, {}).get('外', []))
        Bs = set(x['months'].get(mn, []))
        same += len(A & Bs); onlyA += len(A - Bs); onlyB += len(Bs - A)
        if A != Bs: diffm.append(mn)
    tot_same += same; tot_a += onlyA; tot_b += onlyB
    rows.append(f"    {name} ↔ 象吉「{x['篇名']}」（段 {x['段']}）：同 {same}，鳌头独有 {onlyA}，象吉独有 {onlyB}；不同之月 {'、'.join(diffm) or '无'}")
out.extend(rows)
p(f'  合计：同 {tot_same}，鳌头独有 {tot_a}，象吉独有 {tot_b}（逐月不同处属两书异文，择日相关的已在 B013-buqi.md 说明取舍）')

txt = '\n'.join(out)
print(txt)
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'books', 'B013', 'zijian.txt')
os.makedirs(os.path.dirname(dst), exist_ok=True)
open(dst, 'w', encoding='utf-8', newline='\n').write('# B013 自检结果（scripts/B013-鳌头通书/s5_check.py 生成）\n\n' + txt + '\n')
