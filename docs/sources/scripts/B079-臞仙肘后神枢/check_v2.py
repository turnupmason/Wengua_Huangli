"""B079 2.pdf（下卷前半）机读表自检（S5，分叉 V2，2026-12-14）。
python -X utf8 docs/sources/scripts/B079-臞仙肘后神枢/check_v2.py
查：格数；干支合法；可推的格与推法比对；与已收他书同表互核（B085 浑天纳甲、B007 洪范五行、B013 春牛芒神）；
授时历两例的日干支（lunar-javascript，需 apps/huangli/node_modules；没有就跳过并注明）。
全部断言通过打印「自检通过」；已知原书出入（两说、疑误）逐条打印，不当错误。"""
import json, pathlib, subprocess, sys, csv
sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs' / 'sources' / 'data'
def J(n): return json.loads((DATA / n).read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
STARS = ['贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '破军', '左辅', '右弼']
BAI = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫']
WX = dict(zip(Z, '水土木木土火火土金金土水'))
known = []  # 已知原书出入

# 1 针法：5 向 × 8 ＋ 8 山 × 8 ＝ 104 格
z = J('B079-zhenshan.json'); BA = list(z['八针'])
assert BA == ['搪', '兑', '欺', '扰', '沉', '逆', '昃', '正']
n = 0
for k, v in z['针向'].items():
    if k == '书页': continue
    assert list(v) == BA, k; n += 8
for k, v in z['八山针象'].items():
    if k == '书页': continue
    assert [x for x in v if x != '评'] == BA and '评' in v, k; n += 8
assert n == 104; print('针法 104 格齐，键序与八针一致')

# 2 五音步数、八宫尺寸：逐格＝起星诀
x = J('B079-v2-xingbiao.json'); c = J('B079-chicun.json')
start = c['穴远近_五音步数']['起星']
for y, t in x['五音步数'].items():
    assert t['一步起'] == start[y] and len(t['步']) == 81
    for s, v in t['步'].items(): assert v == STARS[(STARS.index(start[y]) + int(s) - 1) % 9]
qi = {r['宫']: r for r in c['用尺起星']['表']}
CN = '一二三四五六七八九'
for g, t in x['八宫尺寸'].items():
    assert t['尺']['一尺'] == qi[g]['一尺起'] and t['寸']['一寸'] == qi[g]['一寸起'], g
    for i in range(1, 10):
        assert t['尺'][CN[i-1] + '尺'] == STARS[(STARS.index(qi[g]['一尺起']) + i - 1) % 9]
        assert t['寸'][CN[i-1] + '寸'] == BAI[(BAI.index(qi[g]['一寸起']) + i - 1) % 9]
    assert t['尺']['一丈'] == qi[g]['一尺起']  # 十尺转回本星
# 寸诀「八离二坎四乾方，六艮三坤巽五黄，兑九紫兮交震七」
assert {g: BAI.index(qi[g]['一寸起']) + 1 for g in '离坎乾艮坤巽兑震'} == dict(zip('离坎乾艮坤巽兑震', [8, 2, 4, 6, 3, 5, 9, 7]))
# 尺诀「中贪乾巨兑禄存，艮文离廉坎武尊，震辅巽弼……坤下须教见破军」
assert {g: qi[g]['一尺起'] for g in '中乾兑艮离坎震巽坤'} == dict(zip('中乾兑艮离坎震巽坤', ['贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '左辅', '右弼', '破军']))
print('五音步数 405 格、八宫尺寸 80 尺格＋72 寸格＝起星诀；寸诀、尺诀与表一致')
# 九星二十四向「N 尺合某星」与起尺法
mis = []
for r in x['九星二十四向浅深']:
    for e in r['尺']:
        if e['书称']:
            want = STARS[(STARS.index(r['属']) + e['尺'] - 1) % 9]
            if want != e['书称']: mis.append((r['山'], e['尺'], e['书称'], want))
known += [f'九星二十四向 {a} {b}尺 书称{c}，起尺法该尺为{d}' for a, b, c, d in mis]
assert sorted(m[0] for m in mis) == ['卯乙辰', '酉辛戌'], mis

# 3 二十四山水法：每局 12 宫依长生序、双山顺排；洪范五行分山与《协纪》卷二同
s = J('B079-v2-shuifa.json')['二十四山水法']
PAIRS = ['坤申', '庚酉', '辛戌', '乾亥', '壬子', '癸丑', '艮寅', '甲卯', '乙辰', '巽巳', '丙午', '丁未']
SHENG = {'水局': '申', '木局': '亥', '火局': '寅', '金局': '巳'}  # 洪范：水土长生申、木亥、火寅、金巳
for k, v in s.items():
    t = v['表']; assert len(t) == 12
    assert t[0]['双山'][1] == SHENG[k]
    assert [r['双山'] for r in t] == [PAIRS[(PAIRS.index(t[0]['双山']) + i) % 12] for i in range(12)]
XJ = {'水': set('甲寅辰巽戌坎辛申'), '火': set('离壬丙乙'), '木': set('震艮巳'), '金': set('乾亥兑丁'), '土': set('丑癸坤庚未')}  # 《协纪》卷二（docs/knowledge/zeri/B007/02-卷二-本原二.md）
for k, wx in [('水局', '水'), ('木局', '木'), ('火局', '火'), ('金局', '金')]:
    shan = set(v for v in s[k]['属山'].split('山')[0] if v not in '八三四五与属水同用')
    assert XJ[wx] == shan, (k, shan)
print('二十四山水法 4×12 格依长生序；分山与《协纪》卷二洪范五行一致')

# 4 六十年气从八方图：480 格；纳甲与 B085 浑天纳甲互核；例题重算
w = J('B079-wutianqi.json'); tab = w['六十年气从八方图']
na = {r['宫']: [r['初爻'], r['二爻'], r['三爻'], r['四爻'], r['五爻'], r['上爻']]
      for r in csv.DictReader((DATA / 'B085-huntian-najia.tsv').open(encoding='utf-8'), delimiter='\t')}
TQ = {'水': '玄天煞', '火': '赤天煞', '木': '苍天煞', '金': '素天煞', '土': '黅天煞'}
cells = 0
for g in tab:
    rows = g['行']; assert len(rows) == 6
    assert [r['纳甲'] + r['纳甲五行'] for r in rows] == na[g['宫']][::-1], g['宫']
    allyears = []
    for k, r in enumerate(rows):
        assert len(r['年份']) == 10 and all(y in JZ for y in r['年份'])
        assert r['天气'] == TQ[WX[r['纳甲'][1]]]
        b = (Z.index(rows[0]['纳甲'][1]) - k) % 12
        assert set(y[1] for y in r['年份']) == {Z[b], Z[(b + 6) % 12]}
        allyears += r['年份']; cells += 10
    assert sorted(allyears) == sorted(JZ)
assert cells == 480; print('八宫六十年表 480 格：干支合法、每宫六十甲子各一次；纳甲与 B085《选择》浑天纳甲表一致')
XUE = w['定穴煞盈散']; ORDER = ['天穴清', '天穴浊', '人穴清', '人穴浊', '地穴清', '地穴浊']
assert sorted(sum((XUE[k] for k in ORDER), [])) == sorted('乾坤艮巽子午卯酉寅申巳亥辰戌丑未甲庚丙壬乙辛丁癸')
SEQ6 = '甲辛丙乙庚丁'
def jinjing(gong, year, xue):
    rows = next(t for t in tab if t['宫'] == gong)['行']
    i = next(k for k, r in enumerate(rows) if year in r['年份']); j = ORDER.index(xue)
    return SEQ6[(j - i) % 6]
assert jinjing('艮', '丁巳', '天穴浊') == '庚' and jinjing('艮', '丁巳', '天穴清') == '乙'  # 例一：书作浊→庚；p35左清→乙；皆吉
assert jinjing('巽', '丁巳', '天穴清') == '丙'  # 例二：凶
known.append('例一艮山：p28右作天穴浊（落庚），p35左定穴艮属天穴清（落乙），两说皆吉')
# 例一四柱：丁巳年戊申月甲申日己巳时（五虎遁、五鼠遁）
def wuhu(yg, mz): return G[((G.index(yg) % 5) * 2 + 2 + (Z.index(mz) - 2) % 12) % 10] + mz
def wushu(dg, hz): return G[((G.index(dg) % 5) * 2 + Z.index(hz)) % 10] + hz
assert wuhu('丁', '申') == '戊申' and wushu('甲', '巳') == '己巳' and wuhu('丁', '寅') == '壬寅'
SHU = dict(zip(Z, [81, 64, 64, 34, 41, 41, 49, 29, 29, 26, 36, 36]))  # 天气数：四正 子81 午49 卯34 酉26；四隅 丑寅64 辰巳41 未申29 戌亥36
assert SHU['巳'] + SHU['申'] + SHU['申'] + SHU['巳'] == 140
# 天气治：生旺＝长生、帝旺（土随水）
CS = {'东方': ('亥', '卯'), '南方': ('寅', '午'), '西方': ('巳', '酉'), '北方': ('申', '子'), '中央': ('申', '子')}
for r in w['天气治']['表']: assert r['生旺'] == ''.join(CS[r['方']]), r
assert w['天气治']['四隅煞数'] == {'东南': 41, '西南': 29, '西北': 36, '东北': 64}
# 五天气吉：胎旺生冠之年＝该支天气数；墓气＝四隅数之半
for r in w['五天气吉']['表']:
    for q in ('胎气', '旺气', '生气', '冠气'): assert r[q][1] == SHU[r[q][0][0]], (r['天气'], q)
    zz, yrs = r['墓气']
    if yrs != SHU[zz] // 2: known.append(f'五天气吉 {r["天气"]} 墓气{zz} 书作{yrs}，按「墓＝四隅数之半」当{SHU[zz] // 2}')
for r in w['五天气凶']['表']:
    for zz, yrs in r['灭气']: assert yrs == SHU[zz[0]], (r['天气'], zz)
assert known[-1].startswith('五天气吉 苍天气 墓气未') and sum(k.startswith('五天气吉') for k in known) == 1
print('天气治、五天气吉凶：生旺合长生通法；年数＝天气数（墓气为半数）；例一四柱 140 煞、两例吉凶重算一致')

# 5 春牛芒神：与 B013《鳌头》（data/B013-v3-suishi.json）互核
cn = J('B079-v2-chunniu.json'); ao = J('B013-v3-suishi.json')['春牛芒神']
fu = {k: ''.join(v).replace('系腰', '腰') for k, v in cn['芒神服色_以立春日支']['表'].items()}
FT = str.maketrans('黃紅壯', '黄红壮')  # B013 表用繁体
fu_ao = {k.replace('日', ''): v.translate(FT) for k, v in ao['芒神服色'].items() if k.endswith('日')}
assert fu == fu_ao, (fu, fu_ao)
LS = {'老像': '老人', '少壮': '少壮', '孩童像': '孩童'}
assert {k.replace('年', ''): LS[v] for k, v in cn['老少_以立春年支'].items() if k != '书页'} == {k: v.translate(FT) for k, v in ao['老少（立春年支）'].items()}
JI = next(v for k, v in ao.items() if '髻' in k)  # 头髻：比较左右髻前后、顶上
pos = lambda t: ''.join(ch for ch in t.replace('後', '后') if ch in '左右前后顶頂').replace('頂', '顶')
for k in '金木水火土': assert pos(cn['头髻_以立春日纳音'][k]).replace('左', '').replace('右', '') in (pos(JI[k]).replace('左', '').replace('右', ''), pos(JI[k])) or pos(cn['头髻_以立春日纳音'][k]) == pos(JI[k]), (k, cn['头髻_以立春日纳音'][k], JI[k])
known += ['春牛牛色：本书头角耳＝立春日干、身＝日支、蹄尾肚＝日纳音；《鳌头》《协纪》头身腹按年、角耳尾胫蹄按日（两说）',
          '芒神立左右：本书阳年（子寅辰午申戌）在右、阴年在左；《鳌头》《协纪》阳年立左（两说）',
          '芒神身高：本书三尺六寸（三百六十日），《鳌头》同；《协纪》三尺六寸五分（三百六十五日）']
print('春牛芒神：芒神服色与《鳌头》逐支一致')

# 6 授时历两例日干支（lunar-javascript）
node = ROOT / 'apps' / 'huangli'
js = "const {Lunar}=require('lunar-javascript');console.log([[1318,3,28],[1320,7,10]].map(([y,m,d])=>{const l=Lunar.fromYmd(y,m,d);return l.getYearInGanZhi()+l.getDayInGanZhi()}).join(','))"
try:
    out = subprocess.run(['node', '-e', js], cwd=node, capture_output=True, text=True, timeout=60).stdout.strip()
    assert out == '戊午己丑,庚申丁亥', out
    print('授时历两例：延祐戊午三月二十八日＝己丑、延祐庚申七月初十日＝丁亥，与书合')
except (FileNotFoundError, subprocess.TimeoutExpired):
    print('（跳过授时历两例：本机无 node 或 lunar-javascript）')

print('\n已知原书出入（不当错误，结论见 books/B079/yiwu-v2.md）：')
for k in known: print(' -', k)
print('\n自检通过')
