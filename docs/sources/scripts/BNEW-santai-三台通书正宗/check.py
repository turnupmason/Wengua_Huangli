# BNEW-santai 自检（S2、S5）：数据格数、干支合法、可推之格与推法比对、与已收他书同表互核、覆盖表页数。
# 用法（仓库根下）: python -X utf8 -P -E docs/sources/scripts/BNEW-santai-三台通书正宗/check.py [仓库根]
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
import json, sys, pathlib, re, subprocess
ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
HERE = pathlib.Path(__file__).resolve().parent
DATA = ROOT / 'docs/sources/data'
L = lambda n: json.loads((DATA / f'BNEW-santai-{n}.json').read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
ok = fail = 0
def chk(cond, msg):
    global ok, fail
    if cond: ok += 1
    else: fail += 1; print('FAIL', msg)
WX_G = dict(zip(G, '木木火火土土金金水水')); WX_Z = dict(zip(Z, '水土木木土火火土金金土水'))
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
chong = lambda a, b: (Z.index(a) - Z.index(b)) % 12 == 6

# 1 地母经
dm = L('dimujing')['years']
chk(len(dm) == 60 and sorted(r['干支'] for r in dm) == sorted(JZ), '地母经 60 年干支齐全')
chk([r['干支'][1] for r in dm] == [z for z in Z for _ in range(5)], '地母经 按五子…五亥分组次序')
for r in dm: chk(r['詩'] and r['卜'] and r['页'].startswith('p1'), f"地母经 {r['干支']} 詩卜页齐")
ill = sum(r['詩'].count('□') + r['卜'].count('□') for r in dm)
print('地母经 不清字 □：', ill, '；與 B064 異處合計（詩/卜）：', sum(r['與B064異處（詩/卜，處數）'][0] for r in dm), '/', sum(r['與B064異處（詩/卜，處數）'][1] for r in dm))
for gz in ('乙巳', '丙午', '丁未', '戊申'):
    r = next(x for x in dm if x['干支'] == gz); print(f"  {gz}（App 2025–2028 显示年）異處 詩{r['與B064異處（詩/卜，處數）'][0]} 卜{r['與B064異處（詩/卜，處數）'][1]}")

# 2 辯論凶星：可推之格
bz = {it['名']: it for it in L('bianzheng')['items']}
hw = list(bz['天地荒蕪']['正法'].values())
for m in range(12):  # 月建 = 寅 + m；孟平、仲破、季收
    jian = (2 + m) % 12; off = (3, 6, 9)[m % 3]
    chk(hw[m] == Z[(jian + off) % 12], f'荒蕪 {m + 1} 月 = 孟平仲破季收')
    season = m // 3; ju = ('巳酉丑', '申子辰', '亥卯未', '寅午戌')[season]
    chk(hw[m] in ju, f'荒蕪 {m + 1} 月 在本季受剋三合局')
su = list(bz['天地荒蕪']['所駁俗本'].values())
JC = '建除滿平定執破危成收開閉'
sujc = [JC[(Z.index(su[m]) - (2 + m)) % 12] for m in range(12)]
print('荒蕪俗本各月建除：', ''.join(sujc), '（本書駁語「執除危開」只合六至九、十一、十二月；四月閉、五月滿，正至三、十月與正法同）')
chk(all(sujc[m] in '執除危開' for m in (5, 6, 7, 8, 10, 11)), '荒蕪俗本 六至九、十一、十二月落在執除危開')
for i, v in enumerate(bz['絕烟火']['所駁俗本'].values()):
    for m in (i, i + 6): chk({JC[(Z.index(z) - (2 + m)) % 12] for z in v} == {'滿', '成'}, f'絕烟火俗本 {m + 1} 月為滿成日（與本書駁語合）')
for k, v in {'亥卯未': ('甲子', '木'), '寅午戌': ('丁卯', '火'), '申子辰': ('癸酉', '水'), '巳酉丑': ('庚午', '金')}.items():
    mubath = {'木': '子', '火': '卯', '水': '酉', '金': '午'}[v[1]]
    chk(v[0][1] == mubath and WX_G[v[0][0]] == v[1], f'絕烟火 {k} 局敗地配本行干')
chk(list(bz['不舉']['正法'].values()) == ['子', '卯', '午', '酉'], '不舉 四時敗地')
chk(list(bz['紅紗煞']['正法'].values()) == ['巳', '酉', '丑'], '紅紗 金局')
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
for g, (a, b) in bz['李廣箭']['正法'].items():
    chk(chong(a[0], b[0]), f'李廣箭 {g} 刃與冲刃相冲')
    if G.index(g) % 2 == 0: chk(a[0] == Z[(Z.index(LU[g]) + 1) % 12], f'李廣箭 {g} 陽刃＝祿前一位')
sf = bz['四廢']['正法']
for s, gz2, e in zip(sf, sf.values(), '木火金水'):
    for gz in gz2.split('、'): chk(WX_G[gz[0]] == WX_Z[gz[1]] and (KE[WX_G[gz[0]]] == e or KE[e] == WX_G[gz[0]]), f'四廢 {s} {gz} 干支同行且與季相剋')
sh = bz['十惡大敗']
chk(sorted(sh['日']) == sorted(['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥']), '十惡大敗 十日與通行同（己丑刻作巳丑）')
for p, d in sh['年命對避'].items():
    chk(d in sh['日'] and (KE[WX_G[d[0]]] == WX_G[p[0]] or KE[WX_G[p[0]]] == WX_G[d[0]]) and chong(d[1], p[1]), f'十惡對避 {p}人避{d}：天剋地冲')
chk(sorted(bz['破群']['日']) == sorted(['庚寅', '庚申', '壬辰', '戊辰', '甲寅', '己卯']), '破群 六日與現行 yuxiaji.ts POQUN 同')

# 3 年月日時卦例
BIGUA = ['復', '臨', '泰', '大壯', '夬', '乾', '姤', '遯', '否', '觀', '剝', '坤']
LV = ['太簇', '夾鍾', '姑洗', '仲呂', '蕤賓', '林鍾', '夷則', '南呂', '無射', '應鍾', '黃鍾', '大呂']
gua = L('nianyue-gua')['rows']
for i, r in enumerate(gua):
    chk(r['年卦'] == BIGUA[i] and r['月卦'] == BIGUA[(i + 2) % 12], f"卦例 {r['年支']} 年卦月卦＝十二辟卦")
    chk(r['律'].startswith(LV[i]) or (i == 3 and '仲呂' in r['律']), f"卦例 {r['年支']} 律呂")
diff = [r['年支'] for r in gua if r['日在'][0] != r['B013（鍾按訂正）']['日在'][0] or r['昏中'][0] != r['B013（鍾按訂正）']['昏中'][0]]
print('卦例 與 B013 鍾按訂正值不同的年支（日在或昏中）：', ''.join(diff))

# 4 未來流年 表頭規律、與 B013 三元說互核、逐月樣本與 lunar-javascript 推算互核
w = L('wannianli')
XIU = '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'
for i, h in enumerate(w['years']): chk(h['干支'] == JZ[i] and h['值年'][0] == XIU[(14 + i) % 28], f"流年 {h['干支']} 值年禽 28 宿輪")
b013 = json.loads((DATA / 'B013-v2-wannianli.json').read_text(encoding='utf-8'))
san = {s['甲子'][:4]: s for s in b013['sanyuan_qinxing']}
chk(XIU[(14 + 60) % 28] == '畢' and '畢' in san['康熙二十']['值年'] and san['康熙二十']['主事'].startswith('鬼') and '氐奎翼虛鬼箕畢'[60 % 7] == '鬼', '流年 外推 1684 上元畢星值年鬼宿主事，與 B013 三元說合')
chk(XIU[(14 + 240) % 28] == b013['years'][0]['值年禽'][0], '流年 外推 1864 值年禽，與 B013 同治三年表首（氐土星）合')
js = subprocess.run(['node', str(HERE / 'gen_wannianli.cjs'), '1624', '1625'], capture_output=True, text=True, encoding='utf-8').stdout
calc = [l.split() for l in js.splitlines() if l.startswith('  ')]
book = [m for k in ('1624 甲子', '1625 乙丑') for m in w['逐月樣本'][k]]
T = str.maketrans('满闭执', '滿閉執'); TX = str.maketrans('毕娄轸虚张参', '畢婁軫虛張參')
same_shuo = sum(1 for b, c in zip(book, calc) if c[1][:2] == b['朔'] and c[0].endswith(b['大小']))
same_xiu = sum(1 for b, c in zip(book, calc) if c[1][-1].translate(TX) == b['宿'])
same_jc = sum(1 for b, c in zip(book, calc) if c[1][2].translate(T) == b['建除'])
chk(len(book) == len(calc) == 24 and same_shuo == 24, f'流年樣本 朔日干支與月大小 24 月全合（實合 {same_shuo}）')
print(f'流年樣本（1624–1625）與 lunar-javascript：朔與大小 {same_shuo}/24，值宿 {same_xiu}/24，朔日建除 {same_jc}/24（不合者為交節前後，本書用平氣）')

# 5 覆蓋表
md = (ROOT / 'docs/sources/books/BNEW-santai.md').read_text(encoding='utf-8')
pages = re.findall(r'^\| p(\d{3}) \|', md, re.M)
chk(len(pages) == 107 and sorted(set(int(p) for p in pages)) == list(range(1, 108)), f'覆蓋表 p001–p107 各一行（實得 {len(pages)} 行）')
print(f'自检：通过 {ok} 项，失败 {fail} 项')
sys.exit(1 if fail else 0)
