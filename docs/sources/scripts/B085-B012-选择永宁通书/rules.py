import json, collections, sys
sys.stdout.reconfigure(encoding='utf-8')
SP = 'C:/Users/wtmas/AppData/Local/Temp/claude/88680e9910363d3c/ae276054-b00f-484d-aeeb-eef97cb1d79e/scratchpad/'
R = [json.loads(l) for l in open(SP + 'B085-tianyun-720.jsonl', encoding='utf-8')]
M = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
B = '子丑寅卯辰巳午未申酉戌亥'
S = '甲乙丙丁戊己庚辛壬癸'
# printed variants folded into one name for the analysis (the jsonl keeps the printed form)
NORM = {'巳年上朔': '己年上朔', '儿土鬼': '九土鬼', '大杀入中官': '大杀入中宫', '日月德': '日月离', '鸣吠封': '鸣吠对',
        '天合德': '天德合', '天行忌': '五行忌', '天刑黑星': '天刑黑道', '绝火': '绝灭', '大岁': '太岁', '灭喜': '天喜',
        '天殟': '天瘟', '无狱': '天狱', '大阴': '太阴', '破财': '破败', '鲁班杀': '鲁般杀', '死炁': '死气'}
SPLIT = {'天罗地网': ['天罗', '地网']}
MOVE_TO_X = {('七月', '五酉除'): {'元武黑道', '阴私黑星', '地伤', '地耗', '财离', '岁空', '吟神'}}
MOVE_TO_J = {('十二月', '五亥开'): {'生气', '益后', '时阳', '正阳', '阴德', '天后', '驿马', '重日'}}


def five(br):
    return [x + br for x in (S[0::2] if B.index(br) % 2 == 0 else S[1::2])]


def gzk(g):
    return (B.index(g[1]), S.index(g[0]))


av = {m: set() for m in M}
dnote = {m: {} for m in M}
gnote = {m: {} for m in M}
glist = {m: set() for m in M}
occ = collections.defaultdict(lambda: collections.defaultdict(lambda: {'g': set(), 'd': set()}))
kind = collections.defaultdict(set)
variants = collections.defaultdict(set)
for r in R:
    m = r['month']
    if r['type'] == 'month':
        continue
    if r['type'] == 'day' and '当为己未' in r.get('note', ''):
        r['gz'] = '己未'
    lists = {'ji': list(r.get('ji', [])), 'xiong': list(r.get('xiong', []))}
    key = (m, r['group'])
    if r['type'] == 'group':
        for n in MOVE_TO_X.get(key, ()):
            if n in lists['ji']:
                lists['ji'].remove(n); lists['xiong'].append(n)
        for n in MOVE_TO_J.get(key, ()):
            if n in lists['xiong']:
                lists['xiong'].remove(n); lists['ji'].append(n)
    has = 'ji' in r or 'xiong' in r
    if r['type'] == 'group':
        br = r['group'][1]
        if has:
            glist[m].add(br)
        elif 'note' in r:
            gnote[m][br] = r['note']
    else:
        if has:
            av[m].add(r['gz'])
        elif 'note' in r:
            dnote[m][r['gz']] = r['note']
    for k in ('ji', 'xiong'):
        for n0 in lists[k]:
            if n0 in ('上吉', '次吉'):
                continue
            for n1 in SPLIT.get(n0, [n0]):
                n = NORM.get(n1, n1)
                if n != n1:
                    variants[n].add(n1)
                kind[n].add(k)
                if r['type'] == 'group':
                    occ[n][m]['g'].add(r['group'][1])
                else:
                    occ[n][m]['d'].add(r['gz'])


def cells(n, m):
    o = occ[n][m]
    s = set(o['d'])
    for br in o['g']:
        s |= set(five(br))
    return s - set(dnote[m])


def availm(m):
    s = set(av[m])
    for br in glist[m]:
        s |= set(five(br))
    return s - set(dnote[m])


def gzs(s):
    return ' '.join(sorted(s, key=gzk))


def fixed_test(n, ms):
    cnt = collections.Counter(); possible = collections.Counter()
    for m in ms:
        for g in availm(m):
            possible[g] += 1
        for g in cells(n, m):
            cnt[g] += 1
    core = {g for g in cnt if possible[g] and cnt[g] / possible[g] >= 0.5}
    extra = [(m, g) for m in ms for g in cells(n, m) if g not in core]
    miss = [(m, g) for m in ms for g in (core & availm(m)) - cells(n, m)]
    tot = sum(len(cells(n, m)) for m in ms)
    return core, extra, miss, tot


def fmtpairs(p):
    return ' '.join(f"{CN[M.index(m)]}{g}" for m, g in sorted(p, key=lambda x: (M.index(x[0]), gzk(x[1]))))


