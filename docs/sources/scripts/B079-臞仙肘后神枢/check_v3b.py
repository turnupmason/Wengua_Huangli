"""B079 3.pdf p18左–p29左 机读表自检（S5，分叉 V3b，2026-12-14）。
python3 -X utf8 -P -E docs/sources/scripts/B079-臞仙肘后神枢/check_v3b.py
查：格数、干支／地支／月份合法；可推之格与推法比对（天罡、丘公、宫命对称、生克、禄财库、贵人、
铁扫帚、六害、孤寡、孤虚、白衣、胎胞、翁姑、妻父母、关煞诸法）；与 B085《选择》同表逐格互核、
与 B013《鳌头》合婚凶煞、小儿关煞互核。断言全过打印「自检通过」；已知出入逐条打印（核定编号见 yiwu-v3b.md）。"""
import json, pathlib, sys, csv, re
sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs' / 'sources' / 'data'
def J(n): return json.loads((DATA / n).read_text(encoding='utf-8'))
def T(n): return list(csv.reader((DATA / n).read_text(encoding='utf-8').splitlines(), delimiter='\t'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
MI = {m: i + 1 for i, m in enumerate(M)}
def mon(z): return M[(Z.index(z) - 2) % 12]          # 地支 → 建月
def zi(z, k): return Z[(Z.index(z) + k) % 12]
def ms(s):  # 「十一十二正二」→ {11,12,1,2}
    out, i = set(), 0
    while i < len(s):
        for m in ('十一', '十二', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十'):
            if s.startswith(m, i): out.add(MI[m]); i += len(m); break
        else: raise ValueError(s)
    return out
WX = dict(zip(Z, '水土木木土火火土金金土水'))
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '火': '金', '土': '水', '金': '木', '水': '火'}
CS = {'木': '亥', '火': '寅', '金': '巳', '水': '申', '土': '申'}  # 长生（土随水）
def stage(w, k): return Z[(Z.index(CS[w]) + k) % 12]    # 0 长生 1 沐浴 2 冠带 3 临官 4 帝旺 5 衰 6 病 7 死 8 墓 9 绝 10 胎 11 养
def five(w): return {MI[mon(stage(w, k))] for k in (11, 0, 2, 3, 4)}   # 养长生冠带临官帝旺
GWX = dict(zip(G, '木木火火土土金金水水'))
GUI = {'甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '子申', '己': '子申', '丙': '亥酉', '丁': '亥酉', '壬': '卯巳', '癸': '卯巳', '辛': '寅午'}
known = []
def norm(s): return s.replace('/', '').replace('困', '囷').replace('稠', '椆').replace('枧', '梘').replace('檐', '簷').replace('牕', '窗').replace('栏', '欄')

# ---------- taichan ----------
t = J('B079-taichan.json'); h = t['_hedin']
# 1 丘公暗刀煞：正月起支 + 逐月顺行；与 B085 p060 逐格同
q = t['五公暗刀煞']; b85 = {r[2]: r[4:16] for r in T('B085-jiugong-yueli.tsv') if r[0] == 'p060'}
for gz, st in q['正月起支'].items():
    for i, m in enumerate(M):
        cell = q['表'][gz][m]; assert cell['方'] == zi(st, i) and cell['物'] == q['支配物'][cell['方']], (gz, m)
    assert b85[gz + '年'] == [zi(st, i) for i in range(12)], gz
assert h['五公暗刀煞']['寅'] == ['蚕桑', '六畜']
print('丘公暗刀煞 5×12 格合起法，与 B085 p060 逐格同（卯位物本书厨廨、B085 厨磨，V3b-3）')
known.append('V3b-3 丘公暗刀煞卯位：本书「厨廨」，B085 p060「厨磨」')
# 2 六甲胎神、六畜：与 B085 p061–p062 逐格比
yf = {}
for r in T('B085-yuefang.tsv')[1:]:
    if r[0] in ('p061', 'p062'): yf.setdefault(r[1], {})[r[4]] = r[5]
assert [norm(t['六甲胎神_按月'][m]) for m in M] == [norm(yf['六甲胎神'][m]) for m in M]
nf = {}
for r in T('B085-nianfang.tsv')[1:]:
    if r[0] == 'p062': nf.setdefault(r[1], []).append(r[5])
y = t['六畜所忌_按年']
for k in ('牛皇七煞', '牛火血', '牛飞廉'): assert y[k] == nf[k], k
assert [norm(x) for x in h['六畜所忌_按年']['岁牛神']] == [norm(x) for x in nf['岁牛神']]
assert y['牛皇七煞'] == ['巽', '艮', '乾'] * 4 and y['牛飞廉'] == [x for z in '辰午申戌子寅' for x in (z, z)]
assert y['牛火血'] == [Z[i // 2] if i % 2 == 0 else Z[(i // 2 + 6) % 12] for i in range(12)]
print('六甲胎神 12 格、岁牛神／牛皇七煞／牛火血／牛飞廉 48 格与 B085 p061–p062 同；后三者合循环规律')
n = 0; diff = []
for mine, b in (('牛皇煞_按月(核定)', '牛皇煞'), ('马皇煞_按月(核定)', '马皇煞'), ('马胎', '马胎'), ('羊胎(核定)', '羊胎'), ('猪胎(核定)', '猪胎'), ('猫胎(核定)', '猫胎')):
    for m in M:
        a = t[mine].get(m)
        if a is None: continue
        n += 1
        if norm(a) != norm(yf[b][m]): diff.append(f'{b}{m}月 本书「{a}」 B085「{yf[b][m]}」')
assert n == 69, n
assert diff == ['猪胎十月 本书「篱壁」 B085「壁」', '猫胎十二月 本书「户」 B085「炉」'], diff
known += ['V3b-11 ' + diff[0] + '（B085 脱篱）', 'V3b-14 ' + diff[1] + '（两说）', 'V3b-12 猫胎正二三：本书一格「沟」，B085 正猫、二胎、三沟']
print(f'牛皇煞、马皇煞、四胎 {n} 格与 B085 p062 比：{len(diff)} 格不同（见已知出入）')
# 3 天罡：指方＝时＋3＋月序；与 B085 p063 12×12 同
tg = t['天罡制凶方吉时']['表_月_方_时']; b = {r[1]: r[2:14] for r in T('B085-tiangang-shi.tsv')[1:]}
for i, m in enumerate(M):
    assert len(tg[m]) == 12
    for fang, shi in tg[m].items():
        assert Z[(Z.index(shi) + 3 + i + 1) % 12] == fang, (m, fang); assert b[fang][i] == shi
print('天罡 144 格合「戌加月建」式，与 B085 p063 逐格同')

# ---------- hehun-xia ----------
x = J('B079-hehun-xia.json'); hx = x['_hedin']
# 4 宫命二卦：宫、命两套各自对称
gm = x['配合宫命二卦']['表']; rows = list(gm)
GN = {r: '一二三四五六七八九'.index(r[0]) + 1 for r in rows}; MG = {r: r.split('/')[1] for r in rows}
for r in rows:
    gs = [v['宫'] for v in gm[r].values()]; ms_ = [v['命'] for v in gm[r].values()]
    assert sorted(gs) == sorted(GN.values()) and sorted(ms_) == sorted(MG.values()), r
    assert gm[r]['归魂(中婚)'] == {'宫': GN[r], '命': MG[r]}
    for col, v in gm[r].items():
        other = [s for s in rows if GN[s] == v['宫']][0]; assert gm[other][col]['宫'] == GN[r], (r, col)
        other = [s for s in rows if MG[s] == v['命']][0]; assert gm[other][col]['命'] == MG[r], (r, col)
print('宫命二卦 8×8 格：宫、命两套各自两两对称，归魂＝本宫（六宫「午」V3b-18、八宫游魂 3 V3b-19、九宫游魂 2 V3b-20）')
# 5 生克
FUW = ['木', '火', '土', '金', '水']; sk = x['配男女命生克']['表']
SAME = {'木': '宜子', '火': '多竞', '金': '呻吟', '水': '不同居', '土': '同助(?)'}
for r, cells in sk.items():
    mw = r[-3]; assert len(cells) == 5
    for fw, c in zip(FUW, cells):
        if fw == mw: assert c == SAME[mw]
        elif SHENG[mw] == fw: assert c == '相生'
        elif SHENG[fw] == mw: assert c in ('相和', '多子'), (r, fw, c)
        elif KE[mw] == fw: assert c[0] in '财益', (r, fw, c)
        else: assert KE[fw] == mw and c == '鬼贼'
print('配男女命生克 25 格合生克通例（女生男金男土妇、土男火妇作「多子」）')
# 6 禄财吉月、财库
for g2 in ('甲乙', '丙丁', '戊己', '庚辛', '壬癸'):
    w = GWX[g2[0]]
    assert ms(x['向禄(核定)'][g2]) == five(w) and ms(x['向财(核定)'][g2]) == five(KE[w])
    assert x['男女禄财吉月']['禄库'][g2] == mon(stage(w, 8)) and x['男女禄财吉月']['财库'][g2] == mon(stage(KE[w], 8))
for zz in ('亥子', '寅卯', '巳午', '申酉', '辰戌丑未'):
    w = WX[zz[0]]
    assert ms(x['男女财库吉月_财(核定)'][zz]) == five(KE[w]) and x['男女财库吉月']['库'][zz] == mon(stage(KE[w], 8))
print('向禄、禄库、向财、财库 20 格，财、库 10 格合「养长生冠带临官帝旺／墓」推法（土随水）')
for gs_, v in x['天乙贵人月'].items():
    assert {MI[s] for s in v.split('、')} == {MI[mon(z)] for z in GUI[gs_[0]]}
print('天乙贵人月 5 组合贵人歌')
# 7 破败、孤寡、孤虚、白衣、胎胞，对 B013
J13 = J('B013-v3-jiaqu.json')
def find(o):
    for k, v in o.items():
        if '合婚凶煞' in k: return v
        if isinstance(v, dict):
            r = find(v)
            if r: return r
hh = find(J13)
pb = x['男女破败凶月_按生年支']
for i, z in enumerate(Z):
    grp = [k for k in hh['鐵掃帚（男掃女家／女掃男家）'] if z in k][0]
    assert hh['鐵掃帚（男掃女家／女掃男家）'][grp] == pb['男铁扫帚'][i] + '/' + pb['女铁扫帚'][i]
    assert pb['六害'][i] == hh['六害（月）'][z] == mon(Z[(7 - i) % 12])
    assert hh['骨髓破（男破女家／女破男家）'][z].split('/')[0] == pb['骨髓破(冰消瓦解)'][i].replace('(?)', '')
print('铁扫帚 24 格、六害 12 格（＝六害支之月）、骨髓破 12 格与 B013 p179 同')
gs = x['孤神寡宿']
for k, a, b2 in zip(gs['keys'], gs['孤神(男忌)'], gs['寡宿(女忌)']):
    nxt = Z[(Z.index(k[-1]) + 1) % 12]; prv = Z[(Z.index(k[0]) - 1) % 12]
    assert a == mon(nxt) and b2 == mon(prv)
    g13 = [v for kk, v in hh['孤辰寡宿'].items() if set(kk) == set(k)][0]
    assert g13['男忌'] == a + '月' and g13['女忌'] == b2 + '月'
gx = x['孤虚_按旬']
for i, (k, gu, xu) in enumerate(zip(gx['keys'], gx['孤'], gx['虚'])):
    kong = [Z[(Z.index(k[1]) + 10) % 12], Z[(Z.index(k[1]) + 11) % 12]]
    assert ms(gu) == {MI[mon(z)] for z in kong} and ms(xu) == {MI[mon(zi(z, 6))] for z in kong}
    assert hh['孤虛（按旬）'][k] == {'孤': gu + '月', '虛': xu + '月'}
for k, v in x['白衣煞'].items(): assert ms(v) == {MI[mon(zi(z, 3))] for z in k}
for k, v in x['胎胞相冲月(穿胎煞)'].items():
    if k == '注': continue
    assert ms(v) == {(m + 2) % 12 + 1 for m in ms(k)}
print('孤神寡宿 8 格、孤虚 12 格（旬空及其冲）与 B013 同；白衣煞 12 格＝生支＋3 及其冲；胎胞相冲 12 格＝相隔三月')
pd = x['破败_按生年支组']; s13 = hh['四敗下生']
for i, k in enumerate(pd['keys']):
    g13 = s13[[kk for kk in s13 if kk != '表頭' and kk != 'note' and set(kk) == set(k.replace('(?)', ''))][0]]
    assert [pd['大败'][i], pd['狼籍'][i], pd['八败'][i]] == [g13[0], g13[1], g13[3]]
    if pd['飞天狼籍'][i] != g13[2].replace('(?)', ''): known.append(f'V3b-29 飞天狼籍{k.replace("(?)", "")}：本书「{pd["飞天狼籍"][i]}」，B013「{g13[2]}」')
print('大败、狼籍、八败 12 格与 B013「四敗下生」同')
# 8 望门、多厄、妨
mn, wn = x['男_按纳音'], x['女_按纳音']
for d_, key, fz in ((mn, '妻多厄', '妨三妻'), (wn, '夫多厄', '妨三夫')):
    for w, a, f in zip(d_['keys'], d_[key], d_[fz]):
        f = f.replace('(?)', ''); assert len(ms(f)) == 3 and ms(a) < ms(f)
for w, wm, f in zip(wn['keys'], wn['望门寡'], wn['妨三夫']):
    assert wm == f.replace('(?)', '')[-1:] or wm == f[-1:], (w, wm, f)
for w in mn['keys']:
    a = hh['男命（納音）'][w]; i = mn['keys'].index(w)
    assert a['妻多厄'] == mn['妻多厄'][i] + '月' and a['死墓絕妨妻'] == mn['妨三妻'][i].replace('(?)', '') + '月'
    if a['望門守鰥'] != mn['望门鳏'][i] + '月': known.append(f'V3b-35 男{w}望门鳏：本书{mn["望门鳏"][i]}，B013 {a["望門守鰥"]}')
for w in wn['keys']:
    a = hh['女命（納音）'][w]; i = wn['keys'].index(w)
    assert a['夫多厄'] == wn['夫多厄'][i] + '月' and a['望門守寡'] == wn['望门寡'][i] + '月'
    if ms(a['死墓絕妨夫'][:-1]) != ms(wn['妨三夫'][i].replace('(?)', '')): known.append(f'V3b-36 女{w}妨三夫：本书{wn["妨三夫"][i]}，B013 {a["死墓絕妨夫"]}')
print('妻夫多厄 10 格、男妨三妻 5 格、女望门寡 5 格与 B013 同；女望门寡＝妨三夫末月')
# 9 翁姑夫、妻父母（核定后）
REL = {'木': '五六七八', '火': '八九十十一', '土': '二三四五', '金': '十一十二正二', '水': '二三四五'}
REV = {v: k for k, v in SHENG.items()}; KEV = {v: k for k, v in KE.items()}
fix = {('申酉金', '翁'): '十一十二正二', ('寅卯木', '妻母'): '八九十十一', ('申酉金', '妻'): None}
for tab, roles in (('翁姑夫所忌(女命)', {'翁': lambda w: w, '姑': lambda w: KE[w], '夫': lambda w: KEV[w]}),
                   ('妻父母所忌(男命)', {'妻父': lambda w: REV[w], '妻母': lambda w: SHENG[w], '妻': lambda w: KE[w]})):
    for who, v in x[tab].items():
        w = who[-1]
        for role, f in roles.items():
            mm, el = v[role]; el = el[0]; mm = fix.get((who, role)) or mm.replace('(?)', '')
            assert el == f(w), (who, role)
            assert ms(mm) == ms(REL[el]), (who, role, mm)
print('翁姑夫 15 格、妻父母 15 格合「亲属五行定月」通例（金女翁、木男妻母、金男妻三格按 V3b-38～40 核定）')
# 10 进退财 对 B013
jt = x['进退财(以生命纳音论)']
def parse(s): m_ = re.match(r'(.+?)至(.+?)月(进|退|益)(.+?)年', s); return m_.groups()
for sex, key in (('男', '男命（納音）'), ('女', '女命（納音）')):
    for w, pair in jt[sex].items():
        a = hh[key][w]; mine = {}
        for s in pair:
            f_, t_, k, yrs = parse(s); span = {(MI[f_] - 1 + j) % 12 + 1 for j in range((MI[t_] - MI[f_]) % 12 + 1)}
            assert len(span) == 6; mine['进' if k in '进益' else '退'] = (f_ + '至' + t_, yrs)
        for k, kk in (('进', '益財'), ('退', '退財')):
            b_ = a[kk].replace('廿', '二十').replace('卅', '三十').replace('(?)', '')
            if f'{mine[k][0]}月' not in b_ or f'{mine[k][1]}年' not in b_:
                known.append(f'V3b-43 {sex}{w}{k}财：本书{mine[k][0]}月{mine[k][1]}年，B013「{a[kk]}」')
print('进退财 20 格：每命两段各六个月，与 B013 p180 逐格比')

# ---------- guansha ----------
g = J('B079-guansha.json'); B = J('B013-v3-guansha.json')['關']
by = g['guansha_by_year']
for i, z in enumerate(Z):
    assert by['短命关'][i] == '巳寅辰未'[i % 4]
    grp = [k for k in B['鬼門關（年支→時）'] if z in k][0]
    assert by['鬼门关'][i] == B['鬼門關（年支→時）'][grp][grp.index(z)]
    grp = [k for k in B['短命關（年支→時）'] if z in k and k != 'note'][0]
    assert by['短命关'][i] == B['短命關（年支→時）'][grp].replace('(?)', '')
    for k in by: assert by[k][i] in Z
bm = g['guansha_by_month']
for i, m in enumerate(M):
    assert bm['四柱关'][i] == Z[(5 - i) % 12]
    grp = [k for k in B['四柱關（月→時）'] if k != 'note' and m in re.findall('十一|十二|[正二三四五六七八九十]', k)][0]
    assert bm['四柱关'][i] in B['四柱關（月→時）'][grp]
assert bm['金锁关'] == ['巳', '巳', '戌', '戌', '未', '未', '子', '子', '亥', '亥', '戌', '戌']
print('短命关、鬼门关 24 格与 B013 p179/p182 同；四柱关 12 格＝正月巳逆行，与 B013 p180 同；金锁关照刻')
bn = g['guansha_by_nayin']; WU = bn['keys']
for i, w in enumerate(WU):
    tie = B['鐵蛇關（年納音→時）'].get(w) or B['鐵蛇關（年納音→時）']['水土（頁 195）']
    assert bn['铁蛇关'][i].replace('(?)', '') == tie
    bh = [v for k, v in B['白虎關（納音→時）'].items() if w in k][0]
    val = '午' if w == '土' else bn['白虎煞'][i]
    assert val == bh, w
print('铁蛇关、白虎煞 10 格与 B013 p179/p184 同（白虎煞土刻「年」核定「午」，V3b-54）')
assert g['百日关_by_month_group'] == {'正四七十': '辰戌丑未', '三六九十二': '子午卯酉', '二五八十一': '寅申巳亥'}
for k, v in g['百日关_by_month_group'].items():
    z0 = [z for z in Z if mon(z) == re.match('十一|十二|[正二三四五六七八九十]', k).group()][0]
    grp = [kk for kk in B['百日關（月→生時）'] if z0 in kk][0]; assert B['百日關（月→生時）'][grp] == v + '時'
print('百日关 3 组与 B013 p178 同')
ji = g['□胸关_by_year_stem(核定)']; zl = B['坐欄轎日時（年干）']
for k, v in ji.items():
    if k == '据': continue
    assert zl[[kk for kk in zl if set(k) <= set(kk)][0]] == v
jf = g['鸡飞落井关_by_year_stem(核定)']
for k in ('甲己', '乙丙丁', '庚辛', '壬癸'):
    s = jf[k]; assert len(s) == 3 and {Z.index(c) % 4 for c in s} == {Z.index(s[0]) % 4}
print('□胸关 4 组与 B013 坐欄轎日時／雞飛關同；鸡飞落井关 4 组皆三合局')
se = g['guansha_by_season']
for name, bk in (('阎罗关', '閻王取命關（季→時）'), ('四季关', '四季關（季→日）'), ('急脚关', '急腳關（季→時）')):
    for i, s in enumerate('春夏秋冬'):
        if set(se[name][i]) != set(B[bk][s].replace('(?)', '')): known.append(f'V3b-55～57 {name}{s}：本书{se[name][i]}，B013「{B[bk][s]}」')
for i, gan in enumerate(G):
    grp = [k for k in B['急腳煞（年干→時）'] if gan in k][0]
    assert g['急脚煞_by_year_stem'][gan] == B['急腳煞（年干→時）'][grp][grp.index(gan)]
print('急脚煞 10 格与 B013 p186 同')
for k, v in g['背毁煞_贵人'].items(): assert set(v) == set(GUI[k[0]])
for k, v in g['指背煞'].items(): assert v == stage(WX[k[1]], 0)
for w, v in g['克嗣煞_时'].items(): assert v == ''.join(stage(w[0], s) for s in (5, 6, 7, 9)), w
for w, v in g['生旺月'].items(): assert v == ''.join(stage(w[0], s) for s in (0, 2, 3, 4)), w
TH = {'寅午戌': '卯', '巳酉丑': '午', '申子辰': '酉', '亥卯未': '子'}
for i, z in enumerate(Z): assert g['桃花煞_by_year'][i] == [v for k, v in TH.items() if z in k][0]
assert set(g['穿心六害']['pairs']) == {a + b for a, b in (('丑', '午'), ('子', '未'), ('寅', '巳'), ('卯', '辰'), ('申', '亥'), ('酉', '戌'))}
assert all(Z.index(a) + Z.index(b) in (7, 19) for a, b in g['穿心六害']['pairs'])
print('背毁煞贵人、指背煞（三合长生）、克嗣煞（衰病死绝）、生旺月（长生冠带临官帝旺）、桃花（咸池）、六害均合推法')

print('已知原书出入（核定编号见 yiwu-v3b.md）：')
for k in known: print('  -', k)
print('自检通过')
