# python -W ignore m09_check.py  — structure, rule cross-check, diff vs OCR draft
import json, importlib.util, sys
sys.stdout.reconfigure(encoding='utf8')
REPO = 'D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258'
N = 9
M = json.load(open('m09.json', encoding='utf8'))
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []
# 1. structure
if list(M['days']) != JZ: bad.append('days not in 六十甲子 order / count %d' % len(M['days']))
for g, d in M['days'].items():
    for k in ('page', 'header', 'ji', 'xiong'):
        if not d.get(k): bad.append(f'{g}: missing {k}')
    if not (d['yi'] or d['ji_shi'] or d['zhushi_buyi']): bad.append(f'{g}: no 宜/忌/诸事不宜')
    if d['zhushi_buyi'] and (d['yi'] or d['ji_shi']): bad.append(f'{g}: 诸事不宜 with lists')
    if not d['header'].startswith(g) or not d['header'].endswith('日'): bad.append(f'{g}: header {d["header"]}')
    if not 116 <= d['page'] <= 135: bad.append(f'{g}: page {d["page"]}')
    for k in ('ji', 'xiong', 'yi', 'ji_shi'):
        if len(set(d[k])) != len(d[k]): bad.append(f'{g}: dup in {k}')
# known cycle: 建除 in 戌月 — 建 = 戌（己未印本脱「收」，会报出）
JC = '建除满平定执破危成收开闭'
for g, d in M['days'].items():
    want = JC[(ZHI.index(g[1]) - ZHI.index('戌')) % 12]
    if d['header'][-2] != want: bad.append(f'{g}: header 建除 {d["header"][-2]} != 推算 {want}')
for r in M['head']['zibai'].values():
    if len(r) != 3 or any(len(x) != 3 for x in r): bad.append('zibai row length')
# 紫白: 九月 孟(寅申巳亥)三碧 仲(子午卯酉)九紫 季(辰戌丑未)六白 入中; book layout = 洛书 columns 3,2,1
STAR = '白黑碧绿黄白赤白紫'
for yr, c in (('孟年', 3), ('仲年', 9), ('季年', 6)):
    lo = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
    exp = [[STAR[(lo[r][col] - 5 + c - 1) % 9] for r in range(3)] for col in (2, 1, 0)]
    if exp != M['head']['zibai'][yr]: bad.append(f'zibai {yr}: book {M["head"]["zibai"][yr]} expected {exp}')
print('STRUCTURE/CYCLE issues:', len(bad)); [print(' ', b) for b in bad]

# 2. rule cross-check
spec = importlib.util.spec_from_file_location('ys', REPO + '/docs/sources/data/B007-yueshen.py')
ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
KEEP = {'王日', '官日', '守日', '相日', '民日', '临日', '复日', '重日'}
print('\nRULE mismatches (book vs shensha(9,gz)):')
nm = 0
for g, d in M['days'].items():
    calc = {x for x in ys.shensha(N, g) if not x.endswith('日') or x in KEEP}
    book = {'元武' if x == '玄武' else x for x in set(d['ji']) | set(d['xiong'])}  # 印本作玄武，推算表作元武
    if calc != book:
        nm += 1; print(f'  {g} p{d["page"]}: 书有算无 {sorted(book - calc)}  算有书无 {sorted(calc - book)}')
print('  days with mismatch:', nm)

# 3. diff vs OCR draft
D = json.load(open(REPO + '/docs/sources/data/B007-yuebiao.json', encoding='utf8'))['months'][str(N)]['日']
print('\nDIFF vs OCR draft (per day: +added -removed):')
tot = 0
for g, d in M['days'].items():
    v = D.get(g, {}); out = []
    for k, dk in (('ji', '吉神'), ('xiong', '凶神'), ('yi', '宜'), ('ji_shi', '忌')):
        a, b = v.get(dk) or [], d[k]
        if dk in ('凶神',): a = ['玄武' if x == '元武' else x for x in a]
        a = ['平治道涂' if x == '平治道途' else x for x in a]  # 草稿统一作「途」「元武」，图作「涂」「玄武」，不计入
        add, rem = [x for x in b if x not in a], [x for x in a if x not in b]
        if add or rem: out.append(f'{dk} +{add} -{rem}')
        elif a != b: out.append(f'{dk} 次序变')
    if bool(v.get('诸事不宜')) != d['zhushi_buyi']: out.append(f'诸事不宜 {v.get("诸事不宜")}→{d["zhushi_buyi"]}')
    if '缺此日' in str(v.get('来源', '')): out.insert(0, '[草稿缺日，以B066补]')
    if out: tot += 1; print(f'  {g}:', '; '.join(out))
print('  days changed:', tot)
