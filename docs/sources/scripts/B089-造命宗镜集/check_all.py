"""B089《造命宗镜集》全部机读表总自检（S5，2026-12-14）。

用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B089-造命宗镜集/check_all.py [仓库根]
四步，结果逐表打印，最后输出 Markdown 汇总表（贴进 docs/sources/books/B089/zijian.md）：
  一、格数：每份 JSON 的叶格（非空标量）数、空格（null）数与写死的期望值比对；主表行数断言。
  二、干支合法：扫全部字符串里前后不接干支卦名的「干＋支」二字，阴阳不配的报错；
      本书用作「干、支两字并列」的写法（如二十四时「甲卯」、贵到离宫「辛午」＝辛日午日）列白名单并注段号。
  三、推法：调用已有生成／自检脚本（--check 或自检模式），汇总退出码；会重写 JSON 的生成脚本先存字节、跑完比对内容、再还原字节。
      另补本脚本内推法：浑天纳甲、旬戊己、十干寄宫、天贼通书排法、黄道时青龙起法。
  四、他书互核：与 docs/sources/data/ 已收各书同表、apps/huangli/server 只读排法逐格比，计同／异。
退出码：一至三步有错为 1；第四步的「异」是书与书口径不同，只计数不算错。
"""
import glob, hashlib, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
HERE = pathlib.Path(__file__).resolve().parent
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [G[i % 10] + Z[i % 12] for i in range(60)]
MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
T2S = str.maketrans('黃鐘呂夾賓則應無陰陽濕風熱紀穀離兌滿處從監堅驚蟄種審靜順溫雲漸發', '黄钟吕夹宾则应无阴阳湿风热纪谷离兑满处从监坚惊蛰种审静顺温云渐发')
L = lambda name: json.loads((DATA / name).read_text(encoding='utf-8'))
errors = []
summary = {}  # 文件 → dict

# ---------------- 一、格数
# 叶格数、空格数（2026-12-14 首次跑出后写死；JSON 改动须同步改这里并在盘点里说明）
EXPECT = {
    'B089-j11-zayong.json': (3533, 0), 'B089-j12-shensha.json': (5814, 26), 'B089-liuren-tables.json': (302, 0),
    'B089-p5311-5345-zaozang.json': (208, 0), 'B089-p5347-5401-yongshi.json': (126, 0), 'B089-p5651-6386-qimen.json': (511, 0),
    'B089-qimen-tables.json': (2104, 0), 'B089-五天气化运.json': (573, 25), 'B089-五气生胎养.json': (249, 0),
    'B089-卦气候爻.json': (699, 6), 'B089-卷三-透地六十龙.json': (1077, 0), 'B089-卷五-命前禄前五辰.json': (1233, 0),
    'B089-卷五-真贵人禄马六十年.json': (712, 0), 'B089-卷五卷六-定局.json': (11568, 0), 'B089-卷六-起造吉凶日.json': (854, 0),
    'B089-卷十-兵占日表.json': (1164, 0), 'B089-卷四-玄应分金120.json': (1445, 0), 'B089-律吕.json': (105, 0),
    'B089-洪范墓运.json': (368, 6), 'B089-浑天五气.json': (1263, 0), 'B089-补录表.json': (703, 17),
    'B089-运气司天.json': (409, 20),
}
# 主表行数（文件, 取值路径, 期望长度）
SHAPE = [
    ('B089-j12-shensha.json', ['shensha'], 108), ('B089-j11-zayong.json', ['yongshi'], 55), ('B089-j11-zayong.json', ['shensha_yue'], 56),
    ('B089-卷四-玄应分金120.json', ['分金'], 60), ('B089-卷四-玄应分金120.json', ['格'], 120), ('B089-卷五-命前禄前五辰.json', ['命前五辰'], 60),
    ('B089-卷五-命前禄前五辰.json', ['禄前五辰'], 10), ('B089-卷五-真贵人禄马六十年.json', ['表'], 60), ('B089-卷三-透地六十龙.json', ['序列'], 259),
    ('B089-卷三-透地六十龙.json', ['龙'], 59), ('B089-qimen-tables.json', ['日家奇门八门'], 60), ('B089-qimen-tables.json', ['节气三元局'], 24),
    ('B089-qimen-tables.json', ['十八局'], 18), ('B089-卦气候爻.json', ['四正卦分爻'], 24), ('B089-卦气候爻.json', ['辟卦候爻'], 72),
    ('B089-律吕.json', ['十二律'], 12), ('B089-运气司天.json', ['五运'], 10), ('B089-运气司天.json', ['司天在泉'], 6),
    ('B089-卷五卷六-定局.json', ['岁贵人升殿', '推_逐年月升殿'], 144), ('B089-卷六-起造吉凶日.json', ['竖造吉凶日定局', '逐月'], 12),
    ('B089-p5311-5345-zaozang.json', ['拆屋吉日', 'data'], 35), ('B089-p5311-5345-zaozang.json', ['監造吉日', 'data'], 22),
    ('B089-p5347-5401-yongshi.json', ['五不遇時', 'data'], 10), ('B089-liuren-tables.json', ['十二月将'], 12),
    ('B089-补录表.json', ['六壬吉凶神杀', '表'], 98), ('B089-卷五卷六-定局.json', ['雷霆', '传音（日→凶宫）'], 60),
]


