"""B096《起名指南》机读数据总自检（2026-12-14，STANDARD S5）。只读，不改任何 json。

用法：python -X utf8 -I docs/sources/scripts/B096-起名指南/buqi_check.py
查：①每份 B096-*.json 都有同名 .txt 且与 buqi_build.render 生成的一致；②格数；③可推的格与推法比对
（百分比、合计、组合数、五行相生）；④与本书他处互核；⑤与 B092–B095 同类表互核（简繁、姓氏、异体、字辈）。
断言失败即退出；「差异」类只打印，结论写在 books/B096.md。
"""
import importlib.util, json, pathlib
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[3]
DATA = ROOT / 'docs/sources/data'
spec = importlib.util.spec_from_file_location('buqi_build', HERE / 'buqi_build.py')
bb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bb)


def J(name):
    return json.loads((DATA / f'{name}.json').read_text(encoding='utf-8'))


# ① txt 齐全且最新
files = sorted(DATA.glob('B096-*.json'))
for f in files:
    t = f.with_suffix('.txt')
    assert t.exists(), f'缺 {t.name}'
    assert t.read_text(encoding='utf-8') == bb.render(f), f'{t.name} 不是最新，先跑 buqi_build.py'
print(f'① txt：{len(files)} 份 json 各有同名 txt，内容与生成器一致')

# ② 百家姓
bj = J('B096-baijiaxing')
e = bj['entries']
assert [x['名次'] for x in e] == list(range(1, 401))
dup = {k: v for k, v in Counter(x['姓'] for x in e).items() if v > 1}
assert dup == {'涂': 2} and bj['distinct'] == 399
for x in e:  # 每页名次段，2026-12-14 看 p119–p123 图核
    r = x['名次']
    want = 'p119' if r <= 60 else 'p120' if r <= 164 else 'p121' if r <= 268 else 'p122' if r <= 372 else 'p123'
    assert x['页'] == want, x
print('② 百家姓：400 位连续，页段 60/104/104/104/28，只「涂」重出（200、285）')

# ② 简化字总表
jh = J('B096-jianhuazi')
c = Counter(x['表别'] for x in jh['entries'])
assert c == {'第一表': 350, '第二表': 132, '第二表·简化偏旁': 14}, c
t64 = jh['tongzhi_1964']
pairs = {p[1]: p[0] for p in t64['92字'] + t64['40偏旁']}
assert len(t64['92字']) == 92 and len(t64['40偏旁']) == 40
t2 = {x['简']: x['繁'] for x in jh['entries'] if x['表别'] == '第二表'}
assert set(pairs) == set(t2) and all(pairs[k] in t2[k] for k in t2), '1964 通知 92＋40 与第二表不合'
print('② 简化字总表：第一表 350、第二表 132＋偏旁 14；1964 通知 92＋40 与第二表逐字相合')

# ② 异体字表：每页组数＝2026-12-14 逐页逐栏数图的结果
yt = J('B096-yitizi')
g = yt['groups']
SEEN = {139: 42, 140: 45, 141: 39, 142: 43, 143: 47, 144: 43, 145: 54, 146: 36, 147: 45, 148: 38,
        149: 35, 150: 45, 151: 45, 152: 40, 153: 49, 154: 50, 155: 49, 156: 50, 157: 14}
assert dict(Counter(x['页码'] for x in g)) == SEEN
nv = sum(len(x['异体']) for x in g)
nbox = sum(x['异体'].count('□') for x in g)
assert (len(g), nv, nbox) == (809, 1051, 52), (len(g), nv, nbox)
assert all('注' in x for x in g if '□' in x['异体'])
print(f'② 异体字表：{len(g)} 组＝印本逐页数图之和（印本即 809 组），异体 {nv}（□ {nbox}，均有字形说明）')
zheng = {x['正体'] for x in g}
print('   本书 p157 说明二列「徵」为恢复字，表中无「徵」所在组：', '徵' not in {c for x in g for c in x['异体']} and '征' not in zheng)

# ③ 重名统计、男性高频、声调：可推的格
ch = J('B096-p001-p055-chongming')
for r in ch['chongming_table']:
    assert r['single'] + r['double'] == r['total'], r
    assert round(r['single_dup'] / r['single'] * 100, 1) == r['single_dup_pct'], r
    assert round(r['double_dup'] / r['double'] * 100, 1) == r['double_dup_pct'], r
