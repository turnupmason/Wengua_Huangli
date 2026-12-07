# Merge the 60 per-year reading files into repo data files for B084.
import json, glob, re, collections, difflib, datetime, os, sys
S = os.path.dirname(os.path.abspath(__file__))
REPO = r'D:\Wengua_Huangli\.claude\worktrees\book-zeji-tongshu-fbd8ed'
OUT = os.path.join(REPO, 'docs', 'sources', 'data')
EXP = {r['d']: r for r in json.load(open(os.path.join(S, 'expected.json'), encoding='utf-8'))}
JQ = json.load(open(os.path.join(S, 'jq.json'), encoding='utf-8'))
F = json.load(open(os.path.join(S, 'feat.json'), encoding='utf-8'))
Z = '子丑寅卯辰巳午未申酉戌亥'; G = '甲乙丙丁戊己庚辛壬癸'
CN = '〇一二三四五六七八九十'
def cnum(s):
    s = s.strip()
    if s == '十': return 10
    if s.startswith('十'): return 10 + CN.index(s[1])
    if '十' in s: a, b = s.split('十'); return CN.index(a) * 10 + (CN.index(b) if b else 0)
    return CN.index(s)
CONV = lambda d: d.get('col') == '天星' and (d.get('book'), d.get('expected')) in (('咀', '觜'), ('翌', '翼'), ('嘴', '觜'))

years = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(S, 'out', '*.json')))]
assert [y['year'] for y in years] == list(range(1984, 2044))

# ---------- year headers ----------
SHA3 = {}
for g, s, zuo, xiang, bad in [('申子辰', '巳午未', '丙丁', '壬癸', '北南'), ('寅午戌', '亥子丑', '壬癸', '丙丁', '南北'),
                              ('亥卯未', '申酉戌', '庚辛', '甲乙', '西东'), ('巳酉丑', '寅卯辰', '甲乙', '庚辛', '东西')]:
    for b in g: SHA3[b] = (s, zuo, xiang, bad)