def leaves(o):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from leaves(v)
    elif isinstance(o, list):
        for v in o:
            yield from leaves(v)
    else:
        yield o


files = sorted(p.name for p in DATA.glob('B089-*.json'))
for f in files:
    d = L(f)
    lv = list(leaves(d))
    n, nn = sum(x is not None for x in lv), sum(x is None for x in lv)
    exp = EXPECT.get(f)
    ok = exp == (n, nn)
    if not ok:
        errors.append(f'{f}: 叶格 {n}／空 {nn}，期望 {exp}')
    summary[f] = {'格': f'{n}（空 {nn}）' + ('' if ok else ' ✗'), '干支错': 0, '推法': [], '互核': []}
assert set(EXPECT) == set(files), f'EXPECT 与目录不符：{set(EXPECT) ^ set(files)}'
for f, path, n in SHAPE:
    o = L(f)
    for k in path:
        o = o[k]
    if len(o) != n:
        errors.append(f'{f} {"/".join(path)}：{len(o)} 行，期望 {n}')

# ---------------- 二、干支合法
B = G + Z + '乾坤艮巽'
RX = re.compile(f'(?<![{B}])([{G}])([{Z}])(?![{B}山向方宫宮位上下])')
# (文件, 二字, 出现次数, 理由)
WHITE = {
    ('B089-j12-shensha.json', '辛申'): '洪范五行列山「辛申」为两山（¶1503 起；起例字串）',
    ('B089-j12-shensha.json', '丁戌'): '地崩腾诀原文「年丁戌年」，丁、戌两字分属（¶11307 原文照录）',
    ('B089-p5347-5401-yongshi.json', '甲卯'): '二十四时干支并列「甲卯」等为一对时刻名（¶5373）',
    ('B089-p5347-5401-yongshi.json', '乙辰'): '同上', ('B089-p5347-5401-yongshi.json', '庚酉'): '同上', ('B089-p5347-5401-yongshi.json', '辛戌'): '同上',
    ('B089-p5651-6386-qimen.json', '辛申'): '天门地户原文「從辛申在甲酉戌」为方位串（¶5989 一带原文照录）',
    ('B089-五天气化运.json', '庚未'): '原文「丙丁、庚未、申亥年月」为干、支并列（¶845 一带）',
    ('B089-卷五卷六-定局.json', '辛午'): '贵到离宫「宜辛午日引出」＝辛日、午日（¶4250）',
    ('B089-卷五卷六-定局.json', '辛戌'): '贵人到方引合时、差方三合方以山名「辛戌」「甲卯」「乙辰」「庚酉」记方位（¶4320–4390）',
    ('B089-卷五卷六-定局.json', '甲卯'): '同上', ('B089-卷五卷六-定局.json', '乙辰'): '同上', ('B089-卷五卷六-定局.json', '庚酉'): '同上',
    ('B089-卷十-兵占日表.json', '丙巳'): '鲁都歌注里说明「段 1782 读作丙巳、己戌」为十干所居（干→支），非干支日',
    ('B089-卷十-兵占日表.json', '己戌'): '同上',
    ('B089-补录表.json', '戊丑'): '六壬直符「戊丑、巳午、庚未」＝戊日丑、己日午、庚日未（¶8255 干→支对照）',
    ('B089-补录表.json', '庚未'): '同上', ('B089-补录表.json', '己午'): '同上', ('B089-补录表.json', '壬酉'): '同上',
    ('B089-补录表.json', '戊巳'): '稼穑煞「戊巳日」＝戊己日（¶8271，巳为己之讹）',
}
for f in files:
    bad = {}
    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                walk(k); walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
        elif isinstance(o, str):
            for m in RX.finditer(o):
                if (G.index(m.group(1)) - Z.index(m.group(2))) % 2:
                    bad[m.group(0)] = bad.get(m.group(0), 0) + 1
    walk(L(f))
    real = {k: v for k, v in bad.items() if (f, k) not in WHITE}
    summary[f]['干支错'] = sum(real.values())
    summary[f]['白名单'] = sum(v for k, v in bad.items() if (f, k) in WHITE)
    if real:
        errors.append(f'{f}: 阴阳不配干支 {real}')