cb = ch['combinatorics']
assert cb['surnames'] * cb['chars'] == cb['single_names'] == 200
assert cb['chars'] * (cb['chars'] - 1) == cb['double_given'] == 380
assert cb['double_given'] * cb['surnames'] == cb['double_full'] == 3800
assert cb['double_full'] // cb['single_names'] == cb['single_repeat_if_3800_people'] == 19
pcts = [x['pct'] for x in ch['single_name_ratio_by_period']]
assert pcts == sorted(pcts)
nn = J('B096-nannv')
mf = nn['male_frequency']
assert mf['male_double_total'] + mf['male_single_total'] == mf['male_total']
for k in ('top50_double', 'top50_single', 'top50_chars'):
    assert len(mf[k]) == 50 == len(set(mf[k])), k
assert ch['chongming_table'][1]['total'] == mf['sample_total'] == 570822  # 本书他处互核：p028 表 1989 年＝p075 57 万人样本
yy = J('B096-yinyun')
ts = yy['tone_stats']
rows = ts['rows']
assert sum(r['count'] for r in rows) == ts['total'] == 988
for r in rows:
    if 'pct' in r:
        assert round(r['count'] / 988 * 100, 1) == r['pct'], r
assert round((rows[2]['count'] + rows[3]['count']) / 988 * 100) == ts['pct_type3_plus_4'] == 68
ig = [s for v in yy['initial_groups'].values() for s in v]
assert len(ig) == len(set(ig)), '声母分组有重叠'
print('③ 重名表百分比、组合数 200/380/3800/19、单名比例递增、双＋单＝男性总数、声调 988 与 5.2/26.8/68% 全部推得出；p028 与 p075 两处 570822 一致')

# ② ③ 补录小表
by = J('B096-buyi')
kong = ''.join(by['beizi']['孔氏 50 辈字'])
assert len(kong) == 50 and all(len(p) == 5 for p in by['beizi']['孔氏 50 辈字'])
mao = ''.join(by['beizi']['毛氏（据《毛泽东家世》）'])
assert len(mao) == 20
wx = by['beizi']['五行序辈']['次序']
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
assert all(SHENG[wx[i]] == wx[(i + 1) % 5] for i in range(5)), '五行序辈不是相生次序'
lx = by['xingming_luanxie']
mis = lx['姓·形近误写'] + lx['姓·同音简写']
assert len(mis) == 12
print(f'②③ 补录：孔氏 50 字、毛氏 20 字、五行序辈＝相生次序、姓误写 12 对')
xs = {x['姓']: x['名次'] for x in e}
print('   ④ 本书他处互核——误写 12 对的本字／误字在新百家姓里的名次：',
      '；'.join(f'{a}{xs.get(a, "—")}／{b}{xs.get(b, "—")}' for a, b in mis))

# ⑤ 与 B093 简繁表互核
jf = J('B093-jianfan')
b093 = {}
for x in jf['entries']:
    b093.setdefault(x['简'], set()).update(x['繁'])
same = diff = 0
dl = []
for x in jh['entries']:
    if x['表别'] == '第二表·简化偏旁' or x['简'] not in b093:
        continue
    if set(x['繁']) == b093[x['简']]:
        same += 1
    else:
        diff += 1
        dl.append(f'{x["简"]}：B096〔{"".join(x["繁"])}〕 B093〔{"".join(sorted(b093[x["简"]]))}〕')
print(f'⑤ 简繁与 B093 附录（{len(b093)} 简字，止于 12 笔）互核：两书都有的 {same + diff} 字，相同 {same}，不同 {diff}')
for s in dl:
    print('   ', s)

# ⑤ 异体：他书字库里出现的 1955 淘汰异体（未恢复的）
rest = set(yt['restored']['1988']['字']) | set('訢讌曄讋訶鰌紬剗鱠誆讎')  # 1988 恢复 15 字＋1986 类推简化 11 字的繁体（p157 说明）
var = {c: x['正体'] for x in g for c in x['异体'] if c != '□' and c not in rest}
hits = {}
for name, key in (('B092-zi-all', 'zi'), ('B094-zidian', 'entries'), ('B095-zidian', 'entries')):
    d = J(name)
    zs = [z.get('zi') or z.get('字') for z in d[key]]
    hits[name] = sorted({z for z in zs if z in var})
print('⑤ 他书起名字库里的 1955 淘汰异体（未恢复）：', '；'.join(f'{k} {"、".join(f"{z}（正{var[z]}）" for z in v) or "无"}' for k, v in hits.items()))
fan = {f for s in b093.values() for f in s}
print('   B093 繁体栏里同时是 1955 淘汰异体的：', '、'.join(f'{z}（正{var[z]}）' for z in sorted(fan & set(var))) or '无')

