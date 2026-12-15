# B033《七政推步》机读数据自检（S5）。AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法：python -X utf8 -P -E selfcheck.py [--list]  （--list 列出每条不合；默认只出汇总）
# 查五类：①格数与「?」格；②加減差立成的差分链（相邻两度之差＝加減分）与对称（x 与 360−x 同值）；
# ③日五星、太陰平行立成的等差（總年每 30 年、零年平年／闰年、月分、日分、日躔交宮初日）与卷一算法（日率×日数）互推；
# ④緯度、交食、昼夜表的二阶差分离群格；⑤星表等第与名目合法、七曜循环、宿名合法；⑥每个核定格、每条存疑都已看图（断言）。
import sys, os, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -P 不加脚本目录
from b033lib import *

LIST = '--list' in sys.argv
YING = '--ying' in sys.argv  # 把片段 yiwu 中「印本刊误」格换成应作值再查（看核定后残差）
REPORT = collections.OrderedDict()


def note(sec, line):
    REPORT.setdefault(sec, []).append(line)


# ① 格数
NAMES = ['zhongxing', 'jiajian-ri-yue', 'jiajian-wuxing', 'weidu', 'fujian-liu', 'stars', 'jiaoshi', 'juan1-lists']
tot_cells = tot_q = 0
for n in NAMES:
    d = load(n)
    for t in d['tables']:
        rows = sum(len(f['rows']) for f in t['fragments'])
        cells = sum(len(r) - 1 for f in t['fragments'] for r in f['rows'])
        q = sum(1 for f in t['fragments'] for r in f['rows'] for c in r if isinstance(c, str) and '?' in c)
        tot_cells += cells; tot_q += q
        note('①格数', '%s｜%s｜片段 %d｜行 %d｜格 %d｜含? %d' % (n, t['title'], len(t['fragments']), rows, cells, q))
note('①格数', '合计 格 %d，含「?」%d' % (tot_cells, tot_q))

# ② 加減差立成：差分链与对称
EQ = [('jiajian-ri-yue', '太陽加減立成', 1)] + [('jiajian-ri-yue', t, 60) for t in ('太陰經度第一加減比敷立成', '太陰經度第二加減遠近立成')] + \
     [('jiajian-wuxing', '%s星第%s' % (p, k), 60) for p in '土木火金水' for k in ('一加減比敷立成', '二加減遠近立成')]
for n, title, unit in EQ:
    t = table(n, title)
    if YING:
        import copy; t = copy.deepcopy(t)
        for f in t['fragments']:
            for y in f.get('yiwu', []):
                if y['verdict'] == 'kan' and y['ying_zuo']:
                    r = next(r for r in f['rows'] if r[0] == y['row']); r[f['columns'].index(y['col'])] = y['ying_zuo']
    G = grid(t)
    S = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, '加減差')}
    D = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, '加減分')}
    third = [q for (g, q) in G if q not in ('加減差', '加減分')]
    T3 = {x: (v, c, pdf, pg) for x, v, c, pdf, pg in series(G, third[0])} if third else {}
    nchain = nsym = big_c = big_s = 0
    for x in sorted(S):
        y = (x + 1) % 360
        if y in S and x in D and None not in (S[x][0], S[y][0], D[x][0]):
            dd = abs(S[y][0] - S[x][0])
            if abs(dd - D[x][0]) >= unit:
                nchain += 1; big_c += abs(dd - D[x][0]) > unit
                if LIST:
                    mx, my = (360 - x) % 360, (360 - y) % 360  # 对称位：my→mx 一段，加減分记在 my
                    gm = lambda T, k: T[k][1] if k in T else '—'
                    note('②差分链', ('★' if abs(dd - D[x][0]) > unit else '') + '%s %s→%s：加減差 %s→%s 差 %s，加減分印 %s（p%d-%d）｜对称位 %s→%s 加減差 %s→%s 加減分 %s' % (
                        title, gname(x), gname(y), S[x][1], S[y][1], fmt(dd, '秒' if unit == 1 else '分'), D[x][1], D[x][2], D[x][3],
                        gname(my), gname(mx), gm(S, my), gm(S, mx), gm(D, my)))
    for tab, q in ((S, '加減差'), (T3, third[0] if third else '')):
        for x in sorted(tab):
            m = (360 - x) % 360
            if 0 < x < 180 and m in tab and None not in (tab[x][0], tab[m][0]) and abs(tab[x][0] - tab[m][0]) >= unit:
                nsym += 1; big_s += abs(tab[x][0] - tab[m][0]) > unit
                if LIST:
                    note('②对称', ('★' if abs(tab[x][0] - tab[m][0]) > unit else '') + '%s %s：%s 印 %s（p%d-%d） 对 %s 印 %s（p%d-%d）' % (title, q, gname(x), tab[x][1], tab[x][2], tab[x][3], gname(m), tab[m][1], tab[m][2], tab[m][3]))
    note('②汇总', '%s｜加減差格 %d｜差分链不合 %d（超 1 个末位单位 %d）｜对称不合 %d（超 1 个末位单位 %d）' % (title, len(S), nchain, big_c, nsym, big_s))

