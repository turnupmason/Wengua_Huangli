# B008 S7：卷六用事宜忌（及卷三至五可推的神煞）× 现行判定，2025-01-01～2028-12-31 逐日实算影响天数。
# 用法（仓库根目录）：
#   1) cd apps/huangli && npx --no-install tsx ../../docs/sources/scripts/B008-御定星历考原/dump_current.ts <草稿>/current.json
#   2) B008_D720=<草稿>/d720.json python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/check.py
#   3) python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/s7_compare.py <草稿>/current.json docs/rules/candidates/B008-yingxiang.md <草稿>/d720.json
# 「影响天数」＝本书该事所忌（本书有推法、可逐日算的项）落在现行综合评级「上吉／次吉」的天数——照本书改「忌即不取」时会变的天数；
# 「协纪说宜」＝其中现行《协纪》一票明说宜的天数（同源二书相反）。婚嫁用虚构新人（新郎辰、新娘酉），只为能出综合等级。
import json, os, re, sys
from collections import Counter, defaultdict
from datetime import date, timedelta

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
D = lambda p: json.load(open(os.path.join(ROOT, 'docs/sources/data', p), encoding='utf8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
cur = json.load(open(sys.argv[1], encoding='utf8'))
ys, rs, yo = D('B008-yueshen.json'), D('B008-rishen.json'), D('B008-yongshi.json')
SEASON = ['spring'] * 3 + ['summer'] * 3 + ['autumn'] * 3 + ['winter'] * 3


def cells(v):
    """月表单元 → (干支集合, 支集合, 干集合)。方位（东南、乾坤…）不是日，略去。"""
    out = (set(), set(), set())
    for t in (v if isinstance(v, list) else [v]):
        if not t: continue
        t = re.sub(r'（[^）]*）', '', t)
        gzs = re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', t)
        if gzs and ''.join(gzs) == t:
            out[0].update(gzs)
        elif all(ch in Z for ch in t):
            out[1].update(t)
        elif all(ch in G for ch in t):
            out[2].update(t)
    return out


MON = []  # (名, 月序 0–11 → cells)
for e in ys['monthly']:
    if not e.get('months'): continue
    names = [x for x in re.split(r'[（）、]', e['name']) if x and x != '六仪同位']
    if names[0] == '月害': names.remove('游祸')  # 月害「亦名游祸」与本卷游祸条名同法异（段 415–417 按），用事所忌游祸指后者
    MON.append((names, [cells(v) for v in e['months']]))
SEA = []
for e in ys['seasonal']:
    if e['name'] == '八龙七鸟九虎六蛇':
        for s, nm in zip(('spring', 'summer', 'autumn', 'winter'), ('八龙', '七鸟', '九虎', '六蛇')):
            SEA.append(([nm], {s: cells(e[s])}))
        continue
    SEA.append(([x for x in re.split(r'[（）、]', e['name']) if x], {s: cells(e[s]) for s in ('spring', 'summer', 'autumn', 'winter') if e.get(s)}))
DL = []
for e in rs['day_lists']:
    names = [x for x in re.split(r'[（）、]', e['name']) if x] + ([e['name'][:-1]] if e['name'].endswith('日') else [])
    DL.append((names, set(x for x in e['days'] if len(x) == 2), set(x[0] for x in e['days'] if len(x) == 2 and x[1] == '日')))
QW = {'立春': 7, '惊蛰': 14, '清明': 21, '立夏': 8, '芒种': 16, '小暑': 24, '立秋': 9, '白露': 18, '寒露': 27, '立冬': 10, '大雪': 20, '小寒': 30}  # 末节据 yiwu Y22 作小寒
LS = rs['changduan_xing']
SHANGSHUO = rs['shangshuo']['derived']
FANZHI = {'戌': 1, '亥': 1, '申': 2, '酉': 2, '午': 3, '未': 3, '辰': 4, '巳': 4, '寅': 5, '卯': 5, '子': 6, '丑': 6}
YUEYAN = '戌酉申未午巳辰卯寅丑子亥'  # 月厌正戌逆行（本书段 479–480）
MIXIU = set('虚昴星房')  # 密日＝太阳（日曜）值宿，本书卷五段 569（yiwu Y38）

# 逐日神煞
by_date = {d['date']: d for d in cur}
gz_idx = {g: i for i, g in enumerate(GZ)}
last_jie, hits = None, {}
for d in cur:
    m0, gz, s = d['monthNo'] - 1, d['gz'], SEASON[d['monthNo'] - 1]
    h = set()
    for names, cs in MON:
        c = cs[m0]
        if gz in c[0] or gz[1] in c[1] or gz[0] in c[2]: h.update(names)
    for names, ss in SEA:
        c = ss.get(s)
        if c and (gz in c[0] or gz[1] in c[1] or gz[0] in c[2]): h.update(names)
    for names, gzs, zs in DL:
        if gz in gzs or gz[1] in zs: h.update(names)
    h.add(d['jc'])
    h.add(gz[1] + '日'); h.add(gz[0] + '日')
    if d['jq'] in QW: last_jie = (d['jq'], d['date'])
    if last_jie and (date.fromisoformat(d['date']) - date.fromisoformat(last_jie[1])).days + 1 == QW[last_jie[0]]: h.add('气往亡')
    lm = abs(d['lm'])
    if d['ld'] in LS['long'].get(str(lm), []): h.add('长星')
    if d['ld'] in LS['short'].get(str(lm), []): h.add('短星')
    if d['tw']: h.add('土王用事后')
    if d['lj']: h.add(d['lj'][:2])  # 「四离日（明日春分）」→ 四离
    if d['ld'] == 1: h.update(['朔', '晦朔望'])
    if d['ld'] == 15: h.update(['望', '晦朔望', '每月十五日（人神在头）'])
    if d['ld'] == d['lmd']: h.update(['晦', '晦朔望'])
    if SHANGSHUO[d['ygz'][0]] == gz: h.add('上朔')
    shuo_zhi = GZ[(gz_idx[gz] - (d['ld'] - 1)) % 60][1]
    if d['ld'] == FANZHI[shuo_zhi]: h.add('反支')
    if d['ygz'] == gz: h.add('太岁同干支日')
    if d['xiu'] in MIXIU: h.add('密日')
    # 无翘＝厌后一辰（逆行，正月亥，与六合同位；据协纪卷六书页 220 定方向，yiwu Y24）
    if Z[(Z.index(YUEYAN[m0]) + 1) % 12] == gz[1]: h.add('无翘')
    hits[d['date']] = h

NOCALC = {'四杀': '本书卷四、五无「四杀日」推法', '周堂值夫、妇': '现行 R25 已提醒（按大小月数）', '日月蚀日': '须交食历表，本书无推法',
          '日游神所在之方': '是方位不是日', '灭日': '本书称今历无，须授时历积分', '没日': '同上', '伏社': '三伏社日未入现行事实（可推，未算）', '与结亲同': '见结婚姻'}

MAP = [  # 本书用事 → 现行入口（只对得上的）
    ('祭祀', ['jisi']), ('祭灶', ['jizao']), ('祈福', ['qifu']), ('修宫室', ['xiuzao']), ('修宫室', ['dongtu']), ('修宫室', ['shangliang']), ('修仓廪', ['cangku']),
    ('开渠', ['kaigou']), ('穿井', ['chuanjing']), ('修碓硙', ['andui']), ('上官赴任', ['shangren']), ('破屋坏垣', ['chaiwu']),
    ('补垣塞穴', ['zhuqiang']), ('伐木', ['famu']), ('移徙', ['banjia']), ('安床（附安置产室）', ['anchuang']), ('经络', ['anji']),
    ('裁衣', ['caiyi']), ('冠带', ['guanji']), ('入学', ['ruxue']), ('纳采问名', ['dinghun']), ('嫁娶', ['jiaqu']), ('张设宴乐', ['yanke']),
    ('求嗣', ['qiusi']), ('出行（附远回、乘船、登高）', ['chuxing']), ('出行（附远回、乘船、登高）', ['xingchuan']), ('渔猎（附捕捉）', ['diaoyu']),
    ('牧养（附纳畜）', ['maima']), ('牧养（附纳畜）', ['naquan']), ('种莳栽植', ['zaizhong']), ('开市', ['kaiye']), ('交易', ['qiyue']),
    ('酝酿', ['zaojiu']), ('纳财', ['shoucai']), ('进人口', ['yangzi']), ('疗病', ['qiuyi']), ('沐浴', ['muyu']), ('剃头', ['titou']),
    ('破土', ['pochou']), ('安葬', ['anzang']), ('纳表上章', ['shangshu']), ('上册受封', ['shoufeng']),
]
SUB = {('修宫室', 'xiuzao'): '（修造动土）', ('修宫室', 'dongtu'): '（修造动土）', ('修宫室', 'shangliang'): '（竖柱上梁）', ('出行（附远回、乘船、登高）', 'xingchuan'): '（乘船渡水）', ('牧养（附纳畜）', 'naquan'): '戌日忌纳犬'}
items = {e['name']: e for e in yo['items']}


def ji_terms(name, ev):
    e = items[name]
    out, skip = [], []
    for t in e.get('ji', []):
        if t == '与结亲同':
            out += [x for x in items['结婚姻']['ji']]
            continue
        pre = re.match(r'（([^）]*)）(.*)', t)
        if pre:  # 只对指定细目：修造动土→dongtu、乘船渡水→xingchuan
            if SUB.get((name, ev)) != f'（{pre.group(1)}）': continue
            out += [x for x in re.split('、', pre.group(2))]
            continue
        if t == '戌日忌纳犬':
            if ev == 'naquan': out.append('戌日')
            continue
        out.append(t if t == '每月十五日（人神在头）' else re.sub(r'（[^）]*）$', '', t))  # 「天赦（遇之不可渔猎…）」取神名
    if name == '张设宴乐': out = [t for t in out if t not in ('满', '闭')]  # 本条：「不忌四杀满闭日」
    return out


rows, detail = [], []
for name, evs in MAP:
    ev = evs[0]
    terms = ji_terms(name, ev)
    calc = [t for t in terms if t not in NOCALC and (t in {x for h in hits.values() for x in h})]
    nocalc = [t for t in terms if t not in calc]
    tier = Counter()
    hit_days = aff = aff_x = 0
    by_term = Counter()
    for d in cur:
        h = hits[d['date']] & set(calc)
        if not h: continue
        hit_days += 1
        lv, tr, xj = d['ev'][ev]
        if tr in ('上吉', '次吉'):
            aff += 1
            if xj == '宜': aff_x += 1
            by_term.update(h)
    rows.append((name, ev, len(terms), hit_days, aff, aff_x, '、'.join(f'{k}{v}' for k, v in by_term.most_common(6)), '、'.join(nocalc)))
# 单项神煞（候选 C02–C05）：对指定入口逐项算
SINGLE = [('C03 移徙忌九丑', 'banjia', '九丑'), ('C03 移徙忌月厌', 'banjia', '月厌'), ('C04 安葬忌复日', 'anzang', '复日'), ('C04 破土忌复日', 'pochou', '复日'),
          ('C04 安葬忌密日', 'anzang', '密日'), ('C04 破土忌密日', 'pochou', '密日'), ('C02 嫁娶忌月厌', 'jiaqu', '月厌'), ('C02 嫁娶忌厌对', 'jiaqu', '厌对'),
          ('C02 嫁娶忌无翘', 'jiaqu', '无翘'), ('C02 嫁娶忌八龙七鸟九虎六蛇', 'jiaqu', '八龙|七鸟|九虎|六蛇'), ('C02 嫁娶忌气往亡', 'jiaqu', '气往亡'),
          ('C20 天火（本书顺行）× 上梁', 'shangliang', '天火'), ('C21 地囊（本书历例表）× 动土', 'dongtu', '地囊'), ('C21 地囊（本书历例表）× 破土', 'pochou', '地囊')]
srows = []
for lab, ev, pat in SINGLE:
    ks = pat.split('|')
    hd = [d for d in cur if hits[d['date']] & set(ks)]
    aff = [d for d in hd if d['ev'][ev][1] in ('上吉', '次吉')]
    srows.append((lab, ev, len(hd), len(aff), sum(1 for d in aff if d['ev'][ev][2] == '宜')))

q_days = None
if len(sys.argv) > 3:  # check.py 以 B008_D720=<文件> 导出的协纪月表单格数据误（yiwu Y40）
    cellset = {(int(m.group(2)), m.group(3)) for x in json.load(open(sys.argv[3], encoding='utf8')) for m in [re.match(r'(\D+?)(\d+)月(..)', x)]}
    qd = [d for d in cur if (d['monthNo'], d['gz']) in cellset]
    q_days = (len(cellset), len(qd))
out = ['# B008《御定星历考原》× 现行判定 影响天数（脚本生成，勿手改）', '',
       f'> 由 `docs/sources/scripts/B008-御定星历考原/s7_compare.py` 生成；现行判定由 `dump_current.ts` 导出（规则集 1.29.0，{cur[0]["date"]}～{cur[-1]["date"]}，{len(cur)} 天）。AI 录入整理；创始人 2026-12-06 授权默认审定。',
       '> 「忌中」＝本书该事所忌（能逐日推的项）落到的天数；「影响」＝其中现行综合评级为上吉或次吉的天数（照本书「忌即不取」会变）；「协纪说宜」＝影响天数里现行《协纪》一票明说宜的（其余为协纪未提；现行上吉／次吉的日子协纪一票都不是忌）。',
       '', '## 一、卷六逐事', '', '| 本书用事 | 现行入口 | 忌项数 | 忌中 | 影响 | 协纪说宜 | 影响天数主要来自（项＋天） | 未计的忌项（理由见脚本 NOCALC） |', '|---|---|---|---|---|---|---|---|']
out += [f'| {a} | {b} | {c} | {d} | {e} | {f} | {g} | {h} |' for a, b, c, d, e, f, g, h in rows]
out += ['', '## 二、单项', '', '| 候选 | 入口 | 本书此项落到的天数 | 其中现行上吉／次吉 | 其中协纪说宜 |', '|---|---|---|---|---|']
out += [f'| {a} | {b} | {c} | {d} | {e} |' for a, b, c, d, e in srows]
if q_days: out += ['', f'## 三、协纪月表单格数据误（yiwu Y40）', '', f'{q_days[0]} 个「月×干支」格，2025–2028 落到 {q_days[1]} 天（这些天现行《协纪》一票所据的月表格与本书推法不合）。']
out += ['', '未计项：' + '；'.join(f'{k}：{v}' for k, v in NOCALC.items())]
open(sys.argv[2], 'w', encoding='utf8').write('\n'.join(out) + '\n')
for r in rows: print(*r[:6], r[6])
for r in srows: print(*r)