# ⑤ 姓氏：与 B094 2007 年公安部前 100 姓互核
b94 = J('B094-xingshi')['top100_order']
miss = [s for s in b94 if s not in xs]
print(f'⑤ B094（2007 户籍）前 100 姓在本书 400 姓里有 {100 - len(miss)} 个；不在的：{"、".join(miss) or "无"}')
top20 = [x['姓'] for x in e[:20]]
print('   两书前 20 姓的交集：', len(set(top20) & set(b94[:20])))

# ⑤ 字辈：与 B093 书页 49（PDF p054）、B094 书页 58（PDF p064）图核所得互核
OTHER = {'B093 书页49': '希言公彦承宏闻贞尚衍兴毓传继广昭宪庆繁祥令德维垂佑钦绍念显扬建道敦安定懋修肇益常裕文焕景瑞永锡世绪昌',
         'B094 书页58': '希言公彦承宏闻贞尚衍兴毓传继广昭先庆繁祥令德维垂佑钦绍念显扬建道敦安定懋修肇益常裕文焕景瑞永锡世绪昌'}
for k, s in OTHER.items():
    print(f'⑤ 孔氏 50 字与 {k}：不同处', [(i + 1, kong[i], s[i]) for i in range(50) if kong[i] != s[i]])
m93 = '立显荣朝士文方运际祥祖恩贻泽运世代永承昌'
print('⑤ 毛氏 20 字与 B093 书页49：不同处', [(i + 1, mao[i], m93[i]) for i in range(20) if mao[i] != m93[i]])
# ⑥ 2026-12-14 看图复核过的改字（books/B096/gaizi-fuhe.md），防回退
grp = {x['正体']: x['异体'] for x in g}
assert grp['話'] == ['諙'] and grp['减'] == ['減'], (grp['話'], grp['减'])
# 2026-12-14 第二轮逐格对图（p140–p155 其余 13 页）改的 6 组
FIX2 = {'鏟': '剗剷', '匆': '悤怱', '昆': '崑崐', '蕊': '蕋橤蘂', '視': '眂眎', '簪': '簮'}
assert all(''.join(grp[k]) == v for k, v in FIX2.items()), {k: grp[k] for k in FIX2}
jf1 = {x['简']: x['繁'] for x in jh['entries']}
assert jf1['隶'] == ['隸'] and jf1['样'] == ['樣'], (jf1['隶'], jf1['样'])
ja = J('B096-jiancha-all')['zi']
assert '語' not in ja and '様' not in ja and '諙' in ja and '樣' in ja
assert not any(t['类'].startswith('用字·繁体') for t in ja.get('隷', [])), '隷 是淘汰异体，不应再标繁体'
# 本书两份国家规范表互核：简化字总表括号内繁体不应是异体字表的淘汰字；唯一例外「閤」两表都明印（p129 合〔閤〕、p143 閣〔閤〕）
var_all = {c: x['正体'] for x in g for c in x['异体']}
cross = sorted({f for x in jh['entries'] for f in x['繁'] if f in var_all})
assert cross == ['閤'], cross
print('⑥ 复核改字在位（話〔諙〕、减〔減〕、隶〔隸〕、样〔樣〕；第二轮对图 6 组 鏟匆昆蕊視簪）；简化字总表繁体与异体表淘汰字交叉只「閤」一字（两表原印如此）')

# S2 覆盖：盘点 B096.md 第三节覆盖表 p001–p159 每页恰好一行，且与 coverage_table.py 汇出的行一一相同
import re, subprocess, sys
md = (ROOT / 'docs/sources/books/B096.md').read_text(encoding='utf-8')
rows = re.findall(r'^\| (p\d{3}) \|.*$', md, flags=re.M)
assert rows == [f'p{i:03d}' for i in range(1, 160)], '覆盖表页号不连续或有重复'
gen = subprocess.run([sys.executable, '-X', 'utf8', str(HERE / 'coverage_table.py'), str(ROOT)], capture_output=True, text=True, check=True).stdout
gl = [l for l in gen.splitlines() if re.match(r'^\| p\d{3} \|', l)]
ml = [l for l in md.splitlines() if re.match(r'^\| p\d{3} \|', l)]
assert gl == ml, '盘点覆盖表与分段稿覆盖清单不一致，先重跑 coverage_table.py'
blank = [l.split(' | ')[0][2:] for l in ml if '已录' not in l and '无知识点' not in l]
assert not blank, f'有页未标已录／无知识点：{blank}'
print(f'S2 覆盖：159/159 页各一行，与分段稿清单逐行相同，每页标「已录」或「无知识点」；漏页 0')
print('全部断言通过')