# ---------------- 三、推法
RUNS = [
    ('check_01_yuanben_yunqi.py', [], ['B089-律吕.json', 'B089-卦气候爻.json', 'B089-浑天五气.json', 'B089-五天气化运.json', 'B089-五气生胎养.json', 'B089-运气司天.json', 'B089-洪范墓运.json']),
    ('mk_j3-5_fenjin_toudi_guiren.py', ['--check'], ['B089-卷三-透地六十龙.json', 'B089-卷四-玄应分金120.json', 'B089-卷五-命前禄前五辰.json', 'B089-卷五-真贵人禄马六十年.json']),
    ('mk_j5-6_dingju.py', ['--check'], ['B089-卷五卷六-定局.json', 'B089-卷六-起造吉凶日.json']),
    ('check_p5311-6386.py', [str(ROOT)], ['B089-p5311-5345-zaozang.json', 'B089-p5347-5401-yongshi.json', 'B089-p5651-6386-qimen.json']),
    ('qimen_liuren_tables.py', [], ['B089-qimen-tables.json', 'B089-liuren-tables.json']),
    ('mk_j10_bingzhan.py', [str(ROOT), '--check'], ['B089-卷十-兵占日表.json']),
    ('check_j11_zayong.py', [str(ROOT)], ['B089-j11-zayong.json']),
    ('check_j12_shensha.py', [str(ROOT)], ['B089-j12-shensha.json']),
]
for script, args, outs in RUNS:
    keep = {o: (DATA / o).read_bytes() for o in outs}
    r = subprocess.run([sys.executable, '-X', 'utf8', '-P', '-E', str(HERE / script), *args], capture_output=True, text=True, encoding='utf-8')
    changed = [o for o in outs if (DATA / o).read_bytes().replace(b'\r\n', b'\n') != keep[o].replace(b'\r\n', b'\n')]
    for o in outs:
        (DATA / o).write_bytes(keep[o])  # 生成脚本按系统换行重写；还原成入库字节
    last = (r.stdout.strip().splitlines() or [''])[-1][:80]
    yiwen = sum(1 for ln in r.stdout.splitlines() if ln.startswith(' - ')) + sum(ln.count('≠') for ln in r.stdout.splitlines() if not ln.startswith(' - '))
    note = f'{script}{" " + args[-1] if args and args[-1].startswith("--") else ""}：退出 {r.returncode}' + (f'，打印原书与推法不合 {yiwen} 条' if yiwen else '') + (f'；重跑内容变 {changed}' if changed else '')
    if r.returncode or changed:
        errors.append(note + ' ' + r.stderr[-300:])
    for o in outs:
        summary[o]['推法'].append(note)
for p in HERE.glob('__pycache__'):
    for q in p.iterdir():
        q.unlink()
    p.rmdir()


def tally(name, pairs):
    """pairs：[(键, 本书值, 他书值)]；返回 (同, 异, 异例)。"""
    same = [k for k, a, b in pairs if a == b]
    diff = [(k, a, b) for k, a, b in pairs if a != b]
    return len(same), len(diff), diff


def push(f, what, s, d, diff, keep=3):
    ex = '；'.join(f'{k}:{a}≠{b}' for k, a, b in diff[:keep]) + ('…' if len(diff) > keep else '')
    summary[f]['互核'].append(f'{what} 同 {s}／异 {d}' + (f'（{ex}）' if diff else ''))
    return s, d


