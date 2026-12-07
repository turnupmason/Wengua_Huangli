# python -W ignore y19_check.py  — checks y19.json (卷十九) against rules and 卷十四 (B007-p399-415.json). Reports, never fixes.
import json, os
H = os.path.dirname(os.path.abspath(__file__))
Y = json.load(open(os.path.join(H, 'y19.json'), encoding='utf-8'))['years']
R = json.load(open('D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json', encoding='utf-8'))
RY = {y['year']: y for y in R['years']}
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
PATH = '中乾兑艮离坎坤震巽'                      # 洛书飞宫顺序
NUM = dict(zip('坎坤震巽中乾兑艮离', range(1, 10)))  # 洛书数
SAN = {'坎': '壬坎癸', '艮': '丑艮寅', '震': '甲震乙', '巽': '辰巽巳', '离': '丙离丁', '坤': '未坤申', '兑': '庚兑辛', '乾': '戌乾亥', '中': '中'}
CYC = '巽震坤坎离艮兑乾中兑乾中'
CONST = ['天道', '天德', '天德合', '月德', '月德合', '月空', '月建', '月破', '劫煞', '灾煞', '月煞', '月刑', '月害', '月厌']
TRIS, FANGS = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'], ['亥子丑', '寅卯辰', '巳午未', '申酉戌']
out, n = [], 0


def flag(s):
    global n
    n += 1
    out.append('  - ' + s)


def zi(z, k): return Z[(Z.index(z) + k) % 12]
def norm(s): return s.replace('己', '巳')     # 本书月克山家「己」皆印「巳」
def tri(z): return next(i for i, t in enumerate(TRIS) if z in t)
def fang(z): return next(i for i, t in enumerate(FANGS) if z in t)


# A 结构
out.append('A 结构')
names = [y['year'] for y in Y]
exp = [G[i % 10] + Z[i % 12] for i in range(50, 60)]
if names != exp: flag(f'年序 {names} ≠ {exp}')
for y in Y:
    for k, v in y['month_tables'].items():
        if len(v) != 12: flag(f"{y['year']} {k} 有 {len(v)} 格")
    for k, v in y['sanqi'].items():
        if len(v) != 8: flag(f"{y['year']} 三奇{k} 有 {len(v)} 格")

# B 每年相同的行
out.append('B 每年相同的行（对卷十四甲子）')
for y in Y:
    for k in CONST:
        a, b = y['month_tables'][k], RY['甲子']['month_tables'][k]
        if a != b: flag(f"{y['year']} {k}: " + '，'.join(f'{i+1}月 印「{p}」应「{q}」' for i, (p, q) in enumerate(zip(a, b)) if p != q))

# C 贵人禄马飞宫
out.append('C 阳贵人/阴贵人/飞天禄/飞天马：文字按常法；月行对 derived_pattern_flying_table_by_zhi')
PT = R['derived_pattern_flying_table_by_zhi']['table']
YANG = dict(zip(G, '未申酉亥丑子丑寅卯巳')); YIN = dict(zip(G, '丑子亥酉未申未午巳卯'))
LU = dict(zip(G, '寅卯巳午巳午申酉亥子')); MA = ['寅', '亥', '申', '巳']   # 按三合 申子辰 巳酉丑 寅午戌 亥卯未
for y in Y:
    g, z = y['year']; jt = y['ji_text']
    for row, key, rule in [('阳贵人', '阳贵人', YANG[g]), ('阴贵人', '阴贵人', YIN[g]), ('飞天禄', '岁禄', LU[g]), ('飞天马', '岁马', MA[tri(z)])]:
        if jt[key] != rule: flag(f"{y['year']} 文字 {key} 印「{jt[key]}」，按例当为「{rule}」")
        if rule in PT:
            d = [f'{i+1}月 印「{a}」应「{b}」' for i, (a, b) in enumerate(zip(y['month_tables'][row], PT[rule])) if a != b]
            if d: flag(f"{y['year']} {row}（按{rule}飞）: " + '，'.join(d))

# D 紫白
out.append('D 三元紫白（年）与月紫白')
for i, y in enumerate(Y):
    idx = 50 + i
    for yuan, c0 in [('上元', 1), ('中元', 4), ('下元', 7)]:
        c = (c0 - idx) % 9 or 9
        for star, v in y['ji_text']['三元紫白'][yuan].items():
            s = {'一白': 1, '六白': 6, '八白': 8, '九紫': 9}[star]
            e = PATH[(s - c) % 9]
            if v != e: flag(f"{y['year']} {yuan}{star} 印「{v}」，推算「{e}」")
    z = y['year'][1]
    c0 = 8 if z in '子午卯酉' else 5 if z in '辰戌丑未' else 2
    for star, s in [('一白', 1), ('六白', 6), ('八白', 8), ('九紫', 9)]:
        row = y['month_tables']['月紫白_' + star]
        e = [PATH[(s - ((c0 - m) % 9 or 9)) % 9] for m in range(12)]
        d = [f'{m+1}月 印「{a}」应「{b}」' for m, (a, b) in enumerate(zip(row, e)) if a != b]
        if d: flag(f"{y['year']} 月紫白{star}: " + '，'.join(d))

