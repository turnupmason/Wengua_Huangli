# Check j32.json against itself and against 卷七 rules in B007-p269-305.json. Run: python -W ignore j32_check.py
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
H = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(H, 'j32.json'), encoding='utf-8'))
B = json.load(open('D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p269-305.json', encoding='utf-8'))
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
V = []
def bad(*a): V.append(' '.join(map(str, a)))

# ---------- 1. 六十日时辰定局 ----------
days = d['shichen']
assert list(days) == JZ, 'not in 60 甲子 order'
gy = B['天乙贵人']['rows']; tg = B['天官贵人']['rows']['时']; fx = B['福星贵人']['rows']['时']
lu = B['八禄(日禄时)']['rows']['时']; xi = [s[1] for s in B['喜神']['rows']['方/时']]
jp = B['日建破合害刑']['rows']; wbu = B['五不遇时']['rows']['克日之时干']  # 时干克日干（B007 推算列己日漏亥，故用时干判）
lk = B['截路空亡']['rows']['时']; xk = B['旬中空亡']['rows']
hd = B['黄道黑道']; HDN = [c.replace('天德(宝光)', '宝光').replace('元武', '玄武') for c in hd['cols']]
MA = dict(zip('申子辰寅午戌巳酉丑亥卯未', '寅寅寅申申申亥亥亥巳巳巳'))
QI = {k: next(r for r in hd['rows'] if k in r) for k in Z}
nflag = 0
for i, name in enumerate(JZ):
    g, z = G.index(name[0]), name[1]; cells = days[name]
    if len(cells) != 12: bad('shichen', name, 'has', len(cells), 'hours')
    xun = '甲' + Z[(i - i % 10) % 12] + '旬'
    for h, c in enumerate(cells):
        hz = Z[h]
        # 五鼠遁：甲己甲子、乙庚丙子、丙辛戊子、丁壬庚子、戊癸壬子
        if c['hour'] != G[(2 * (g % 5) + h) % 10] + hz: bad('五鼠遁', name, c['hour'])
        exp = set()
        if hz in gy['阳贵(昼)'][g] + gy['阴贵(夜)'][g]: exp.add('天乙贵人')
        if hz in tg[g]: exp.add('天官贵人')
        if hz in fx[g]: exp.add('福星贵人')
        if hz == lu[g]: exp.add('日禄')
        if hz == xi[g]: exp.add('喜神')
        if hz == MA[z]: exp.add('日马')
        for k, n in zip(['建', '破', '合', '害', '刑'], ['日建', '日破', '日合', '日害', '日刑']):
            if hz == jp[z][['建', '破', '合', '害', '刑'].index(k)]: exp.add(n)
        if c['hour'][0] == wbu[g]: exp.add('五不遇')
        if hz in lk[g]: exp.add('路空')
        if hz in xk[xun]: exp.add('旬空')
        exp.add(HDN[hd['rows'][QI[z]].index(hz)])
        got = set(c['ji'] + c['xiong'])
        if got != exp:
            nflag += 1
            if 'flag' not in c: bad('UNFLAGGED', name, hz, got ^ exp)
            bad('shichen', name, hz + '时', 'printed=' + str(c.get('printed')), 'missing', sorted(exp - got), 'extra', sorted(got - exp))
        elif 'flag' in c: bad('flag on a clean cell', name, hz)
        if 'printed' not in c and 'source' not in c: bad('no printed/source', name, hz)

