# Build j32.json from juan/j32.txt (卷三十二 日表). Run: python -W ignore j32_build.py
import json, re, os, sys
sys.stdout.reconfigure(encoding='utf-8')
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lines = open(os.path.join(S, 'juan', 'j32.txt'), encoding='utf-8').read().split('\n')

G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]

# ---- parse tables ----
tables = []; cur = None
for ln in lines:
    m = re.match(r'\[(\d+)\] <表', ln)
    if m: cur = {'block': int(m.group(1)), 'rows': []}; continue
    if ln.strip() == '</表>': tables.append(cur); cur = None; continue
    if cur is not None and ln.startswith('  |'):
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if cells and cells[0] == '' and len(cells) >= 2 and cells[1]: cells = cells[1:]  # 己巳 table has an empty lead column
        cur['rows'].append(cells)

# OCR fixes applied to 神煞 cells (each logged once in notes "OCR 校正")
FIX = [('夭', '天'), ('矢', '天'), ('开牢', '天牢'), ('竝不遇', '五不遇'), ('米雀', '朱雀'), ('大官', '天官'),
       ('天艺', '天乙'), ('貴', '贵'), ('贪', '贵'), ('贵从', '贵人'), ('天荆', '天刑'), ('E堂', '玉堂'), ('玉常', '玉堂')]
NAMES = ['天乙贵人', '天官贵人', '福星贵人', '日禄', '喜神', '日马', '日建', '日合', '日破', '日害', '日刑', '五不遇',
         '路空', '旬空', '青龙', '明堂', '天刑', '朱雀', '金匮', '宝光', '白虎', '玉堂', '天牢', '玄武', '司命', '勾陈', '天堂']
JI = {'天乙贵人', '天官贵人', '福星贵人', '日禄', '喜神', '日马', '日建', '日合', '青龙', '明堂', '金匮', '宝光', '玉堂', '司命'}
XIONG = {'日破', '日害', '日刑', '五不遇', '路空', '旬空', '天刑', '朱雀', '白虎', '天牢', '玄武', '勾陈'}

def tok(raw):
    s = re.sub(r'[\s.\-\'"、，,■•‘’]', '', raw)
    for a, b in FIX: s = s.replace(a, b)
    out = []
    while s:
        for n in NAMES:
            if s.startswith(n): out.append(n); s = s[len(n):]; break
        else: raise ValueError('unparsed: ' + raw + ' -> ' + s)
    return out

# ---- rules from 卷七 (B007-p269-305.json) ----
HD = ['青龙', '明堂', '天刑', '朱雀', '金匮', '宝光', '白虎', '玉堂', '天牢', '玄武', '司命', '勾陈']
HD_START = {'寅': 0, '申': 0, '卯': 2, '酉': 2, '辰': 4, '戌': 4, '巳': 6, '亥': 6, '子': 8, '午': 8, '丑': 10, '未': 10}
YANG = '未申酉亥丑子丑寅卯巳'; YIN = '丑子亥酉未申未午巳卯'
TIANGUAN = ['酉', '申', '子', '亥', '卯', '寅', '午', '巳', '丑未', '辰戌']
LU = '寅卯巳午巳午申酉亥子'; XI = '寅戌申午辰寅戌申午辰'
MA = {'申': '寅', '子': '寅', '辰': '寅', '寅': '申', '午': '申', '戌': '申', '巳': '亥', '酉': '亥', '丑': '亥', '亥': '巳', '卯': '巳', '未': '巳'}
HE = dict(zip(Z, '丑子亥戌酉申未午巳辰卯寅')); HAI = dict(zip(Z, '未午巳辰卯寅丑子亥戌酉申'))
XING = dict(zip(Z, '卯戌巳子辰申午丑寅酉未亥'))

def hstem(g, h): return (2 * (g % 5) + h) % 10  # 五鼠遁

def expected(d):
    g, z = d % 10, d % 12; xun_kong = {(d - d % 10 + 10) % 12, (d - d % 10 + 11) % 12}
    res = []
    for h in range(12):
        hs, hz = hstem(g, h), Z[h]; e = []
        if hz in (YANG[g] + YIN[g]): e.append('天乙贵人')
        if hz in TIANGUAN[g]: e.append('天官贵人')
        if hs // 2 == (g // 2 + 1) % 5 and hs % 2 == g % 2: e.append('福星贵人')  # 日干所生同性时干
        if hz == LU[g]: e.append('日禄')
        if hz == XI[g]: e.append('喜神')
        if hz == MA[Z[z]]: e.append('日马')
        if h == z: e.append('日建')
        if hz == HE[Z[z]]: e.append('日合')
        if h == (z + 6) % 12: e.append('日破')
        if hz == HAI[Z[z]]: e.append('日害')
        if hz == XING[Z[z]]: e.append('日刑')
        if hs // 2 == (g // 2 + 3) % 5 and hs % 2 == g % 2: e.append('五不遇')  # 时干克日干
        if hs >= 8: e.append('路空')  # 截路空亡：五鼠遁得壬癸
        if h in xun_kong: e.append('旬空')
        e.append(HD[(h - HD_START[Z[z]]) % 12])
        res.append(e)
    return res

