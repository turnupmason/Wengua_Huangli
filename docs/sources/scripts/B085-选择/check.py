# B085《选择》机读数据自检（STANDARD S5）。
# 运行（仓库根目录）：python -X utf8 "docs/sources/scripts/B085-选择/check.py"
# A 转格式：23 份 json 与原 tsv／jsonl 逐行逐格相同
# B 各表格数、干支合法、键值域（九宫、八卦、地支、天干、等级词）
# C 推法：逐月吉凶日凶格（建破罡魁受死四废墓）、定时贵人禄马截路旬空、直时傍图黄黑道与贵人禄马、纳音、旺相休囚、浑天纳甲、天罡加时
# D 与 B079《臞仙肘后神枢》（成化刊本，另一独立版本）同表逐格互核：逐月吉凶日 720 格、定时、三帝星、年方吉凶神、月方吉凶神、九宫飞宫、血刃
# E 卷五历学会通：720 日唯一、宜与不宜同列的日子、与 B007 协纪月表同日对照
# 不合的逐条列出；结构性错误 assert 中止。疑误结论见 docs/sources/data/B085-jiaokan.json。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import collections
import csv
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
GUA = set('乾坎艮震巽离坤兑中')
out = collections.defaultdict(list)


def tsv(k):
    r = list(csv.reader(open(D / f'B085-{k}.tsv', encoding='utf-8'), delimiter='\t'))
    return r[0], r[1:]


def jsl(k):
    return [json.loads(l) for l in open(D / f'B085-{k}.jsonl', encoding='utf-8') if l.strip()]


# ---------- A ----------
na = 0
for p in sorted(D.glob('B085-*.tsv')) + sorted(D.glob('B085-*.jsonl')):
    k = p.stem[5:]
    j = json.loads((D / f'B085-{k}.json').read_text(encoding='utf-8'))
    if p.suffix == '.tsv':
        cols, body = tsv(k)
        assert j['columns'] == cols and j['rows'] == [dict(zip(cols, r)) for r in body], k
    else:
        assert j['rows'] == jsl(k), k
    assert (D / f'B085-{k}.txt').exists(), k
    na += 1
print(f'A 转格式：{na} 份 json 与原录文逐格相同，同名 .txt 齐全')

# ---------- B 格数与值域 ----------
cnt = {}
for k, n in (('zhuyue-60', 60), ('houtian-shifang', 60), ('huntian-najia', 8), ('tiangang-shi', 12), ('fangzhong-yuesu', 12),
             ('baiheiyue', 15), ('qiyao', 7), ('xiuyao-28su', 28), ('tianyun-header', 12)):
    cols, body = tsv(k)
    assert len(body) == n, (k, len(body))
    cnt[k] = len(body)
for k, n in (('lixue-720', 720), ('zhishi-720', 720), ('tianyun-720', 596), ('zeri-duanli', 273), ('juan4-tables', 142)):
    assert len(jsl(k)) == n, (k, len(jsl(k)))
    cnt[k] = n
for k in ('dingshi', 'nianfang', 'yuefang', 'jiugong-yueli', 'zhiri-jixiong', 'renshen', 'tianyun-rules', 'chaizi-bihua', 'chaizi-zili'):
    cnt[k] = len(tsv(k)[1])
ty = collections.Counter(r['type'] for r in jsl('tianyun-720'))
assert ty == {'month': 12, 'group': 144, 'day': 440}, ty
assert sum(1 for r in jsl('tianyun-720') if r['type'] == 'day') + 0 == 440
# 天运图：每月 12 组（建除各一），只注的组无逐日；逐日干支须合组地支
for r in jsl('tianyun-720'):
    if r['type'] == 'day':
        assert r['gz'] in JZ or r['gz'] in ('乙未',), r
        if r['gz'][1] != r['group'][1]:
            out['B'].append(f'天运图 {r["month"]}{r["group"]} 下列 {r["gz"]}（地支不合组）')
dk = collections.Counter(r['kind'] for r in jsl('zeri-duanli'))
assert dk == {'用事': 227, '规则/图表': 32, '时神': 14}, dk
cols, body = tsv('jiugong-yueli')
for r in body:
    for v in r[4:16]:
        if v and v != '—' and not set(v) <= GUA | set('丙丁甲乙庚辛壬癸戊己') | set(Z) | {' '}:
            out['B'].append(f'九宫表 {r[1]}{r[2]} 值「{v}」不在九宫／干支')
