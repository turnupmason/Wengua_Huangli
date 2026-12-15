# -*- coding: utf-8 -*-
"""《解梦灵书》（B101）自检。AI 录入整理；创始人 2026-12-06 授权默认审定。

python3 -X utf8 -P -E check.py   → 逐项打印 ✓/✗，有 ✗ 则退出码 1。
已知的原书异刻（疑误表已核定）作为「已知例外」写死在本脚本里，不算失败；出现新的不合才报 ✗。
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
TR = ROOT / 'docs/sources/books/B101/tr'
DATA = ROOT / 'docs/sources/data'
KN = ROOT / 'docs/knowledge/minsu'
P = 'B101'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
M12 = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
fails, n = [], 0

def ok(name, cond, detail=''):
    global n
    n += 1
    print(('✓ ' if cond else '✗ ') + name + (f'　{detail}' if detail else ''))
    if not cond: fails.append(name)

meng = json.load(open(DATA / f'{P}-meng.json', encoding='utf8'))
tuti = json.load(open(DATA / f'{P}-tuti.json', encoding='utf8'))
zeri = json.load(open(DATA / f'{P}-zeri.json', encoding='utf8'))
T = {t['id']: t for t in zeri['tables']}

# 1 覆盖：63 页、126 半叶（p01 封面、p63 封底整页记）
heads = []
for i in range(1, 64):
    f = TR / f'p{i:02d}.txt'
    heads += re.findall(r'^# (p\d\d[RL]?)', f.read_text(encoding='utf8'), re.M) if f.exists() else []
want = ['p01'] + [f'p{i:02d}{s}' for i in range(2, 63) for s in 'RL'] + ['p63']
ok('覆盖：63 页录文齐，半叶 122＋整页 2 无漏无重', heads == want, f'{len(heads)} 个标头')

# 2 梦象：28 篇连续、句数、七言
pian = []
for e in meng['entries']:
    if not pian or pian[-1] != e['pian']: pian.append(e['pian'])
ok('梦象：28 篇按序连续', pian == list(range(1, 29)))
ok('梦象：总句数 1327（与录文下栏上下句数相同）', meng['count'] == len(meng['entries']) == 1327)
tr_lines = sum(len(re.findall(r'^\s+c\d+[上下]\s', (TR / f'p{i:02d}.txt').read_text(encoding='utf8'), re.M)) for i in range(2, 38))
# p37R 后半与 p02R 无梦句；卷二无上下句标记
ok('梦象：录文 c上/c下 行数＝json 句数', tr_lines == 1327, str(tr_lines))
KNOWN_NON7 = {'與貴人言語主聰明', '被罵佯婦娶大貴至', '匙主光照妻妾子孫', '瓮主充盈倉庫大吉', '食蒜赤主有災苦事'}
non7 = {e['ju'] for e in meng['entries'] if len(e['ju']) != 7}
ok('梦象：非七言句只有已核 5 句（原刻如此）', non7 == KNOWN_NON7, '、'.join(sorted(non7 - KNOWN_NON7)))

# 3 图题：干支日梦按六十甲子序
gz = [t['ti'][:2] for t in tuti['entries'] if t['ti'][:2] in JIAZI]
gz2 = gz[:]
gz2[gz.index('丁丑', 10)] = '丁卯'  # p06L 左题「丁〔丑?〕」，依次序当作「丁卯」（疑误已核）
zs = [ZHI.index(g[1]) for g in gz2]
cnt = {z: [g[0] for g in gz2 if g[1] == z] for z in ZHI}
ok('图题：140 题', tuti['count'] == 140)
ok('图题：干支日梦按地支分组（子丑寅…亥）依次排', zs == sorted(zs))
ok('图题：每支五日、天干不重，只有已核的酉组（癸酉三见、缺乙酉丁酉辛酉一题）例外',
   all(len(set(v)) == 5 == len(v) for z, v in cnt.items() if z != '酉') and cnt['酉'] == ['癸', '己', '癸', '癸'], str(cnt['酉']))
# 4 择日表：干支合法、十二月齐
bad = [(t['id'], g) for t in zeri['tables'] if t['kind'] == 'ganzhi' for g in (t.get('list') or sum(t['cells'].values(), [])) if g not in JIAZI]
ok('择日表：干支全部合法（六十甲子内）', not bad, str(bad))
monthly = [t for t in zeri['tables'] if isinstance(t.get('cells'), dict) and '正' in t['cells']]
ok('择日表：逐月表十二月格齐', all(set(t['cells']) == set(M12) for t in monthly), str([t['id'] for t in monthly if set(t['cells']) != set(M12)]))
ok('逐月出行吉日：12 格共 61 日（5,7,2,4,4,10,7,4,3,4,4,7）', [len(T['chuxing']['cells'][m]) for m in M12] == [5, 7, 2, 4, 4, 10, 7, 4, 3, 4, 4, 7], str(sum(len(v) for v in T['chuxing']['cells'].values())))

# 5 规律推得出的表与推法比对
ok('往亡：与通书「寅巳申亥卯午酉子辰未戌丑」同', ''.join(T['wangwang']['cells'][m] for m in M12) == '寅巳申亥卯午酉子辰未戌丑')
yg = {m: [13 - 2 * i] if i < 6 else None for i, m in enumerate(M12)}
ok('楊公忌：正月十三起逐月退二日（七月初一、廿九）', all(T['yanggong']['cells'][m] == ([1, 29] if m == '七' else [((13 - 2 * i - 1) % 28) + 1 if i > 6 else 13 - 2 * i]) for i, m in enumerate(M12)) or
   [T['yanggong']['cells'][m] for m in M12] == [[13], [11], [9], [7], [5], [3], [1, 29], [27], [25], [23], [21], [19]])
cyc = lambda start, m: sorted(d for d in range(1, 31) if (d - start) % 6 == 0) if start else []
ck = {'正': 3, '二': 2, '三': 1, '四': 6, '五': 5, '六': 4}
ok('赤口：正七月初三起每六日（六月一轮，与小六壬「赤口」位同）', all(T['chikou']['cells'][m] == cyc(ck[M12[i % 6]], m) for i, m in enumerate(M12)))
dk = {'正': 6, '二': 5, '三': 4, '四': 3, '五': 2, '六': 1}
ok('大空亡：正七月初六起每八日', all(T['dakong']['cells'][m] == sorted(d for d in range(1, 31) if (d - dk[M12[i % 6]]) % 8 == 0) for i, m in enumerate(M12)))
xk = {'正': 2, '二': 1, '三': 8, '四': 7, '五': 6, '六': 5, '七': 4, '八': 3, '九': 2, '十': 1, '十一': 8, '十二': 7}
ok('小空亡：每八日一轮（正九同、二十同、三十一同、四十二同）', all(T['xiaokong']['cells'][m] == sorted(d for d in range(1, 31) if (d - xk[m]) % 8 == 0) for m in M12))
TZ = '辰酉寅未子巳戌卯申丑午亥'  # 通书天贼（server/yuxiaji.ts TIANZEI 同）
tz = {m: T['tianzei']['cells'][m] for m in M12}
diff = [m for i, m in enumerate(M12) if tz[m] != TZ[i]]
ok('天賊：与通书排法比，只有已核的七月（刻寅）、十一月（缺格）不合', diff == ['七', '十一'], str(diff))
ok('六畜瘦日＝天敗六不成日（逐月同支）', all(T['choushou']['cells'][m] == T['tianbai']['cells'][m] for m in M12))
xf = {m: [[4, 9], [13, 18], [22, 27]][i % 3] for i, m in enumerate(M12)}
ok('天休廢：三月一轮，只有已核的六月（刻十七廿八）不合', [m for m in M12 if T['xiufei']['cells'][m] != xf[m]] == ['六'])
LS = {1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25]}  # 现行 LONG_SHORT
ls = {i + 1: sorted(T['changxing']['cells'][m] + T['duanxing']['cells'][m]) for i, m in enumerate(M12)}
ok('長短星：与现行 LONG_SHORT 比，只有已核的六月（長星刻初九）不合', [k for k in LS if ls[k] != LS[k]] == [6], str({k: ls[k] for k in LS if ls[k] != LS[k]}))
ok('洗頭吉凶日：初一至三十 30 日齐', sorted(map(int, T['xitou']['cells'])) == list(range(1, 31)))
ok('四順日：春戊寅夏甲午秋戊申冬甲子', T['silijue']['cells']['四順'] == {'春': '戊寅', '夏': '甲午', '秋': '戊申', '冬': '甲子'})

# 6 周堂与債不日按图推
def ring_days(ring, start, step, hits):
    return sorted(d for d in range(1, 31) if ring[(start + step * (d - 1)) % len(ring)] in hits)
r = ['夫', '姑', '堂', '翁', '第', '竈', '婦', '廚']
ok('嫁娶周堂：大月從夫順行，第堂廚竈日可推', ring_days(r, 0, 1, '第堂廚竈') == [3, 5, 6, 8, 11, 13, 14, 16, 19, 21, 22, 24, 27, 29, 30])
zb = ['爵祿', '自如', '債不', '財帛', '興旺', '爭訟', '平等', '福壽']
ok('債不日：大月從爵祿順行得初三十一十九廿七', ring_days(zb, 0, 1, ['債不']) == T['zhaibu']['cells']['大月'])
ok('債不日：小月從財帛逆行得初二初十十八廿六', ring_days(zb, 3, -1, ['債不']) == [d for d in T['zhaibu']['cells']['小月'] if d <= 30])
ok('見怪八位：三十日按八位循环', sorted(sum(T['jianguai']['cells'].values(), [])) == list(range(1, 31)) and all(all((d - v[0]) % 8 == 0 for d in v) for v in T['jianguai']['cells'].values()))
zb_ = T['zhanbing']['cells']
ok('論病圈：內外圈合为初一至三十、不重', sorted(zb_['內圈'] + zb_['外圈']) == list(range(1, 31)))

# 7 与已收他书互核
b097 = {e['ju'] for e in json.load(open(DATA / 'B097-zhougong.json', encoding='utf8'))['entries']}
km = (KN / f'{P}-解梦灵书-梦象.md').read_text(encoding='utf8')
m = re.search(r'\| 合计 \| 28 篇 \| \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|', km)
ok('B097 互核：灵书句与 B097 同句＋近句过半', m and int(m.group(2)) + int(m.group(3)) > int(m.group(1)) / 2, m.group(0) if m else '')
for ju in ['天光欲曉壽命吉', '笏破憂凶主不祥', '鴛鴦瓦落婦爭鬪', '毛扇忽持官事吉', '與人相斫主大吉', '酒麴必主枉屈事', '人砍頭腦中二名', '旌旗竟出主疾病', '鶴駕車主征代事', '人與釜者得拾金']:
    ok(f'供 B097：灵书原句「{ju}」在录', any(e['ju'] == ju for e in meng['entries']))
b13 = json.load(open(DATA / 'B013-v3-jiri.json', encoding='utf8'))
b13t = next(u for u in b13['用事'] if u.get('篇名') == '逐月出行吉日')['逐月']
inter = sum(len(set(T['chuxing']['cells'][mo]) & set(v.get('主', []) + v.get('外', []))) for mo, v in b13t.items())
ok('B013《鳌头》逐月出行吉日互核：同月重合日数（参考，不要求全同）', inter > 0, f'重合 {inter} / 灵书 61')
b78 = json.load(open(DATA / 'B078-j11-12a.json', encoding='utf8'))
rows = next(t for t in (b78['tables'] if 'tables' in b78 else b78) if t['id'] == 'j11-chuxing-jiri')['rows']
inter78 = sum(len(set(T['chuxing']['cells'][r[0][:-1]]) & set(r[1].split())) for r in rows)
ok('B078《永吉》逐月出行吉日互核：同月重合日数（参考）', inter78 > 0, f'重合 {inter78} / 灵书 61')

# 8 复跑一致
with tempfile.TemporaryDirectory() as d:
    subprocess.run([sys.executable, '-X', 'utf8', '-P', '-E', str(HERE / 'build.py'), d], check=True, capture_output=True)
    same = all((Path(d) / f'{P}-{k}.{x}').read_bytes() == (DATA / f'{P}-{k}.{x}').read_bytes() for k in ('meng', 'tuti', 'zeri') for x in ('json', 'txt'))
    ok('build.py 复跑：6 个数据文件逐字节一致', same)
with tempfile.TemporaryDirectory() as d:
    subprocess.run([sys.executable, '-X', 'utf8', '-P', '-E', str(HERE / 'knowledge.py'), d], check=True, capture_output=True)
    same = all((Path(d) / f'{P}-解梦灵书-{k}.md').read_bytes() == (KN / f'{P}-解梦灵书-{k}.md').read_bytes() for k in ('梦象', '卷二杂占'))
    ok('knowledge.py 复跑：2 份知识库逐字节一致', same)

with tempfile.TemporaryDirectory() as d:
    out = Path(d) / 'cov.md'
    subprocess.run([sys.executable, '-X', 'utf8', '-P', '-E', str(HERE / 'coverage.py'), str(out)], check=True, capture_output=True)
    cov = ROOT / 'docs/sources/books/B101/覆盖表.md'
    ok('coverage.py 复跑：覆盖表逐字节一致，124 项、漏页 0', out.read_bytes() == cov.read_bytes() and '合计 124 项' in cov.read_text(encoding='utf8') and '漏页 0' in cov.read_text(encoding='utf8'))

print(f'\n共 {n} 项，失败 {len(fails)}' + (f'：{fails}' if fails else ''))
sys.exit(1 if fails else 0)