# E 九宫各行
out.append('E 天官符/地官符/飞大煞（12 位循环）、大月建（逆、首尾相接）、小月建/月游火（顺）、三山格式')


def pal(cell):
    if cell == '中': return '中'
    if len(cell) == 3 and cell[1] in SAN and SAN[cell[1]] == cell: return cell[1]
    return None


prev_big = None
for y in Y:
    mt = y['month_tables']
    for k in ['小月建', '大月建']:
        ps = [pal(c) for c in mt[k]]
        bad = [f'{i+1}月「{c}」' for i, (c, p) in enumerate(zip(mt[k], ps)) if p is None]
        if bad: flag(f"{y['year']} {k} 非标准三山格: " + '，'.join(bad))
        if None in ps: continue
        s = ''.join(ps)
        if k in ('天官符', '地官符', '飞大煞'):
            if s not in CYC * 3: flag(f"{y['year']} {k} 宫序「{s}」不在循环 {CYC} 内")
        elif k == '大月建':
            if any(PATH.index(ps[i + 1]) != (PATH.index(ps[i]) - 1) % 9 for i in range(11)): flag(f"{y['year']} 大月建 宫序「{s}」非逐月退一宫")
            if prev_big and PATH.index(ps[0]) != (PATH.index(prev_big) - 1) % 9: flag(f"{y['year']} 大月建 正月「{ps[0]}」未接上年十二月「{prev_big}」")
        else:
            if any(PATH.index(ps[i + 1]) != (PATH.index(ps[i]) + 1) % 9 for i in range(11)): flag(f"{y['year']} 小月建 宫序「{s}」非逐月进一宫")
    big = [pal(c) for c in mt['大月建']]
    prev_big = big[11] if None not in big else None
    # 天官符/地官符/飞大煞 月行起点只随年神（天官符、地官符、大煞）所在支：戌起巽、酉震、申坤、未坎、午离、巳艮、辰兑、卯乾、寅中、丑兑、子乾、亥中
    for k, yk in [('天官符', '天官符'), ('地官符', '地官符'), ('飞大煞', '大煞')]:
        z0 = y['xiong_text']['修方凶'][yk]
        st = (Z.index('戌') - Z.index(z0)) % 12
        e = [SAN[(CYC * 2)[st + m]] for m in range(12)]
        d = [f'{m+1}月 印「{a}」应「{b}」' for m, (a, b) in enumerate(zip(mt[k], e)) if a != b]
        if d: flag(f"{y['year']} {k}（年神在{z0}，推算起{e[0]}）: " + '，'.join(d))
    f = mt['月游火']
    if any(PATH.index(f[i + 1]) != (PATH.index(f[i]) + 1) % 9 for i in range(11)): flag(f"{y['year']} 月游火 非顺排: {' '.join(f)}")

# F 丙丁独火
out.append('F 丙丁独火（丁＝丙＋1，洛书数）')
for y in Y:
    for i, c in enumerate(y['month_tables']['丙丁独火']):
        if c == '中': continue
        p = c.split('/')
        if len(p) != 2 or p[0] not in NUM or p[1] not in NUM:
            flag(f"{y['year']} {i+1}月「{c}」格式/字异常"); continue
        if NUM[p[1]] != NUM[p[0]] % 9 + 1: flag(f"{y['year']} {i+1}月「{c}」丁不在丙后一宫")

# G 干合同组的行
out.append('G 阴府太岁/月克山家/丙丁独火：对卷十四同干合之年（月克山家「己」「巳」视同）；月游火：六十甲子序号 3k 与 3k+1 两年同行')
for i, y in enumerate(Y):
    if (50 + i) % 3 == 0 and i + 1 < len(Y) and y['month_tables']['月游火'] != Y[i + 1]['month_tables']['月游火']:
        flag(f"{y['year']} 月游火 ≠ {Y[i+1]['year']}")
HE = {g: G[G.index(g) % 5] for g in G}
for y in Y:
    rg = [r for r in RY if HE[r[0]] == HE[y['year'][0]]]
    for k in ['阴府太岁', '月克山家', '丙丁独火']:
        a = [norm(x) for x in y['month_tables'][k]]
        for r in rg:
            b = [norm(x) for x in RY[r]['month_tables'][k]]
            d = [f'{i+1}月 印「{p}」/卷十四「{q}」' for i, (p, q) in enumerate(zip(a, b)) if p != q]
            if d: flag(f"{y['year']} {k} ≠ {r}: " + '，'.join(d))

# H 三奇
out.append('H 三奇（每节三宫相连；次年丙行＝上年乙行、次年丁行＝上年丙行）')
for i, y in enumerate(Y):
    sq = y['sanqi']
    for j in range(8):
        a, b, c = (NUM[sq[s][j]] for s in '乙丙丁')
        st = 1 if j in (0, 1, 2, 7) else -1
        if (b - a - st) % 9 or (c - b - st) % 9:
            flag(f"{y['year']} 三奇 {R['sanqi_cols'][j]} 乙{sq['乙'][j]} 丙{sq['丙'][j]} 丁{sq['丁'][j]} 不相连")
    if i:
        p = Y[i - 1]['sanqi']
        if sq['丙'] != p['乙']: flag(f"{y['year']} 丙行 ≠ {Y[i-1]['year']} 乙行")
        if sq['丁'] != p['丙']: flag(f"{y['year']} 丁行 ≠ {Y[i-1]['year']} 丙行")