# ---- 六十日时辰定局 ----
day_tabs = [t for t in tables if t['rows'] and '日十二时' in t['rows'][0][0]]
shichen = {}; dev = []
for t in day_tabs:
    day = t['rows'][0][0][:2]
    shichen[day] = {'block': t['block'], 'rows': t['rows'][1:]}
assert len(day_tabs) == 59 and '壬子' not in shichen, sorted(shichen)

out_days = {}
SPECIAL = {}
for d, name in enumerate(JZ):
    exp = expected(d)
    hours = []
    if name == '壬子':
        lost = shichen['辛亥']['rows'][10:]  # 辛亥 table's 戌/亥 rows actually belong to 壬子 (page lost)
        for h in range(12):
            if h >= 10:
                raw = lost[h - 10][1]; ts = tok(raw); src = 'printed (under 辛亥 table [3961])'
            else:
                raw = None; ts = exp[h]; src = 'reconstructed from 卷七 rules; page lost in OCR edition'
            hours.append((h, raw, ts, src))
    else:
        rows = shichen[name]['rows']
        assert len(rows) == 12, name
        for h, r in enumerate(rows):
            assert r[0].startswith(Z[h] + '时') or r[0].startswith(Z[h] + '吋'), (name, r)
            raw = r[1]
            if name == '辛亥' and h >= 10:
                hours.append((h, raw, exp[h], 'reconstructed: printed cell "%s" belongs to 壬子' % raw)); continue
            hours.append((h, raw, tok(raw), 'printed'))
    rec = []
    for h, raw, ts, src in hours:
        ts = ['玉堂' if x == '天堂' else x for x in ts]
        miss = [x for x in exp[h] if x not in ts]; extra = [x for x in ts if x not in exp[h]]
        if miss or extra: dev.append((name, Z[h], raw, miss, extra))
        cell = {'hour': G[hstem(d % 10, h)] + Z[h], 'shi': Z[h] + '时',
                'ji': [x for x in ts if x in JI], 'xiong': [x for x in ts if x in XIONG], 'verdict': None}
        if raw is not None: cell['printed'] = raw
        if src != 'printed': cell['source'] = src
        if miss or extra: cell['flag'] = {'missing_vs_rule': miss, 'extra_vs_rule': extra}
        rec.append(cell)
    out_days[name] = rec

print('deviations (printed vs 卷七 rules):')
for x in dev: print(' ', x)

# ---- 贵登天门时定局 ----
gd_tabs = [t for t in tables if t['rows'] and '后日' in t['rows'][0][0] and '用' not in t['rows'][0][0]]
QI = ['雨水', '春分', '谷雨', '小满', '夏至', '大暑', '处暑', '秋分', '霜降', '小雪', '冬至', '大寒']
guideng = {}
for t in gd_tabs:
    sec = None; stem = None
    for r in t['rows']:
        if not any(r): continue
        if '后日' in r[0]:
            sec = r[0][:2]; jiang = Z[(11 - QI.index(sec)) % 12]
            guideng[sec] = {'block': t['block'], 'heading': sec + '后日躔在' + jiang + '宫', 'heading_printed': r[0], 'jiang': jiang, 'rows': []}; continue
        c0 = re.sub(r'[.\s]', '', r[0]).replace('H', '日').replace('己时', '巳时')
        m = re.match(r'(?:([甲乙丙丁戊己庚辛壬癸])日)?(.)时', c0)
        if m.group(1): stem = m.group(1)
        c1 = re.sub(r'[\-\s]', '', r[1]).replace('加于', '加子').replace('加ai', '加丑')
        c2 = r[2].replace('貴', '贵').replace('實', '贵').replace('変', '亥')
        guideng[sec]['rows'].append({'day': stem, 'shi': m.group(2), 'jiang_jia': c1, 'gui': c2, 'printed': r})

# ---- 四大吉时定局 ----
sd_tabs = [t for t in tables if t['rows'] and '用' in t['rows'][0][0] and '后日' in t['rows'][0][0]]
sida = {}
for t in sd_tabs:
    head = t['rows'][0][0]; sec = head[:2]; use = head[-5:-1]
    rows = {}
    for r in t['rows'][1:]:
        k = {'TH': '丁日', 'T0': '丁日', '戌庚日': '戊庚日'}.get(r[0], r[0])
        cells = [re.sub(r'[•,]', '', c) for c in r[1:]]
        cells = [c.replace('滕', '腾').replace('媵', '腾').replace('勝', '腾').replace('臓', '腾').replace('腫', '腾')
                 .replace('膛', '腾').replace('謄', '腾').replace('龔', '巽').replace('了', '丁').replace('庆', '庚')
                 .replace('坤太阳', '坤太阴').replace('艮太后', '艮天后') for c in cells]  # 太阳/太后 非天将名；按天将核算定
        rows[k] = cells
    sida[sec] = {'block': t['block'], 'heading': sec + '后日躔在' + head[6] + '宫用' + use + '时', 'heading_printed': head, 'use': use, 'rows': rows}

