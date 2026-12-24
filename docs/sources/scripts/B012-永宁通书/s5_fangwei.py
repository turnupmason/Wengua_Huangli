"""B012《永宁通书》地集一卷 太岁、月家方位定局表（书页 166–194）逐行与已收各书同名／同实异名表全比，并按推法复算。
用法：python3 -X utf8 -P -E s5_fangwei.py [-v]   （路径按本脚本位置推出仓库根；白名单外有不合格退出码 1）
run() 返回 (通过项数, 不通过项数)，供 s5_check.py 调用。

比法：格内方位归一成字集再比（坎＝子、离＝午、震＝卯、兑＝酉；○、空、无、— 作空；忽略「、」、
「向」「山」及紫白星名）。一行可挂几个对照（他书表或推法），一格只要与任一对照相合即算合；
对照本身各年不一（如按六十年列的年表、月表）时，取出现过的各值，本书格等于其一或其并集即合。
模式 gua：两边都折成九宫卦（壬子癸→坎……）再比；sub：本书格是对照格的子集即合（本书一行只列对照的一半时用）；
sup：对照格是本书格的子集即合（本书一格兼列两神时用）。月家「活」「飞」诸星按年遁飞宫推法复算（见 nianfei）。
用 --md 重写 docs/sources/books/B012/fangwei-huhe.md（逐行互核表）。
不合的格逐格看过原图，结论列在 WL（白名单），编号 FW-nn 见 docs/sources/books/B012/fangwei-huhe.md。"""
import json, os, sys, collections
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
def J(n): return json.load(open(os.path.join(DATA, n), encoding='utf8'))

# ---------- 归一 ----------
SHAN = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
GUA_OF = {}
for g, s in zip('坎艮震巽离坤兑乾', ['壬子癸', '丑艮寅', '甲卯乙', '辰巽巳', '丙午丁', '未坤申', '庚酉辛', '戌乾亥']):
    for ch in s: GUA_OF[ch] = g
EQ = {'坎': '子', '离': '午', '震': '卯', '兑': '酉'}
KEEP = set(SHAN) | set('坎离震兑中天')
def N(s):
    return frozenset(EQ.get(c, c) for c in (s or '') if c in KEEP)
def NG(s):
    return frozenset(GUA_OF.get(c, c) for c in (s or '') if c in KEEP)

# ---------- 本书表 ----------
FILES = {'dj1a': 'B012-dj1a-taisui-tiangan-jishen.json', 'dzj': 'B012-dj1b-taisui-dizhi-ji.json',
         'tgx': 'B012-dj1b-taisui-tiangan-xiong.json', 'dzx': 'B012-dj1b-taisui-dizhi-xiong.json',
         'yjj': 'B012-dj1b-yuejia-ji.json', 'yjx': 'B012-dj1b-yuejia-xiong.json'}
BOOK = collections.OrderedDict()   # (表, 行名) -> dict(page, cols, cells, printed)
def load_book():
    BOOK.clear()
    for k, f in FILES.items():
        for t in J(f)['tables']:
            for r in t['rows']:
                BOOK[(k, r['name'])] = dict(page=t['pages'][0] if len(t['pages']) == 1 else t['pages'],
                                            cols=t['columns'], cells=r['cells'], printed=r.get('printed', {}), an=r.get('an', {}))

# ---------- 他书 ----------
B008 = J('B008-nianshen.json')
B008B = {r['name']: [r['by_year'][z] for z in Z] for r in B008['by_year_branch']}
B008S = {r['name']: [r['by_stem'][g] for g in G] for r in B008['by_year_stem'] if set(r['by_stem']) == set(G)}
B079 = J('B079-fangshen.json')
def b079(sec, name):
    v = B079[sec][name]
    if sec == '年方凶神_按年干五合': return [v[i % 5] for i in range(10)]
    return v
def b085(f, name):
    rows = [r for r in J(f)['rows'] if r['神煞'] == name]
    return [r['值'] for r in rows]
B085N = {}; B085Y = {}
for r in J('B085-nianfang.json')['rows']: B085N.setdefault(r['神煞'], []).append((r['键'], r['值']))
for k, v in B085N.items():   # 五合键（甲己……）展开成十干
    B085N[k] = [dict(v).get(G[i % 5] + G[i % 5 + 5], '') for i in range(10)] if v[0][0] == '甲己' else [x for _, x in v]
for r in J('B085-yuefang.json')['rows']: B085Y.setdefault(r['神煞'], []).append(r['值'])
J36 = {t['table']: t for t in J('B007-j36.json')['tables']}
def j36(tab, row, key=None, order=Z):
    v = [t for n, t in J36.items() if tab in n][0]['rows'][row]
    if key: v = v[key]
    return [v.get(c, '') for c in order]
NB = J('B007-nianbiao.json')['years']
def nb(path):  # 协纪年表：按年支／年干聚各年值
    def get(y):
        v = y
        for p in path: v = v[p]
        return v
    return {y['year']: get(y) for y in NB}
YJ = J('B011-j10-12-60nian-yuejia.json')['years']
def b011(kind, name):
    out = {}
    for y, v in YJ.items():
        r = v.get(kind, {}).get(name)
        if r and r.get('status') == '齐' and len(r['vals']) == 12: out[y] = r['vals']
    return out
def b011_zhuo():  # 「捉财捉煞帝星」竖排逐字：捉煞、帝星一、捉财、帝星二
    out = collections.defaultdict(dict)
    for y, v in YJ.items():
        raw = v.get('捉财捉煞帝星', {}).get('raw') or []
        segs, cur = [], None
        for t in raw:
            if t in '捉煞帝星财': cur = []; segs.append(cur)
            elif cur is not None: cur.append(t)
        if len(segs) == 8 and all(len(s) == 12 for s in segs):
            for i, n in enumerate(['捉煞', '帝星一', '捉财', '帝星二']):
                out[n][y] = [a + b for a, b in zip(segs[2 * i], segs[2 * i + 1])]
    return out
ZHUO = b011_zhuo()
MT = {y['year']: y['month_tables'] for y in NB}
def b007mt(name, part=None):
    out = {}
    for y, m in MT.items():
        v = m[name]
        if part is not None: v = [(x.split('/') + [x])[part] if '/' in x else x for x in v]
        out[y] = v
    return out

# ---------- 对照构造：每个返回 (标签, {列序: [候选值,…]}, 模式) ----------
def L(label, seq, mode='eq'):
    return (label, {i: [s] for i, s in enumerate(seq) if s not in (None, '')}, mode)
def years_of(col, axis):
    if axis == 'zhi': return [y for y in JZ if y[1] == col]
    if axis == 'gan': return [y for y in JZ if y[0] == col]
def per_year(label, ymap, axis, mode='eq'):  # 年支／年干表：各列聚该支／干各年
    d = {}
    for i, c in enumerate(Z if axis == 'zhi' else G):
        vals = [ymap[y] for y in years_of(c, axis) if y in ymap and ymap[y]]
        if vals: d[i] = sorted(set(vals))
    return (label, d, mode)