def branch_rule(n):
    ms = [m for m in M if cells(n, m)]
    br = {m: sorted({g[1] for g in cells(n, m)}, key=B.index) for m in ms}
    single = all(len(br[m]) == 1 for m in ms)
    rule = ' '.join(f"{CN[M.index(m)]}{''.join(br[m])}" for m in ms)
    pred = None; how = ''
    if single and len(ms) >= 3:
        idx = {M.index(m): B.index(br[m][0]) for m in ms}
        i0, v0 = next(iter(idx.items()))
        for k in range(12):
            a = (v0 - k * i0) % 12
            if all((a + k * i) % 12 == v for i, v in idx.items()):
                pred = {i: (a + k * i) % 12 for i in range(12)}
                how = '每月不动' if k == 0 else (f'逐月顺行{k}位' if k <= 6 else f'逐月逆行{12 - k}位')
                break
        if not pred:
            for p in (2, 3, 4, 6):
                t = {}; ok = True
                for i, v in idx.items():
                    if t.setdefault(i % p, v) != v:
                        ok = False; break
                if ok and len(t) == p:
                    pred = {i: t[i % p] for i in range(12)}; how = f'{p}个月一周'; break
    if pred:
        missing = []
        for i, m in enumerate(M):
            if m in ms:
                continue
            b = B[pred[i]]
            why = '该支整组只注' if b in gnote[m] else ('该支有列表而未列此名' if b in glist[m] else '?')
            missing.append(f"{CN[i]}{b}（{why}）")
        full = ' '.join(f"{CN[i]}{B[pred[i]]}" for i in range(12))
        return single, rule, f"{full}（{how}）", '缺月：' + ' '.join(missing) if missing else ''
    miss = ' '.join(CN[M.index(m)] for m in M if m not in ms)
    return single, rule, '', ('不见于：' + miss) if miss else ''


rows = []
for n in occ:
    ms = [m for m in M if cells(n, m)]
    if not ms:
        continue
    tot = sum(len(cells(n, m)) for m in M)
    k = kind[n]
    col = '吉' if k == {'ji'} else '凶' if k == {'xiong'} else '吉凶两栏'
    onlyg = all(not occ[n][m]['d'] for m in M)
    level = '组' if onlyg else ('日' if all(not occ[n][m]['g'] for m in M) else '组+日')
    var = '、'.join(sorted(variants[n]))
    if onlyg:
        single, rule, pred, miss = branch_rule(n)
        rows.append([n, var, col, tot, len(ms), level, '月支（每月一支）' if single else '月支（每月数支）', rule, pred, miss]); continue
    core, extra, miss, tt = fixed_test(n, M)
    if len(ms) >= 4 and (len(extra) + len(miss)) <= max(3, 0.12 * tt) and len(core) <= 24:
        note = []
        if extra: note.append('另见：' + fmtpairs(extra))
        if miss: note.append('可用而未列：' + fmtpairs(miss))
        rows.append([n, var, col, tot, len(ms), level, '固定干支（不随月）', gzs(core), '', '；'.join(note)]); continue
    st = {m: sorted({g[0] for g in cells(n, m)}, key=S.index) for m in ms}
    brs = {m: sorted({g[1] for g in cells(n, m)}, key=B.index) for m in ms}
    if all(len(brs[m]) == 1 for m in ms):
        single, rule, pred, mi = branch_rule(n)
        rows.append([n, var, col, tot, len(ms), level, '月支', rule, pred, mi]); continue
    if all(len(st[m]) <= 2 for m in ms):
        rows.append([n, var, col, tot, len(ms), level, '月干', ' '.join(f"{CN[M.index(m)]}{''.join(st[m])}" for m in ms), '',
                     ' | '.join(f"{CN[M.index(m)]}:{gzs(cells(n, m))}" for m in ms)]); continue
    done = False
    for lab, groups, names in (('孟仲季', [[M[i] for i in range(k, 12, 3)] for k in range(3)], ['孟', '仲', '季']),
                               ('四季', [M[i:i + 3] for i in range(0, 12, 3)], ['春', '夏', '秋', '冬'])):
        res = [fixed_test(n, g) for g in groups]
        bad = sum(len(e) + len(mm) for c, e, mm, t in res)
        if bad <= max(3, 0.12 * tot):
            note = [f"{names[i]}另见 {fmtpairs(res[i][1])}" for i in range(len(groups)) if res[i][1]] + \
                   [f"{names[i]}未列 {fmtpairs(res[i][2])}" for i in range(len(groups)) if res[i][2]]
            rows.append([n, var, col, tot, len(ms), level, '按' + lab,
                         ' | '.join(f"{names[i]}:{gzs(res[i][0]) or '—'}" for i in range(len(groups))), '', '；'.join(note)])
            done = True; break
    if done:
        continue
    rows.append([n, var, col, tot, len(ms), level, '逐月干支', ' | '.join(f"{CN[M.index(m)]}:{gzs(cells(n, m))}" for m in ms), '', ''])
rows.sort(key=lambda r: (-r[3], r[0]))
print(collections.Counter(r[6] for r in rows), len(rows))
json.dump(rows, open(SP + 'data/_rows.json', 'w', encoding='utf-8'), ensure_ascii=False)
json.dump({'gnote': gnote, 'dnote': dnote}, open(SP + 'data/_notes.json', 'w', encoding='utf-8'), ensure_ascii=False)