# 本脚本补的推法
hn = L('B089-浑天五气.json')['卦']
NAJIA = {'乾': ('甲', '壬', '子寅辰午申戌'), '坎': ('戊', '戊', '寅辰午申戌子'), '艮': ('丙', '丙', '辰午申戌子寅'), '震': ('庚', '庚', '子寅辰午申戌'),
         '巽': ('辛', '辛', '丑亥酉未巳卯'), '离': ('己', '己', '卯丑亥酉未巳'), '坤': ('乙', '癸', '未巳卯丑亥酉'), '兑': ('丁', '丁', '巳卯丑亥酉未')}
pairs = [(f'{g}{i + 1}', hn[g]['六爻'][i]['纳甲'], (NAJIA[g][0] if i < 3 else NAJIA[g][1]) + NAJIA[g][2][i]) for g in NAJIA for i in range(6)]
s, d, diff = tally('纳甲', pairs)
summary['B089-浑天五气.json']['推法'].append(f'京房纳甲 48 爻 合 {s}／不合 {d}')
if d:
    errors.append(f'浑天纳甲不合 {diff}')
bl = L('B089-补录表.json')
xun = bl['劫粮旬戊己所在']['表']
s, d, _ = tally('', [(k, v, Z[(Z.index(k[1]) + 4) % 12] + Z[(Z.index(k[1]) + 5) % 12]) for k, v in xun.items()])
summary['B089-补录表.json']['推法'].append(f'旬戊己＝旬首后第 4、5 支 合 {s}／不合 {d}；北气南气 49 干支均属六十甲子（build_buqi_tables.py 断言）')
lr = L('B089-liuren-tables.json')['十干寄宫']
JIGONG = dict(zip(G, '寅辰巳未巳未申戌亥丑'))
s, d, diff = tally('', [(g, lr[g], JIGONG[g]) for g in G])
summary['B089-liuren-tables.json']['推法'].append(f'十干寄宫 通例 合 {s}／不合 {d}')
if d:
    errors.append(f'十干寄宫 {diff}')
TONGSHU_ZEI = dict(zip(MONTHS, '辰酉寅未子巳戌卯申丑午亥'))
j12 = {x['名']: x for x in L('B089-j12-shensha.json')['shensha']}
j11 = L('B089-j11-zayong.json')
s, d, diff = tally('', [(m, j12['天贼']['值'][m], TONGSHU_ZEI[m]) for m in MONTHS] + [(f'j11{m}', j11['shensha_yue']['天贼']['vals'][i], TONGSHU_ZEI[m]) for i, m in enumerate(MONTHS)])
summary['B089-j12-shensha.json']['推法'].append(f'天贼＝通书排法（正辰二酉…）j12＋j11 共 24 格 合 {s}／不合 {d}')

# ---------------- 四、他书互核
# 1. j11 月神 56 行、j12 月家神 vs《协纪》年表月表（B007-nianbiao 甲子年 month_tables）与《星历考原》月神（B008-yueshen）
b007m = L('B007-nianbiao.json')['years'][0]['month_tables']
b008m = {x['name']: x['months'] for x in L('B008-yueshen.json')['monthly']}
norm = lambda v: ''.join(v) if isinstance(v, list) else (v.get('方', '') if isinstance(v, dict) else (v or '').rstrip('?'))
JIGONG_GUA = str.maketrans('坤乾艮巽', '申亥寅巳')  # 本书天德四维月以寄宫支记（申亥寅巳），折算后比
tot = [0, 0]
for nm, row in j11['shensha_yue'].items():
    for book, tab in (('协纪年表', b007m), ('考原月神', b008m)):
        key = next((k for k in tab if k == nm or k.split('（')[0] == nm.split('（')[0]), None)
        if key and isinstance(tab[key], list) and len(tab[key]) == 12 and all(isinstance(v, str) for v in row['vals']):
            s, d, diff = tally(nm, [(f'{nm}{MONTHS[i]}', row['vals'][i], norm(tab[key][i]).translate(JIGONG_GUA) if nm == '天德' else norm(tab[key][i])) for i in range(12)])
            tot[0] += s; tot[1] += d
            if d:
                summary['B089-j11-zayong.json'].setdefault('异名', []).append(f'{nm}↔{book}{key} 异 {d}')