def per_month(label, ymap, years, mode='eq', strict=True):
    """月表：取本行所属各年（六十年表里同干或同支的年），每格出现两次以上的值为候选（滤掉 OCR 单见的错字）。
    strict：本书一行只对一组年，若他书这组年里各年本身就不一（按年干支全飞，非按本书分组），不能逐格比，整条对照不用。"""
    d = {}
    ys_ = [y for y in years if y in ymap]
    vary = False
    for m in range(12):
        c = collections.Counter(ymap[y][m] or '○' for y in ys_)
        if not c: continue
        cand = sorted(v for v, n in c.items() if n >= min(max(2, len(ys_) / 4), c.most_common(1)[0][1]))
        if strict and len({(NG if mode == 'gua' else N)(v) for v in cand}) > 1: vary = True
        d[m] = cand
    if vary: return (label + '（各年不一，未比）', {}, mode)
    return (label, d, mode)
def ys(stems=G, zhis=Z): return [y for y in JZ if y[0] in stems and y[1] in zhis]
def calc(label, f, n=12, mode='eq'):
    return (label, {i: [f(i)] for i in range(n) if f(i) is not None}, mode)

# ---------- 推法 ----------
SANHE = {z: g for g, zs in (('水', '申子辰'), ('火', '寅午戌'), ('金', '巳酉丑'), ('木', '亥卯未')) for z in zs}
def zi(i, k): return Z[(i + k) % 12]
def season(i): return ((i - 2) % 12) // 3          # 寅卯辰 0，巳午未 1，申酉戌 2，亥子丑 3
SANSHA = {'水': '巳午未', '火': '亥子丑', '金': '寅卯辰', '木': '申酉戌'}
JIE = {'水': '巳', '火': '亥', '金': '寅', '木': '申'}; ZAI = {'水': '午', '火': '子', '金': '卯', '木': '酉'}
SUISHA = {'水': '未', '火': '丑', '金': '辰', '木': '戌'}; MU = {'水': '辰', '火': '戌', '金': '丑', '木': '未'}
XING = dict(zip(Z, '卯戌巳子辰申午丑寅酉未亥'))
def yue_zhi(m): return Z[(m + 2) % 12]               # 正月寅
def yue_gan(nian_gan, m):                            # 五虎遁
    return G[((G.index(nian_gan) % 5) * 2 + 2 + m) % 10]
ZYF = {'甲': '艮巽', '己': '艮巽', '乙': '乾兑', '庚': '乾兑', '丙': '坤坎', '辛': '坤坎', '丁': '离', '壬': '离', '戊': '震', '癸': '震'}
PYF = {'甲': '丙辛', '己': '丙辛', '乙': '甲丁巳丑', '庚': '甲丁巳丑', '丙': '乙癸申辰', '辛': '乙癸申辰', '丁': '壬寅戌', '壬': '壬寅戌', '戊': '庚亥未', '癸': '庚亥未'}
PAIR = dict(zip('甲乙丙丁戊己庚辛壬癸', [0, 0, 0, 0, 0, 1, 1, 1, 1, 1]))   # 本书月家表甲乙丙丁戊行列前半、己庚辛壬癸行列后半

# ---------- 行 → 对照 ----------
B = lambda n: L('B008-nianshen.json:by_year_branch:' + n, B008B[n])
S8 = lambda n: L('B008-nianshen.json:by_year_stem:' + n, B008S[n])
Y = lambda sec, n, mode='eq': L(f'B079-fangshen.json:{sec}:{n}', b079(sec, n), mode)
Nn = lambda n, mode='eq': L('B085-nianfang.json:' + n, B085N[n], mode)
Yy = lambda n, mode='eq': L('B085-yuefang.json:' + n, B085Y[n], mode)
YZ, YG, YW, MY, MX = '年方凶神_按年支', '年方凶神_按年干', '年方凶神_按年干五合', '月方吉神_按月', '月方凶神_按月'
JZG, JZZ = '年方吉神_按年干', '年方吉神_按年支'
def NBZ(*p, mode='eq'): return per_year('B007-nianbiao.json:' + '.'.join(p), nb(p), 'zhi', mode)
def NBG(*p, mode='eq'): return per_year('B007-nianbiao.json:' + '.'.join(p), nb(p), 'gan', mode)
def J36Z(tab, row, key=None, mode='eq'): return L(f'B007-j36.json:{tab}:{row}' + (f':{key}' if key else ''), j36(tab, row, key), mode)
def J36G(tab, row, key=None, mode='eq'): return L(f'B007-j36.json:{tab}:{row}' + (f':{key}' if key else ''), j36(tab, row, key, G), mode)
YANG = '甲己丁壬戊癸阳年'

M = {}   # (表, 行名) -> [对照, …]
def m(t, n, *refs): M[(t, n)] = list(refs)

# 书页 166–167 太岁天干吉神
load_book()
for a, b in (('泰龙', '泰龙'), ('旺龙', '益龙'), ('进龙', '升龙'), ('丰龙', '丰龙'), ('萃龙', '萃龙'), ('壮龙', '壮龙')):
    a = a if ('dj1a', '撼龙帝星吉曜·' + a) in BOOK else {'泰龙': '秦龙', '萃龙': '苯龙'}.get(a, a)   # 行名首字旧读「秦」「苯」
    m('dj1a', '撼龙帝星吉曜·' + a, J36G('撼龙帝星立成', b))
m('dj1a', '岁德方', S8('岁德'), Y(JZG, '岁德'), Nn('岁干德'), NBG('ji_text', '岁德'))
m('dj1a', '岁德合', S8('岁德合'), Y(JZG, '岁德合'), Nn('岁德合'), NBG('ji_text', '岁德合'))
# 书页 168–173 太岁地支吉神
m('dzj', '通天窍走马六壬·天罡', NBZ('ji_text', '走马六壬', '天罡'))
m('dzj', '通天窍走马六壬·功曹', NBZ('ji_text', '走马六壬', '功曹'))
TTQ = {y['year']: y['ji_text']['通天窍']['三合前方'] + y['ji_text']['通天窍']['三合后方'] for y in NB}
m('dzj', '通天窍走马六壬·大吉进田+青龙迎财+进宝添财', per_year('B007-nianbiao.json:通天窍.三合前方+三合后方', TTQ, 'zhi'))
SG = {y['year']: y['ji_text']['走马六壬']['胜光'] + y['ji_text']['走马六壬']['传送'] for y in NB}
HS = {y['year']: y['ji_text']['走马六壬']['河魁'] + y['ji_text']['走马六壬']['神后'] for y in NB}
m('dzj', '通天窍走马六壬·胜光传送', per_year('B007-nianbiao.json:走马六壬.胜光+传送', SG, 'zhi'))
m('dzj', '通天窍走马六壬·河魁神后', per_year('B007-nianbiao.json:走马六壬.河魁+神后', HS, 'zhi'))
for n in ('玉皇', '金轮', '水轮', '天乙', '天定', '宝台'):
    m('dzj', '玉皇紫微銮驾·' + n, J36Z('玉皇銮驾立成', YANG, n))
for n in ('太阳', '太阴', '龙德', '福德'):
    m('dzj', '压煞帝星·' + n, NBZ('ji_text', '四利三元', n))
m('dzj', '捉财帝星·天福')  # 无对照（见总表）
for a, b in (('贪狼', '贪狼'), ('巨门', '巨门'), ('武曲', '武曲')):
    m('dzj', '都天转运·' + a, J36Z('都天转运行衙帝星立成', b))