# ③ 平行立成：等差与互推
def cols(t):
    out = collections.OrderedDict()
    for f in t['fragments']:
        for r in f['rows']:
            out[r[0]] = (r, f['pdf'], f['page'], f['columns'])
    return out


def val(c):
    p = parse(c)
    return total(p) if p and '宮' in p else total(p, {'宮': 0})


for title in ('日五星中行總年立成', '太陰經度總年立成'):
    t = table('zhongxing', title); R = cols(t); keys = list(R)
    hdr = R[keys[0]][3]
    for ci in range(2, len(hdr)):
        steps = []
        for a, b in zip(keys[1:], keys[2:]):  # 第一行「一年」为根数，自六百年起每 30 年一行
            va, vb = val(R[a][0][ci]), val(R[b][0][ci])
            steps.append(None if None in (va, vb) else (vb - va) % (360 * 3600))
        good = [s for s in steps if s is not None]
        if not good:
            continue
        mode = collections.Counter(round(s / 60) for s in good).most_common(1)[0][0] * 60
        bad = [(keys[i + 1], keys[i + 2], s) for i, s in enumerate(steps) if s is not None and abs(s - mode) > 90]
        note('③等差', '%s｜%s｜30 年步长众数 %s｜偏离 >1.5 分 %d 处' % (title, hdr[ci], fmt(mode), len(bad)))
        if LIST:
            for a, b, s in bad:
                note('③等差明细', '%s %s %s→%s 步长 %s（众数 %s）' % (title, hdr[ci], a, b, fmt(s), fmt(mode)))

# 日分立成：n 日值＝n×一日值（卷一「日中行」法）
for title in ('日五星中行日分立成', '太陰經度日分立成'):
    t = table('zhongxing', title); R = cols(t); keys = list(R); hdr = R[keys[0]][3]
    for ci in range(2, len(hdr)):
        one = val(R[keys[0]][0][ci])
        bad = 0
        for i, k in enumerate(keys):
            v = val(R[k][0][ci])
            if v is None or one is None:
                continue
            pred = one * (i + 1)
            if abs(((v - pred + 648000) % 1296000) - 648000) > max(60, (i + 1) * 0.5 * (60 if '微' not in R[keys[0]][0][ci] else 1)):
                bad += 1
                if LIST:
                    note('③日分明细', '%s %s %s 印 %s，按一日×%d 约 %s' % (title, hdr[ci], k, R[k][0][ci], i + 1, fmt(pred)))
        note('③日分', '%s｜%s｜与「一日值×日数」差逾 1 分 %d 处' % (title, hdr[ci], bad))

# 七曜循环：日分立成 n 日七曜 = (n-1)%7+1 不可直推（印本列的是所求日距起日的七曜增数），只核取值合法
LEGAL7 = set('日月火水木金土一二三四五六七')
for n in ('zhongxing',):
    for t in load(n)['tables']:
        for f in t['fragments']:
            if '七曜' not in (f['columns'] or []):
                continue
            ci = f['columns'].index('七曜')
            for r in f['rows']:
                c = r[ci]
                if c and c != '空' and not set(re.sub(r'[日分空]', '', c)) <= LEGAL7 | {'日'}:
                    note('⑤合法', '%s %s 七曜格「%s」不合法' % (t['title'], r[0], c))

# ④ 二维表二阶差分离群（緯度、交食、西域晝夜時）
def outliers(name, title, axis_rows=True, thr=180):
    t = table(name, title); cnt = 0
    for f in t['fragments']:
        cs = f['columns']
        M = [[total(parse(c), {'宮': 0}) if isinstance(c, str) else None for c in r[1:]] for r in f['rows']]
        nr = len(M); nc = len(cs) - 1
        lines = []
        if axis_rows:
            for j in range(nc):
                for i in range(1, nr - 1):
                    a, b, c = (M[i - 1][j] if j < len(M[i - 1]) else None), (M[i][j] if j < len(M[i]) else None), (M[i + 1][j] if j < len(M[i + 1]) else None)
                    if None not in (a, b, c) and abs(a - 2 * b + c) > thr:
                        lines.append('p%d-%d 行「%s」栏「%s」印 %s（上下 %s／%s）' % (f['pdf'], f['page'], f['rows'][i][0], cs[j + 1], f['rows'][i][j + 1], f['rows'][i - 1][j + 1], f['rows'][i + 1][j + 1]))
        cnt += len(lines)
        if LIST:
            for l in lines:
                note('④离群明细', '%s %s' % (title, l))
    note('④离群', '%s｜二阶差 > %d 秒 %d 处（含真极值、换号处，须逐条看）' % (title, thr, cnt))


