"""B056《宿曜经》S2／S4／S5 自检：覆盖表漏页漏段、各表格数、推法复算、两卷互核、与已收他书（B078 卷九裁衣宿、B007 卷三十五太白游方）互核。
用法：python3 -X utf8 -P -E check.py [宿曜经.pdf]   （给 PDF 时另核页数、sha256 与卷下文字中的甘露／金刚峯／羅剎三组）
不改任何文件，只打印「✓／✗ 项目」与统计；末行「通过 N／共 M」。结果抄进 docs/sources/books/B056.md「S5 自检」。
AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, os, re, sys, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
D = os.path.join(ROOT, 'docs', 'sources', 'data')
J = lambda n: json.load(open(os.path.join(D, n), encoding='utf-8'))
sys.path.insert(0, HERE)
from segments import S as SEGS

ok_n = tot = 0
def ck(name, cond, info=''):
    global ok_n, tot
    tot += 1; ok_n += bool(cond)
    print(('✓ ' if cond else '✗ ') + name + (f'　{info}' if info else ''))

X28 = list('角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫')
x27j = J('B056-27xiu.json'); yx = J('B056-yuexiu.json'); tab = J('B056-tables.json')
qilei = J('B056-qilei.json'); riming = J('B056-riming.json'); tu = J('B056-tu.json')
X27 = list(x27j['order27'])

# ── 一、覆盖表（S2）
fg = open(os.path.join(ROOT, 'docs', 'sources', 'books', 'B056', 'fugai.md'), encoding='utf-8').read()
prow = re.findall(r'^\| (\d+) \| [^|]+ \| (\d+) \| [^|]+ \| ([^|]+) \|$', fg, re.M)
pages = [int(p) for p, _, _ in prow]
ck('覆盖表逐页 34 行、1–34 各一次', pages == list(range(1, 35)), f'{len(pages)} 行')
ck('覆盖表每页都有状态（已录…）', all(s.strip().startswith('已录') for _, _, s in prow))
srow = re.findall(r'^\| ([FUTD]\d+) \| ([\d、]+) \|', fg, re.M)
ck('覆盖表逐段行数 = segments.py 段数', len(srow) == len(SEGS) == 222, f'表 {len(srow)}，segments {len(SEGS)}')
ck('段号唯一', len({i for i, _ in srow}) == len(srow))
cov = {int(p) for _, ps in srow for p in ps.split('、')}
ck('逐段所覆盖页并起来 = 1–34（漏页 0）', cov == set(range(1, 35)), f'漏 {sorted(set(range(1, 35)) - cov)}')
ck('每段至少 1 条要点', all(s['pts'] for s in SEGS))

# ── 二、二十七宿与十二宫
ck('order27 = 27 宿、无牛、各一次，且为 28 宿序去牛', X27 == [x for x in X28 if x != '牛'])
ck('逐宿 xiu 28 条（27＋牛）', sorted(x['xiu'] for x in x27j['xiu']) == sorted(X28))
g12 = x27j['gong12']
ck('十二宫 12 宫、每宫 9 足', len(g12) == 12 and all(sum(g['zu'].values()) == 9 for g in g12))
zu = {}
for g in g12:
    for k, v in g['zu'].items(): zu[k] = zu.get(k, 0) + v
ck('十二宫共 108 足、27 宿各 4 足（无牛）', sum(zu.values()) == 108 and set(zu) == set(X27) and set(zu.values()) == {4})
seq = [k for g in g12 for k in g['zu']]
dedup = [k for i, k in enumerate(seq) if i == 0 or seq[i - 1] != k]
start = X27.index('星')
ck('十二宫配宿首尾相接、自星宿顺行一周（P4–P5）', dedup[:-1] == (X27[start:] + X27[:start]) if dedup[-1] == dedup[0] else dedup == X27[start:] + X27[:start], ''.join(dedup))
LORD = ['太陽', '辰星', '太白', '熒惑', '歲星', '鎮星', '鎮星', '歲星', '熒惑', '太白', '辰星', '太陰']
ck('十二宫宫主依次 太阳 辰 太白 荧惑 岁 镇 镇 岁 荧惑 太白 辰 太阴（左右对称）', [g['lord'] for g in g12] == LORD)

# ── 三、月宿推法（S4 yuexiu）
W = {int(k): v for k, v in yx['wang_xiu'].items()}
rule = lambda m, d: X27[(X27.index(W[m]) + d - 15) % 27]
tb = yx['table_by_rule']
ck('table_by_rule 12×30=360 格与推法复算全合', all(tb[str(m)][str(d)] == rule(m, d) for m in range(1, 13) for d in range(1, 31)))
ck('first_day_by_rule 12 格与推法合', all(yx['first_day_by_rule'][str(m)] == rule(m, 1) for m in range(1, 13)))
fast = lambda m, d: X27[(X27.index(W[m]) + (d + 13) % 27 - 1) % 27]
ck('卷下 P22 略算（生日＋13，从望宿数，27 除）与望宿推法 360 格全合', all(fast(m, d) == rule(m, d) for m in range(1, 13) for d in range(1, 31)))
ck('P22 例：二月十七日生属氐', rule(2, 17) == '氐' == fast(2, 17))
ck('P20 例：二月十四軫、十三翼、十六亢、十七氐', [rule(2, d) for d in (14, 13, 16, 17)] == list('軫翼亢氐'))
ck('P12 景风例：二月五日生属畢', rule(2, 5) == '畢')
MN = '翼角氐心箕女室婁昴觜鬼星'
ck('月名（P6、P20）与望宿表 12 月一致', ''.join(W[m] for m in range(1, 13)) == MN)
ck('P30 例「正月十五日是軫宿」与推法（翼）不合 → S6-31', rule(1, 15) == '翼' and rule(1, 16) == '軫')
raw = yx['datang_yuejian_tu_P6_P7_raw']['rows']
cols = [[raw[k][c] for k in raw] for c in range(12)]
ck('大唐月建图 30 行×12 列', len(raw) == 30 and all(len(v) == 12 for v in raw.values()))
ck('大唐月建图每列逐日按 28 宿（含牛）顺行一宿', all(X28[(X28.index(c[i]) + 1) % 28] == c[i + 1] for c in cols for i in range(29)))
ck('大唐月建图列首依次进 2 宿（28 宿序）', all((X28.index(cols[c + 1][0]) - X28.index(cols[c][0])) % 28 == 2 for c in range(11)))
# 把推法也放到 28 宿上：望宿 + (d−15)，越过牛照数（这是图的做法）
rule28 = lambda m, d: X28[(X28.index(W[m]) + d - 15) % 28]
best = []
for c in range(12):
    sc = [(sum(cols[c][d - 1] == rule(m, d) for d in range(1, 31)), m) for m in range(1, 13)]
    sc28 = [(sum(cols[c][d - 1] == rule28(m, d) for d in range(1, 31)), m) for m in range(1, 13)]
    best.append((max(sc), max(sc28)))
print('    图第 c 列（表头 c 月）与推法最合之月：' + '；'.join(f'{c + 1}列→27宿推法{b[0][1]}月{b[0][0]}日、28宿推法{b[1][1]}月{b[1][0]}日' for c, b in enumerate(best)))
ck('图第 c 列 15 日宿 = 28 宿序「星」起每列进 2 宿（即首列用十二月望宿，且不分 27／28 宿逐月一律进 2）→ S6-03', all(cols[c][14] == X28[(X28.index('星') + 2 * c) % 28] for c in range(12)))
ck('图第 1–6、9 列分别与 28 宿推法十二、正至五、七月 30 日全合，其余列 0 日（越牛与月间进 3 宿处错开）', [b[1] for b in best[:6]] + [best[8][1]] == [(30, 12), (30, 1), (30, 2), (30, 3), (30, 4), (30, 5), (30, 7)])
ck('图与 27 宿推法：表头月 360 格相合数', True, str(sum(cols[c][d - 1] == rule(c + 1, d) for c in range(12) for d in range(1, 31))) + '／360')

# ── 四、三合、触身
sh = list(yx['sanhe_P7_P22'].values())
ck('三合 6＋12＋9＝27 宿、无重无漏', [len(s) for s in sh] == [6, 12, 9] and sorted(''.join(sh)) == sorted(X27))
ck('27xiu.yuehe_P7 与 yuexiu.sanhe 同', [''.join(v) for v in x27j['yuehe_P7'].values()] == sh)
tp = yx['touch_P15']
ck('触身定宿 28 宿（含牛）各一处', sorted(tp) == sorted(X28) and len(set(tp.values())) == 28)
ck('触身部位自头至脚依 昴畢觜…胃 次第（P15）', list(tp) == X28[X28.index('昴'):] + X28[:X28.index('昴')])

# ── 五、七类宿（两卷）
up = {k: v['xiu'] for k, v in qilei['juanshang_P11_P12'].items()}
dn = {k: v['xiu'] for k, v in qilei['juanxia_P25_P26'].items()}
ck('卷上七类 27 宿各一次（无牛）', sorted(''.join(up.values())) == sorted(X27))
ck('卷下七类 28 宿各一次（胃移猛惡、牛入急速）', sorted(''.join(dn.values())) == sorted(X28))
diff = {x for x in X28 if next((k[:1] for k, v in up.items() if x in v), None) != next((k[:1] for k, v in dn.items() if x in v), None)}
ck('两卷七类只差胃、牛两宿 → S6-14', diff == {'胃', '牛'}, ''.join(sorted(diff)))
G = {x['xiu']: x for x in x27j['xiu']}
ck('27xiu 逐宿 group_juanshang／group_juanxia 与 qilei.json 合', all((x == '牛' or G[x]['group_juanshang'].startswith(next(k for k, v in up.items() if x in v)[:2])) and G[x]['group_juanxia'][:1] == next(k for k, v in dn.items() if x in v)[:1] for x in X28))

# ── 六、曜宿合日
gl = tab['ganlu_jingang_luocha_P15_P27']
YAO = '日月火水木金土'
pairs = [(y, gl[n][y]) for n in ('甘露日', '金剛峯日', '羅剎日') for y in YAO]
ck('甘露／金刚峯／罗刹 3×7＝21 组，各组 7 曜、7 宿互异', all(len({gl[n][y] for y in YAO}) == 7 for n in ('甘露日', '金剛峯日', '羅剎日')))
ck('21 组「曜×宿」无一重出', len(set(pairs)) == 21)

# ── 七、三九、六害
nm = tab['sanjiu_P11_P12_P26_P27']['names_by_offset']
ck('三九 27 位：命／業／胎各一、榮衰安危成壞友親各三', len(nm) == 27 and all(nm.count(z) == 3 for z in '榮衰安危成壞友親') and [nm.count(z) for z in '命業胎'] == [1, 1, 1])
ex = tab['sanjiu_P11_P12_P26_P27']['example_P12_P27']
i0 = X27.index('畢')
gen = [' '.join(X27[(i0 + 9 * r + k) % 27] + nm[9 * r + k] for k in range(9)) for r in range(3)]
ck('三九例（畢命，P12 景风注、P26 表）按 27 宿顺数复算全合', gen == [ex['一九'], ex['二九'], ex['三九']])
lh = tab['liuhai_P14']; i0 = X27.index('婁')
ck('六害例：屬婁 第四畢、第十星、第十三軫（P13 景风注）', [X27[(i0 + lh[k] - 1) % 27] for k in ('意', '事', '克')] == list('畢星軫'))

# ── 八、黑白月、日名
bh = tab['baiheiyue_P15_P18']
ji = set(bh['jixiang']['入月日数']); xs = set(int(k) for k in bh['xiongshi']['入月日数']); pd = set(bh['pingri']['入月日数_P18'])
ck('黑白月吉日：白、黑各 7 日，入月 14 日（两卷同）', bh['jixiang']['白月'] == bh['jixiang']['黑月'] and sorted(ji) == sorted(bh['jixiang']['白月'] + [d + 15 for d in bh['jixiang']['黑月']]))
ck('卷下：吉日 14＋平日 12 互不重，余 4 日（4、8、15、29）只列凶时 → 30 日全覆盖', not (ji & pd) and ji | pd | xs == set(range(1, 31)) and set(range(1, 31)) - ji - pd == {4, 8, 15, 29})
up_pd = set(bh['pingri']['白月']) | {d + 15 for d in bh['pingri']['黑月']}
up_xs = set(int(k) for k in bh['xiongshi']['白月']) | {int(k) + 15 for k in bh['xiongshi']['黑月']}
ck('凶时两卷同（入月 4夜 8昼 11夜 15昼 18夜 22昼 25夜 29昼）', up_xs == xs)
miss = sorted(set(range(1, 31)) - ji - up_pd - up_xs); dup = sorted(up_pd & up_xs)
ck('卷上平日：白月 14 日与黑月 4、8、15（19、23、30）未列，黑月 14（29）与凶时重出 → S6-26', miss == [14, 19, 23, 30] and dup == [29], f'未列 {miss}，重出 {dup}')
ck('日名两卷各 15 条（白月 n 与入月 n＋15 同名）', len(riming['juanshang_P16_P17']) == 15 == len(riming['juanxia_P18_P19']))

# ── 九、裁衣、太白、图
cs = {x['xiu']: x['caiyi_song'] for x in x27j['xiu'] if x['xiu'] != '牛'}
okl = [x['xiu'] for x in x27j['xiu'] if x['caiyi_ok']]
ck('裁衣歌 27 宿各一句、可裁衣 14 宿（虛奎鬼井婁畢軫角亢氐房翼斗壁）', len(cs) == 27 and sorted(okl) == sorted('虛奎鬼井婁畢軫角亢氐房翼斗壁'))
b078 = None
for t in J('B078-j09-10a.json')['tables']:
    rows = t.get('rows') if isinstance(t, dict) else None
    if isinstance(rows, list) and rows and isinstance(rows[0], list) and ['觜', '鼠咬'] in rows: b078 = dict(rows)
JT = dict(zip('虚娄毕参张轸', '虛婁畢參張軫'))
if b078:
    b = {JT.get(k, k): v for k, v in b078.items()}
    print('    与 B078 卷九裁衣宿逐宿对照：' + '；'.join(f'{x} 本书「{cs[x]}」／B078「{b[x]}」' for x in X27) + f'；牛 B078「{b["牛"]}」（本书不用牛）')
    ck('B078 卷九裁衣宿 28 条，宿名与本书 27 宿＋牛一一对上（逐宿异同结论见 S6-22）', sorted(b) == sorted(X28))
tb7 = None
for t in J('B007-j35.json').get('tables', []):
    if isinstance(t, dict) and t.get('table') == '太白逐日游方': tb7 = t['rows']
N = dict(zip('一二三四五六七八九', range(1, 10)))
cn = lambda z: 10 if z == '十' else 10 + N[z[1]] if z[0] == '十' else 10 * N[z[0]] + (N[z[2]] if len(z) > 2 else 0) if '十' in z else N[z]
TB = {cn(dd): v for k, v in tab['taibai_P30_P31'].items() for dd in re.findall(r'([一二三四五六七八九十]+)日', k)}
ck('太白游方 30 日、每 10 日一周', sorted(TB) == list(range(1, 31)) and all(TB[d] == TB[(d - 1) % 10 + 1] for d in TB))
if tb7:
    norm = {'東': '东', '南': '南', '西': '西', '北': '北', '中央入地': '中', '天上': '天'}
    f = lambda s: ''.join(norm.get(s, '') or ''.join(norm.get(c, c) for c in s if c in '東南西北'))
    a = [('中' if '中' in TB[d] else '天' if '天' in TB[d] else f(TB[d])) for d in range(1, 31)]
    b = [('中' if '中' in tb7[str(d)] else '天' if '天' in tb7[str(d)] else tb7[str(d)].replace('正', '')) for d in range(1, 31)]
    ck('太白游方与 B007 卷三十五「太白逐日游方」30 日全同（九日中、十日天）', a == b)
oc = tu['outer_ccw']
ck('两图外圈 12 格望宿标记 = 月名表（二月角……正月翼）', [o['wang'] for o in oc] == list('角氐心箕女室婁昴觜鬼星翼') and all(o['label'].startswith(m) for o, m in zip(oc, ['二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月', '正月'])))
ck('外圈 12 格合起来 = 27 宿（无牛）各一次、次序同 order27', ''.join(o['xiu'] for o in oc) == ''.join(X27))
mid = tu['middle_ccw']
for fname in ('fig1_P21', 'fig2_P22'):
    om = tu[fname]['outer_over_middle']
    k = [o['xiu'] for o in oc].index(om[mid[0]])
    ck(f'{fname} 外圈对中圈为整圈平移（12 格一致）', all(om[mid[i]] == oc[(k + i) % 12]['xiu'] for i in range(12)), f'弓宫上为 {om[mid[0]]}')

# ── 十、PDF（可选）
if len(sys.argv) > 1:
    import fitz
    raw_b = open(sys.argv[1], 'rb').read(); doc = fitz.open(sys.argv[1])
    ck('PDF sha256／页数', hashlib.sha256(raw_b).hexdigest().startswith('9bd422736acf') and doc.page_count == 34, f'{len(raw_b)} 字节，{doc.page_count} 页')
    t = re.sub(r'\s', '', ''.join(p.get_text() for p in doc))
    i8 = t.index('七曜直日曆品第八', t.index('經卷下')); dn_txt = t[i8:t.index('七曜占', i8)].replace('冒', '胃').replace('底', '氐')
    got = re.findall(r'(大陽|太陽|太陰|大陰|火曜|水曜|木曜|金曜|土曜)直日，月與(.)合', dn_txt)
    m = {'大陽': '日', '太陽': '日', '太陰': '月', '大陰': '月', '火曜': '火', '水曜': '水', '木曜': '木', '金曜': '金', '土曜': '土'}
    ck('卷下 P27 三组 21 句（冒→胃、底→氐）与卷上 P14 所录 21 组全同 → S6-19', [(m[a], b) for a, b in got] == pairs, f'{len(got)} 句')

print(f'通过 {ok_n}／共 {tot}')