# I 文字项按常法推算
out.append('I 文字项常法推算')
SD = dict(zip(G, '甲庚丙壬戊甲庚丙壬戊')); SDH = dict(zip('甲庚丙壬戊', '己乙辛丁癸'))
LIUHAI = dict(zip(Z, '未午巳辰卯寅丑子亥戌酉申'))
XING = dict(zip(Z, '卯戌巳子辰申午丑寅酉未亥'))
ZM_YANG, ZM_YIN = ['壬子', '艮寅', '乙辰', '丙午', '坤申', '辛戌'], ['癸丑', '甲卯', '巽巳', '丁未', '庚酉', '乾亥']
for y in Y:
    g, z = y['year']; jt, xt = y['ji_text'], y['xiong_text']; t = tri(z); f = fang(z)
    exp = {('ji', '岁德'): SD[g], ('ji', '岁德合'): SDH[SD[g]], ('ji', '岁支德'): zi(z, 5),
           ('ji', '奏书'): '乾艮巽坤'[f], ('ji', '博士'): '巽坤乾艮'[f],
           ('四利三元', '太阳'): zi(z, 1), ('四利三元', '太阴'): zi(z, 3), ('四利三元', '龙德'): zi(z, 7), ('四利三元', '福德'): zi(z, 9),
           ('开山立向修方凶', '太岁'): z, ('开山立向修方凶', '岁破'): zi(z, 6),
           ('开山立向修方凶', '三煞'): ['巳午未', '寅卯辰', '亥子丑', '申酉戌'][t],
           ('开山立向修方凶', '坐煞向煞'): ['丙丁 壬癸', '甲乙 庚辛', '壬癸 丙丁', '庚辛 甲乙'][t],
           ('开山凶', '六害'): LIUHAI[z], ('开山凶', '死符'): zi(z, 5), ('开山凶', '灸退'): '卯子酉午'[t],
           ('立向凶', '病符'): zi(z, -1),
           ('修方凶', '大煞'): '子酉午卯'[t], ('修方凶', '黄幡'): '辰丑戌未'[t], ('修方凶', '豹尾'): zi('辰丑戌未'[t], 6),
           ('修方凶', '岁刑'): XING[z], ('修方凶', '丧门'): zi(z, 2), ('修方凶', '吊客'): zi(z, -2), ('修方凶', '白虎'): zi(z, 8),
           ('修方凶', '大将军'): '酉子卯午'[f], ('修方凶', '力士'): '艮巽坤乾'[f], ('修方凶', '蚕室'): '坤乾艮巽'[f]}
    for (sec, k), e in exp.items():
        v = jt[k] if sec == 'ji' else jt[sec][k] if sec == '四利三元' else xt[sec][k]
        if v != e: flag(f"{y['year']} {k} 印「{v}」，按常法「{e}」")
    b = Z.index(z)
    base = ZM_YANG if b % 2 == 0 else ZM_YIN
    k0 = ((12 - b) // 2) % 6 if b % 2 == 0 else ((11 - b) // 2) % 6
    e = base[k0:] + base[:k0]
    v = [jt['走马六壬'][k] for k in ['神后', '功曹', '天罡', '胜光', '传送', '河魁']]
    if v != e: flag(f"{y['year']} 走马六壬 印「{' '.join(v)}」，按逐年顺移「{' '.join(e)}」")

# J 文字项对卷十四：同年干 / 同年支
out.append('J 文字项对卷十四同干、同支之年（只列两边都不合的项，空格不计；戌、亥年卷十四无同支年，不比，只靠 I 节）')


def flat(y):
    d = {}
    for k, v in y['ji_text'].items():
        if isinstance(v, dict):
            for k2, v2 in v.items():
                d[k + '.' + k2] = json.dumps(v2, ensure_ascii=False) if isinstance(v2, dict) else v2
        else: d[k] = v
    for sec in y['xiong_text'].values(): d.update(sec)
    return d


for y in Y:
    g, z = y['year']; fy = flat(y)
    rs = [flat(RY[r]) for r in RY if r[0] == g]; rb = [flat(RY[r]) for r in RY if r[1] == z]
    if not rb: continue
    sp = lambda s: str(s).replace(' ', '')
    for k, v in fy.items():
        if k.startswith('三元紫白'): continue      # D 节已按推算核
        sv = [r.get(k) for r in rs]; bv = [r.get(k) for r in rb]
        if sp(v) not in map(sp, sv) and sp(v) not in map(sp, bv):
            flag(f"{y['year']} {k}「{v}」：同干卷十四「{'/'.join(map(str, sv))}」，同支「{'/'.join(map(str, bv)) or '无'}」")

print('\n'.join(out))
print(f'\n共 {n} 条提示（照印面录，未改动 JSON）')