summary['B089-j11-zayong.json']['互核'].append(f'月神逐月 vs 协纪年表月表（B007-nianbiao）、考原月神（B008-yueshen）同名者逐格 同 {tot[0]}／异 {tot[1]}' +
                                             ('（' + '；'.join(summary['B089-j11-zayong.json'].get('异名', [])) + '）' if tot[1] else ''))
tot = [0, 0]; dn = []
for nm, x in j12.items():
    if x['键'] != '月' or not isinstance(x['值'], dict):
        continue
    base = nm.split('（')[0]
    for book, tab in (('协纪年表', b007m), ('考原月神', b008m)):
        key = next((k for k in tab if k.split('（')[0] == base), None)
        if key and isinstance(tab[key], list) and len(tab[key]) == 12:
            s, d, diff = tally(nm, [(m, norm(x['值'].get(m)), norm(tab[key][i])) for i, m in enumerate(MONTHS)])
            tot[0] += s; tot[1] += d
            if d:
                dn.append(f'{nm}↔{book}{key} 异 {d}')
summary['B089-j12-shensha.json']['互核'].append(f'月家神 vs 协纪年表月表、考原月神 同 {tot[0]}／异 {tot[1]}' + (f'（{"；".join(dn)}）' if dn else ''))
# 2. j12 年神 vs《协纪》年表（B007-nianbiao）60 年
years = L('B007-nianbiao.json')['years']
MAP = {'岁德': ('ji', '岁德'), '岁德合': ('ji', '岁德合'), '岁禄': ('ji', '岁禄'), '岁马（驿马）': ('ji', '岁马'),
       '三杀（劫杀、灾杀、岁杀）': ('开山立向修方凶', '三煞'), '浮天空亡': ('开山立向修方凶', '浮天空亡'), '巡山罗睺': ('立向凶', '巡山罗睺'),
       '天官符': ('修方凶', '天官符'), '地官符': ('修方凶', '地官符'), '大将军': ('修方凶', '大将军'), '岁刑': ('修方凶', '岁刑'),
       '黄旛（墓库）': ('修方凶', '黄幡'), '炙退（天皇炙退）': ('开山凶', '灸退'), '年独火': ('修方凶', '独火'), '破败五鬼': ('修方凶', '破败五鬼'),
       '年克山家': ('开山凶', '年克山家')}
SH = set(G + Z + '乾坤艮巽中坎离震兑')
ZHENG = str.maketrans('坎离震兑', '子午卯酉')  # 协纪年表山名「坎」即子山等，两边同折
tot = [0, 0]; dn = []
for nm, (sec, key) in MAP.items():
    x = j12[nm]
    pairs = []
    for y in years:
        gz = y['year']
        k = {'年干': gz[0], '年支': gz[1], '年干支': gz}[x['键']]
        mine = x['值'].get(k)
        other = y['ji_text'].get(key) if sec == 'ji' else y['xiong_text'].get(sec, {}).get(key)
        if mine is None or not other:
            continue
        a = ''.join(sorted(set(norm(mine).translate(ZHENG)) & SH)); b = ''.join(sorted(set(other.translate(ZHENG)) & SH))
        pairs.append((gz, a, b if len(a) > 1 or a not in b or len(b) == 1 else a))  # 单字在协纪三字格内算同（协纪一格写宫内三山）
    s, d, diff = tally(nm, pairs)
    tot[0] += s; tot[1] += d
    if d:
        known = '；本书协纪栏已注「' + x['协纪'][:12] + '」' if str(x.get('协纪', '')).startswith('异') else ''
        dn.append(f'{nm} 异 {d}（如 {diff[0][0]}：{diff[0][1]}≠{diff[0][2]}{known}）')