z = jsl('zhishi-720')
assert sorted((r['day'], r['hour']) for r in z) == sorted((d, h) for d in JZ for h in Z)
lx = jsl('lixue-720')
assert len({(r['month'], r['day']) for r in lx}) == 720 and all(r['day'] in JZ for r in lx)
print('B 格数：' + '，'.join(f'{k} {v}' for k, v in cnt.items()) + '；天运图 月首 12、建除组 144、逐日 440；择日断例 用事 227、规则 32、时神 14；直时 60×12、历学会通 12×60 键齐')
for x in out['B']:
    print('  B', x)

# ---------- C 推法 ----------
TG = dict(zip(range(1, 13), '巳子未寅酉辰亥午丑申卯戌'))
HK = dict(zip(range(1, 13), '亥午丑申卯戌巳子未寅酉辰'))
SS = dict(zip(range(1, 13), '戌辰亥巳子午丑未寅申卯酉'))
SF = {m: ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'][(m - 1) // 3] for m in range(1, 13)}
MU = {m: ['乙未', '丙戌', '辛丑', '壬辰'][(m - 1) // 3] for m in range(1, 13)}
GOOD = {'天和', '地和', '人和', '天宁', '地宁', '人宁'}


def zy_expect(gz, m):
    b = gz[1]
    if b == Z[(m + 1) % 12]:
        return '建'
    if b == Z[(m + 7) % 12]:
        return '破'
    for nm, t in (('天罡', TG), ('河魁', HK), ('受死', SS)):
        if b == t[m]:
            return nm
    if gz in (SF[m][:2], SF[m][2:]):
        return '四废'
    if gz == MU[m]:
        return '墓'
    return None


cols, body = tsv('zhuyue-60')
zy85 = {r[1]: r[2:14] for r in body}
assert list(zy85) == JZ
for gz in JZ:
    for m in range(1, 13):
        v, e = zy85[gz][m - 1], zy_expect(gz, m)
        if (e is None and v not in GOOD) or (e is not None and v != e):
            out['C'].append(f'逐月吉凶日 {gz} {MN[m - 1]}月：本书「{v}」，推法「{e or "和／宁"}」')
# 定时：截路、旬空、天乙、禄、驿马
JIELU = dict(zip(G, ['申酉', '午未', '辰巳', '寅卯', '子丑'] * 2))
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
TY = dict(zip(G, ['丑未', '子申', '亥酉', '亥酉', '丑未', '子申', '丑未', '午寅', '巳卯', '巳卯']))
cols, body = tsv('dingshi')
for r in body:
    nm, key, val = r[1], r[4], r[5]
    exp = {'截路空亡': JIELU, '八禄': LU, '天乙贵人': TY}.get(nm, {}).get(key)
    if exp and set(val) != set(exp):
        out['C'].append(f'定时 {nm} {key}日：本书「{val}」，推法「{exp}」' + (f'（{r[6]}）' if r[6] else ''))
# 直时傍图：黄黑道按日支青龙起例；天官、福星、禄、驿马、截路、旬空按日干支
DAO = ['青龙', '明堂', '天刑', '朱雀', '金匮', '天德', '白虎', '玉堂', '天牢', '元武', '司命', '勾陈']
ds = {(r[1], r[4]): r[5] for r in body}
miss = {}
for r in z:
    d, h = r['day'], r['hour']
    ql = Z.index(ds[('青龙黄道', d[1])])
    want = DAO[(Z.index(h) - ql) % 12]
    if not r['dao'].startswith(want):
        out['C'].append(f'直时 {d}{h}时 黄黑道：本书「{r["dao"]}」，推法「{want}」')
    items = ' '.join(r['items'])
    for nm in ('天官贵人', '福星贵人'):
        hit = nm in items or (nm[:2] in items and '天官福' in items)
        ok = {ds[(nm, d[0])]} | ({'子'} if nm == '福星贵人' and d[0] in '甲丙' else set())  # 福星甲丙两说：定时表寅（B079 同）、通行子
        if hit and h not in ok:
            out['C'].append(f'直时 {d}{h}时 {nm} 字位：推法（{d[0]}日在{"、".join(sorted(ok))}）不在此时')
        if not hit and h == ds[(nm, d[0])] and not (nm == '福星贵人' and d[0] in '甲丙'):
            miss[nm] = miss.get(nm, 0) + 1
    xun = JZ.index(d) // 10
    if (h in '戌亥申酉午未辰巳寅卯子丑'[xun * 2:xun * 2 + 2]) != ('旬中空亡' in items or '二空亡' in items or '同上空亡' in items):
        out['C'].append(f'直时 {d}{h}时 旬中空亡与推法不合')
    if (h in JIELU[d[0]]) != ('截路' in items or '截中空亡' in items or '同上空亡' in items or '二空亡' in items):
        out['C'].append(f'直时 {d}{h}时 截路空亡与推法不合')
# 纳音（标准）、旺相休囚、浑天纳甲、天罡加时
NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
         '砂中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水']
bz = json.loads((D / 'B085-buzhuan.json').read_text(encoding='utf-8'))['tables']
tb = {t['table']: t for t in bz}
ny = {}
for row in tb['六十甲子纳音']['rows']:
    for a, b in zip(row[0::2], row[1::2]):
        ny[a.strip()[:2]] = ny[a.strip()[2:]] = b.strip()
assert len(ny) == 60, len(ny)
ALT = {'路傍土': '路旁土', '白腊金': '白蜡金', '沙中金': '砂中金', '金泊金': '金箔金', '壁上土': '壁上土'}
for i, gz in enumerate(JZ):
    if ALT.get(ny[gz], ny[gz]) != NAYIN[i // 2]:
        out['C'].append(f'纳音 {gz}：本书「{ny[gz]}」，通行「{NAYIN[i // 2]}」')
# 旺相休囚：旺＝当令，相＝我生，休＝生我，囚＝克我（「死」＝我克，原表无）
WX = '木火土金水'
sheng = lambda x: WX[(WX.index(x) + 1) % 5]  # noqa: E731
for row in tb['五行四季旺相休囚']['rows']:
    for j, ling in enumerate('木火金水土'):
        want = {'旺': ling, '相': sheng(ling), '休': WX[(WX.index(ling) - 1) % 5], '囚': WX[(WX.index(ling) - 2) % 5]}[row[0]]
        if row[j + 1] != want:
            out['C'].append(f'旺相休囚 {row[0]} {["春", "夏", "秋", "冬", "四季"][j]}：本书「{row[j + 1]}」，推法「{want}」')
cols, body = tsv('huntian-najia')
NJ = {'乾': '甲子寅辰壬午申戌', '坎': '戊寅辰午戊申戌子', '艮': '丙辰午申丙戌子寅', '震': '庚子寅辰庚午申戌', '巽': '辛丑亥酉辛未巳卯', '离': '己卯丑亥己酉未巳',
      '坤': '乙未巳卯癸丑亥酉', '兑': '丁巳卯丑丁亥酉未'}
for r in body:
    zs = ''.join(x[1] for x in r[2:8])
    if zs != ''.join(c for c in NJ[r[0]] if c in Z):
        out['C'].append(f'浑天纳甲 {r[0]}宫地支「{zs}」与京房纳甲不合')
cols, body = tsv('tiangang-shi')
for r in body:
    seq = [Z.index(x) for x in r[2:14]]
    if any((seq[i] - seq[i + 1]) % 12 != 1 for i in range(11)):
        out['C'].append(f'天罡加时 {r[1]}方 一行不是逐月退一位：{"".join(r[2:14])}')
print(f'C 推法：不合 {len(out["C"])} 条；另直时图缺印（推法该有、图未印）' + '，'.join(f'{k} {v} 格' for k, v in miss.items()) + '（知识库时神起例表已记「多日缺印」，不算错）')
for x in out['C']:
    print('  C', x)

# ---------- D 与 B079 互核 ----------
b79 = json.loads((D / 'B079-zhuyue.json').read_text(encoding='utf-8'))['days']
nd = 0
for gz in JZ:
    for m in range(1, 13):
        if zy85[gz][m - 1] != b79[gz][m - 1]:
            out['D'].append(f'逐月吉凶日 {gz} {MN[m - 1]}月：B085「{zy85[gz][m - 1]}」，B079「{b79[gz][m - 1]}」')
        nd += 1
fs = json.loads((D / 'B079-fangshen.json').read_text(encoding='utf-8'))
norm = lambda s: re.sub(r'[\s|｜、，,]', '', s or '')  # noqa: E731
MAP85 = {'岁干德': '岁德', '天德合(年)': '天德合', '月德合(年)': '月德合', '生气草盖': '生气华盖', '驿马(年)': '驿马', '巡山大耗山家困龙': '巡山大耗',
         '四大金星寒鸦暗曜': '四大金星', '隐伏血刃(年)': '隐伏血刃', '巡山罗忌': '巡山罗睺', '阴中太岁阴中煞方': '阴中太岁', '天皇炙退煞': '天皇灸退煞',
         '宅男煞': '长男煞', '飞天独火(年)': '飞天独火', '小耗净栏煞': '小耗', '大杀': '大煞', '五鬼(年)': '五鬼', '天瘟(年)': '天瘟', '破碎金三煞': '破碎',
         '飞天炎星': '飞天火星', '驿马(月)': '驿马', '独火(月)': '独火', '官符(月)': '官符', '大耗(月)': '大耗月破', '小耗(月)': '小耗', '刀砧(月)': '刀砧',
         '月厌(方)': '月厌', '月三煞·劫煞位': '劫煞', '月三煞·灾煞位': '灾煞', '天瘟(月)': '天瘟', '崩腾(月)': '崩腾', '八座(月)': '八座', '天罡(月)': '天罡',
         '河魁(月)': '河魁'}
SEC = {'年干': ['年方吉神_按年干', '年方凶神_按年干'], '年支': ['年方吉神_按年支', '年方凶神_按年支'], '年干五合': ['年方凶神_按年干五合'],
       '月': ['月方吉神_按月', '月方凶神_按月'], '日支': ['日家黄黑道时_按日支'], '日干': ['按日干']}
KEYS = {'年干': list(G), '年支': list(Z), '日干': list(G), '日支': list(Z), '月': MN, '年干五合': ['甲己', '乙庚', '丙辛', '丁壬', '戊癸']}
# B079-fangshen.json 三处与 B079 知识库（docs/knowledge/zeri/B079-臞仙肘后神枢.md 第 193、201–202 行，两栏读法）不一致：JSON 只录第一栏或错键。互核以知识库两栏为准，并单列给 B079 负责人
KB79 = {('年方凶神_按年支', '山家火血'): [a + b for a, b in zip('甲乙丙丁' * 3, '庚辛壬癸' * 3)],
        ('年方凶神_按年支', '山家刀砧'): [a + b for a, b in zip('乙甲甲癸甲癸甲癸丙乙丙癸', '辛庚庚丁庚丁庚丁壬辛壬丁')],
        ('年方凶神_按年干', '隐伏血刃'): [a + b for a, b in zip('乾子寅亥丑乾子寅亥丑', '巽未戌乾卯巽未戌乾亥')]}
for (sec, nm), v in KB79.items():
    if fs[sec][nm] != v:
        out['D79'].append(f'B079-fangshen.json {sec}.{nm}：JSON「{" ".join(fs[sec][nm])}」，B079 知识库两栏「{" ".join(v)}」')
        fs[sec][nm] = v
ncmp = 0
for k in ('dingshi', 'nianfang', 'yuefang'):
    cols, body = tsv(k)
    for r in body:
        nm, by, key, val = r[1], r[3], r[4], r[5]
        if by not in SEC:
            continue
        nm79 = MAP85.get(nm, nm).replace('黄道', '').replace('黑道', '').replace('元武', '玄武') if by == '日支' else MAP85.get(nm, nm)
        for sec in SEC[by]:
            t = fs[sec]
            if isinstance(t.get(nm79), list):  # B079 伏龙等版面不规则表是 dict，不逐格比
                arr = t[nm79]
                idx = (t['_rows'] if '_rows' in t else KEYS[by]).index(key)
                if norm(arr[idx]) != norm(val) and set(norm(arr[idx])) != set(norm(val)):
                    out['D'].append(f'{k} {nm} {key}：B085「{val}」，B079「{arr[idx]}」' + (f'（B085 注：{r[6]}）' if r[6] else ''))
                ncmp += 1
                break
for di, (dk, dv) in enumerate(tb['臞仙·紫微鸾驾帝星值日']['rows'] and [(r[0], r[1:]) for r in tb['臞仙·紫微鸾驾帝星值日']['rows']]):
    nm79 = dk[:4]
    for j, g in enumerate(['孟', '仲', '季']):
        a = [x.rstrip('※') for x in dv[j].split()]
        b = fs['三帝星直日'][nm79][g]
        ncmp += len(b)
        if a != b:
            out['D'].append(f'三帝星 {nm79}{g}月：B085「{" ".join(a)}」，B079「{" ".join(b)}」')
cols, body = tsv('jiugong-yueli')
JG79 = fs['九宫飞宫_按月']
for r in body:
    nm, grp, lie, vals = r[1], r[2], r[3], r[4:16]
    nm79 = {'飞天独火(月)': '飞天独火', '隐伏血刃(月)': '隐伏血刃'}.get(nm, nm)
    if nm79 in JG79 and grp in JG79[nm79]:
        arr = JG79[nm79][grp]
    elif nm == '升元血刃':
        arr = fs['昇玄血刃_按月'].get(grp[:2] + lie)
    else:
        continue
    if arr is None:
        continue
    ncmp += 12
    if [norm(x) for x in vals] != [norm(x) for x in arr]:
        out['D'].append(f'九宫 {nm} {grp}{lie}：B085「{" ".join(vals)}」，B079「{" ".join(arr)}」' + (f'（B085 注：{r[16]}）' if len(r) > 16 and r[16] else ''))
print(f'D 与 B079 互核：逐月吉凶日 {nd} 格，定时／年方／月方／三帝星／九宫 {ncmp} 格；不合 {len(out["D"])} 条')
for x in out['D']:
    print('  D', x)
print(f'D79 B079 自身数据问题（转 B079 负责人）：{len(out["D79"])} 条')
for x in out['D79']:
    print('  D79', x)

# ---------- E 历学会通 ----------
both = [(r['month'], r['day'], sorted(set(r['yi']) & set(r['buyi']))) for r in lx if set(r['yi']) & set(r['buyi'])]
print(f'E 历学会通：720 日唯一；宜与不宜同列 {len(both)} 日：' + '；'.join(f'{m}{d}（{"、".join(x)}）' for m, d, x in both))
xj = json.loads((D / 'B007-yuebiao.json').read_text(encoding='utf-8'))['months']
for m, d, x in both + [('四月', '丁卯', ['移徙'])]:
    c = xj[str(MN.index(m[:-1]) + 1)]['日'][d]
    print(f'  E 协纪月表 {m}{d}：宜 {"、".join(c.get("宜", [])) or "—"}；忌 {"、".join(c.get("忌", [])) or "—"}' + ('；诸事不宜' if c.get('诸事不宜') else ''))

# ---------- F 逐页覆盖（S2）：知识库第二节逐页表 331 行，PDF p001–p331 各一行、皆「已录」；书页＝PDF−5（正文 p006–p327） ----------
kb = (ROOT / 'docs/knowledge/zeri/B085-选择.md').read_text(encoding='utf-8').split(chr(10))
pages = {}
for l in kb[kb.index(next(x for x in kb if x.startswith('## 二、逐页覆盖'))):]:
    if l.startswith('## 三'):
        break
    m = re.match(r'\| p(\d{3}) \| ([^|]*) \|[^|]*\| ([^|]*)\|', l)
    if m:
        pages[int(m.group(1))] = (m.group(2).strip(), m.group(3))
assert sorted(pages) == list(range(1, 332)), [p for p in range(1, 332) if p not in pages]
assert all('已录' in v[1] for v in pages.values())
bad = [p for p, (bk, _) in pages.items() if 6 <= p <= 327 and bk.isdigit() and int(bk) != p - 5]
print(f'F 逐页覆盖：331 页各一行、全部「已录」，漏页 0；书页＝PDF−5 在覆盖表中不合 {len(bad)} 页' + (f'：{bad}' if bad else ''))