# ---------- 2. 贵登天门时定局 ----------
JMAP = {'雨水': '亥', '春分': '戌', '谷雨': '酉', '小满': '申', '夏至': '未', '大暑': '午', '处暑': '巳', '秋分': '辰', '霜降': '卯', '小雪': '寅', '冬至': '丑', '大寒': '子'}
COLS = ['雨水亥将', '春分戌将', '谷雨酉将', '小满申将', '夏至未将', '大暑午将', '处暑巳将', '秋分辰将', '霜降卯将', '小雪寅将', '冬至丑将', '大寒子将']
bt = B['贵登天门时_表']['rows']
gd = d['guideng']['sections']
assert list(gd) == list(JMAP), list(gd)
for sec, v in gd.items():
    J = JMAP[sec]
    if v['jiang'] != J: bad('guideng jiang', sec)
    mine = {s: [set(), set()] for s in G}
    for r in v['rows']:
        s, t = r['day'], r['shi']
        if r['jiang_jia'] != '月将%s加%s' % (J, t): bad('guideng 月将加时', sec, s, t, r['jiang_jia'])
        yy = r['gui'][0]; y = r['gui'][2]
        if r['gui'][1:2] != '贵' or r['gui'][3:] != '加亥' or yy not in '阳阴': bad('guideng gui format', sec, s, r['gui'])
        want = (gy['阳贵(昼)'] if yy == '阳' else gy['阴贵(夜)'])[G.index(s)]
        if y != want: bad('guideng 贵人支', sec, s + '日' + t + '时', r['gui'], '%s贵应为%s' % (yy, want))
        # 时 = 月将 + (亥 - 贵人)
        if Z[(Z.index(J) + 11 - Z.index(y)) % 12] != t: bad('guideng formula', sec, s, t, r['gui'])
        mine[s][0 if yy == '阳' else 1].add(t)
    col = bt[COLS[list(JMAP).index(sec)]]
    for k, s in enumerate(G):
        other = [set(x.rstrip('?') for x in [col[k][0]] if x), set(x.rstrip('?') for x in [col[k][1]] if x)]
        if mine[s] != other:
            bad('guideng vs B007', sec, s, '本卷 阳%s 阴%s' % (''.join(sorted(mine[s][0])) or '-', ''.join(sorted(mine[s][1])) or '-'),
                '| B007 旦%s 夕%s' % (col[k][0] or '-', col[k][1] or '-'))

# ---------- 3. 四大吉时定局 ----------
TJ = ['天乙', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后']
SHI = dict(zip('甲丙庚壬艮巽坤乾癸乙丁辛', '卯午酉子寅巳申亥丑辰未戌'))
USE = dict(zip(COLS, [r[1] for r in B['四大吉时(四煞没时)']['rows'].values()]))
def tianjiang(s, J, T, yy):
    y = Z.index((gy['阳贵(昼)'] if yy == '阳' else gy['阴贵(夜)'])[G.index(s)])
    p = (y - J + T) % 12  # 月将加时后贵人所临地盘
    return TJ[(T - p) % 12 if p in (11, 0, 1, 2, 3, 4) else (p - T) % 12]
sd = d['sida']['sections']
for sec, v in sd.items():
    J = Z.index(JMAP[sec])
    if v['use'] != USE[COLS[list(JMAP).index(sec)]]: bad('sida 用时 vs B007', sec, v['use'])
    if list(v['rows']) != ['甲日', '乙日', '丙日', '丁日', '戊庚日', '己日', '辛日', '壬日', '癸日']: bad('sida rows', sec, list(v['rows']))
    yyset = {}
    for dk, cells in v['rows'].items():
        if len(cells) != 4: bad('sida len', sec, dk)
        for k, c in enumerate(cells):
            if c[0] != v['use'][k]: bad('sida 时序', sec, dk, c)
            T = Z.index(SHI[c[0]])
            ok = [yy for yy in '阳阴' if tianjiang(dk[0], J, T, yy) == c[1:]]
            yyset.setdefault(c[0], []).append((dk, ok))
            if not ok:
                bad('sida 天将不合', sec, dk, c, '| 阳贵得' + tianjiang(dk[0], J, T, '阳'), '阴贵得' + tianjiang(dk[0], J, T, '阴'))
    for ch, lst in yyset.items():  # 同一时各日应同用阳贵或同用阴贵
        common = set('阳阴')
        for dk, ok in lst:
            if ok: common &= set(ok)
        if not common:
            bad('sida 昼夜不一', sec, ch, [(dk, ''.join(ok)) for dk, ok in lst])

print('flagged shichen cells:', nflag)
print('violations:', len(V))
for x in V: print(' ', x)