summary['B089-j12-shensha.json']['互核'].append(f'年神 16 种 vs 协纪年表 60 年逐格 同 {tot[0]}／异 {tot[1]}' + (f'（{"；".join(dn)}）' if dn else ''))
# 3. 奇门：节气三元局 vs B046、B013 卷十；日家八门 vs B013 卷十阳遁；五不遇、时干入墓、六仪击刑、三奇得使 vs B047
qm = L('B089-qimen-tables.json')
b46 = L('B046-qimen-tables.json')['节气局数']
s, d, diff = tally('', [(q, [v['上'], v['中'], v['下']], b46[q]) for q, v in qm['节气三元局'].items() if q in b46])
push('B089-qimen-tables.json', '节气三元局 vs B046 奇门遁甲统宗', s, d, diff)
b13 = {x['氣'].translate(T2S): [x['上元'], x['中元'], x['下元']] for x in L('B013-v10-qimen-ju.json')['局數']}
s, d, diff = tally('', [(q, [v['上'], v['中'], v['下']], b13[q]) for q, v in qm['节气三元局'].items() if q in b13])
push('B089-qimen-tables.json', '节气三元局 vs B013 鳌头卷十', s, d, diff)
yang = L('B013-v10-qimen-ju.json')['日家八門']['陽遁']
pairs = [(f'{r["日"]}{m}', r[m], yang[r['日']][m.translate(str.maketrans('门伤惊开', '門傷驚開'))].translate(T2S)) for r in qm['日家奇门八门'] for m in ('休门', '生门', '伤门', '杜门', '景门', '死门', '惊门', '开门')]
s, d, diff = tally('', pairs)
push('B089-qimen-tables.json', '日家奇门 60 日×8 门 vs B013 鳌头卷十阳遁', s, d, diff)
b47 = L('B047-qimen-tables.json')
ys = L('B089-p5347-5401-yongshi.json')
s, d, diff = tally('', [(g, ys['五不遇時']['data'][g], b47['五不遇时'][g]) for g in G])
push('B089-p5347-5401-yongshi.json', '五不遇时 vs B047 御定奇门宝鉴', s, d, diff)
mine = sorted(sum(ys['時干入墓']['data'].values(), [])); other = sorted(sum(b47['时干入墓']['钓叟歌注'].values(), []))
s, d, diff = tally('', [('六时', mine, other)])
push('B089-p5347-5401-yongshi.json', '时干入墓六时 vs B047 钓叟歌注', s, d, diff)
jx = {r['旬']: int(r['击刑宫'][0]) for r in qm['六甲时击刑之局']}
s, d, diff = tally('', [(k, jx[k], b47['六仪击刑'][k]) for k in jx])
push('B089-qimen-tables.json', '六仪击刑宫 vs B047', s, d, diff)
LI = {'甲戌': '乙', '甲午': '乙', '甲子': '丙', '甲申': '丙', '甲辰': '丁', '甲寅': '丁'}  # B047 李氏（=B046 四十格）说
s, d, diff = tally('', [(k, v, LI[k]) for k, v in qm['三奇得使'].items()])
push('B089-qimen-tables.json', '三奇得使 vs B047 李氏（=B046）', s, d, diff)
s, d, diff = tally('', [(k, v, '甲' + k) for k, v in []])
summary['B089-qimen-tables.json']['互核'].append('天辅时：本书「甲己己巳、乙庚甲申、丙辛甲午、丁壬甲辰、戊癸甲寅」与 B047 宝鉴「六甲时」、林氏「五合时」三说不同，并存（不逐格计）')
# 4. 运气：司天在泉、五运 vs B051 内经运气 60 年
b51 = L('B051-yunqi-60.json')['years']
yq = L('B089-运气司天.json')
st = {z: v for k, v in yq['司天在泉'].items() for z in k}
pairs = []
for y in b51:
    g, z = y['ganzhi']
    pairs += [(y['ganzhi'] + '司天', st[z]['司天'], y['sitian'].translate(T2S)), (y['ganzhi'] + '在泉', st[z]['在泉'], y['zaiquan'].translate(T2S)),
              (y['ganzhi'] + '五运', yq['五运'][g]['化运'] + yq['五运'][g]['太过不及'], y['dayun']['wuxing'] + y['dayun']['taiguo_buji'].translate(str.maketrans('過', '过'))),
              (y['ganzhi'] + '纪', yq['五运'][g]['纪'], y['dayun']['ji'].translate(T2S).replace('之纪', ''))]
