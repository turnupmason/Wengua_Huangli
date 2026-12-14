"""B012《永宁通书》自检（S2 覆盖、S4 结构、S5 干支与推法、与他书互核、S6 结论写法）。
用法：python3 -X utf8 -P -E s5_check.py      （路径按本脚本位置推出仓库根；全部通过退出码 0）"""
import json, os, re, glob, sys
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
ok = fail = 0
def check(cond, msg):
    global ok, fail
    if cond: ok += 1
    else:
        fail += 1; print('FAIL', msg)
def J(name): return json.load(open(os.path.join(DATA, name), encoding='utf8'))
def row(name, rname, title=None):
    for t in J(name)['tables']:
        if title and title not in t['title']: continue
        for r in t['rows']:
            if r['name'] == rname: return r
    raise KeyError(rname)

# ---------- S4：结构（每个 json 有同名 txt；格数＝列数；按语、原印的键对得上列名）
files = sorted(glob.glob(os.path.join(DATA, 'B012-*.json')))
ncell = 0
for f in files:
    d = json.load(open(f, encoding='utf8'))
    b = os.path.basename(f)
    check(os.path.exists(f[:-5] + '.txt'), f'{b} 缺同名 .txt')
    check(all(k in d for k in ('_source', '_review', '_note', 'tables')), f'{b} 缺头字段')
    for t in d['tables']:
        for r in t['rows']:
            check(len(r['cells']) == len(t['columns']), f"{b}/{t['title']}/{r['name']} 格数 {len(r['cells'])}≠{len(t['columns'])}")
            ncell += len(r['cells'])
            for k in list(r.get('an') or {}) + list(r.get('printed') or {}):
                check(k in t['columns'] or k == '整行', f"{b}/{t['title']}/{r['name']} 键「{k}」不是列名")
print(f'结构：{len(files)} 个 json，{ncell} 格')

# ---------- S5：干支合法（格内整格都是两字干支时，逐个核阴阳相配）
# 二十四山双山名（甲卯、乙辰……）也是「干＋支」两字，只在干支占九成以上的表里才把阴阳不配的算错
bad, ntok = [], 0
for f in files:
    for t in json.load(open(f, encoding='utf8'))['tables']:
        toks = [(r['name'], x) for r in t['rows'] for c in r['cells'] for x in re.split('[、，,；;（）()〔〕 ]', c) if len(x) == 2 and x[0] in G and x[1] in Z]
        if not toks: continue
        good = sum(x in JZ for _, x in toks)
        if good / len(toks) >= 0.9:
            ntok += len(toks)
            bad += [(os.path.basename(f), t['title'], n, x) for n, x in toks if x not in JZ]
check(not bad, f'非法干支：{bad[:10]}')
print(f'干支：{ntok} 个干支逐个核阴阳相配，不合 {len(bad)}')

