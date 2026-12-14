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
M = w['逐月']; R = M['rows']
chk(len(R) == 742 and sorted({r[0] for r in R}) == [str(y) for y in range(1624, 1684)], '流年逐月 60 年 742 月')
from collections import Counter
cnt = Counter(r[0] for r in R); chk(all(v in (12, 13) for v in cnt.values()) and sum(v == 13 for v in cnt.values()) == 22, '流年 每年 12 月或 13 月（閏年 22 個）')
for r in R: chk(len(r) == 9 and r[3] in ('大', '小') and (r[4] in JZ or '□' in r[4]), f'流年 {r[0]}{r[2]} 格式')
# 月月相接：次月朔＝本月朔＋30／29 日（干支 60 輪、值宿 28 輪）；不接者必須已在疑誤
known = {'1644四月', '1670十二月', '1675十月', '1675十一月', '1662六月', '1662七月', '1662八月'}
br = set()
for a_, b_ in zip(R, R[1:]):
    n = 30 if a_[3] == '大' else 29
    if a_[4] in JZ and b_[4] in JZ and (JZ.index(a_[4]) + n) % 60 != JZ.index(b_[4]): br.add(a_[0] + a_[2])
    if a_[6] in XIU and b_[6] in XIU and (XIU.index(a_[6]) + n) % 28 != XIU.index(b_[6]): br.add(a_[0] + a_[2])
