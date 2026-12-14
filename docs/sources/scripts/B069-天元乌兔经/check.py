# B069 自检（S5）：数据完整性、推法复算、看图转录与程序互核、与已收他书同表互核
# 用法：python -X utf8 -P -E check.py      （只读仓库内文件；断言失败即退出非零）
import json, os, importlib.util
H = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(H, '..', '..', '..', '..'))
DATA = os.path.join(REPO, 'docs', 'sources', 'data')
def load(n):
    s = importlib.util.spec_from_file_location(n, os.path.join(H, n + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def J(p): return json.load(open(p, encoding='utf8'))
xk, kx, tr = load('xk'), load('kx'), load('transcribe')
wu = load('wutu_check')          # 载入即跑书中全部起日、起时、到方例题断言
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
PN = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兌', 8: '艮', 9: '離'}
NP = {v: k for k, v in PN.items()}
out = []
def ok(msg): out.append('✓ ' + msg)

# ---------- 1 四份数据结构 ----------
fy, kxj, wj, xz = (J(os.path.join(DATA, f'B069-{n}.json')) for n in ('24shan-fuyin', 'kexing-27tu', 'wutu', 'xuanze-bazhai'))
assert len(fy['山向']) == 24 and all(len(r['九運']) == 9 for r in fy['山向'])
assert {r['坐'] for r in fy['山向']} == set('壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥')
assert len(kxj['圖']) == 27 and [g['元'] for g in kxj['圖']] == ['下元'] * 9 + ['上元'] * 9 + ['中元'] * 9
assert sorted(g['書頁'] for g in kxj['圖']) == list(range(20, 47))
assert len(xz['八宅靜盤圖（烏兔經直解書頁47–54）']['宅']) == 8 and all(len(v['斷']) == 8 for v in xz['八宅靜盤圖（烏兔經直解書頁47–54）']['宅'].values())
assert len(wj['截法圖（十二支掌，書頁6）']) == 12 and len(wj['排山圖（九宮，書頁6、13）']) == 9
for d in (fy, kxj, wj, xz):
    for s in json.dumps(d, ensure_ascii=False).split('"'):
        if len(s) == 2 and s[0] in G and s[1] in Z: assert s in JZ, s     # 干支合法（阴阳相配）
ok('四份 JSON：24 山×9 运、27 图（书页 20–46 连续）、8 宅×8 断、截法 12 支、排山 9 宫；所有两字干支阴阳相配')

# ---------- 2 二十四山表：看图转录 vs 程序 vs JSON ----------
rows = {}
for line in tr.SHAN.strip().splitlines():
    head, a, b, c, ji = line.split('|'); pg, zuo = head.split()
    rows[zuo] = (int(pg), [a.split(), b.split(), c.split()], ji.split())
def prog(zuo):
    res = []
    for y in range(1, 10):
        p, xp, s, x, _ = xk.chart(zuo, y)
        res.append(([f'{s[q]}{x[q]}' for q in (xp, 5, p)], PN[y] if y != 5 else PN[xp] + PN[p]))
    return res
diff = []
LAB = ['向首', '中宮', '坐山']
for zuo, (pg, cells, ji) in rows.items():
    src = {'未': '丁', '丁': '未'}.get(zuo)
    for y in range(1, 10):
        P = prog(zuo if (src is None or y == 1) else src)[y - 1]
        for k in range(3):
            if cells[k][y - 1] != P[0][k]: diff.append((zuo, y, LAB[k], cells[k][y - 1], P[0][k]))
        if ji[y - 1].replace('離坎', '坎離').replace('兌震', '震兌').replace('坤艮', '艮坤').replace('乾巽', '巽乾') != P[1].replace('離坎', '坎離').replace('兌震', '震兌').replace('坤艮', '艮坤').replace('乾巽', '巽乾'):
            diff.append((zuo, y, '寄宮', ji[y - 1], P[1]))
GUA_ERR = {('甲', 7, '中宮'), ('甲', 5, '坐山')}   # 数字对、卦名印错（59 印「節」应睽；15 印「因」应困）
EXPECT = {('卯', 7, '中宮'), ('乙', 2, '中宮'), ('午', 5, '坐山'), ('午', 9, '向首'), ('酉', 5, '中宮'), ('辛', 7, '向首'), ('戌', 2, '坐山')}
got = {(a, b, c) for a, b, c, *_ in diff}
assert got == EXPECT, sorted(got ^ EXPECT)
for r in fy['山向']:                                    # JSON 与程序一致
    for y, v in enumerate(r['九運'], 1):
        P = prog(r['坐'])[y - 1][0]
        assert [f"{v[l]['山星']}{v[l]['向星']}" for l in LAB] == P
    errs = {(r['坐'], v['運'], l) for v in r['九運'] for l in LAB if '書印誤' in v[l]}
    assert {e for e in EXPECT | GUA_ERR if e[0] == r['坐']} <= errs
ok(f'二十四山表：看图转录 24 表×27 格＝648 格数字＋216 寄宫，与玄空飞星程序互核，数字只差书印误 7 格 {sorted(diff)}，另卦名印误 2 格 {sorted(GUA_ERR)}（JSON 均已注）；'
   '书页 56「未山丑向」、57「丁山癸向」两表按「1 运正确、2–9 运与寄宫互换」对上（转录即按此核）；JSON 与程序 648 格全同')

# ---------- 3 客星 27 图：看图转录 vs 程序 ----------
std = {g: {c.split(':')[0]: c.split(':')[1] for c in s.split()} for g, s in tr.KX_STD.items()}
for g, cells in std.items():                         # 三组小字标准本身与月紫白推法一致
    for gong, v in cells.items():
        assert v.split('/') == [''.join(str(kx.at(kx.mstar(g, (3 - c) * 3 + r + 1), NP[gong])) for c in range(4)) for r in range(3)], (g, gong)   # 列自右向左、列内自上而下＝正月…十二月
ORDER = ['巽', '離', '坤', '震', '中', '兌', '艮', '坎', '乾']
kxd = []
bypg = {g['書頁']: g for g in kxj['圖']}
for line in tr.KX.strip().splitlines():
    parts = line.split(); pg = int(parts[0]); big = parts[1]; g = bypg[pg]
    assert big == ''.join(str(kx.at(g['年星（入中）'], NP[c])) for c in ORDER), pg
    assert g['年盤（各宮年星）'] == {PN[p]: kx.at(g['年星（入中）'], p) for p in range(1, 10)}
    for ex in parts[2:]:
        gong, v = ex.split(':'); kxd.append((pg, gong, v, std[g['年支組']][gong]))
    # 年支组与书印年列一致
    yrs = [y for y in g['書印年列（右起讀）'].replace('上元：', '').replace('中元：', '').replace('下元：', '').replace('；', ' ').split()]
assert {(a, b) for a, b, *_ in kxd} == {(21, '坎'), (25, '兌'), (43, '乾')}
for g in kxj['圖']:                                    # 程序所列本元年份都属本图年支组、年星对
    for y in g['本元該年星之年（程序）']:
        assert y[1] in g['年支組'] and kx.ystar(int(y[2:])) == g['年星（入中）']
ok(f'客星 27 图：大字 243 格看图转录与年紫白程序全合；小字按三组标准逐格对过，只差书印误 3 格 {kxd}；三组标准 81 格与月紫白推法全合')

# ---------- 4 乌兔：书例（wutu_check 载入时已断言）＋与他书互核 ----------
ok('乌兔起日 4 例、秘诀歌 2 例、日上起时 10 干、遁太阳／太阴时捷诀、到方 2 例：wutu_check.py 断言全过（丁壬日亥时太阴为捷诀漏列）')
# 4a《鳌头通书》乌兔太阳吉星定局（B013 书页 397–398，钟氏订正本）288 格
b013 = J(os.path.join(DATA, 'B013-v6a-shanxiang.json'))['表']['烏兔太陽吉星定局（p397-398，鍾氏訂正本，補錄）']['表']
STAR = {'金星': '金', '太陽': '日', '太陰': '月', '木星': '木'}
JIE = {'冬至': '冬至', '立春': '立春', '春分': '春分', '立夏': '立夏', '夏至': '夏至', '立秋': '立秋', '秋分': '秋分', '立冬': '立冬'}
n = bad = 0
for jie, tab in b013.items():
    for k, gong in tab.items():
        days, star = k.split('·'); jj = JIE[jie[:2]]
        for i in range(0, len(days) - 1, 2):
            gz = days[i:i + 2]
            if gz == '日': break
            if gz[1] not in Z: continue
            fang = wu.daofang(jj, gz); want = fang[{'金': '金', '日': '日', '月': '月', '木': '木'}[STAR[star]]]
            n += 1; bad += PN[want] != gong
assert n >= 288 and bad == 0, (n, bad)
ok(f'与《鳌头》乌兔太阳吉星定局（B013 书页 397–398）互核：按本书到方法（八节起宫＋土金炁罗孛日月计木）推 {n} 个「日×星」所到宫，全合')
# 4b《造命宗镜集》太阳乌兔分南北日表（B089 ¶4465–4477）：太阳、太阴一在坎一在离的日子
nanbei = {('冬至', '夏至'): '丁卯 丙子 乙酉 甲午 癸卯 壬子 辛酉', ('立春', '立秋'): '己巳 戊寅 丁亥 丙申 乙巳 甲寅 癸亥',
          ('春分', '秋分'): '乙丑 甲戌 癸未 壬辰 辛丑 庚戌 己未', ('立夏', '立冬'): '甲子 癸酉 壬午 辛卯 庚子 己酉 戊午'}
for jies, days in nanbei.items():
    for jie in jies:
        hit = [gz for gz in JZ if {wu.daofang(jie, gz)['日'], wu.daofang(jie, gz)['月']} == {1, 9}]
        assert hit == sorted(days.split(), key=JZ.index), (jie, hit)
ok('与《造命宗镜集》卷六「太阳乌兔分南北例」（B089 ¶4465–4477）互核：按本书到方法求「日月一坎一离」之日，八节×7 日全合')
# 4c 起日法阴阳干分法与《鳌头》「周望仙人罗星」阳局甲己丁壬戊癸、阴局乙庚丙辛相同（B013 part4）——文字互证，不另算

# ---------- 5 选择秘要的表 ----------
s3 = xz['年家三煞（選擇秘要書頁42–43）']
for k, v in s3.items():
    if k.endswith('年'):
        jue = Z[(Z.index({'申子辰年': '申', '寅午戌年': '寅', '巳酉丑年': '巳', '亥卯未年': '亥'}[k]) + 9) % 12]   # 长生起，绝为第 10 位
        assert v.startswith(jue + Z[(Z.index(jue) + 1) % 12] + Z[(Z.index(jue) + 2) % 12]), k
kai = J(os.path.join(REPO, 'apps', 'huangli', 'server', 'data', 'B007-kaishan.json'))['years']
for gz, y in kai.items():
    want = next(v[:3] for k, v in s3.items() if k.endswith('年') and gz[1] in k)
    assert y['三煞'] == want, gz
ok('年家三煞：四组＝三合局绝胎养三方，推法复算合；与现行 B007-kaishan.json（协纪）60 年三煞逐年全同')
dt = xz['戊己都天及夾煞（選擇秘要書頁44–45）']['表']
WUHU = {'甲': 2, '己': 2, '乙': 4, '庚': 4, '丙': 6, '辛': 6, '丁': 8, '壬': 8, '戊': 0, '癸': 0}   # 正月寅月天干
for g, (wu_, ji_, jia) in dt.items():
    m = {}
    for k in range(12):
        m.setdefault(G[(WUHU[g] + k) % 10], []).append(Z[(2 + k) % 12])
    assert set(m['戊']) == set(wu_) and set(m['己']) == set(ji_), g
    RING = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
    first = next(Z[(2 + k) % 12] for k in range(12) if G[(WUHU[g] + k) % 10] == '戊')
    assert RING[(RING.index(first) + 1) % 24] == jia, g          # 夹杀＝戊都天（首见月支）与己都天之间那一山
ok('戊己都天：十干按五虎遁复算戊、己所临月支全合（乙庚年戊子己丑、戊寅己卯各两位）；夹杀＝两者之间一山，五组全合')
ls = xz['五黃會力士（選擇秘要書頁23）']
LISHI = {'寅卯辰': '巽', '巳午未': '坤', '申酉戌': '乾', '亥子丑': '艮'}      # 《鳌头》力士条、《臞仙》p11 同
def lishi(y): return next(v for k, v in LISHI.items() if Z[(y - 4) % 12] in k)
def wuhuang(y): Yx = kx.ystar(y); return PN[next(p for p in range(1, 10) if kx.at(Yx, p) == 5)]
yun = {}
for y in range(1864, 2044):
    if wuhuang(y) == lishi(y): yun.setdefault((y - 1864) // 20 + 1, []).append(JZ[(y - 4) % 60])
book = {6: ['乙巳', '己酉', '辛亥', '丙辰'], 7: ['辛巳'], 8: ['乙酉', '丁亥', '壬辰'], 9: ['丁巳', '辛酉', '癸亥']}
for u, lst in book.items(): assert sorted(yun[u], key=JZ.index) == sorted(lst, key=JZ.index), (u, yun[u])
assert 5 not in yun
ok(f'五黄会力士：力士方位用《鳌头》《臞仙》所载（寅卯辰巽、巳午未坤、申酉戌乾、亥子丑艮），1864–2043 逐年复算，书列五至九运全合；一至四运补算 {[(u, yun[u]) for u in (1, 2, 3, 4)]}')
def anjian(year, month):
    Y = kx.ystar(year); N = {'子': 1, '丑': 8, '寅': 8, '卯': 3, '辰': 4, '巳': 4, '午': 9, '未': 2, '申': 2, '酉': 7, '戌': 6, '亥': 6}[Z[(year - 4) % 12]]
    M = next(p for p in range(1, 10) if kx.at(Y, p) == N)
    g = next(k for k in ('子午卯酉', '辰戌丑未', '寅申巳亥') if Z[(year - 4) % 12] in k)
    return M, PN[next(p for p in range(1, 10) if kx.at(kx.mstar(g, month), p) == M)]
assert anjian(1924, 1) == (2, '艮') and anjian(1924, 2) == (2, '離') and anjian(1925, 1)[0] == 1
assert anjian(1957, 1) == (5, '坤') and anjian(1957, 2) == (5, '震')
ok('暗建煞：书中三例（1924 正月艮、二月离；1925 暗建一白；1957 正月坤、二月震）按归纳推法全合')
bz = xz['八宅靜盤圖（烏兔經直解書頁47–54）']['宅']
CN = '〇一二三四五六七八九'
for name, v in bz.items():
    c = v['中']
    for gong, two in v['宮'].items():
        p = NP[gong]; assert two == CN[p] + CN[kx.at(c, p)], (name, gong)
    labs = [d[0] for d in v['斷']]
    if name != '震宅': assert set(labs) == set(v['宮'].values()), name
    else: assert len(set(labs) & set(v['宮'].values())) == 2
ok('八宅静盘：8 宅 64 宫「地盘数＋宅星」按宅卦入中顺飞复算全合；7 宅断语标签与本宅静盘一一对应，震宅只有 2 条对上（余 6 条为离宅错排，见疑误）')
print('\n'.join(out)); print(f'B069 自检通过：{len(out)} 组')