# ---------- S5：命活禄马贵人 600 行按书页 112–113 起例复算（太岁入中，顺飞中乾兑艮离坎坤震巽）
GONG = '中乾兑艮离坎坤震巽'
GUI = {'甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '子申', '己': '子申', '丙': '酉亥', '丁': '酉亥', '壬': '卯巳', '癸': '卯巳', '辛': '寅午'}  # 两栏按地支序
DUN = {'甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬'}
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
def fly(year, gan, zhi):
    s = G[(G.index(DUN[gan]) + Z.index(zhi)) % 10] + zhi  # 五鼠遁：子起遁首
    return GONG[(JZ.index(s) - JZ.index(year)) % 60 % 9]
t = J('B012-tj-minghuo-lumaguiren.json')['tables'][0]
c = t['columns']; mis = 0
for r in t['rows']:
    y, g = r['name'][:2], r['name'][2]
    yang = G.index(g) % 2 == 0
    exp = {'贵人1': fly(y, g, GUI[g][0]), '贵人2': fly(y, g, GUI[g][1]),
           '马(右栏)': fly(y, g, '寅' if yang else '巳'), '马(左栏)': fly(y, g, '申' if yang else '亥'), '禄': fly(y, g, LU[g])}
    for k, v in exp.items():
        if r['cells'][c.index(k)] != v: mis += 1
check(mis == 0, f'命活表复算不合 {mis} 格')
print(f'命活表复算：600 行 × 5 栏，不合 {mis}')
p130 = J('B012-dj1a-minghuo-p130.json')['tables'][0]
for r in p130['rows']:
    y = r['name'][:2]; kind = r['name'][4:]
    for g, v in zip(p130['columns'], r['cells']):
        mr = next(x for x in t['rows'] if x['name'] == y + g)
        col = {'贵人（一）': '贵人1', '贵人（二）': '贵人2', '马（右栏）': '马(右栏)', '马（左栏）': '马(左栏)', '禄': '禄'}[kind]
        check(mr['cells'][c.index(col)] == v, f'书页 130 {y}{g}{kind} {v} 与 tj-minghuo 不同')

# ---------- S5：日家凶神杂忌定局与推法、他书同表
std = {'天贼': '辰酉寅未子巳戌卯申丑午亥', '受死': '戌辰亥巳子午丑未寅申卯酉', '归忌': '丑寅子丑寅子丑寅子丑寅子', '往亡': '寅巳申亥卯午酉子辰未戌丑'}
for n, s in std.items():
    try:
        check(''.join(row('B012-dj1b-rijia-xiong.json', n)['cells']) == s, f'{n} 与通书排法不合')
    except KeyError:
        check(n == '往亡', f'日家凶神表缺 {n}')
LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
ds = lambda cell: {LD.index(x) for x in cell.split('、')}
# 现行 apps/huangli/server/yuxiaji.ts LONG_SHORT（1.29.0）；本书与之相差只许是盘点所记三处
CUR = {1: {7, 21}, 2: {4, 19}, 3: {1, 16}, 4: {9, 25}, 5: {15, 25}, 6: {10, 20}, 7: {8, 22}, 8: {2, 5, 18, 19}, 9: {3, 4, 16, 17}, 10: {1, 14}, 11: {12, 22}, 12: {9, 25}}
L, S = row('B012-dj1b-rijia-xiong.json', '长星')['cells'], row('B012-dj1b-rijia-xiong.json', '短星')['cells']
diff = {m: (ds(L[m - 1]) | ds(S[m - 1])) ^ CUR[m] for m in range(1, 13)}
check({m: v for m, v in diff.items() if v} == {8: {5}, 9: {3}, 11: {22, 23}}, f'长短星差异超出已记三处：{diff}')
YG = row('B012-dj1b-rijia-xiong.json', '杨公忌')['cells']
check([sorted(ds(x)) for x in YG] == [[13], [11], [9], [7], [5], [3], [1, 29], [27], [25], [23], [21], [19]], '杨公忌逐月不合退二日之例')
CK = row('B012-dj1b-rijia-xiong.json', '赤口日')['cells']
start = [3, 2, 1, 6, 5, 4]  # 书页 164 排法推得：正七初三、二八初二、三九初一、四十初六、五十一初五、六十二初四，每六日一见
check(all(ds(CK[m]) == set(range(start[m % 6], 31, 6)) for m in range(12)), '赤口日与书页 164 排法不合')

# ---------- S5：葬事表与他书互核
cf = J('B012-dj3-chengfu.json')['tables'][0]['rows']
ao = next(x for x in J('B013-v5-jiri.json')['表'] if x['篇名'] == '逐月成服吉日')['months']
MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
cfd = {MN[i]: set(cf[i]['cells'][0].split('、')) ^ set(ao[MN[i]]['主'] + ao[MN[i]]['外']) for i in range(12)}
cfd = {k: v for k, v in cfd.items() if v}
print('成服吉日与鳌头卷五（B013）不同的月：', cfd)
check(set(cfd) == {'二', '三', '九', '十'}, f'成服与鳌头差异超出盘点所记（二、三、九、十月）：{cfd}')
tn = set(row('B012-dj3-tianniu.json', '通用')['cells'][0].split('、'))
check(tn == set(next(x for x in J('B013-v5-jiri.json')['表'] if x['篇名'] == '天牛不守冢日')['通用']), '天牛不守坟与鳌头不同')
chu = J('B012-dj3-chufu.json')['tables'][0]['rows']
for i, r in enumerate(chu):
    zhi = Z[(i + 3) % 12]  # 正月建寅，除日卯
    toks = [x for x in '、'.join(r['cells']).split('、') if len(x) == 2]
    check(all(x[1] == zhi for x in toks), f'除服 {r["name"]} 有非除日：{toks}')
zt = next(t for t in J('B012-dj3-chuling-zhoutang.json')['tables'] if '逐日' in t['title'])['rows']
check(all((r['cells'][0] == '亡') == (i % 2 == 1) and (r['cells'][1] == '亡') == (i % 2 == 1) for i, r in enumerate(zt[:29])), '除灵周堂双日值亡不成立')
zz = next(t for t in J('B012-dj3-zangri-zhoutang.json')['tables'] if '逐日' in t['title'])['rows']
check([i + 1 for i, r in enumerate(zz) if r['cells'][0] == '亡人'] == [4, 12, 20, 28] and [i + 1 for i, r in enumerate(zz) if r['cells'][1] == '亡人'] == [3, 11, 19, 27], '葬日周堂值亡人之日不合')

# ---------- S2：覆盖（docx 书页 0–264 各一行、图号合 dN＝书页//2＋13、状态三种；PDF 56 页）
COV = ['docs/sources/books/B012/tianji-docx-A.md', 'docs/sources/books/B012/tianji-docx-B.md',
       'docs/knowledge/zeri/B012-永宁通书-地集一上.md', 'docs/knowledge/zeri/B012-永宁通书-地集一下.md',
       'docs/knowledge/fengshui/B012-永宁通书-地集二.md', 'docs/knowledge/zeri/B012-永宁通书-地集三.md']
ST = {'已录', '空白', '已录（字小已放大）'}
pages = []
for p in COV:
    for line in open(os.path.join(ROOT, p), encoding='utf8'):
        m = re.match(r'^\| (\d+) \| (d\d{3}) \| (.*?) \| (.*?) \| (.*?) \|$', line.rstrip())
        if not m: continue
        n, img, st = int(m[1]), m[2], m[4]
        pages.append(n)
        check(st in ST, f'{p} 书页 {n} 状态「{st}」')
        want = 'd145' if n == 264 else f'd{n // 2 + 13:03d}'
        check(img == want, f'{p} 书页 {n} 图号 {img}≠{want}')
check(sorted(pages) == list(range(0, 265)), f'docx 正文覆盖不全或重复：缺 {sorted(set(range(265)) - set(pages))}，重 {sorted(x for x in set(pages) if pages.count(x) > 1)}')
front = [l for l in open(os.path.join(ROOT, 'docs/sources/books/B012.md'), encoding='utf8') if re.match(r'^\| 前 ?\d+', l)]
check(len(front) == 17, f'前置页（前言、自序、凡例、目录，书页前 1–17）覆盖行数 {len(front)}≠17')
pdf = [l for l in open(os.path.join(ROOT, 'docs/knowledge/zeri/B012-永宁通书-天集.md'), encoding='utf8') if re.match(r'^\| p\d+ \|', l)]
check(len(pdf) == 56 and all('已录' in l for l in pdf), f'PDF 覆盖 {len(pdf)} 行')
print(f'覆盖：docx 正文书页 0–264 共 {len(pages)} 行；前置 {len(front)} 行；PDF {len(pdf)} 页')

# ---------- S5：地集一方位定局与已收各书、推法逐格互核（s5_fangwei.py；白名单外不合即失败）
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import s5_fangwei
fw_ok, fw_bad = s5_fangwei.run()
check(fw_bad == 0, f'方位定局互核白名单外不合 {fw_bad} 格（详见 python3 -X utf8 -P -E s5_fangwei.py -v）')
check(fw_ok >= 3375, f'方位定局互核比格数 {fw_ok} 少于 3375（对照被删？）')
print(f'方位定局互核：比格通过 {fw_ok}，不通过 {fw_bad}')

# ---------- S6：疑误、异文结论不留空白
for p in COV + ['docs/sources/books/B012.md']:
    for i, line in enumerate(open(os.path.join(ROOT, p), encoding='utf8'), 1):
        if line.startswith('|') and re.search(r'照录待|待人工|待核|待查|未定', line):
            check(False, f'{p}:{i} 结论留空白：{line[:80]}')
print(f'自检：通过 {ok} 项，不通过 {fail} 项')
sys.exit(1 if fail else 0)