s, d, diff = tally('', pairs)
push('B089-运气司天.json', '司天、在泉、五运太过不及、纪 60 年×4 vs B051 素问运气', s, d, diff)
# 5. 律吕 vs B013 鳌头卷一
lv = L('B013-v1-lvlv.json')
ll = L('B089-律吕.json')['十二律']
qi = {x['律'].translate(T2S): x['中气'] for x in lv['houqi']}
pairs = [(r['支'], r['律'], lv['zhi_lv'][r['支']].translate(T2S)) for r in ll] + [(r['律'] + '中气', r['中气'], qi.get(r['律'], '').translate(T2S)) for r in ll]
s, d, diff = tally('', pairs)
push('B089-律吕.json', '十二律配支、配中气 vs B013 鳌头卷一律吕', s, d, diff)
# 6. 卦气：四正卦分爻 vs B013 鳌头卷二节气交象
gq = {x['气'].translate(T2S): (x['卦'].translate(T2S), x['纳甲']) for x in L('B013-v2-guaqi.json')['jieqi_jiaoxiang']}
pairs = [(r['节气'], (r['卦'], r['纳甲']), gq.get(r['节气'])) for r in L('B089-卦气候爻.json')['四正卦分爻'] if r['节气'] in gq]
s, d, diff = tally('', pairs)
push('B089-卦气候爻.json', '四正卦分爻 24 气（卦、纳甲）vs B013 鳌头卷二', s, d, diff)
# 7. 雷霆传音、直符 60 日 vs B013 鳌头卷八
lt = L('B013-v8-leiting.json')['傳音直符日局_699']
dj = L('B089-卷五卷六-定局.json')['雷霆']
pairs = [(g + k, dj[f'{k}（日→凶宫）'][g], lt[g][{'传音': '傳音', '直符': '直符'}[k]].translate(T2S)) for g in JIAZI for k in ('传音', '直符') if g in dj[f'{k}（日→凶宫）']]
s, d, diff = tally('', pairs)
push('B089-卷五卷六-定局.json', '传音、直符 60 日 vs B013 鳌头卷八', s, d, diff)
# 8. 黄道时 vs 现行 apps/huangli/server/data/B007-p269-305.json（协纪卷七，shichen.ts 读它）
hd = L('B089-卷十-兵占日表.json')['黄道时']['表']
xh = json.loads((ROOT / 'apps/huangli/server/data/B007-p269-305.json').read_text(encoding='utf-8'))['黄道黑道']
HUANG = {'青龙', '明堂', '金匮', '天德(宝光)', '玉堂', '司命'}
pairs = []
for z in Z:
    row = next(v for k, v in xh['rows'].items() if z in k)
    pairs.append((z, sorted(hd[z]['黄道时'], key=Z.index), sorted((row[i] for i, c in enumerate(xh['cols']) if c in HUANG), key=Z.index)))
s, d, diff = tally('', pairs)
push('B089-卷十-兵占日表.json', '黄道时 12 日支×6 vs 现行 server/data/B007-p269-305.json（协纪卷七）', s, d, diff)
# 9. 天贼 vs 现行 yuxiaji.ts TIANZEI（1.7.0 通书排法）
src = (ROOT / 'apps/huangli/server/yuxiaji.ts').read_text(encoding='utf-8')
tz = dict(re.findall(r"(\S): '(\S)'", re.search(r'const TIANZEI[^{]*\{([^}]*)\}', src).group(1)))
s, d, diff = tally('', [(m, j12['天贼']['值'][m], tz[Z[(i + 2) % 12]]) for i, m in enumerate(MONTHS)])
push('B089-j12-shensha.json', '天贼 12 月 vs 现行 yuxiaji.ts TIANZEI', s, d, diff)
# 10. 补录 六壬吉凶神杀「正月起某支顺／逆行」可推者 vs B045 六壬大全 月神煞
b45 = L('B045-shensha.json')['月神煞']
STEP = {'四孟': 3, '四仲': 3, '四季': 3, '六阳辰': 2, '六阴辰': 2}
pairs = []
for r in bl['六壬吉凶神杀']['表']:
    m = re.match(r'正月起(\S)[，,]?\s*(顺|逆)行(四孟|四仲|四季|六阳辰|六阴辰)?', r['排法（可读部分）'])
    nm = r['名'].split('、')[0]
    key = next((k for k in b45 if k == nm or k == nm + '煞' or k + '煞' == nm or k.replace('煞', '') == nm.replace('煞', '')), None)
    if not m or not key or len(b45[key].get('正月至十二月') or []) != 12:
        continue
    z0, sg, st_ = Z.index(m.group(1)), 1 if m.group(2) == '顺' else -1, STEP.get(m.group(3), 1)
    pairs.append((nm, [Z[(z0 + sg * st_ * i) % 12] for i in range(12)], b45[key]['正月至十二月']))
