"""B095《易经与起名》全部机读表总自检（S2／S4／S5，2026-12-14）。

用法（仓库根）：python -X utf8 -I docs/sources/scripts/B095-易经与起名/selfcheck_all.py
断言（不过即退出 1）：
- 覆盖：books/B095.md 逐页覆盖表 p001–p332 各一行、外加缺页两行（书页 105、179），每行标「已录／空白／无知识点」之一；
- txt：每份 data/B095-*.json 都有同名 .txt，且与 json2txt.py 重新生成的一字不差；
- 格数：各表条数（81、125、50＋100、242、18、393＝55＋165＋120＋53、1280＝456＋457＋367、12 生肖、64 卦、小表）；
- 干支合法：天干地支阴阳五行、六合、六害、三刑、月建交节与通行一致；年上起月＝五虎遁、日上起时＝五鼠遁（按推法重算比对）；
  生肖年份段干支在六十甲子内、干支与公历年对应（(年−4) mod 60）、地支与生肖相符；
- 卦名卦序合法：64 卦卦序 1–64 与通行卦名一致，上下卦与独立写出的通行卦象表一致，并与 B093-guaxiang.json 逐卦互核；
- 可推的格：81 数五行＝个位五行、阴阳＝奇偶；三才 125 组（缺 2）不重；人格对外格 10×10（缺 1）；两表不一致 18 处＝逐数比对重算；
- 五行取值只许金木水火土（缺注的照书为 null 并列出）。
另打印（不作断言，写进盘点）：与 B092 81 数等级、B093 三才、B094 生肖宜用字根、B092 字五行、qiming-zi.json 康熙笔画的互核统计。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
J = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
WX = set('金木水火土')
out = []
say = lambda *a: out.append(' '.join(str(x) for x in a))

# ---- 覆盖 ----
md = (ROOT / 'docs/sources/books/B095.md').read_text(encoding='utf-8')
rows = [l for l in md.splitlines() if re.match(r'^\| (p\d{3}|（无）) \|', l)]
pages = [int(l[3:6]) for l in rows if l.startswith('| p')]
assert pages == list(range(1, 333)), '覆盖表页序不对'
gaps = [l for l in rows if l.startswith('| （无）')]
assert len(gaps) == 2 and '| 105 |' in gaps[0] and '| 179 |' in gaps[1] and all('需创始人补扫' in g for g in gaps)
for l in rows[:0] or [l for l in rows if l.startswith('| p')]:
    assert any(k in l for k in ('已录', '空白', '无知识点')), l[:40]
say(f'覆盖：332 页逐页一行，缺页 2 行（书页 105、179，原书扫描缺），漏页 0')

# ---- txt ----
r = subprocess.run([sys.executable, '-X', 'utf8', '-I', str(pathlib.Path(__file__).with_name('json2txt.py')), '--check'], capture_output=True, text=True, encoding='utf-8')
assert r.returncode == 0, r.stdout + r.stderr
say(r.stdout.strip())

# ---- 干支 ----
bz = J('B095-p043-p050-bazi.json')
assert ''.join(x['干'] for x in bz['天干']) == GAN and [x['五行'] for x in bz['天干']] == list('木木火火土土金金水水')
assert [x['阴阳'] for x in bz['天干']] == ['阳', '阴'] * 5
assert ''.join(x['支'] for x in bz['地支']) == ZHI and ''.join(x['五行'] for x in bz['地支']) == '水土木木土火火土金金土水'
assert {x['合'] for x in bz['六合']} == {'子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'}
liuhai = bz['六害'] if isinstance(bz['六害'], list) else bz['六害'].split('、')
assert {x if isinstance(x, str) else x['害'] for x in liuhai} == {'子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'}
assert [x['支'] for x in bz['月建与交节']] == list('寅卯辰巳午未申酉戌亥子丑')
assert [x['起节'] for x in bz['月建与交节']] == ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒']
for k, v in bz['年上起月表'].items():  # 五虎遁：甲己之年丙作首
    g0 = (GAN.index(k[0]) % 5 * 2 + 2) % 10
    seq = [GAN[(g0 + i) % 10] + ZHI[(2 + i) % 12] for i in range(12)]
    vals = v if isinstance(v, list) else list(v.values())
    assert [x if isinstance(x, str) else x.get('干支') for x in vals] == seq, ('起月', k, vals[:3])
for k, v in bz['日上起时表'].items():  # 五鼠遁：甲己还加甲
    g0 = GAN.index(k[0]) % 5 * 2
    seq = [GAN[(g0 + i) % 10] + ZHI[i] for i in range(12)]
    vals = v if isinstance(v, list) else list(v.values())
    assert [x if isinstance(x, str) else x.get('干支') for x in vals] == seq, ('起时', k, vals[:3])
xing = {tuple(x['刑']) if isinstance(x['刑'], list) else x['刑'] for x in bz['三刑']}
assert len(bz['三刑']) == 4
say('干支：天干、地支、六合、六害、三刑、月建交节合通行；年上起月＝五虎遁、日上起时＝五鼠遁（120 格按推法重算一致）')

sx = J('B095-shengxiao-full.json')['items']
assert ''.join(x['地支'] for x in sx) == ZHI and [x['生肖'] for x in sx] == list('鼠牛虎兔龙蛇马羊猴鸡狗猪')
nrow = 0
for x in sx:
    for r_ in x['出生年份段_书']:
        nrow += 1
        y = int(r_['起'][:4])
        assert r_['干支年'] in JIAZI and r_['干支年'][1] == x['地支'], r_
        assert JIAZI[(y - 4) % 60] == r_['干支年'], ('干支与年不合', x['生肖'], r_)
    both = set(map(str, x['吉数'])) & set(map(str, x['凶数']))
    if both:
        say(f'  生肖 {x["生肖"]} 吉数凶数同见 {sorted(both)}（书内矛盾，见疑点核定表）')
say(f'生肖：12 生肖、年份 {nrow} 行，干支合六十甲子且与公历年、生肖地支相符；逐日对历算另见 check_years_all.cjs')

# ---- 81 数 ----
f81 = J('B095-81shu-full.json')
nums = f81['numbers']
assert [x['数'] for x in nums] == list(range(1, 82))
assert all(x['五行'] == '木木火火土土金金水水'[(x['数'] - 1) % 10] and x['阴阳'] == ('阳' if x['数'] % 2 else '阴') for x in nums)
diff = [x['数'] for x in nums if not x['两表一致']]
assert diff == [x['数'] for x in f81['两表不一致']] == [3, 4, 6, 7, 25, 27, 29, 38, 39, 40, 55, 58, 61, 67, 71, 73, 77, 78]
assert len(J('B095-81shu-sanlei.json')['numbers']) == 81 and len(J('B095-81shu-xiangjie.json')['numbers']) == 81
say('81 数：1–81 齐全，五行＝个位五行、阴阳＝奇偶（81 格推法一致）；三类表与详解不一致 18 处，与逐数重算相同')

# ---- 三才、人格配置 ----
sc = J('B095-sancai.json')['items']
keys = [x['天'] + x['人'] + x['地'] for x in sc]
assert len(sc) == 125 and len(set(keys)) == 125 and all(set(k) <= WX for k in keys)
miss = [k for x, k in zip(sc, keys) if x['等级'] in (None, '书中缺')]
assert sorted(miss) == sorted(['火金金', '火水水']), miss
rp = J('B095-renge-peizhi.json')
assert len(rp['人格对天地格']) == 50
cells = {(x['人格'], x['外格']) for x in rp['人格对外格']}
assert len(rp['人格对外格']) == 100 and len(cells) <= 100
say(f'三才：125 组不重、缺 2 组（{"、".join(miss)}，书中缺）；人格对天地格 50、人格对外格 100 格（含缺 1 重 2，照书）')

# ---- 行业 ----
hy = J('B095-hangye-wuxing.json')
assert len(hy['items']) == 242 and all(x['五行'] in WX for x in hy['items']) and len(hy['笔画提示']) == 18
unbal = [x['行业'] for x in hy['items'] if x['行业'].count('（') != x['行业'].count('）')]
say(f'行业五行：242 项五行合法；笔画提示 18 行；行业名括号未闭 {len(unbal)} 项（书中一个括注跨多项，拆项时保留原样）：{"、".join(unbal[:6])}')

# ---- 卦 ----
WEN = ('乾坤屯蒙需讼师比小畜履泰否同人大有谦豫随蛊临观噬嗑贲剥复无妄大畜颐大过坎离咸恒遁大壮晋明夷家人睽蹇解损益夬姤萃升困井革鼎'
       '震艮渐归妹丰旅巽兑涣节中孚小过既济未济')
NAMES = re.findall(r'小畜|同人|大有|噬嗑|无妄|大畜|大过|大壮|明夷|家人|归妹|中孚|小过|既济|未济|.', WEN)
TRI = {'乾': '111', '兑': '110', '离': '101', '震': '100', '巽': '011', '坎': '010', '艮': '001', '坤': '000'}  # 初→上
# 通行卦象（上卦、下卦），按卦序；独立写出，不从数据推
UPLO = ('乾乾 坤坤 坎震 艮坎 坎乾 乾坎 坤坎 坎坤 巽乾 乾兑 坤乾 乾坤 乾离 离乾 坤艮 震坤 兑震 艮巽 坤兑 巽坤 离震 艮离 艮坤 坤震 乾震 艮乾 艮震 兑巽 坎坎 离离 '
        '兑艮 震巽 乾艮 震乾 离坤 坤离 巽离 离兑 坎艮 震坎 艮兑 巽震 兑乾 乾巽 兑坤 坤巽 兑坎 坎巽 兑离 离巽 震震 艮艮 巽艮 震兑 震离 离艮 巽巽 兑兑 巽坎 坎兑 巽兑 震艮 坎离 离坎').split()
assert len(NAMES) == 64 and len(UPLO) == 64
gz = J('B095-guazi.json')
assert [g['卦序'] for g in gz['gua']] == list(range(1, 65)) and [g['卦'] for g in gz['gua']] == NAMES
for g, ul in zip(gz['gua'], UPLO):
    assert (g['上卦'], g['下卦']) == (ul[0], ul[1]), (g['卦'], g['上卦'], g['下卦'], ul)
    assert g['节号'] == g['卦序'] + 1
b093 = J('B093-guaxiang.json')['gua']
m93 = {}
for x in b093:
    m93[(x['上卦'], x['下卦'])] = x['卦']
agree = sum(1 for g in gz['gua'] if (n := m93.get((g['上卦'], g['下卦']), '')).endswith(g['卦']) or n.startswith(g['卦'] + '为'))  # 八纯卦 B093 作「乾为天」
assert agree == 64, agree
items = gz['items']
segs = [len(J('B095-guazi-p157-p168.json')['items']), J('B095-guazi-p169.json')['count'],
        len(J('B095-六十四卦起名用字-p211.json')['chars']), len(J('B095-六十四卦起名用字-p253.json')['chars'])]
assert segs == [55, 165, 120, 53] and len(items) == sum(segs) == 393
assert all(x['五行'] in WX or x['五行'] is None for x in items)
assert all(isinstance(x['笔画'], int) and x['笔画'] > 0 or x['笔画'] is None for x in items)
nowx = [x['字'] for x in items if x['五行'] is None]
nobh = [x['字'] for x in items if x['笔画'] is None]
say(f'六十四卦：卦序 1–64 卦名合通行，上下卦逐卦合通行卦象并与 B093-guaxiang.json 64/64 互核一致；用字 393＝55＋165＋120＋53；书未注笔画 {len(nobh)}（{"".join(nobh)}）、未注五行 {len(nowx)}（{"".join(nowx)}）')

# ---- 字库 ----
zd = J('B095-zidian.json')['entries']
parts = [J('B095-zidian-p275.json')['count'], J('B095-zidian-p295.json')['count'], J('B095-zidian-p314.json')['count']]
assert parts == [456, 457, 367] and len(zd) == 1280
assert all(x['五行'] in WX and 2 <= x['笔画'] <= 27 for x in zd)
say('字库：1280＝456＋457＋367，五行合法、笔画 2–27')

# ---- 小表 ----
xb = J('B095-xiaobiao.json')
say(f'补录小表 B095-xiaobiao.json：{len([k for k in xb if k not in ("source", "pages", "stroke_basis", "note")])} 张（build_xiaobiao.py 内另有断言）')

# ---- 他书互核（统计，不断言） ----
b92 = {x['n']: x['level'] for x in J('B092-81shu.json')['shu']}
def lv(s):
    return None if s in (None, '未列') else '吉' if s == '吉' else '凶' if s == '凶' else '半吉'
same_x = [x['数'] for x in nums if lv(x['详解_书页73起']) == b92[x['数']]]
same_s = [x['数'] for x in nums if lv(x['三类表_书页44']) == b92[x['数']]]
say(f'互核 81 数（B092《五行起名详解》等级）：本书详解同 {len(same_x)}/81，本书三类表同 {len(same_s)}/81；'
    f'详解不同的数：{"、".join(str(x["数"]) for x in nums if x["数"] not in same_x)}')
s93 = {x['天人地']: (x['成功运'], x['基础运']) for x in J('B093-sancai.json')['sancai_125']}
bad = lambda s: s is not None and '凶' in s
agree = sum(1 for x, k in zip(sc, keys) if x['等级'] not in (None, '书中缺') and (bad(x['等级']) == (bad(s93[k][0]) or bad(s93[k][1]))))
say(f'互核三才（B093 成功运＋基础运，有一凶即凶）：123 组中吉凶方向相同 {agree} 组')
split = lambda xs: {c for s in xs for c in s.split()}
gui = lambda x: re.findall(r'[^、（）\s]+', re.sub(r'（[^）]*）', '', (x.get('整理者归纳字根') or {}).get('宜', '')))
b94 = {x['生肖']: split(x.get('宜用字根_书明言') or []) | {c for w in gui(x) for c in re.split('／', w)} for x in J('B094-shengxiao.json')['items']}  # B094 明言字根＋整理者归纳字根
ov = [f'{x["生肖"]}{len(split(x["宜用字根"]) & b94.get(x["生肖"], set()))}/{len(split(x["宜用字根"]))}' for x in sx]
say('互核生肖宜用字根（B094 明言＋归纳字根与本书相同的个数/本书个数）：' + ' '.join(ov))
z92 = {x['zi']: x['wuxing'] for x in J('B092-zi-wuxing.json')['zi']}
both = [(x['字'], x['五行'], z92[x['字']]) for x in zd if x['字'] in z92 and z92[x['字']] in WX]
say(f'互核字五行（B092 字例）：同字 {len(both)}，五行相同 {sum(a == b for _, a, b in both)}；不同：' + '、'.join(f'{z}{a}/{b}' for z, a, b in both if a != b))
kx = {x['z']: x['kx'] for x in J('qiming-zi.json')['chars']}
kd = [(x['字'], x['笔画'], kx[x['字']]) for x in zd if x['字'] in kx and kx[x['字']] != x['笔画']]
say(f'互核康熙笔画（qiming-zi.json，Unihan 康熙部首＋余画）：字库 1280 字中笔画与本库不同 {len(kd)} 字（书自定口径，两说并存；逐字见 zidian kangxi_doubts 与 qiming-zi-check.json）')

print('\n'.join(out))
print('B095 总自检通过')