m('dzj', '都天转运·辅弼', L('B007-j36.json:都天转运行衙帝星立成:左辅+右弼',
    [a + b for a, b in zip(j36('都天转运行衙帝星立成', '左辅'), j36('都天转运行衙帝星立成', '右弼'))]))
DTB = [t for n, t in J36.items() if '都天宝照' in n][0]['rows']
def dtb(star):  # 印本列序「子午 丑未 寅申 卯酉 辰戌 巳亥」两两一格，录入拆成两列；合回双山
    r = DTB[star]; return [r[a] + r[b] for a, b in ('子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥')] * 2
for n in ('太阳', '贪狼', '巨门', '武曲'):
    m('dzj', '都天宝照·' + n, L('B007-j36.json:都天宝照立成:' + n + '（两支一格合读）', dtb(n)))
for n in ('紫气', '太阴', '太阳', '水星', '木星', '金星'):
    m('dzj', '周仙罗星·' + n, J36Z('周望仙人罗星立成', YANG, n))
for a, b in (('黄罗', '贪狼'), ('天皇', '巨门'), ('紫檀', '文曲'), ('地皇', '武曲')):
    m('dzj', '盖山黄道·' + a, NBZ('ji_text', '盖山黄道', b))
XM = [t for n, t in J36.items() if '星马贵人' in n][0]['rows']
def xm(star):
    d = {}
    for grp, v in XM.items():
        for z in grp[:3]: d[z] = v[star]
    return [d.get(z, '') for z in Z]
for a, b in (('太乙', '太乙'), ('天定', '天定'), ('乙天', '天乙')):
    m('dzj', '星马贵人·' + a, L('B007-j36.json:星马贵人吉凶方位立成:' + b, xm(b)))
m('dzj', '岁天德', Y(JZZ, '岁天德'), Nn('岁天德'))
m('dzj', '岁德合', Y(JZZ, '天德合'), Nn('天德合(年)'))
m('dzj', '岁月德', Y(JZZ, '岁位德'), Nn('岁位德'))
m('dzj', '月德合', Y(JZZ, '月德合'), Nn('月德合(年)'))
m('dzj', '华盖方', Y(JZZ, '生气华盖'), Nn('生气草盖'))
m('dzj', '驿马', Y(JZZ, '驿马'), Nn('驿马(年)'), NBZ('ji_text', '岁马'))
m('dzj', '人道', J36Z('六道立成', '人道（荣官星）吉'))
m('dzj', '奏书', B('奏书'), Y(JZZ, '奏书'), calc('推法：岁前维（寅卯辰艮、巳午未巽、申酉戌坤、亥子丑乾）', lambda i: '艮巽坤乾'[season(i)]))
m('dzj', '博士', B('博士'), Y(JZZ, '博士'), calc('推法：奏书对宫', lambda i: '坤乾艮巽'[season(i)]))
# 书页 174–176 太岁天干凶神
m('tgx', '正阴府', Y(YW, '正阴府太岁'), Nn('正阴府太岁'))
m('tgx', '旁阴府', Y(YW, '傍阴府太岁'), Nn('旁阴府太岁'))
m('tgx', '山家困龙', Y(YW, '巡山大耗'), Nn('巡山大耗山家困龙'))
m('tgx', '山家官符', Y(YW, '山家官符'), Nn('山家官符'))
m('tgx', '真山血刃', Y(YW, '直山血刃'), Nn('直山血刃'))
m('tgx', '四大金星', Y(YW, '四大金星'), Nn('四大金星寒鸦暗曜'))
m('tgx', '山家血刃', Y(YW, '山家血刃阳府太岁'), Nn('山家血刃阳府太岁'))
m('tgx', '坐山官符穿山罗睺', Y(YW, '穿山大罗睺'), Nn('穿山大罗睺'))
m('tgx', '浮天空亡', J36G('神煞同位异名 立成一', [k for k in [t for n, t in J36.items() if '同位异名 立成一' in n][0]['rows'] if k.startswith('浮天空亡')][0], mode='sub'),
  NBG('xiong_text', '开山立向修方凶', '浮天空亡', mode='sub'))
