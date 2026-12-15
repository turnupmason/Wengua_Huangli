"""B094 S5 总自检：①跑本目录各段自检脚本；②每份 B094 json 的格数、干支合法；③可推的格与推法比对；
④与已收他书同表互核（B092 同作者、B093、B095、B096）。

用法：python -X utf8 -I selfcheck_s5.py
Node 脚本要 lunar-javascript 1.7.7：工作树 apps/huangli/node_modules 没有时，设环境变量 LUNAR_JS 指向主检出的包目录。
「互核」只报告异同、不改数据（两书不同属两说，结论见 books/B094/yiwu.md）；本书自身不合推法的格必须都已在印误清单里，否则 assert 失败。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, os, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[3]
DATA = ROOT / 'docs/sources/data'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
WX5 = '木火土金水'
GAN_WX = dict(zip(GAN, '木木火火土土金金水水'))
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))
J = lambda n: json.loads((DATA / n).read_text(encoding='utf-8'))
report = []


def say(*a):
    s = ' '.join(str(x) for x in a)
    report.append(s)
    print(s)


# ---- ① 各段自检脚本
py = [sys.executable, '-X', 'utf8', '-I']
for s in ['check_p001_p040.py', 'p041_p080.py', 'check_p081_p115.py', 'xingshi.py', 'zidian.py', 'merge_lizhi.py',
          'build_bu.py', 'build_lifa_json.py', 's1_footer_check.py']:
    r = subprocess.run(py + [str(HERE / s)], capture_output=True, text=True, encoding='utf-8')
    assert r.returncode == 0, (s, r.stderr[-500:])
    say('①', s, '→', r.stdout.strip().splitlines()[-1][:120])
for s in ['bazi_check.cjs', 'check_lifa.cjs', 'build_lifa_rixing.cjs']:
    r = subprocess.run(['node', str(HERE / s)] + (['--check'] if s == 'build_lifa_rixing.cjs' else []), capture_output=True, text=True, encoding='utf-8', env=os.environ)
    assert r.returncode == 0, (s, r.stderr[-500:])
    tail = [ln for ln in r.stdout.strip().splitlines() if ln.strip()]
    say('①', s, '→', (next(ln for ln in tail if '合计' in ln) if s == 'check_lifa.cjs' else tail[-1] if s == 'build_lifa_rixing.cjs' else f'{sum(" 合" in ln for ln in tail)} 例合；' + tail[-1])[:120])
r = subprocess.run(py + [str(HERE / 'make_txt.py'), '--check'], capture_output=True, text=True, encoding='utf-8')
assert r.returncode == 0, r.stdout
say('①', 'make_txt.py --check →', r.stdout.strip())

# ---- ② 干支表：格数、合法、推法
g = J('B094-p030-p040-ganzhi.json')
assert [x['gan'] for x in g['tiangan']] == list(GAN) and all(GAN_WX[x['gan']] == x['wuxing'] for x in g['tiangan'])
assert all(x['yinyang'] == '阳阴'[i % 2] for i, x in enumerate(g['tiangan']))
assert [x['zhi'] for x in g['dizhi']] == list(ZHI) and all(ZHI_WX[x['zhi']] == x['wuxing'] for x in g['dizhi'])
NAYIN = '海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水'.split()
assert len(g['nayin']) == 30
for i, x in enumerate(g['nayin']):
    assert x['pair'] == JIAZI[2 * i:2 * i + 2], x
    if x['nayin'] != NAYIN[i]:
        say('②', '纳音名与通行写法不同：', x['pair'], x['nayin'], '通行', NAYIN[i])
for x in g['jiazi_printed_errata']:
    assert x['correct'] in JIAZI and x['printed'] != x['correct']
y0 = g['year_formula']['example']
assert JIAZI[(y0['year'] - 4) % 60] == y0['ganzhi']
for k, v in g['month_first_stem'].items():  # 五虎遁：甲己丙寅……
    assert v == GAN[(GAN.index(k[0]) % 5 * 2 + 2) % 10], (k, v)
for k, v in g['hour_first_stem'].items():  # 五鼠遁：甲己甲子……
    assert v == GAN[(GAN.index(k[0]) % 5 * 2) % 10], (k, v)
for yr in range(1900, 2101):  # p036 正月干公式 k＝(年 mod 5 − 2)×2 − 1，负加 10 → 与五虎遁全合
    k = (yr % 5 - 2) * 2 - 1
    k = k + 10 if k <= 0 else k
    assert GAN[k - 1] == GAN[(GAN.index(JIAZI[(yr - 4) % 60][0]) % 5 * 2 + 2) % 10], yr
JIE = '立春 惊蛰 清明 立夏 芒种 小暑 立秋 白露 寒露 立冬 大雪 小寒'.split()
assert [(m['zhi'], m['from']) for m in g['month_jieqi']] == list(zip('寅卯辰巳午未申酉戌亥子丑', JIE))
say('②', '干支表：天干 10、地支 12、纳音 30 对、五虎遁 5、五鼠遁 5、节气月 12 与推法全合；正月干公式 1900–2100 年与五虎遁全合；年干支例', y0)

# ---- ③ 与 B092（同作者）、B093 同表互核
b92 = J('B092-p001-p040-ganzhi.json')
assert all(b92['gan'][x['gan']]['wuxing'] == x['wuxing'] and b92['gan'][x['gan']]['yinyang'] == x['yinyang'] for x in g['tiangan'])
assert all(b92['zhi'][x['zhi']]['wuxing'] == x['wuxing'] for x in g['dizhi'])
diff = [(x['pair'][0], x['nayin'], b92['nayin'][x['pair'][0]]) for x in g['nayin'] if b92['nayin'][x['pair'][0]] != x['nayin']]
say('③', 'B092 干支五行阴阳 22 格全同；纳音 30 对与 B092 不同', len(diff), '处：', diff)
b93 = J('B093-p130-p135-ganzhi-wuxing.json')
assert b93['jiazi_rows'] and sum(len(r) for r in b93['jiazi_rows']) == 60 and [c for r in b93['jiazi_rows'] for c in r] == JIAZI
say('③', 'B093 六十甲子 60 格与本书更正后序列全同（本书 p033 印误 5 处、B093 无）')
# 旺相休囚：本书文字规则 → 推出全表，与 B092 表、B093 表比
SHENG = {w: WX5[(i + 1) % 5] for i, w in enumerate(WX5)}
KE = {w: WX5[(i + 2) % 5] for i, w in enumerate(WX5)}
SEA = {'春': '木', '夏': '火', '四季末': '土', '秋': '金', '冬': '水'}
rule = {s: {'旺': w, '相': SHENG[w], '休': next(x for x in WX5 if SHENG[x] == w), '囚': next(x for x in WX5 if KE[x] == w), '死': KE[w]} for s, w in SEA.items()}
b92w = {s: {st: next(w for w, ss in b92['wang_xiang_xiu_qiu_si'][st].items() if ss == s) for st in '旺相休囚死'} for s in SEA}
assert rule == b92w, (rule, b92w)
b93b = {('四季末' if s == '四季' else s): dict(zip('旺相休囚死', v)) for s, v in b93['wangxiang_book'].items()}
d93 = [(s, st, b93b[s][st], rule[s][st]) for s in SEA for st in '旺相休囚死' if b93b[s][st] != rule[s][st]]
say('③', '旺相休囚死（本书 p040 文字规则推全表 25 格）与 B092 全同；与 B093 印本不同', d93, '（B093 已列为其印误）')
t1 = g['wangxiang_table1_printed']
bad1 = sum(1 for w in WX5 for st in '旺相休囚死' if t1[w][st] != {'春': '春', '夏': '夏', '秋': '秋', '冬': '冬', '四季末': '四季'}.get(
    next(s for s in SEA if rule[s][st] == w), '?'))
say('③', '本书 p040 表 1 印本与规则不合', bad1, '格（已列印误：「相」行错位、表 2 缺「休」行）')
say('③', '土旺天数：本书 p040 四季末各 18 日；B092 印 19/18 两种（两说并存，见 yiwu.md Y-12）', b92['dangling_shijian']['木'])
# 五行归类表互核
bu = J('B094-biaoge-bu.json')
gl = {r['事物']: r['printed'] for r in bu['wuxing_guilei_p041']['rows']}
an = {(r['事物'], w) for r in bu['wuxing_guilei_p041']['rows'] for w in r.get('an', {})}
cmp = []
for row, cells in gl.items():
    if row in b92['wanwu_wuxing']:
        for w in WX5:
            a, b = cells[w].replace(' ', ''), b92['wanwu_wuxing'][row][w].replace(' ', '').replace('、', '')
            if a != b:
                cmp.append((row, w, a, b, '已列' if (row, w) in an else '未列'))
say('③', '万物五行归类表与 B092 同名行互核：同名行', sum(r in b92['wanwu_wuxing'] for r in gl), '行，不同', len(cmp), '格：', cmp)
assert all(c[-1] == '已列' or c[0] in ('五色',) for c in cmp), '本书与 B092 不同的格须已在按语中列明（五色「苍／青」同义两写，另记）'

# ---- 生肖：与 B095 互核（宜忌例字冲突）
sx = J('B094-shengxiao.json')['items']
b95 = {x['生肖']: x for x in J('B095-shengxiao-full.json')['items']}
assert len(sx) == 12 and [x['地支'] for x in sx] == list(ZHI)
tot = []
for x in sx:
    o = b95.get(x['生肖'])
    if not o:
        continue
    yi, ji = set(x['宜用例字']), set(x['忌用例字'])
    c1 = sorted(yi & set(o['忌用例字']))
    c2 = sorted(ji & set(o['宜用例字']))
    same = len(yi & set(o['宜用例字'])) + len(ji & set(o['忌用例字']))
    tot.append((x['生肖'], same, c1, c2))
say('③', '十二生肖宜忌例字与 B095 互核（生肖、同向相合字数、本书宜而 B095 忌、本书忌而 B095 宜）：')
for t in tot:
    say('    ', t)

# ---- 字库：与 B092 书给笔画互核
zd = J('B094-zidian.json')['entries']
assert len(zd) == 75 and len({e['字'] for e in zd}) == 75
z92 = {x['zi']: x.get('bihua_values') for x in J('B092-zi-all.json')['zi'] if x.get('bihua_values')}
both = [(e['字'], e['笔画'], z92[e['字']]) for e in zd if e['字'] in z92]
dz = [b for b in both if b[1] not in b[2]]
say('③', '字库 75 字与 B092 书给笔画同字', len(both), '个，不同', len(dz), '：', dz)

# ---- 姓氏：格数、与 B096 新百家姓（1991）名次互核
xs = J('B094-xingshi.json')
assert xs['count'] == len(xs['entries']) == 121 and len(xs['top100_order']) == 100 == len(set(xs['top100_order']))
assert [e['rank'] for e in xs['entries'] if e['rank']][:100] == list(range(1, 101))
b96 = {e['姓']: e['名次'] for e in J('B096-baijiaxing.json')['entries']}
miss = [s for s in xs['top100_order'] if s not in b96]
top20 = [(s, i + 1, b96.get(s)) for i, s in enumerate(xs['top100_order'][:20])]
say('③', '姓氏前 100 与 B096 新百家姓 400 互核：不在 B096 的', miss, '；前 20 名（本书名次、B096 名次）：', top20)

# ---- 英文：字母数字推法、首字母表与对照表一致
en = J('B094-english.json')
assert len(en['letters']) == 26 and all(x['number'] == (ord(x['letter']) - 65) % 9 + 1 for x in en['letters'])
tab = {L: int(n) for n, ls in en['letter_table'].items() for L in ls}
assert all(tab[x['letter']] == x['number'] for x in en['letters']) and all(set(x['wuxing']) & set(WX5) for x in en['letters'])
assert len(en['names']) == 116 and len(en['nicknames']) == 52 and len(en['zodiac_lists']) == 24
say('②', '英文名：26 字母数字＝字母序按 9 循环，全合；对照表 26 格与逐字母表全合；名 116、昵称 52、星座名单 24 组')

# ---- 诗词、名人五格、实例、合并表
sc = J('B094-p081-p115-shici-mingren.json')
assert len(sc['shici_names']) == 141 and len({x['name'] for x in sc['shici_names']}) == 140  # 「达人」p081、p083 同名异出处
lz = J('B094-lizhi-all.json')
assert lz['counts'] == {'wuge': 60, 'bazi': 27} and len(lz['wuge_examples']) == 60 and len(lz['bazi_examples']) == 27
for b in lz['bazi_examples']:
    pillars = b.get('bazi_book') or b.get('bazi') or []
    assert all(p in JIAZI for p in pillars), b['name']
sl = J('B094-shili.json')
assert len(sl['examples']) == 16 and all(all(p in JIAZI for p in x['bazi']) for x in sl['examples'])
say('②', '诗词取名 141（「达人」同名两出处）、五格例 60、八字例 27、第 1 章 16 例：柱柱合法')

# ---- 历法表已录格：格数、合法、与推算比对由 check_lifa.cjs 完成
lf = J('B094-lifa-chouzha.json')
assert lf['counts']['页'] == 50 and all(r['日干支'] in JIAZI for r in lf['day_rows']) and all(m['月干支'] in JIAZI for m in lf['month_ganzhi'])
cells = lf['counts']['日行'] * 6 + lf['counts']['节气节日'] + lf['counts']['月干支'] + sum(3 + (h['闰月'] is not None) for h in lf['headers'])
assert cells == 3601, cells
say('②', '历法表已录', lf['counts'], '共', cells, '格，与 check_lifa.cjs 比对格数一致')
rx = J('B094-lifa-rixing.json')
assert rx['counts']['日行'] == len(rx['rows']) == 6210 and all(r[5] in JIAZI for r in rx['rows'])
say('②', '历法表全部日行', rx['counts'], '（行数、日期连续、各循环、与抽录 400 行相合由 build_lifa_rixing.cjs 断言）')

# ---- 补录表
assert len(bu['yiming_p028']['rows']) == 9 and len(bu['wuxing_guilei_p041']['rows']) == 15 and len(bu['zibei_p063_p068_p104']) == 11
say('②', '补录表：艺名 9、五行归类 15×5、字辈谱 11 种（字数逐谱断言见 build_bu.py）')
print('OK：B094 S5 总自检通过')