FUTIAN = dict(zip(G, ['离壬', '坎癸', '巽辛', '震庚', '坤乙', '乾甲', '兑丁', '艮丙', '乾甲', '坤乙']))
YAN = dict(zip('寅卯辰巳午未申酉戌亥子丑', '戌酉申未午巳辰卯寅丑子亥'))
XING = dict(zip(Z, '卯戌巳子辰申午丑寅酉未亥'))
HAI = dict(zip(Z, '未午巳辰卯寅丑子亥戌酉申'))
NAYIN = {}
NY = '海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 砂中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水'.split()
for i in range(60): NAYIN[G[i % 10] + Z[i % 12]] = NY[i // 2]

def norm_bz(s):  # 己/已/巳 are not distinguishable in the typeface: fold to 巳 only when used as a branch
    return re.sub(r'(?<=[建破厌刑害煞岁]在)[己已]', '巳', s)

def parse_year(h):
    t = norm_bz(h['text'].replace(' ', '').replace('\u3000', ''))
    g = lambda p: (m.group(1) if (m := re.search(p, t)) else None)
    return {
        '龙治水': g(r'([一二三四五六七八九十]+)龙治'), '得辛': g(r'([一二三四五六七八九十]+)日得辛'),
        '太岁': g(r'太岁在(.)'), '劫煞': g(r'劫煞在(.)'), '灾煞': g(r'灾煞在?(.)'), '岁煞(月煞)': g(r'[月岁]煞在(.)'),
        '坐煞': g(r'坐煞在?(..)'), '向煞': g(r'向煞在?(..)'), '浮天空亡': g(r'浮天[，,。]?空[，,。]?亡?[，,。]?在?[，,。]?(.[，,。]?.)'),
        '大利': g(r'大利(..)'), '不利': g(r'不[利得][，,]?(..)'),
        '岁破': g(r'[岁月]破在(.)'), '岁厌': g(r'[岁月]厌在?(.)'), '岁刑': g(r'[岁月][刑利]在(.)'), '岁害': g(r'[岁月]害在(.)'),
        '纳音': g(r'五行属[，,]?(...)'),
    }

def calc_year(y):
    l0 = [r for r in EXP.values() if r['lm'] == 1 and r['d'][:4] == str(y) and r['ld'] <= 12]
    l0.sort(key=lambda r: r['d'])
    gz = l0[0]['gz']
    first = lambda ch: next(r['ld'] for r in l0 if ch in r['gz'])
    yg, yz = G[(y - 4) % 10], Z[(y - 4) % 12]
    sha, zuo, xiang, bad = SHA3[yz]
    li = {'北南': '西东', '南北': '东西', '西东': '北南', '东西': '南北'}[bad]
    return {'龙治水': first('辰'), '得辛': first('辛'), '太岁': yz, '劫煞': sha[0], '灾煞': sha[1], '岁煞(月煞)': sha[2],
            '坐煞': zuo, '向煞': xiang, '浮天空亡': FUTIAN[yg], '大利': li, '不利': bad,
            '岁破': Z[(Z.index(yz) + 6) % 12], '岁厌': YAN[yz], '岁刑': XING[yz], '岁害': HAI[yz], '纳音': NAYIN[yg + yz]}

def same(k, a, b):
    if a is None: return False
    a = re.sub(r'[，,。]', '', str(a))
    if k in ('龙治水', '得辛'): return cnum(a) == b
    if k in ('大利', '不利'): return set(a) == set(b)
    if k == '纳音': return a.replace('缝', '锋').replace('腊', '蜡').replace('自', '白').replace('下', '上' if b == '屋上土' else '下')[:2] == b[:2]
    return a == b

year_rows = []
for y in years:
    p, c = parse_year(y['year_header']), calc_year(y['year'])
    year_rows.append({'year': y['year'], 'ganzhi': G[(y['year'] - 4) % 10] + Z[(y['year'] - 4) % 12],
                      'pdf_page': y['year_header']['pdf_page'], 'book_page': y['year_header'].get('book_page'),
                      'title': y['year_header']['title'], 'book': p, 'calc': c,
                      'mismatch': [k for k in c if not same(k, p.get(k), c[k])]})

# ---------- month headers ----------
MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
def mkey(title):
    t = title.replace(' ', '')
    m = re.match(r'(闰?)([正二三四五六七八九十一]+)月', t)
    return (m.group(1) + m.group(2)) if m else t
canon_text, canon_orig = {}, {}
by_month = collections.defaultdict(list)
for y in years:
    for m in y['months']:
        by_month[mkey(m['title']).lstrip('闰')].append(m)
fold = lambda s: re.sub(r'[\s，,。、]', '', s.replace('已', '巳').replace('己', '巳'))
for k, ms in by_month.items():
    cnt = collections.Counter(fold(m.get('text', '')) for m in ms if m.get('text'))
    canon_text[k] = cnt.most_common(1)[0][0]
    canon_orig[k] = norm_bz(re.sub(r'[\s，,。、]', '', next(m['text'] for m in ms if m.get('text') and fold(m['text']) == canon_text[k])))
def parse_month(t):
    g = lambda p: (mm.group(1) if (mm := re.search(p, t)) else None)
    return {'天道': g(r'天道行(.)'), '宜修造': g(r'宜修造(.+?)方'), '天德': g(r'天德(?:月德)?在(.)'),
            '天德合': g(r'天德(?:月德)?合在(.)') or g(r'天德在.合在(.)'), '月德': g(r'月德在(.)') or g(r'天德月德在(.)'),
            '月德合': g(r'月德(?:在.)?合在(.)') or g(r'天德月德合在(.)'), '开山立向宜': g(r'开山立向宜(.+?)方'),
            '月建': g(r'月建在(.)'), '月破': g(r'月破在(.)'), '月厌': g(r'月厌在(.)'), '月刑': g(r'月刑在(.)'), '月害': g(r'月害在(.)'),
            '劫煞': g(r'劫煞在(.)'), '灾煞': g(r'灾煞在(.)'), '月煞': g(r'月煞在(.)')}
month_canon = {k: {'text_fields': parse_month(canon_orig[k]), 'instances': len(by_month[k])} for k in MN}

month_rows, variants = [], []
for y in years:
    for m in y['months']:
        k = mkey(m['title'])
        title = re.sub(r'\s+', ' ', m['title'])
        tm = re.match(r'(闰?\s*[正二三四五六七八九十一]+月)\s*([大小]?)\s*(\S\S)?\s*[(（]?(.月)?', m['title'].replace(' ', ''))
        row = {'year': y['year'], 'pdf_page': m['pdf_page'], 'side': m.get('side'), 'book_page': m.get('book_page'),
               'title': title, 'note': m.get('note') or '', 'first': m.get('first_row'), 'last': m.get('last_row')}
        base = canon_text.get(k.lstrip('闰'))
        txt = fold(m.get('text', ''))
        if not txt: row['text_status'] = '空（无段落）'
        elif base and txt != base:
            ops = [(o, base[a:b], txt[c:d]) for o, a, b, c, d in difflib.SequenceMatcher(None, base, txt, autojunk=False).get_opcodes() if o != 'equal']
            row['text_variants'] = [f'{o}:「{x}」→「{z}」' for o, x, z in ops]
        month_rows.append(row)

# ---------- day table (book cells) ----------
mark_of, jq_book, diffs, notes_odd = {}, collections.defaultdict(list), [], []
for y in years:
    for m in y['months']:
        for k in m['marks']:
            ji, yi = k.get('ji', ''), k.get('yi', '')
            if ji in ('吉', '次吉', '[?]') and yi in ('', '忌葬', '忌葬埋', '忌埋葬'):
                mark_of[k['d']] = (ji, yi)
            elif yi in ('忌葬', '忌葬埋') and not ji:
                mark_of[k['d']] = (ji, yi)
            else:
                notes_odd.append({'d': k['d'], 'ji': ji, 'yi': yi, 'note': k.get('note', '非宜忌标注（错位）')})
                if re.match(r'^(立春|雨水|惊蛰|春分|清明|谷雨|立夏|小满|芒种|夏至|小暑|大暑|立秋|处暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至|小寒|大寒)', yi + ji):
                    jq_book[k['d']].append((yi + ji, '印在吉日／忌宜栏'))
        for j in m['jieqi']:
            if j['book'] not in [x[0] for x in jq_book[j['d']]]:
                jq_book[j['d']].append((j['book'], j.get('note', '')))
        for d in m['diffs']:
            if CONV(d): continue
            diffs.append({'year': y['year'], **d})
conv_count = sum(1 for y in years for m in y['months'] for d in m['diffs'] if CONV(d))

# 伏、寒食 computed
def fu_days(year):
    xz = next(d for d, v in JQ.items() if d.startswith(str(year)) and v['name'] == '夏至')
    lq = next(d for d, v in JQ.items() if d.startswith(str(year)) and v['name'] == '立秋')
    geng = lambda start, n: [d for d in sorted(EXP) if d >= start and EXP[d]['gz'][0] == '庚'][n - 1]
    return {geng(xz, 3): '初伏', geng(xz, 4): '中伏', geng(lq, 1): '末伏'}
extra = {}
for yy in range(1984, 2044):
    extra.update(fu_days(yy))
    qm = next(d for d, v in JQ.items() if d.startswith(str(yy)) and v['name'] == '清明')
    extra[(datetime.date.fromisoformat(qm) - datetime.timedelta(days=1)).isoformat()] = '寒食(清明前一日)'

JQN = '立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split()
jq_cmp = []
rng = (years[0]['months'][0]['first_row'], years[-1]['months'][-1]['last_row'])
for d, v in sorted(JQ.items()):
    if not (rng[0] <= d <= rng[1]): continue
    near = [(dd, t) for dd in [d] + [(datetime.date.fromisoformat(d) + datetime.timedelta(days=k)).isoformat() for k in (-4, -3, -2, -1, 1, 2, 3, 4)]
            for t, _ in jq_book.get(dd, []) if t[:2] == v['name'][:2] or (t[:1] == v['name'][:1] and t[1:2] in '风署分')]
    bd, bt = (near[0] if near else (None, None))
    zf = lambda c: c.replace('己', '巳').replace('已', '巳')
    if not bt and jq_book.get(d):
        bd, bt = d, jq_book[d][0][0]
        st = 'name'  # a 节气 cell on the right day but with a wrong/misprinted name
    else:
        st = 'missing' if not bt else ('ok' if bd == d and (len(bt) == 2 or zf(bt[2:3]) in (v['zhi'], '')) else ('day' if bd != d else 'zhi'))
    jq_cmp.append({'d': d, 'name': v['name'], 'calc_time': v['time'], 'calc_zhi': v['zhi'], 'book_d': bd, 'book': bt, 'status': st})
# book 节气-column texts not matched to a real jieqi (wrong names, 伏, 寒食)
used = {(c['book_d'], c['book']) for c in jq_cmp if c['book']}
other_jq = [{'d': d, 'book': t, 'calc_extra': extra.get(d, ''), 'note': n} for d, lst in sorted(jq_book.items()) for t, n in lst if (d, t) not in used]

# reconstruct per-day book table
book_month = {}
for r in month_rows:
    if not r['first']: continue
    d = datetime.date.fromisoformat(r['first'])
    while d.isoformat() <= r['last']:
        book_month[d.isoformat()] = re.sub(r'\s', '', r['title']).split('(')[0].split('（')[0]; d += datetime.timedelta(days=1)
dmap = collections.defaultdict(dict)
for x in diffs:
    if x['col'] in ('星期', '农历', '干支', '五行', '建除', '天星', '时辰', '公历'): dmap[x['d']][x['col']] = x['book']
lines = ['公历\t农历月(书)\t星期\t农历\t干支\t五行\t建除\t天星\t时辰\t吉日\t忌宜\t节气(书)\t书印异于推算']
cols = [('星期', 'w'), ('农历', 'lds'), ('干支', 'gz'), ('五行', 'ny'), ('建除', 'zx'), ('天星', 'xiu'), ('时辰', 'zi')]
for d in sorted(book_month):
    e = EXP[d]; dd = dmap.get(d, {})
    cells = []
    for c, k in cols:
        v = e[k] if k != 'lds' else e['lds'].replace('初', '') if e['ld'] <= 10 else e['lds']
        cells.append(dd.get(c, v))
    ji, yi = mark_of.get(d, ('', ''))
    jt = '／'.join(t for t, _ in jq_book.get(d, []))
    lines.append('\t'.join([d, book_month[d]] + cells + [ji, yi, jt, '；'.join(f'{c}:{b}' for c, b in dd.items())]))
open(os.path.join(OUT, 'B084-rili.tsv'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')

# ---------- selection-rule fit ----------
GOODX = set('房尾箕斗室壁胃毕井张轸')
CH = lambda b: Z[(Z.index(b) + 6) % 12]
SH3 = {b: s for g, s in [('申子辰', '巳午未'), ('寅午戌', '亥子丑'), ('亥卯未', '申酉戌'), ('巳酉丑', '寅卯辰')] for b in g}
def lmz(d):
    return Z[(abs(F[d]['lm']) + 1) % 12]  # lunar month by modern calc (book titles have typesetting slips)
def rule(d, month_of=lmz, yan12=True):
    f = F[d]; m = month_of(d); dz = f['dz']
    if f['zx'] not in '除定执危成开' or f['xiu'] not in GOODX: return False
    if dz in (CH(m), XING[m], HAI[m]) or dz in SH3[m] or f['lijue']: return False
    if YAN[m] == dz and (yan12 or m != '丑'): return False
    return True
cov = [d for d in book_month if d in F]
ji_days = {d for d, (j, y) in mark_of.items() if j in ('吉', '次吉', '[?]')}
def fit(fn):
    P = {d for d in cov if fn(d)}
    return {'pred': len(P), 'marked': len(ji_days), 'hit': len(P & ji_days), 'marked_not_pred': len(ji_days - P), 'pred_not_marked': len(P - ji_days)}
fits = {
    'A 黄道六日+十一吉宿（无避忌）': fit(lambda d: F[d]['zx'] in '除定执危成开' and F[d]['xiu'] in GOODX),
    'B A+避节气月之破刑害厌劫灾月煞+四离四绝': fit(lambda d: rule(d, month_of=lambda x: F[x]['mz'])),
    'C A+避农历月之破刑害厌劫灾月煞+四离四绝': fit(rule),
    'D C 但十二月不避月厌亥': fit(lambda d: rule(d, yan12=False)),
    'E D 且二月不用丑日': fit(lambda d: rule(d, yan12=False) and not (abs(F[d]['lm']) == 2 and F[d]['dz'] == '丑')),
}
zang = [d for d, (j, y) in mark_of.items() if '葬' in y]
zang_fit = {'忌葬标注': len(zang), '其中斗或井宿': sum(F[d]['xiu'] in '斗井' for d in zang if d in F),
            '吉日中斗井宿而未标忌葬': sum(1 for d in ji_days if d in F and F[d]['xiu'] in '斗井' and d not in zang)}

meta = {'source': 'B084 张清邦编著《择吉通书 1984—2043》，中国统计出版社 1993 年 4 月第 1 版（前言 1992 年孟秋），ISBN 7-5037-1039-X',
        'file': '择吉通书.pdf（创始人本机 Desktop\\Huangli\\Recorded\\），484 页扫描无文字层，sha256 79624760a2191df2c140af11ed65ae256703b272e55a1431add44e3627ea4fac',
        'status': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
        'method': '逐页 2.6× 看图（左右半页分切），与 lunar-javascript 1.7.7 推算表逐格比对；书与推算相同的格不另记，不同的格逐条记入 diffs。B084-rili.tsv 为据此还原的书印逐日表。',
        'convention': f'书中天星栏「觜」一律印「咀」、「翼」一律印「翌」（共 {conv_count} 格），视为本书用字，不列入 diffs；还原表照推算写觜、翼。己／已／巳 字形难分，作地支处一律作巳。'}
json.dump({'meta': meta, 'years': year_rows, 'month_canon': month_canon, 'months': month_rows,
           'marks': [{'d': d, 'ji': j, 'yi': y} for d, (j, y) in sorted(mark_of.items())],
           'misplaced_cells': notes_odd, 'jieqi_check': jq_cmp, 'jieqi_column_other': other_jq,
           'diffs': diffs, 'selection_fit': fits, 'zang_fit': zang_fit,
           'page_notes': [{'year': y['year'], **n} for y in years for n in y['page_notes']],
           'uncertain': [{'year': y['year'], 'text': u} for y in years for u in y['uncertain']]},
          open(os.path.join(OUT, 'B084-jiri.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('days', len(lines) - 1, 'marks', len(mark_of), 'diffs', len(diffs), 'conv', conv_count)
print(json.dumps(fits, ensure_ascii=False, indent=0)); print(zang_fit)
print('year mismatches', [(r['year'], r['mismatch']) for r in year_rows if r['mismatch']])
print('jq status', collections.Counter(c['status'] for c in jq_cmp))
print('canon', json.dumps(month_canon, ensure_ascii=False)[:1500])