m('tgx', '金神七煞', Y(YG, '金神七煞'), Nn('金神七煞'))
m('tgx', '隐伏血刃', Y(YG, '隐伏血刃'), Nn('隐伏血刃(年)'), J36G('刀砧火血', '隐伏血刃（年干）'))
m('tgx', '破败五鬼', S8('破败五鬼'), Y(YG, '破败五鬼'), Nn('破败五鬼'), NBG('xiong_text', '修方凶', '破败五鬼'))
m('tgx', '千金血刃', Y(YG, '千金血刃'), Nn('千金血刃'))
m('tgx', '升玄燥火', Y(YG, '昇玄燥火'), Nn('昇元燥火'))
m('tgx', '升玄顺血刃', L('B079-fangshen.json:年方凶神_按年干:昇玄血刃（上字）', [x[0] for x in b079(YG, '昇玄血刃')]))
m('tgx', '升玄逆血刃', L('B079-fangshen.json:年方凶神_按年干:昇玄血刃（下字）', [x[1] for x in b079(YG, '昇玄血刃')]))
# 书页 177–181 太岁地支凶神
m('dzx', '坐山罗睺', Y(YZ, '坐山罗睺'), Nn('坐山罗忌'))
m('dzx', '山家火血', Y(YZ, '山家火血'), Nn('山家火血'), J36Z('刀砧火血', '山家火血（年支）'))
m('dzx', '年三煞', NBZ('xiong_text', '开山立向修方凶', '三煞'), calc('推法：三合局冲方三支', lambda i: SANSHA[SANHE[Z[i]]]))
m('dzx', '太岁堆黄', B('太岁'), calc('推法：本年地支', lambda i: Z[i]))
m('dzx', '阴中太岁', Y(YZ, '阴中太岁'), Nn('阴中太岁阴中煞方'), NBZ('xiong_text', '开山凶', '六害'))
m('dzx', '巡山罗睺', Y(YZ, '巡山罗睺'), Nn('巡山罗忌'), NBZ('xiong_text', '立向凶', '巡山罗睺'))
ZX = [t for n, t in J36.items() if '同位异名 立成一' in n][0]['rows']
ZXK = [k for k in ZX if k.startswith('坐煞向煞')][0]
m('dzx', '坐煞', L('B007-j36.json:神煞同位异名立成一:坐煞向煞（坐煞）', [ZX[ZXK][z].split('／')[0] for z in Z]))
m('dzx', '向煞', L('B007-j36.json:神煞同位异名立成一:坐煞向煞（向煞）', [ZX[ZXK][z].split('／')[1] for z in Z]))
m('dzx', '坐煞+向煞', Y(YZ, '坐煞向煞'), Nn('坐煞向煞'))
m('dzx', '天官符', Y(YZ, '州官符'), Nn('州官符'), NBZ('xiong_text', '修方凶', '天官符'))
m('dzx', '地官符', B('官符（畜官）'), Y(YZ, '官符'), NBZ('xiong_text', '修方凶', '地官符'), calc('推法：太岁前四辰', lambda i: zi(i, 4)))
m('dzx', '大将军', B('大将军'), Y(YZ, '大将军'), calc('推法：寅卯辰子、巳午未卯、申酉戌午、亥子丑酉', lambda i: '子卯午酉'[season(i)]))
m('dzx', '皇帝八座', Y(YZ, '黄帝八座'), Nn('黄帝八座'))
m('dzx', '山家刀砧', Y(YZ, '山家刀砧'), Nn('山家刀砧'))
m('dzx', '飞天独火皇天灸退', Y(YZ, '天皇灸退煞', 'sup'), Nn('天皇炙退煞', 'sup'), NBZ('xiong_text', '开山凶', '灸退', mode='sup'))
m('dzx', '支神退方', Y(YZ, '支神退方'), Nn('支神退方'))
m('dzx', '飞天火星', Y(YZ, '飞天火星'), Nn('飞天炎星'))
m('dzx', '流财星', Y(YZ, '年流财'))
m('dzx', '马前六害', L('B007-j36.json:驿马临官/马前六害:马前六害', [[t for n, t in J36.items() if '马前六害' in n][0]['rows'][z]['马前六害'] for z in Z]))
m('dzx', '翎毛+禁向', Y(YZ, '翎毛禁向'))
m('dzx', '劫煞', B('劫杀'), Y(YZ, '劫煞'), calc('推法：三合绝地', lambda i: JIE[SANHE[Z[i]]]))
m('dzx', '灾煞', B('灾杀'), Y(YZ, '灾煞'), calc('推法：三合胎地', lambda i: ZAI[SANHE[Z[i]]]))
m('dzx', '打劫血刃', Y(YZ, '五子打劫血刃'), Nn('五子打劫血刃'))
m('dzx', '打头火星', Y(YZ, '天火霹雳火'), Nn('天火霹雳火'))
m('dzx', '飞祸独火', Y(YZ, '独火'), Nn('独火'), NBZ('xiong_text', '修方凶', '独火'))
m('dzx', '牛皇七煞', Nn('牛皇七煞'))
m('dzx', '暗刀煞', Y(YZ, '暗刀煞'), Nn('暗刀煞'))
m('dzx', '田官符', Y(YZ, '田官符'), Nn('田官符'))
m('dzx', '游年五鬼', J36Z('六道立成', '鬼道（李广将军箭同，又名游年五鬼）凶'))
m('dzx', '碎金三煞', Y(YZ, '破碎'), Nn('破碎金三煞'))
m('dzx', '鲁班煞方', Y(YZ, '鲁般煞'), Nn('鲁般煞'))
m('dzx', '宅长煞', Y(YZ, '宅长煞'), Nn('宅长煞'))
m('dzx', '宅母煞', Y(YZ, '宅母煞'), Nn('宅母煞'))
m('dzx', '丧门方长男煞', B('丧门'), Y(YZ, '长男煞'), calc('推法：太岁前二辰', lambda i: zi(i, 2)))
m('dzx', '白虎煞中男煞', B('白虎'), Y(YZ, '中男煞'), calc('推法：太岁后四辰（岁前八辰）', lambda i: zi(i, 8)))
m('dzx', '岁煞小口煞', B('岁杀'), Y(YZ, '小口煞'), calc('推法：三合墓前一辰（申子辰未……）', lambda i: SUISHA[SANHE[Z[i]]]))
m('dzx', '妇人煞', Y(YZ, '妇人煞'), Nn('妇人煞'))
m('dzx', '吊客', B('吊客'), Y(YZ, '吊客'), calc('推法：太岁后二辰', lambda i: zi(i, -2)))
m('dzx', '铁扫帚', Y(YZ, '铁扫帚'), Nn('铁扫帚'))
m('dzx', '岁刑', B('岁刑'), Y(YZ, '岁刑'), calc('推法：子卯、寅巳申、丑戌未三刑与辰午酉亥自刑', lambda i: XING[Z[i]]))
m('dzx', '力士', B('力士'), Y(YZ, '力士'), calc('推法：岁后维（寅卯辰巽、巳午未坤、申酉戌乾、亥子丑艮）', lambda i: '巽坤乾艮'[season(i)]))
m('dzx', '伏兵', B('伏兵'), Y(YZ, '伏兵'))
m('dzx', '大祸', B('大祸'), Y(YZ, '大祸'))
m('dzx', '五鬼', B('五鬼'), Y(YZ, '五鬼'), Nn('五鬼(年)'))
m('dzx', '病符', B('病符'), Y(YZ, '病符'), calc('推法：太岁后一辰', lambda i: zi(i, -1)))
m('dzx', '死符小耗', B('死符（小耗）'), Y(YZ, '死符'), calc('推法：太岁前五辰', lambda i: zi(i, 5)))
m('dzx', '蚕命蚕室', L('B079-fangshen.json:年方凶神_按年支:蚕命+蚕室', [a + b for a, b in zip(b079(YZ, '蚕命'), b079(YZ, '蚕室'))]),
  L('B085-nianfang.json:蚕命+蚕室', [a + b for a, b in zip(B085N['蚕命'], B085N['蚕室'])]))
m('dzx', '的煞大耗', B('岁破（大耗）'), Y(YZ, '大耗岁破'), calc('推法：太岁对冲', lambda i: zi(i, 6)))
m('dzx', '黄幡', B('黄幡'), Y(YZ, '黄幡'), calc('推法：三合墓库', lambda i: MU[SANHE[Z[i]]]))
m('dzx', '豹尾', B('豹尾'), Y(YZ, '豹尾'), calc('推法：黄幡对冲', lambda i: zi(Z.index(MU[SANHE[Z[i]]]), 6)))
m('dzx', '飞廉煞', B('飞廉（大煞）'), Y(YZ, '飞廉'), Nn('飞廉'))
m('dzx', '土皇煞', Y(YZ, '土皇煞'), Nn('土皇煞(年)'))
# 书页 182–187 月家吉神
# 「活」「飞」诸星推法（本书书页 182–187 各表合得上的一法，整理者核）：本年按五虎遁排出十二月干支，以本月干支入中宫，
# 顺飞 中→乾→兑→艮→离→坎→坤→震→巽，看所求之神的干支落在哪一宫；所求干支取本年五虎遁月干支中天干（或地支）相同的那一个
# （天干在一年中出现两次的两处都取）；四维（坤乾艮巽）用所寄之支（申亥寅巳）。天赦用其本日干支（春戊寅……）。
GONG = '中乾兑艮离坎坤震巽'
def ygz(yg, m): return yue_gan(yg, m) + yue_zhi(m)
def fei(yg, m, gz): return GONG[(JZ.index(gz) - JZ.index(ygz(yg, m))) % 60 % 9]
WEI = {'坤': '申', '乾': '亥', '艮': '寅', '巽': '巳'}
def nianfei(yg, m, t, first=False):
    t = WEI.get(t, t)
    ks = [k for k in range(12) if t in ygz(yg, k)][:1 if first else 12]
    return ''.join(sorted({fei(yg, m, ygz(yg, k)) for k in ks}))
