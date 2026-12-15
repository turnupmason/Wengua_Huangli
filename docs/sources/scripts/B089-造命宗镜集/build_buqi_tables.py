"""B089《造命宗镜集》补录表（2026-12-14 S4 补齐）：原来没录成 JSON、但文字层可读的表。

用法：python -X utf8 -P -E build_buqi_tables.py <paras.tsv> [仓库根]
  paras.tsv 由 extract.py 抽出（不进 Git）。输出 docs/sources/data/B089-补录表.json。
收四张表，每格都带段号与原文（明刻原文属公有领域；译文不录）：
  1. 北气为本（葬埋日）、南气为标（起造日）五运日表 ¶1205–1222（运名先后有两读，两读并录，不择一）；魁罡、人门鬼路 ¶1223–1225
  2. 六甲神名 ¶7040、六丁玉女名 ¶7042
  3. 六壬兵占「劫粮」旬戊己所在 ¶9173–9175
  4. 卷九 六壬吉凶神杀 ¶8117–8292（约百神；可读排法取自 05 分段稿逐神表（现在 liuren/B089-六壬兵占.md），缺字作 null／「□」，原文逐段附上）
"""
import json, pathlib, re, sys

PARAS = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parents[4]
OUT = ROOT / 'docs/sources/data/B089-补录表.json'
# 逐神表 2026-12-14 起从 05 分段稿移到 liuren/B089-六壬兵占.md（同名小节「18. 吉凶神杀」）；哪份里有表用哪份
K05 = next(p for p in [ROOT / 'docs/knowledge/liuren/B089-六壬兵占.md', *(ROOT / 'docs/knowledge/zeri/B089').glob('05-*.md')]
           if p.exists() and '| 月德 |' in p.read_text(encoding='utf-8').split('18. 吉凶神杀')[-1].split('### 19.')[0])
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [G[i % 10] + Z[i % 12] for i in range(60)]

P = {}
for ln in PARAS.read_text(encoding='utf-8').splitlines():
    i, _, t = ln.split('\t', 2)
    P[int(i)] = t

# ---- 1. 北气南气
gz = lambda t: re.findall(f'[{G}][{Z}巳己]', t)
FIX = {'乙己': '乙巳'}  # ¶1215 原文「乙己、巳丑」，按干支阴阳只能是乙巳、己丑（译文同）
beinan_raw = {f'¶{i}': P[i] for i in range(1205, 1223, 2)}
lists = {i: [FIX.get(x, x) for x in gz(P[i].replace('巳丑', '己丑'))] for i in range(1205, 1223, 2)}
beinan = {
    'para': '1203–1226',
    '原文': beinan_raw,
    '总则': {'北气为本': '主葬埋日（¶1203）', '南气为标': '主起造日（¶1213）'},
    '读法甲（运名在后，列表属其后运名；01 分段稿第 10 节）': {
        '葬埋（北气为本）': {'金运二十四气': ['甲子'], '水运八十一气': ['丙寅', '庚午', '己未', '丁酉', '丙子'],
                         '木运三十四气': lists[1207], '火运四十九气': lists[1209], '土运一百气': lists[1211]},
        '起造（南气为标）': {'金运二十六气之标': lists[1213], '水运八十一气之标': lists[1215],
                         '木运三十四气之标': lists[1217], '火运四十九气之标': lists[1219], '土运中皇百气之标': lists[1221]},
        '无属': gz(P[1223]),
    },
    '读法乙（运名在前，列表属其前运名）': '各组整体后移一组：金运二十四气→丙寅庚午己未丁酉（己）丙子；水运八十一气→木运那一串；……；土运百气→南气首串「壬寅甲辰乙巳丙午甲申」。原书无可判定之据，两读并存',
    '注': '¶1205「甲子金運二十四氣，丙寅、庚午、己未、丁酉，金主一氣，只己丙子水運八十一氣」：「只己」二字不明；¶1213「主起造日甲午」之甲午归属不定。¶1223「辛未、甲戌、乙亥、癸卯」后接魁罡句，归属不定',
    '魁罡': {'para': 1223, '葬埋不用': '戌', '起造不用': '辰', '原文': P[1223]},
    '人门鬼路': {'para': 1225, '甲戊庚日申': '人门，宜葬埋', '甲戊庚日寅': '鬼路', '原文': P[1225]},
}

# ---- 2. 六甲神名、六丁玉女名
liujia = dict(re.findall(r'(甲[子戌申午辰寅])神名(\S{2})', P[7040]))
liuding = {a: {'名': b, '字': c} for a, b, c in re.findall(r'(丁[卯丑亥酉未巳])神名(\S+?)，字(\S{2})', P[7042])}

# ---- 3. 旬戊己
xun = {'甲子': '辰巳'}
xun.update(dict(re.findall(r'(甲[子戌申午辰寅])旬戊[己巳]在(\S{2})', P[9175])))