chk(br <= known, f'流年 月月相接（不接處 {sorted(br)} 均已列疑誤）')
yw = ' '.join(e['页'] + e['原刻'] for e in w['疑誤'])
chk(all(k[:4] in yw for k in known), '流年 不接處年份均見疑誤')
# 刻數複讀：□ 只許留在補掃清單；補掃有放大倍數與所見筆畫；1625–1683 每年有抽核，錯率 > 1% 之年必全複看
kd = w['刻數複讀']
bu = {(x['年'], x['月'], x['列']) for x in kd['補掃']}
box = {(r[0], r[2], '節氣1' if j == 7 else '節氣2') for r in R for j in (7, 8) if '□' in r[j]}
chk(box <= bu, f'流年 □ 格 {len(box)} 個全在補掃清單（補掃 {len(bu)}）')
chk(all(r[j] and '□' not in r[j] for r in R for j in range(7)) , '流年 □ 只出現在節氣格')
chk(all(x['放大'] and x['所見筆畫'] and x['页'].startswith('p0') for x in kd['補掃']), '補掃 每條有頁、放大倍數、所見筆畫')
ck = {x['年']: x for x in kd['抽核']}
chk(sorted(ck) == [str(y) for y in range(1625, 1684)], '抽核 1625–1683 每年一條')
nterm = Counter(r[0] for r in R for j in (7, 8) if r[j])
nbox0 = Counter(x['年'] for x in kd['改格'] + kd['補掃'] if '□' in x['原'])  # 初錄為 □ 者
for y, x in ck.items():
    nun = nterm[y] - nbox0[y]  # 未複看＝初錄非 □ 之節氣格
    chk(x['抽核格數'] >= -(-nun // 5), f'抽核 {y} ≥ 未複看格的 1/5（{x["抽核格數"]}/{nun}）')
    if x['錯格數'] / x['抽核格數'] > 0.01: chk(x['全複看'] and x['全複看格數'] >= nterm[y] - 2, f'抽核 {y} 錯率 {x["錯格數"]}/{x["抽核格數"]} > 1%，已全複看 {x["全複看格數"]}/{nterm[y]} 格')
    else: chk(not x['錯格數'], f'抽核 {y} 無錯')
print(f"刻數複讀：改格 {len(kd['改格'])}、補掃 {len(kd['補掃'])}（其中仍為 □ {len(box)}）、全複看之年 {sorted(y for y, x in ck.items() if x['全複看'])}")
# 與大統曆平氣推算（gen_pingqi.cjs）逐格比
js = json.loads(subprocess.run(['node', str(HERE / 'gen_pingqi.cjs'), '1624', '1683', 'json'], capture_output=True, text=True, encoding='utf-8').stdout)
P = {(str(x['年']), x['月'] + '月' if not x['月'].endswith('月') else x['月']): x for x in js}
st = Counter(); tot = Counter()
for r in R:
    x = P.get((r[0], r[2]))
    tot['月'] += 1
    if not x: st['月名不同（閏月位置）'] += 1; continue
    for k, i in (('大小', 3), ('朔', 4), ('建除', 5), ('宿', 6)):
        if '□' in r[i]: continue
        tot[k] += 1; st[k] += r[i] == x[k]
    for j, q in enumerate([r[7], r[8]]):
        if not q or '□' in q: continue
        e = x['節氣'][j] if j < len(x['節氣']) else ''
        tot['節氣日'] += 1; st['節氣日'] += q[:2] == e[:2]
        tot['節氣時辰初正'] += 1; st['節氣時辰初正'] += q[2:4] == e[2:4]
print('流年逐月與平氣推算相合：' + '，'.join(f'{k} {st[k]}/{tot[k]}' for k in ('大小', '朔', '建除', '宿', '節氣日', '節氣時辰初正')) + f"；月名對不上（閏月位置不同）{st['月名不同（閏月位置）']} 月")
chk(st['朔'] / tot['朔'] > 0.9 and st['節氣日'] / tot['節氣日'] > 0.9, '流年 朔、節氣日與推算九成以上相合（朔差一日時宿、節氣日序隨之差）')

# 首卷上中各表（逐格錄）
for name in ('doushou', 'heluo-shang', 'heluo-xia', 'guaqi'):
    d = L(name)
    for tb in d['tables']: chk(all(len(r) == len(tb['columns']) for r in tb['rows']), f"{name} {tb['id']} 每行格數")
    print(f"{name}：表 {len(d['tables'])}、格 {sum(len(r) for tb in d['tables'] for r in tb['rows'])}、□ {sum(str(c).count('□') for tb in d['tables'] for r in tb['rows'] for c in r)}、與 B013 互核 {len(d['與B013互核'])}、疑誤 {len(d['疑誤'])}、B013 疑誤對校 {len(d['B013疑誤'])}")
ds = {t['id']: t for t in L('doushou')['tables']}
# S6 存疑讀法：每條有結論類與結論，無「未定」；整理者提出的五處都在
OK_KIND = ('讀定', '據本書他處', '據他書', '兩說並存', '無從核定')
for name in ('doushou', 'heluo-shang', 'heluo-xia', 'guaqi'):
    for x in L(name).get('存疑讀法', []):
        chk(x.get('結論') and any(x['結論類'].startswith(k) for k in OK_KIND) and '未定' not in x['結論類'], f"{name} 存疑讀法 {x['原刻'][:16]} 已定（{x['結論類']}）")
cy = ' '.join(x['原刻'] for x in L('doushou').get('存疑讀法', []))
chk(all(k in cy for k in ('行妄之人', '楚戟秦', '搃勢權', '陽若宜顯明宅藏', '如遇坐牛')), '斗首 五處存疑讀法逐條有結論')
chk(not any('(?)' in str(c) or '（?）' in str(c) for tb in L('doushou')['tables'] if tb['id'] in ('lun_tiaomu', 'jianchu_yiji') for r in tb['rows'] for c in r), '斗首逐條表無未定存疑標記')
# S3 逐條：斗首諸論與建除逐星宜忌逐條成表；卦氣圓圖中圈逐格；表內 □ 必有補掃記錄
chk(len(ds.get('lun_tiaomu', {}).get('rows', [])) >= 40, f"武才廉子貪官破鬼諸論逐條（{len(ds.get('lun_tiaomu', {}).get('rows', []))} 條）")
chk({r[0] for r in ds.get('jianchu_yiji', {}).get('rows', [])} >= set('建除滿平定執破危成收開閉'), '建除十二星逐星宜忌齊')
for name in ('doushou', 'guaqi'):
    d = L(name); nb = sum(str(c).count('□') for tb in d['tables'] if tb['id'] in ('lun_tiaomu', 'jianchu_yiji', 'yuantu_zhongquan') for r in tb['rows'] for c in r)
    chk(nb == 0 or len(d['補掃']) > 0, f'{name} 新錄表 □ {nb} 處有補掃清單（{len(d["補掃"])} 條）')
    chk(all(x['放大'] and x['所見筆畫'] for x in d['補掃']), f'{name} 補掃每條有放大倍數與所見筆畫')
b13 = json.loads((DATA / 'B013-v2-doushou.json').read_text(encoding='utf-8'))['wuyao_lichang']
chk([r for r in ds['wuyao_lichang']['rows']] == [[b[k] for k in ('山', '山五行', '甲己', '乙庚', '丙辛', '丁壬', '戊癸')] for b in b13], '五曜立成 60 格與 B013（已按推法核）全同')
gq = {t['id']: t for t in L('guaqi')['tables']}
chk(len(gq.get('yuantu_zhongquan', {}).get('rows', [])) >= 24, '卦氣配日圓圖中圈逐格表')
chk(len(gq['rigua_rixing']['rows']) == 360 and len({r[1] for r in gq['rigua_rixing']['rows']}) == 60, '日卦日星 60 日×6 爻')
chk(sorted(r[0] for r in gq['fenjin_gua']['rows']) == sorted(JZ), '分金卦 六十甲子齊')
nz = lambda g: g.replace('迍', '屯').replace('大壯', '壯')  # 圓圖省寫、異體
chk({(a, nz(b)) for a, b in gq['fenjin_gua']['rows']} == {(a, nz(b)) for a, b in gq['guaqi_peiri_yuantu']['rows']}, '分金卦文字表＝卦氣配日圓圖外圈（圖上「壯」「迍」為省寫異體）')
h1 = {t['id']: t for t in L('heluo-shang')['tables']}
chk(all(len(h1[f'yihou_T{i}']['rows']) == 24 for i in range(1, 9)), '依候生成定局 8 表各 24 行')
B013Q = sorted(x['編號'] for n in ('doushou', 'heluo-shang', 'heluo-xia') for x in L(n)['B013疑誤'])
chk(B013Q == list(range(14, 24)) + list(range(30, 41)), f'B013 疑誤 #14–23、#30–40 逐條有結論（{B013Q}）')

# 5 覆蓋表
md = (ROOT / 'docs/sources/books/BNEW-santai.md').read_text(encoding='utf-8')
pages = re.findall(r'^\| p(\d{3}) \|', md, re.M)
chk(len(pages) == 107 and sorted(set(int(p) for p in pages)) == list(range(1, 108)), f'覆蓋表 p001–p107 各一行（實得 {len(pages)} 行）')
print(f'自检：通过 {ok} 项，失败 {fail} 项')
sys.exit(1 if fail else 0)