TD, YD = '丁坤壬辛乾甲癸艮丙乙巽庚', '丙甲壬庚丙甲壬庚丙甲壬庚'
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
GUI2 = {'甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '子申', '己': '子申', '丙': '亥酉', '丁': '亥酉', '辛': '寅午', '壬': '卯巳', '癸': '卯巳'}
MA = {z: m_ for zs, m_ in (('申子辰', '寅'), ('寅午戌', '申'), ('亥卯未', '巳'), ('巳酉丑', '亥')) for z in zs}
SHE = ['戊寅'] * 3 + ['甲午'] * 3 + ['戊申'] * 3 + ['甲子'] * 3
for a, b in (('捉煞', '捉煞'), ('帝星（一）', '帝星一'), ('捉财', '捉财'), ('帝星（二）', '帝星二')):
    m('yjj', a, per_month('B011-j10-12-60nian-yuejia.json:捉财捉煞帝星:' + b, ZHUO[b], JZ))
m('yjj', '月财', Y(MY, '月财', 'gua'), Yy('月财', 'gua'))
m('yjj', '进禄', per_month('B011-j10-12-60nian-yuejia.json:吉神:进禄星', b011('吉神', '进禄星'), JZ, 'gua'))
WU = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸']
DE2 = {y: [a + b for a, b in zip(v, b011('吉神', '癸德星').get(y, [''] * 12))] for y, v in b011('吉神', '壬德星').items() if y in b011('吉神', '癸德星')}
for g in WU:
    m('yjj', f'活天德到山·{g}年', calc('推法：年遁飞宫求天德（丁坤壬辛乾甲癸艮丙乙巽庚；一年两见的天干两处都算，本书或只列一处）', lambda i, g=g: nianfei(g[0], i, TD[i]), mode='sub'),
      per_month('B011-j10-12-60nian-yuejia.json:吉神:飞天德', b011('吉神', '飞天德'), ys(g)))
    m('yjj', f'活月德到山·{g}年', calc('推法：年遁飞宫求月德（丙甲壬庚；一年两见的天干两处都算，本书或只列一处）', lambda i, g=g: nianfei(g[0], i, YD[i]), mode='sub'),
      per_month('B011-j10-12-60nian-yuejia.json:吉神:飞月德', b011('吉神', '飞月德'), ys(g)))
    m('yjj', f'逐年水德星·{g}年', calc('推法：年遁飞宫求壬（上字）、癸（下字），一年两见取前一处', lambda i, g=g: nianfei(g[0], i, '壬', True) + nianfei(g[0], i, '癸', True)),
      per_month('B011-j10-12-60nian-yuejia.json:吉神:壬德星+癸德星', DE2, ys(g)))
    m('yjj', f'逐年催官星·{g}年', per_month('B011-j10-12-60nian-yuejia.json:吉神:催官使', b011('吉神', '催官使'), ys(g)))
    m('yjj', f'逐岁天赦星·{g}年', calc('推法：月干支入中飞到天赦日干支（春戊寅、夏甲午、秋戊申、冬甲子）', lambda i, g=g: fei(g[0], i, SHE[i])),
      per_month('B011-j10-12-60nian-yuejia.json:吉神:飞天赦', b011('吉神', '飞天赦'), ys(g)))
# 岁活禄：本书行名「甲己」「丁乙」，按推法上一行实为甲（禄寅）＋乙（禄卯）、第三行实为丁己（禄午），见 FW-06
for g, st in (('甲己', '甲乙'), ('丙戊', '丙'), ('丁乙', '丁'), ('庚', '庚'), ('辛', '辛'), ('壬', '壬'), ('癸', '癸')):
    m('yjj', f'岁活禄到山·{g}年', calc(f'推法：年遁飞宫求岁禄（{"、".join(x + "禄" + LU[x] for x in st)}）', lambda i, st=st: ''.join(nianfei(x, i, LU[x]) for x in st)),
      per_month('B007-nianbiao.json:month_tables:飞天禄', b007mt('飞天禄'), ys(g)))
for n, st, zh in (('甲丙戊庚壬申子寅', '甲丙戊庚壬', '申子辰'), ('甲丙戊庚壬寅午戌', '甲丙戊庚壬', '寅午戌'),
                  ('乙丁己辛癸亥卯未', '乙丁己辛癸', '亥卯未'), ('乙丁己辛癸巳酉五', '乙丁己辛癸', '巳酉丑')):
    m('yjj', f'岁活马到山·{n}年', calc(f'推法：年遁飞宫求岁马（{zh}马{MA[zh[0]]}）', lambda i, zh=zh: nianfei('甲', i, MA[zh[0]])),
      per_month('B007-nianbiao.json:month_tables:飞天马', b007mt('飞天马'), ys(st, zh)))
GUI = {y: [a + b for a, b in zip(MT[y]['阳贵人'], MT[y]['阴贵人'])] for y in MT}
for n, st in (('甲戊庚', '甲'), ('乙巳', '乙'), ('丙丁', '丙'), ('庚辛', '辛'), ('壬癸', '壬')):
    m('yjj', f'岁活贵人到山·{n}年', calc(f'推法：年遁飞宫求{st}干贵人（{GUI2[st]}）两字', lambda i, st=st: ''.join(nianfei(st, i, b) for b in GUI2[st])),
      per_month('B007-nianbiao.json:month_tables:阳贵人+阴贵人', GUI, ys(n.replace('巳', '己'))))
for g in G:
    m('yjj', f'年解神星方·{g}年', per_month('B011-j10-12-60nian-yuejia.json:吉神:飞解神', b011('吉神', '飞解神'), ys(g)))
for z in Z:
    m('yjj', f'十二支罗天进·{z}年', per_month('B011-j10-12-60nian-yuejia.json:吉神:罗天进', {**b011('吉神', '罗天星'), **b011('吉神', '罗天进')}, ys(G, z)))
# 书页 188–194 月家凶神
XYJ = B079['九宫飞宫_按月']['小月建']
m('yjx', '小儿煞·阳年', L('B079-fangshen.json:九宫飞宫_按月:小月建:子寅辰午申戌年', XYJ['子寅辰午申戌年']),
  per_month('B007-nianbiao.json:month_tables:小月建', b007mt('小月建'), ys(G, '子寅辰午申戌'), 'gua'))
m('yjx', '小儿煞·阴年', L('B079-fangshen.json:九宫飞宫_按月:小月建:丑卯巳未酉亥年', XYJ['丑卯巳未酉亥年']),
  per_month('B007-nianbiao.json:month_tables:小月建', b007mt('小月建'), ys(G, '丑卯巳未酉亥'), 'gua'))
SXX = dict(B079['昇玄血刃_按月'])
SXX['戊癸逆'] = '甲 辛 丙 庚 壬 甲 辛 丙 庚 壬 甲 辛'.split()   # B079 书刻「甲辛庚丙壬」，该书 _hedin（V3a-40）据他行核定作此
for g in G:
    w = [x for x in WU if g in x][0]
    k = w + '顺逆'[PAIR[g]]
    m('yjx', f'升玄顺逆血刃·{g}年', L(f'B079-fangshen.json:昇玄血刃_按月:{k}' + ('（核定值）' if k == '戊癸逆' else ''), SXX[k]))
    DJ = B079['九宫飞宫_按月']['大月建']
    m('yjx', f'大月建煞方·{g}年', L('B079-fangshen.json:九宫飞宫_按月:大月建', [v for kk, v in DJ.items() if g in kk][0]),
      per_month('B011-j10-12-60nian-yuejia.json:凶神:大月建', b011('凶神', '大月建'), ys(g)),
      per_month('B007-nianbiao.json:month_tables:大月建', b007mt('大月建'), ys(g), 'gua'))
    m('yjx', f'独刀丙丁煞·{g}年', per_month(f'B007-nianbiao.json:month_tables:丙丁独火（{w}年{"丙丁"[PAIR[g]]}火，中宫作○）',
        {y: [('○' if x in ('中', '') else x) for x in v] for y, v in b007mt('丙丁独火', PAIR[g]).items()}, ys(w)))
    YF = B079['九宫飞宫_按月']['隐伏血刃']
    m('yjx', f'隐伏顺逆血刃·{g}年', L(f'B079-fangshen.json:九宫飞宫_按月:隐伏血刃:{k}', YF[k]),
      per_month('B011-j10-12-60nian-yuejia.json:凶神:' + '顺逆'[PAIR[g]] + '血刃', b011('凶神', '顺逆'[PAIR[g]] + '血刃'), ys(w)))
# 正、旁阴府月家：本书同一五合年分两行（甲行、己行……）各列一半，两行合起来比推法（月干所属五合之阴府）
for w in WU:
    a_, b_ = w[0], w[1]
    m('yjx', f'正阴府临方·{a_}年+正阴府临方·{"午" if b_ == "辛" else b_}年',
      calc('推法：月干（五虎遁）所属五合之正阴府', lambda i, w=w: ZYF[yue_gan(w[0], i)]),
      per_month('B011-j10-12-60nian-yuejia.json:凶神:正阴府', b011('凶神', '正阴府'), ys(w)))
    m('yjx', f'旁阴府临方·{a_}年+旁阴府临方·{b_}年', calc('推法：月干所属五合之旁阴府（甲己丙辛、乙庚甲丁巳丑、丙辛乙癸申辰、丁壬壬寅戌、戊癸庚亥未）',
      lambda i, w=w: ''.join(PYF[yue_gan(w[0], i)])))
m('yjx', '三煞·劫', Y(MX, '劫煞'), calc('推法：月建三合绝地', lambda i: JIE[SANHE[yue_zhi(i)]]))
m('yjx', '三煞·灾', Y(MX, '灾煞'), calc('推法：月建三合胎地', lambda i: ZAI[SANHE[yue_zhi(i)]]))
m('yjx', '三煞·的', Y(MX, '月煞'), calc('推法：月建三合墓前一辰', lambda i: SUISHA[SANHE[yue_zhi(i)]]))
m('yjx', '遁山火', Y(MX, '巡山火星'), Yy('巡山火星'))
m('yjx', '山家朱雀', Y(MX, '山家朱雀'), Yy('山家朱雀'))
m('yjx', '短命煞', per_month('B011-j10-12-60nian-yuejia.json:凶神:撞命煞', b011('凶神', '撞命煞'), JZ))
m('yjx', '崩腾', Y(MX, '崩腾'), Yy('崩腾(月)'))
m('yjx', '流财', Y(MX, '流财'), Yy('流才'))
# 天地官符煞方：十二行依次是子…亥年的地官符；行名兼列的三合（寅午戌、巳酉丑、申子辰、亥卯未）是同一排列作天官符之年
TG = B079['九宫飞宫_按月']['天官符']
for i, n in enumerate(['子', '丑寅午戌', '寅', '卯', '丑辰巳酉', '巳', '午', '子辰未申', '申', '酉', '卯未戌亥', '亥']):
    refs = [per_month('B011-j10-12-60nian-yuejia.json:凶神:地官符（' + Z[i] + '年）', b011('凶神', '地官符'), ys(G, Z[i])),
            per_month('B007-nianbiao.json:month_tables:地官符（' + Z[i] + '年）', b007mt('地官符'), ys(G, Z[i]), 'gua')]
    if len(n) > 1:
        tri = [k for k in TG if set(k[:3]) == set(n) - {Z[i]}][0]
        refs.append(L('B079-fangshen.json:九宫飞宫_按月:天官符:' + tri, TG[tri]))
        refs.append(per_month(f'B011-j10-12-60nian-yuejia.json:凶神:天官符（{tri[:3]}）', b011('凶神', '天官符'), ys(G, tri[:3])))
    m('yjx', f'天地官符煞方·{n}年', *refs)
# 飞天打头火：行名前三支之年为飞独火、后三支之年为打头火（与 B011 逐年表合）；B079 同排列另标年分（见总表）
FTH = B079['九宫飞宫_按月']['飞天独火']
for n in ('申子辰亥卯未', '巳酉丑申子辰', '寅午戌巳酉丑', '亥卯未寅午戌'):
    a, b = n[:3], n[3:]
    m('yjx', f'飞天打头火·{n}年', per_month(f'B011-j10-12-60nian-yuejia.json:凶神:飞独火（{a}年）', b011('凶神', '飞独火'), ys(G, a)),
      per_month(f'B011-j10-12-60nian-yuejia.json:凶神:打头火（{b}年）', b011('凶神', '打头火'), ys(G, b)),
      *[L(f'B079-fangshen.json:九宫飞宫_按月:飞天独火:{k}', v) for k, v in FTH.items()])
for n, zh in (('子丑年寅', '子丑寅'), ('卯辰', '卯辰'), ('巳', '巳'), ('午未', '午未'), ('申', '申'), ('酉戌', '酉戌'), ('亥', '亥')):
    m('yjx', f'月游火煞·{n}年', per_month('B007-nianbiao.json:month_tables:月游火', b007mt('月游火'), ys(G, zh), strict=False),
      per_month('B011-j10-12-60nian-yuejia.json:凶神:月游火', b011('凶神', '月游火'), ys(G, zh), strict=False))
for z in Z:
    m('yjx', f'罗天退煞方向·{z}年', per_month('B011-j10-12-60nian-yuejia.json:凶神:罗天退', b011('凶神', '罗天退'), ys(G, z)))
m('yjx', '十二禁向', Y(MX, '十二月禁向', 'sub'), Yy('十二月禁向', 'sub'))
m('yjx', '月厌方', Y(MX, '月厌'), Yy('月厌(方)'), calc('推法：正月戌逆行', lambda i: zi(10, -i)))
m('yjx', '流财星', Y(MX, '流财星'), Yy('流财星'))
m('yjx', '天煞方月煞方', Y(MX, '月煞'), Yy('月煞月虚'))
m('yjx', '月刑方', Y(MX, '月刑'), calc('推法：月建所刑', lambda i: XING[yue_zhi(i)]))
m('yjx', '月游火血', Y(MX, '月血火'), Yy('月血火'))
m('yjx', '剑锋煞', Y(MX, '剑锋'), Yy('剑锋'))
m('yjx', '独火方', Y(MX, '独火'), Yy('独火(月)'))
m('yjx', '官符方', Y(MX, '官符'), Yy('官符(月)'))
m('yjx', '帝重', Y(MX, '四旺'), Yy('四旺'))
m('yjx', '月游刀砧', Y(MX, '刀砧'), Yy('刀砧(月)'))
m('yjx', '翎毛大禁向', Y(MX, '翎毛大禁向'), Yy('翎毛大禁向'))

# ---------- 白名单：已逐格看原图定了结论的不合格（表, 行, 列 → 本书值, 他书值, 结论编号）；列 '*' ＝整行同名异法 ----------
WL = {}
def wl(t, n, col, a, b, code): WL[(t, n, col)] = (a, b, code)
# 结论见 B2/build.py ROWNOTE_FW（两说并存，地集一下疑误表）；FW-01、02、08、11 为原有疑误条（天集／地集疑误表已列两说）
for t, n, cols, a, b, code in [
    ('dj1a', '岁德方', '戊癸', '坤', '戊', 'FW-01'), ('dj1a', '岁德合', '甲己', '艮', '己', 'FW-02'),
    ('dzj', '盖山黄道·黄罗', ['子年'], '卯艮、亥未', '震庚亥未', 'FW-03'), ('dzj', '盖山黄道·紫檀', ['未年', '申年'], '卯艮、亥未', '震庚亥未', 'FW-03'),
    ('dzj', '岁德合', ['未年', '申年', '酉年'], '艮／坤／乾', '己／戊／亥', 'FW-05'), ('dzj', '月德合', ['卯年', '未年', '亥年'], '艮', '己', 'FW-06'),
    ('tgx', '山家困龙', ['乙年', '庚年'], '亥／辛', '庚', 'FW-07'), ('tgx', '金神七煞', '*', '每格另带天干', '通行金神', 'FW-08'),
    ('tgx', '隐伏血刃', '*', '＝他书破败五鬼', '隐伏血刃', 'FW-09'), ('tgx', '破败五鬼', '*', '申酉、辰巳……', '五鬼（＝本书隐伏血刃）', 'FW-09'),
    ('dzx', '坐山罗睺', ['子年'], '坤', '乾', 'FW-10'), ('dzx', '巡山罗睺', ['申年'], '申', '辛', 'FW-11'),
    ('dzx', '坐煞', '*', '丙壬／甲庚', '丙丁／甲乙…', 'FW-12'), ('dzx', '向煞', '*', '丁癸／乙辛', '壬癸／庚辛…', 'FW-12'),
    ('dzx', '飞天独火皇天灸退', ['寅年', '卯年', '午年', '未年', '戌年', '亥年'], '午／酉', '酉／午', 'FW-13'),
    ('dzx', '支神退方', ['未年', '申年', '酉年'], '乾坤／艮申／艮', '乾／坤艮', 'FW-14'),
    ('dzx', '田官符', ['辰年', '午年', '未年', '申年', '戌年'], '乾／未申酉／亥子丑', '丑子亥／乾／酉申未', 'FW-15'),
    ('dzx', '游年五鬼', '*', '单山', '鬼道双山', 'FW-16'), ('dzx', '碎金三煞', '*', '巳酉丑', '巳丑酉', 'FW-17'),
    ('dzx', '土皇煞', ['未年'], '卯酉', '子酉', 'FW-19'),
    ('yjj', '活天德到山·戊癸年', ['十月'], '巽兑', '兑震', 'FW-20'),
    ('yjj', '活月德到山·甲己年', ['十二月'], '坎', '巽', 'FW-21'), ('yjj', '活月德到山·乙庚年', ['八月'], '兑', '乾', 'FW-21'),
    ('yjj', '活月德到山·丁壬年', ['二月'], '乾中', '乾', 'FW-21'), ('yjj', '活月德到山·戊癸年', ['十月', '十二月'], '坎乾／坎离', '乾坤／乾', 'FW-21'),
    ('yjj', '逐年水德星·丙辛年', ['十二月'], '坤寅', '坤震', 'FW-22'), ('yjj', '岁活禄到山·甲己年', ['十一月'], '坎坎', '坎坤', 'FW-23'),
    ('yjx', '旁阴府临方·甲年+旁阴府临方·己年', ['八月'], '庚辛未', '庚亥未', 'FW-25'),
    ('yjx', '旁阴府临方·丙年+旁阴府临方·辛年', ['四月'], '庚辛未', '庚亥未', 'FW-25'),
    ('yjx', '旁阴府临方·丁年+旁阴府临方·壬年', ['十二月'], '庚寅未', '庚亥未', 'FW-25'),
    ('yjx', '遁山火', ['十一月'], '巽午', '巽丙', 'FW-26')]:
    for c in ([cols] if cols == '*' else cols): wl(t, n, c, a, b, code)

# ---------- 比 ----------
def combo(t, names):
    rs = [BOOK[(t, n)] for n in names]
    return dict(page=rs[0]['page'], cols=rs[0]['cols'], cells=[''.join(x) for x in zip(*[r['cells'] for r in rs])], printed={})
def cmp_cell(v, cands, mode):
    f = NG if mode == 'gua' else N
    a = f(v); cs = [f(c) for c in cands]
    if mode in ('sub', 'gua'):
        return any(a <= c and (a or not c) for c in cs) or (mode == 'gua' and a == frozenset().union(*cs))
    if mode == 'sup': return any(c <= a and c for c in cs)
    for c0, c in zip(cands, cs):   # 他书缺字「□」：其余字都在、缺几个字本书就可多几个
        if '□' in c0 and c <= a and len(a - c) <= c0.count('□'): return True
    return a in cs or (len(cs) > 1 and a == frozenset().union(*cs))
RESULT = []   # (表, 行, 书页, 对照标签, 比格数, 不合[(列, 本书, 他书)])
def run(verbose=False):
    load_book()
    RESULT.clear()
    okn = badn = 0
    seen_rows = set()
    for (t, n), refs in M.items():
        if '+' in n and (t, n) not in BOOK:
            parts = n.split('+')
            grp = parts[0].split('·')[0] + '·' if '·' in parts[0] else ''
            parts = [p if (t, p) in BOOK else grp + p for p in parts]   # 同组后几行省写组名
            row = combo(t, parts); seen_rows.update((t, p) for p in parts)
        else:
            row = BOOK[(t, n)]; seen_rows.add((t, n))
        cols = row['cols']; ncmp = 0; bad = []
        for i, v in enumerate(row['cells']):
            got = [(lab, d[i], mode) for lab, d, mode in refs if i in d]
            if not got: continue
            ncmp += 1
            if not any(cmp_cell(v, c, mode) for _, c, mode in got):
                bad.append((cols[i], v, ' ／ '.join(f"{'、'.join(c)}" for _, c, _ in got)))
        RESULT.append((t, n, row['page'], ' ； '.join(lab for lab, _, _ in refs) or '—', ncmp, bad))
        for col, v, o in bad:
            w = WL.get((t, n, col)) or WL.get((t, n, '*'))
            if w: okn += 1
            else:
                badn += 1; print(f'FAIL {t}:{n}:{col} 本书「{v}」 他书「{o}」')
        okn += ncmp - len(bad)
    # 白名单里每条都要真不合（免得改了数据后白名单过期）
    live = {(t, n, c) for t, n, _, _, _, bad in RESULT for c, _, _ in bad}
    live_rows = {(t, n) for t, n, _, _, _, bad in RESULT if bad}
    for k in WL:
        if not (k in live or (k[2] == '*' and k[:2] in live_rows)):
            badn += 1; print('FAIL 白名单过期（该格已不再不合）', k)
    for (t, n) in BOOK:
        if (t, n) not in seen_rows and (t, n) not in M:
            RESULT.append((t, n, BOOK[(t, n)]['page'], '—', 0, []))
    if verbose:
        for t, n, p, lab, c, bad in RESULT:
            s = '无对照' if not c else ('一致' if not bad else f'不合 {len(bad)} 格')
            print(f'{t}\t{n}\t{p}\t{s}\t{lab}\t' + '；'.join(f'{a}本书{b}/他书{o}' for a, b, o in bad))
    return okn, badn

TNAME = {'dj1a': '太岁天干吉神', 'dzj': '太岁地支吉神', 'tgx': '太岁天干凶神', 'dzx': '太岁地支凶神', 'yjj': '月家吉神', 'yjx': '月家凶神'}
FW_OLD = {'FW-01': '岁德方戊、癸年「坤」：本书以坤代戊，天集疑误表书页 167 条已列两说并存',
          'FW-02': '岁德合甲、己年「艮」：本书以艮代己，同上',
          'FW-08': '金神七煞每格另带天干：地集一下疑误表原有两说并存条',
          'FW-11': '巡山罗睺申年「申」：地集一下疑误表原有两说并存条。别书同格：B079、B085 作「辛」（《鳌头通书》《永吉通书》同），《协纪》推法与年表壬申、甲申、戊申、庚申四年作「庚」（丙申年印「亥」，已记为年表印误，B007-nianbiao.json 丙申 print_notes）。2026-12-24 复看原图（现代版 docx 第 101 张图右页＝书页 177），本书确印「申」，非录入之误'}
def write_md(ok, bad):
    import re
    fw = dict(FW_OLD)
    for (t, n), r in BOOK.items():
        for k, v in r['an'].items():
            if k == '整行': hits = re.findall(r'〔方位互核 (FW-\d+)〕([^〔]*)', v)
            else: hits = [(re.search(r'FW-\d+', v).group(), v.split('〔')[0])] if 'FW-' in v else []
            for c, x in hits:
                fw[c] = (fw[c] + '；' if c in fw else '') + n + ('' if k == '整行' else '·' + k) + '：' + x.strip().rstrip('。')
    fixes = {(t, n): [(k, v, re.search(r'FW-\d+', r['an'][k]).group()) for k, v in r['printed'].items() if 'FW-' in r['an'].get(k, '')] for (t, n), r in BOOK.items()}
    L = ['# B012《永宁通书》方位定局互核（书页 166–194）', '',
         '由 `docs/sources/scripts/B012-永宁通书/s5_fangwei.py --md` 生成，勿手改。天集太岁天干吉神（dj1a，书页 166–167）与地集一卷太岁地支吉神、天干凶神、地支凶神、逐年月家吉神、凶神方位定局（dj1b，书页 168–194）逐行与已收各书同名或同实异名表、推法逐格比对。',
         '比法见脚本头注；月家「活天德、活月德、水德、天赦、岁活禄、岁活马、岁活贵人」按年遁飞宫推法复算（本年五虎遁月干支入中，顺飞中乾兑艮离坎坤震巽，求所求干支所到之宫），本书各行与推法基本相合。',
         '不合的格都用 zoom.py 放大原图（3–4 倍）逐格看过：原印确实如此的记「两说并存」，形近误刻且他书、推法一致的才改（cells 写改正值，printed 留原印），结论编号 FW-nn，入《地集一下》疑误表（排在原有各条之后）。录入错 0 格。', '',
         '| 表 | 行名 | 书页 | 对照（文件:表:行 或 推法） | 结果 | 不合格与结论 |', '|---|---|---|---|---|---|']
    nbad = nfix = 0; codes2 = set(); fixcodes = set()
    for t, n, pg, lab, c, badl in RESULT:
        parts = n.split('+')
        fx = [f for p_ in parts for f in fixes.get((t, p_), fixes.get((t, parts[0].split('·')[0] + '·' + p_), []))]
        notes = []
        for col, v, o in badl:
            w = WL.get((t, n, col)) or WL.get((t, n, '*')); nbad += 1; codes2.add(w[2])
            notes.append(f'{col}本书「{v}」／他书「{o}」→两说 {w[2]}')
        for col, v, code in fx:
            nfix += 1; fixcodes.add(code)
            notes.append(f'{col}原印「{v}」→改正 {code}')
        res = '无对照' if not c else ('不合 %d 格' % len(badl) if badl else '一致') + (f'（改正 {len(fx)} 格后）' if fx else '')
        pg = pg if not isinstance(pg, list) else '–'.join(map(str, (pg[0], pg[-1])))
        L.append(f"| {TNAME[t]} | {n.replace('+', '＋')} | {pg} | {lab.replace('|', '／')} | {res} | {'；'.join(notes)} |")
    rows = len(BOOK); cmp_rows = len({(t, p_) for t, n, _, _, c, _ in RESULT if c for p_ in n.split('+')})
    L += ['', '## 结论编号', '']
    for c in sorted(fw, key=lambda x: int(x[3:])): L.append(f'- **{c}**（{"改正" if c in fixcodes else "两说并存"}）{fw[c]}')
    L += ['', '## 另记', '',
          '- 周仙罗星、玉皇銮驾只与《协纪》卷三十六立成的阳年行相合，本书不分阴阳年。',
          '- 撼龙帝星吉曜第二、三行本书作旺龙、进龙，《协纪》作益龙、升龙，格同名异（天集疑误表已记）。',
          '- 帝重即《协纪》四旺（同实异名），比对时按四旺。',
          '- 年解神星方、捉财、大月建等按六十年各年不一的对照（B011、B007 年表），各年之间本身不一致的不比，表中对照名后注「各年不一，未比」。',
          '- 页面怎么用这两条（2026-12-24，D-0047 第三轮）：「修房动土方位」的「各书的不同说法」里，本书「破败五鬼」一行（书页 176：申酉、辰巳、午未、寅卯、子丑，两轮）照录不撤，旁边写明这一行和别的几部书都不同、别的书说的那一组本书列在「隐伏血刃」名下（FW-09）；巡山罗睺申年格（书页 177）本书的「申」只列在各书说法里并写明不作准，主结论照《协纪》推法（FW-11）。两格 2026-12-24 复看原图（现代版 docx 第 101 张图，左右页＝书页 176、177），印面如此，非录入之误。代码 `apps/huangli/src/ui/dianji/tools/XiufangTool.tsx` 的 `oddSay`。',
          '', '## 统计', '',
          f'- 本书行数 {rows}（含天集 dj1a 太岁天干吉神；两行合比的按各行计）；有对照或推法的 {cmp_rows} 行，无对照 {rows - cmp_rows} 行。',
          f'- 比格通过 {ok}（含白名单 {nbad} 格），白名单外不通过 {bad}。',
          f'- 不合格 {nbad + nfix} 格：改正 {nfix} 格（{len(fixcodes)} 条），两说并存 {nbad} 格（{len(codes2)} 条，其中 FW-01、02、08、11 为原有疑误条），录入错 0 格。']
    out = os.path.join(ROOT, 'docs', 'sources', 'books', 'B012', 'fangwei-huhe.md')
    open(out, 'w', encoding='utf8').write('\n'.join(L) + '\n')

if __name__ == '__main__':
    ok, bad = run('-v' in sys.argv)
    if '--md' in sys.argv: write_md(ok, bad)
    rows = len({(t, n) for t, n in BOOK})
    cmp_rows = sum(1 for r in RESULT if r[4])
    print(f'方位定局互核：本书 {rows} 行，有对照 {cmp_rows} 项；比格通过 {ok}，不通过 {bad}')
    sys.exit(1 if bad else 0)