# ---- 4. 六壬吉凶神杀
S2T = str.maketrans('书诏马驿气仪游戏厌飞医劫丧车门关祸钥狱陈机阴阳盗贼岁谩语废鸡会转产穑悬长将军风电应坟猪', '書詔馬驛氣儀遊戲厭飛醫刼喪車門關禍鑰獄陳機陰陽盜賊歲謾語廢鷄會轉産穡懸長將軍風電應墳猪')
md = K05.read_text(encoding='utf-8')
sec = md.split('18. 吉凶神杀')[-1].split('### 19.')[0]
rows = [r for r in sec.splitlines() if r.startswith('| ') and not r.startswith('| 神煞') and not r.startswith('|---')]
ALIAS = {'支德': '月德子日', '死神': '死氣神'}  # 原文作「月德子日依此順行」（¶8135）、「死氣神」（¶8189）
origs = [i for i in range(8117, 8293) if i % 2 == 1]  # 本段原文在奇数段、译文在偶数段（classes.tsv 核过）
shensha, miss, last = [], [], 8117  # 按原文先后找：先从上一神所在段往后找，找不到再全段找
for r in rows:
    name, fa, zhu = [c.strip() for c in r.strip('|').split('|')]
    name = name.replace('**', '')
    names = [ALIAS.get(n, n) for n in re.split(r'[、（）]', name) if n and n not in ('月德条',)]
    paras = []
    for n in names:
        keys = {n, n.translate(S2T), n.translate(S2T).replace('煞', '殺'), n.translate(S2T).replace('往', '徃')}
        hit = next((i for i in origs if i >= last and any(k in P[i] for k in keys)), None) or next((i for i in origs if any(k in P[i] for k in keys)), None)
        if hit is None and n.endswith('煞'):
            hit = next((i for i in origs if n[:-1].translate(S2T) in P[i]), None)
        if hit is not None and hit not in paras:
            paras.append(hit)
            last = max(last, hit)
    if not paras:
        miss.append(name)
    shensha.append({'名': name, '排法（可读部分）': fa, '所主': None if zhu in ('—', '') else zhu,
                    '缺字': ('缺' in fa) or ('□' in fa), 'para': sorted(paras), '原文': [P[i] for i in sorted(paras)]})

# 没点到神名的续行段（如孤辰寡宿续 ¶8159–8161、游都值 ¶8197）归到它前面最近的一神，使 ¶8117–8291 原文段一段不落
used = {i for r in shensha for i in r['para']}
for i in origs:
    if i not in used:
        r = max((r for r in shensha if r['para'] and min(r['para']) < i), key=lambda r: max(x for x in r['para'] if x < i))
        r['para'] = sorted(r['para'] + [i]); r['原文'] = [P[j] for j in r['para']]
assert {i for r in shensha for i in r['para']} == set(origs)

out = {
    'source': {'书名': '造命宗镜集', '版本': '造命宗镜集.docx（sha256 3850fa8b…，繁体原文＋现代白话译文）', '台账': 'B089'},
    'pages': '¶1203–1226、¶7040–7043、¶8117–8292、¶9173–9175',
    'note': '2026-12-14 S4 补录：原各分段稿判「不录机读表」的四张表（北气南气日表两读并存、六壬吉凶神杀缺字多）。每格附原文段号与原文，缺字照缺，不推补。',
    '北气南气日表': beinan,
    '六甲神名': {'para': 7040, '表': liujia},
    '六丁玉女名': {'para': 7042, '表': liuding},
    '劫粮旬戊己所在': {'para': '9173–9175', '表': xun, '用法': '将加时，看天盘本旬戊己二支临地盘何支、乘何将：天乙、青龙等吉将则出掠得财（¶9171–9173）'},
    '六壬吉凶神杀': {'para': '8117–8292', '来源': '可读排法据 05 分段稿第二.18 节（逐段读原文录出；2026-12-14 该节移入 docs/knowledge/liuren/B089-六壬兵占.md 同名小节）', '表': shensha, '未找到段号': miss},
}
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')

# 自检
assert all(x in JIAZI for v in beinan['读法甲（运名在后，列表属其后运名；01 分段稿第 10 节）'].values() if isinstance(v, dict) for l in v.values() for x in l)
assert len(liujia) == 6 and len(liuding) == 6, (liujia, liuding)
assert len(xun) == 6 and all(xun[k] == Z[(Z.index(k[1]) + 4) % 12] + Z[(Z.index(k[1]) + 5) % 12] for k in xun), xun  # 戊己＝旬首后第 4、5 位
assert not miss, miss
assert lists[1215] == ['己亥', '乙未', '乙巳', '己丑', '丙午'] and lists[1213][-1] == '甲午'
print(f'北气南气 {sum(len(l) for l in lists.values())} 干支；六甲 {len(liujia)}；六丁 {len(liuding)}；旬戊己 {len(xun)}；六壬神杀 {len(shensha)} 行（缺字 {sum(s["缺字"] for s in shensha)}）；未找到段号 {len(miss)}')