s, d, diff = tally('', pairs)
push('B089-补录表.json', f'六壬神杀「正月起某支顺逆行」可推 {len(pairs)} 神×12 月 vs B045 六壬大全月神煞（按神计）', s, d, diff)

# 11. 通用吉日（卷十一 j11、卷六伐木动土起工定磉）vs B013 鳌头卷四、卷五同名吉日篇（按篇名含本书用事名配对，集合比：交／本书独／鳌头独）
ao = {k.translate(T2S): (v if isinstance(v, dict) else v[0]).get('日') for k, v in L('B013-v4-jiri.json')['通用吉日'].items()}  # 同名多处的取首见一处；无「日」的篇（只有宜忌）为 None
ao = {k: v for k, v in ao.items() if v}
ao.update({x['篇名'].translate(T2S): x['通用'] for x in L('B013-v5-jiri.json')['表'] if x.get('通用')})
def jiri_cmp(fname, items):
    got = []
    for nm, days in items:
        key = next((k for k in (nm + '吉日', nm + '日', nm, nm[:2] + '吉日') if k in ao), None) or next((k for k in ao if k.startswith(nm) and k[len(nm):] in ('吉日', '日', '杂忌', '合帐吉日', '架吉日', '扇架吉日')), None)
        if not key or not days:
            continue
        a, b = set(days), set(ao[key])
        got.append(f'{nm}↔{key} 交 {len(a & b)}／本书独 {len(a - b)}／鳌头独 {len(b - a)}')
    summary[fname]['互核'].append(f'通用吉日 vs B013 鳌头卷四卷五同名篇 {len(got)} 组：' + ('；'.join(got) if got else '无可配对'))
jiri_cmp('B089-j11-zayong.json', [(k, v.get('tongyong')) for k, v in j11['yongshi'].items()] + [(k, v.get('vals')) for k, v in j11['riji'].items()])
qz = L('B089-卷六-起造吉凶日.json')['吉日（通用）']
jiri_cmp('B089-卷六-起造吉凶日.json', [(k.split('吉日')[0].replace('平基填基', '').replace('架马', '').replace('扇架', ''), v) for k, v in qz.items()])
# 12. 六十年真禄马贵人的支 vs 协纪年表岁禄、岁马、阳贵人、阴贵人
tb = L('B089-卷五-真贵人禄马六十年.json')['表']
yy = {y['year']: y['ji_text'] for y in years}
pairs = [(r['岁命'] + k, r[k][-1], yy[r['岁命']][o]) for r in tb for k, o in (('真禄', '岁禄'), ('真马', '岁马'), ('阳贵', '阳贵人'), ('阴贵', '阴贵人')) if r.get(k) and yy.get(r['岁命'], {}).get(o)]
s, d, diff = tally('', pairs)
push('B089-卷五-真贵人禄马六十年.json', '真禄、真马、阳贵、阴贵之支 60 年×4 vs 协纪年表岁禄岁马贵人', s, d, diff)
swap = sum(1 for r in tb if r.get('阳贵') and yy.get(r['岁命']) and r['阳贵'][-1] == yy[r['岁命']].get('阴贵人') and r['阴贵'][-1] == yy[r['岁命']].get('阳贵人') and r['阳贵'][-1] != r['阴贵'][-1])
summary['B089-卷五-真贵人禄马六十年.json']['互核'].append(f'其中阳贵、阴贵整对互换的年 {swap} 个（甲戊庚等干阴阳贵起法两说，本书阳贵用协纪之阴贵），其余异 {d - 2 * swap} 格')

# ---------------- 输出
print('| 机读表 | 格（叶格，空） | 干支错（白名单） | 推法 | 他书互核 |')
print('|---|---|---|---|---|')
for f in files:
    x = summary[f]
    print(f'| `{f}` | {x["格"]} | {x["干支错"]}（{x.get("白名单", 0)}） | {"；".join(x["推法"]) or "—"} | {"；".join(x["互核"]) or "—"} |')
print()
print('错误：' + ('无' if not errors else '\n  ' + '\n  '.join(errors)))
sys.exit(1 if errors else 0)