for t in load('weidu')['tables']:
    outliers('weidu', t['title'], True, 300 if '太陰' not in t['title'] else 30)
outliers('jiaoshi', '太陽太陰晝夜時行影徑分立成', True, 30)
outliers('jiaoshi', '晝夜加減差立成', False, 30)

# 晝夜加減差、西域晝夜時：按行（宮）逐度横向二阶差
for title, thr in (('晝夜加減差立成', 3), ('西域晝夜時立成', 6 * 60)):
    t = table('jiaoshi', title); rows = collections.OrderedDict()
    for f in t['fragments']:
        for r in f['rows']:
            rows.setdefault(r[0], []).extend((c, cn, f['pdf'], f['page']) for c, cn in zip(r[1:], f['columns'][1:]))
    cnt = 0
    for g, cells in rows.items():
        vals = []; carry = 0
        for c, cn, pdf, pg in cells:
            v = total(parse(c), {'宮': 0})
            if v is not None and title.startswith('西域') and vals and vals[-1][0] is not None:
                while v < vals[-1][0] - 3600 * 50:
                    v += 3600 * 100  # 印本百位只在段首印
            vals.append((v, c, cn, pdf, pg))
        for i in range(1, len(vals) - 1):
            a, b, c = vals[i - 1][0], vals[i][0], vals[i + 1][0]
            if None not in (a, b, c) and abs(a - 2 * b + c) > thr:
                cnt += 1
                if LIST:
                    note('④离群明细', '%s %s %s 印 %s（左右 %s／%s，p%d-%d）' % (title, g, vals[i][2], vals[i][1], vals[i - 1][1], vals[i + 1][1], vals[i][3], vals[i][4]))
    note('④离群', '%s｜横向二阶差 > %d 秒 %d 处' % (title, thr, cnt))

# ⑤ 星表
t = table('stars', '黃道南北各像內外星經緯度立成')
DENG = {'第一等大星': 1, '第二等大星': 2, '第三等中星': 3, '第四等中星': 4, '第五等小星': 5, '第六等小星': 6}
SU = '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'
n = bad = 0; seen = collections.Counter(); lons = []
for f in t['fragments']:
    for r in f['rows']:
        n += 1
        name, xiang, no, lon, ns, lat, deng, dengtxt, su = (r + [''] * 9)[:9]
        if dengtxt and dengtxt not in DENG and '星' in dengtxt and not dengtxt.startswith('第'):
            bad += 1; note('⑤星表明细', '等第「%s」不合（%s）' % (dengtxt, name))
        if dengtxt in DENG and str(DENG[dengtxt]) != str(deng):
            bad += 1; note('⑤星表明细', '等数 %s 与等第「%s」不合（%s）' % (deng, dengtxt, name))
        if ns not in ('南', '北', ''):
            bad += 1; note('⑤星表明细', '緯向「%s」（%s）' % (ns, name))
        if su and su[0] not in SU + '新軒天上次明北南東西積建鍵靈太大少五文平左右三四八九七' and not any(k in su for k in SU):
            note('⑤星表明细', '宿次「%s」不含宿名（%s）' % (su, name))
        seen[name] += 1
        lons.append((total(parse(lon)), name, f['page']))
dups = [k for k, v in seen.items() if v > 1 and '新譯' not in k]
inv = sum(1 for a, b in zip(lons, lons[1:]) if None not in (a[0], b[0]) and b[0] < a[0])
note('⑤星表', '星 %d｜等第／緯向不合 %d｜像星名重出 %d（%s）｜经度倒序 %d 处' % (n, bad, len(dups), '、'.join(dups), inv))

# ⑥ 每个核定格、每条存疑都已看图（yiwu.md 依据栏有「已看」，逐条或「见格级」；JSON 片段 yiwu 依据有「已看」）
MD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'books', 'B033', 'yiwu.md')
unseen = []; nc = np_ = 0
for l in open(MD, encoding='utf8'):
    x = [c.strip() for c in l.strip().strip('|').split('|')]
    if l.startswith('| B033-C'):
        nc += 1
        if '已看' not in x[6]: unseen.append(x[0])
    elif l.startswith('| B033-Y'):
        np_ += 1
        if '已看' not in x[4] and '见格级' not in x[4]: unseen.append(x[0])
nj = 0
for n in NAMES:
    for t in load(n)['tables']:
        for f in t['fragments']:
            for y in f.get('yiwu', []):
                nj += 1
                if '已看' not in y.get('basis', ''): unseen.append('%s %s %s %s' % (n, y.get('id'), y.get('row'), y.get('col')))
note('⑥看图', '格级 %d、逐条 %d、JSON 片段 yiwu %d；未看图 %d%s' % (nc, np_, nj, len(unseen), ('（' + '、'.join(unseen[:20]) + '）') if unseen else ''))

for sec, lines in REPORT.items():
    print('##', sec)
    for l in lines:
        print('  ', l)
assert not unseen, '有核定格未看图：%d' % len(unseen)