GD_FLAGS = {
    '小满': ['丙日戌时「阳贵酉加亥」：B007 表把戌列在夕（并疑当作申）；本卷作阳贵酉，合公式，B007 之疑由此可解：戌为丙日阳贵时'],
    '夏至': ['戊日亥时印「阳贵未加亥」：戊阳贵丑、阴贵未，当作「阴贵」[?]；B007 作夕亥，合'],
    '秋分': ['丁日辰时印「阴贵亥加亥」：丁阳贵亥、阴贵酉，当作「阳贵」[?]；B007 作旦辰，合'],
    '小雪': ['甲日子时「阴贵丑加亥」合公式（寅将+亥-丑=子）；B007 印亥，B007 已疑当作子，本卷证之',
             '本卷无壬日；按公式壬日阴贵巳加亥得申时，B007 有「壬 夕申」。本卷缺此行（与下行癸日申时同时，疑排印/OCR 并去）'],
    '冬至': ['癸日酉时印「阴贵巳加亥」：癸阴贵卯，且丑将加酉则卯加亥，当作「阴贵卯加亥」[?]（巳为阳贵，上行未时已用）；B007 作夕酉，合'],
    '大寒': ['丁日寅时印「阳贵酉加亥」：丁阴贵酉，当作「阴贵」[?]；B007 作夕寅，合'],
}
for k, v in GD_FLAGS.items(): guideng[k]['flags'] = v
SD_FLAGS = {
    '夏至': ['本节四时（艮寅巽巳坤申乾亥）各日一律取阳贵（昼贵）推得；而同中气贵登天门表以亥为夜。乾时用阳贵存疑',
             '丙日坤印「太常」：阳贵推得朱雀（同行巽亦朱雀），太常乃阴贵之值；与本节其余各日用阳贵不一 [?]'],
    '冬至': ['癸日坤印「太阴」：坤（申）本节用阳贵，阳贵推得太常（阴贵得朱雀），两不合 [?]'],
    '大寒': ['戊庚日辛印「太常」、己日辛印「白虎」：本节辛（戌）用阴贵，戊庚应得白虎、己应得太常——两格互换 [?]'],
    '春分': ['乙日坤 OCR「太阳」→太阴（阳贵推得太阴）；丙日艮 OCR「太后」→天后（阴贵推得天后）'],
}
for k, v in SD_FLAGS.items(): sida[k]['flags'] = v

out = {
    'source': '《钦定协纪辨方书》卷三十二 日表（中医古籍出版社2012 OCR 文本 juan/j32.txt）',
    'intro_block': 3627,
    'shichen': out_days,
    'shichen_meta': {
        'table': '六十日时辰定局', 'block_range': [3634, 4024],
        'note': ('本版每日一表，只印「X时」与神煞名，不印时干支、不印吉凶断语：hour 为按五鼠遁推出的时干支（甲己日甲子时起，乙庚丙子，丙辛戊子，'
                 '丁壬庚子，戊癸壬子），verdict 一律 null（原书未印或本版未录）。ji/xiong 按名目分：吉=贵人禄马喜神日建日合与六黄道；'
                 '凶=破害刑五不遇路空旬空与六黑道。日建本书排在吉神一侧（黄道名之前）。printed=印本原格（未改）。'
                 '凡与卷七起例不合之格加 flag（印本照录，不改）。壬子日整表缺（OCR 本漏一页），其戌亥二格误接在辛亥表末；壬子子至酉十格与辛亥戌亥二格按卷七起例重建，source 注明。'),
        'blocks': {k: v['block'] for k, v in shichen.items()}},
    'guideng': {'table': '贵登天门时定局', 'block_range': [4026, 4113],
                'note': 'jiang=该中气后太阳所在宫(月将)；每行：日干、时、「月将X加时」、「阳/阴贵Y加亥」。行首无日干者承上行日干。',
                'sections': guideng},
    'sida': {'table': '四大吉时定局', 'block_range': [4146, 4177],
             'note': '每格=该时所临天将（十二天将）。戊庚同贵人，合为一行。时与地支对应：甲丙庚壬=卯午酉子，艮巽坤乾=寅巳申亥，癸乙丁辛=丑辰未戌（据天将核算得出，见 notes）。',
             'sections': sida},
}
json.dump(out, open(os.path.join(S, 'notes2', 'j32.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('written; days', len(out_days), 'guideng sections', len(guideng), 'sida sections', len(sida))
