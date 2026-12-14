"""《地理五诀》（待定书号）机读表自检（S5）。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/待定-地理五诀/check.py
做什么：
  1. 格数：卷五十一条 44 双山（=48 向＋40 向）；吉图 7 页、凶图 10 页（=28＋40 图）；水形 34；卷六四局各吉 6 图、不立向 6 图、附图 5；
     卷七 12 向 × 12 水口、每向 12 水口恰好占满十二宫、辩 12；卷八 35 图、五言 17 首；逐页录文 p001–p127 一页不缺。
  2. 推法比对：用十二长生（火寅、水申、金巳、木亥起长生，顺行）把书中每一句「点名的位」重算一遍：
     卷五水法十一条的立向与局名；卷六每图收水所称「帝旺／临官／冠带／长生／贵人（=沐浴）／巨门（=衰）／养」、出口所归库绝、迎禄兼向；
     卷七每个水口的「冲破向上临官／冠带／养位／胎神／禄位」「犯某不立向」「正生／正旺／正墓／正养／自生／自旺」「旺去冲生」「生来破旺」
     「交如不及」「情过而亢」「病方」「沐浴消水」「胎向胎方」「某局墓向」。
  3. 互核：卷七每个「吉」水口必须落在卷五十一条（或卷六附图）的立向法里；卷六附图与卷五变法条 7–11 逐向相同。
不合的逐条列出（这些就是盘点 S6 的印误候选，结论写在盘点里）。退出码：格数不对为 1；推法不合只列出不报错（原书印误要留原样）。
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
D = lambda n: json.loads((ROOT / f'docs/sources/data/待定-地理五诀-{n}.json').read_text())
SF, SJ, XX, PY = D('shuifa'), D('siju'), D('xiangxiang'), D('pingyang')
ZHI = '子丑寅卯辰巳午未申酉戌亥'
ST = ['生', '浴', '带', '官', '旺', '衰', '病', '死', '墓', '绝', '胎', '养']
SHENG = {'火': '寅', '水': '申', '金': '巳', '木': '亥'}
KU = {'水': '辰', '火': '戌', '金': '丑', '木': '未'}
GONG = ['壬子', '癸丑', '艮寅', '甲卯', '乙辰', '巽巳', '丙午', '丁未', '坤申', '庚酉', '辛戌', '乾亥']
OF = {c: g for g in GONG for c in g}
ORD = ''.join(GONG)  # 二十四山顺序（壬子癸丑艮寅…）
LU = {'甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子'}
S2T = {'帶': '带', '絕': '绝', '養': '养', '長': '长'}
st = lambda ju, z: ST[(ZHI.index(z) - ZHI.index(SHENG[ju])) % 12]
zhi = lambda g: OF[g][1] if len(g) == 1 else g[1]
ju_where = lambda z, s: next(j for j in SHENG if st(j, z) == s)


def xiang_ju(g):
    """向上五行：四生向取长生之局，四正向取帝旺之局；四库向无（书中只论禄位与库）。"""
    z = g[1]
    if z in '寅申巳亥': return ju_where(z, '生')
    if z in '子午卯酉': return ju_where(z, '旺')
    return None


bad, ok = [], 0
def chk(cond, where, msg):
    global ok
    if cond: ok += 1
    else: bad.append(f'{where}：{msg}')


# ---------- 1. 格数 ----------
cnt = []
cnt.append(('卷五水法双山', sum(len(e['向']) for e in SF['水法指明']), 44))
cnt.append(('卷五 48 向（条1–6）', 2 * sum(len(e['向']) for e in SF['水法指明'] if e['条'] <= 6), 48))
cnt.append(('卷五 40 向（条7–11）', 2 * sum(len(e['向']) for e in SF['水法指明'] if e['条'] >= 7), 40))
cnt.append(('卷五吉图', 4 * sum(e['吉凶'] == '吉' for e in SF['吉凶图']), 28))
cnt.append(('卷五凶图', 4 * sum(e['吉凶'] == '凶' for e in SF['吉凶图']), 40))
cnt.append(('卷五水形', len(SF['水形']), 34))
for j in '火水金木':
    cnt.append((f'卷六{j}局吉向', len(SJ[j + '局']['吉向']), 6)); cnt.append((f'卷六{j}局不立向', len(SJ[j + '局']['不立向']), 6))
cnt.append(('卷六吉凶合计 48 图 96 向', 2 * 2 * sum(len(SJ[j + '局']['吉向']) for j in '火水金木'), 96))
cnt.append(('卷六附图（四局同推）', 4 * len(SJ['附图']), 20))
cnt.append(('卷七向', len(XX['向']), 12))
cnt.append(('卷七水口', sum(len(c['水口']) for c in XX['向']), 144))
cnt.append(('卷七辩', sum(len(c['辩']) for c in XX['向']), 12))
cnt.append(('卷八平洋图', len(PY['平洋穴法三十五图']), 35))
cnt.append(('卷八五言', len(PY['五言金石']), 17))
pages = set()
for f in ('wip-pages-p001-p084.md', 'pages-p085-p127.md'):
    pages |= {int(m) for m in re.findall(r'^## p(\d{3})', (ROOT / 'docs/sources/books/待定-地理五诀' / f).read_text(), re.M)}
cnt.append(('逐页录文页数', len(pages), 127)); cnt.append(('逐页录文漏页', len(set(range(1, 128)) - pages), 0))
for c in XX['向']:
    cnt.append((f"卷七 {c['向宫']} 水口占十二宫", len({e['宫'] for e in c['水口']}), 12))
    cnt.append((f"卷七 {c['向宫']} 图号 1–12", sorted(e['图'] for e in c['水口']) == list(range(1, 13)), True))
G = [int(e['图'][1:]) for e in PY['平洋穴法三十五图']]
cnt.append(('卷八图号 G01–G35 连续', G == list(range(1, 36)), True))
fail_cnt = [c for c in cnt if c[1] != c[2]]

# ---------- 2a. 卷五水法十一条 ----------
for e in SF['水法指明']:
    for r in e['向']:
        g, k, w = r['立向'], zhi(r['水口']), f"卷五条{e['条']} 出{r['水口']}立{r['立向']}"
        z = g[1]; n = e['条']
        if n in (1, 3):  # 正生／正旺：水出本局正库，局名=库之局
            j = ju_where(z, '生' if n == 1 else '旺'); chk(KU[j] == k, w, f'水口应为{j}局库{KU[j]}')
            chk(r['局'] == j + '局', w, f"局名原印「{r['局']}」，推得「{j}局」")
        elif n in (2, 4):  # 自生／自旺：水出向上局之养／衰，局名=水口所归之库
            j = ju_where(z, '生' if n == 2 else '旺'); chk(st(j, k) == ('养' if n == 2 else '衰'), w, f"水口在向上{j}局为{st(j, k)}")
            jk = next(x for x in KU if KU[x] == k); chk(r['局'] == jk + '局', w, f"局名原印「{r['局']}」，以水口之库推得「{jk}局」")
        elif n in (5, 6):  # 墓向／养向：向在某局墓／养，水出该局绝
            j = ju_where(z, '墓' if n == 5 else '养'); chk(st(j, k) == '绝', w, f'水口应为{j}局绝')
            chk(r['局'] == j + '局', w, f"局名原印「{r['局']}」，推得「{j}局」（以向、以水口之绝同）")
        elif n in (7, 8):
            j = xiang_ju(g); chk(st(j, k) == '浴', w, f'水口在向上{j}局为{st(j, k)}，应为沐浴')
        elif n == 9:
            j = ju_where(z, '衰'); chk(st(j, k) == '胎', w, f'衰向（{j}局）水口应为胎')
        else:
            chk(OF[r['水口']] == g, w, '水口应与向同宫')
            if n == 11: chk(any(st(j, z) == '胎' for j in SHENG), w, '向应为某局之胎')

# ---------- 2b. 卷六 ----------
WORD = {'帝旺': '旺', '臨官': '官', '临官': '官', '冠帶': '带', '冠带': '带', '長生': '生', '长生': '生', '貴人': '浴', '贵人': '浴', '巨門': '衰', '巨门': '衰', '養': '养', '养': '养'}
for ju in '火水金木':
    d = SJ[ju + '局']
    for g in d['吉向']:
        w = f"卷六{ju}局 {g['图']}（{g['向']}，{g['页']}）"
        zi = g['图'][-3:-1].replace('養', '养')  # 正生、正旺、正墓、正养、自生、自旺
        sys_ju = xiang_ju(g['向']) if zi in ('自生', '自旺') else ju  # 自生自旺按向上五行收水
        for m in re.finditer(r'(本位|向前|[甲乙丙丁庚辛壬癸乾坤艮巽][子丑寅卯辰巳午未申酉戌亥位]?)(?:天祿|紫微)?(帝旺|臨官|冠帶|長生|貴人|巨門|養)水', g['收水']):
            loc, word = m.group(1), m.group(2)
            z = g['向'][1] if loc in ('本位', '向前') else (loc[1] if len(loc) == 2 and loc[1] != '位' else OF[loc[0]][1])
            chk(st(sys_ju, z) == WORD[word], w, f'「{m.group(0)}」：{z}在{sys_ju}局为{st(sys_ju, z)}，不是{WORD[word]}')
        k = re.search(r'([甲乙丙丁庚辛壬癸乾坤艮巽])([子丑寅卯辰巳午未申酉戌亥])', g['出口'])
        k = k.group(2) if k else KU[ju]  # 「同归本库」
        want = {'正生': KU[ju], '正旺': KU[ju], '正墓': next(z for z in ZHI if st(ju, z) == '绝'), '正养': next(z for z in ZHI if st(ju, z) == '绝'),
                '自生': next(z for z in ZHI if st(sys_ju, z) == '养'), '自旺': next(z for z in ZHI if st(sys_ju, z) == '衰')}[zi]
        chk(k == want, w, f'出口{k}，推得{want}')
        chk(st(sys_ju, g['向'][1]) == {'正生': '生', '正旺': '旺', '正墓': '墓', '正养': '养', '自生': '生', '自旺': '旺'}[zi], w, '向不在应在之位')
        for jx in g['兼向']:
            m = re.match(r'立(.)向兼(.)三分為迎祿', jx)
            if m: chk(LU.get(m.group(1)) == m.group(2), w, f'「{jx}」：{m.group(1)}禄在{LU.get(m.group(1))}，迎禄当兼{LU.get(m.group(1))}')
            m = re.match(r'立(.)向兼(.)三分', jx)
            if m:
                chk(m.group(1) != m.group(2), w, f'「{jx}」：自兼自')
                chk(m.group(1) in g['向'], w, f'「{jx}」：所立之向不在本图{g["向"]}宫')
                chk(abs(ORD.index(m.group(1)) - ORD.index(m.group(2))) in (1, 23), w, f'「{jx}」：所兼不是相邻之山')
    for b in d['不立向']:
        chk(st(ju, b['向'][1]) == {'沐浴': '浴', '冠带': '带', '临官': '官', '衰': '衰', '病': '病', '胎': '胎'}[b['向在本局']], f'卷六{ju}局 {b["图"]}', '向位不合')
# 附图：局名以水口定（p111），与卷五条 7–11 互核
RULE = {e['条']: {r['立向']: r['水口'] for r in e['向']} for e in SF['水法指明']}
for f, n in zip(SJ['附图'], (7, 8, 9, 10, 11)):
    w = f"卷六附图 {f['图']}"
    k = zhi(f['例水口']); j = f['图'][0]
    chk(st(j, k) in ('胎', '绝'), w, f"例向{f['例向']}出{f['例水口']}：{k}在{j}局为{st(j, k)}（以水口定局应为胎或绝）")
    for x, y in [(f['例向'], f['例水口'])] + [(e['向'], e['水口']) for e in f['余局同推']]:
        chk(RULE[n].get(x) == y, w, f'{x}出{y} 与卷五条{n}（{x}出{RULE[n].get(x)}）不合')

# ---------- 2c. 卷七 ----------
JIFA = []  # 卷五、附图认可的（向, 水口宫）组合
for e in SF['水法指明']:
    for r in e['向']: JIFA.append((r['立向'], OF[r['水口']]))
for c in XX['向']:
    g = c['向宫']; jx = xiang_ju(g); gz = g[1]
    for e in c['水口']:
        w = f"卷七 {c['坐向'].split('、')[0]} 图{e['图']} 出{e['水口']}（{e['页']}）"
        k = e['宫'][1]; t = e['名目'] + '；' + e['断']; fa = e['名目']
        if jx:
            for word, s in (('臨官', '官'), ('冠帶', '带'), ('養位', '养'), ('胎神', '胎')):
                if re.search(r'(沖破|流破|沖)(向上)?' + word, t): chk(st(jx, k) == s, w, f'称「冲破{word}」，{k}在向上{jx}局为{st(jx, k)}')
            if '旺去沖生' in t: chk(st(jx, k) == '生', w, f'称旺去冲生，{k}为{st(jx, k)}')
            if '生來破旺' in fa: chk(st(jx, k) == '旺', w, f'称生来破旺，{k}为{st(jx, k)}')
            if '交如不及' in fa: chk(st(jx, k) in ('病', '死'), w, f'称交如不及，{k}为{st(jx, k)}')
            if re.search(r'情[過退]而亢', fa): chk(st(jx, k) == '绝', w, f'称情过而亢，{k}为{st(jx, k)}')
            if fa.startswith('病方'): chk(st(jx, k) == '病', w, f'称病方，{k}为{st(jx, k)}')
            if '沐浴方消水' in e['左右'] or '文庫消水' in fa: chk(st(jx, k) == '浴', w, f'称沐浴消水，{k}为{st(jx, k)}')
            for nm, s, rule in (('正生', '生', 'ku'), ('正旺', '旺', 'ku'), ('自生', '生', '养'), ('自旺', '旺', '衰')):
                if nm + '向' in fa:
                    chk(st(jx, gz) == s, w, f'称{nm}向，向在{jx}局为{st(jx, gz)}')
                    chk(k == KU[jx] if rule == 'ku' else st(jx, k) == rule, w, f'称{nm}向，水口{k}不合')
        if '祿位' in t: chk(LU.get(g[0]) == k, w, f'称冲禄，{g[0]}禄在{LU.get(g[0])}')
        if '不立向' in t and k in KU.values():
            jk = next(x for x in KU if KU[x] == k)
            words = [(m.start(), m.group(1)) for m in re.finditer(r'(衰|病|冠帶|臨官|沐浴|胎)', t[:t.index('不立向')])]
            if words:
                s = {'冠帶': '带', '臨官': '官', '沐浴': '浴'}.get(words[-1][1], words[-1][1])
                chk(st(jk, gz) == s, w, f'称「{words[-1][1]}不立向」：水归{jk}局库，向{gz}在{jk}局为{st(jk, gz)}')
        for nm, s in (('正養', '养'), ('墓向', '墓')):
            if nm in fa:
                j = ju_where(gz, s); chk(st(j, k) == '绝', w, f'称{nm}，水口{k}在{j}局为{st(j, k)}，应为绝')
                m = re.search(r'([火水金木])局墓向', fa)
                if m and nm == '墓向': chk(m.group(1) == j, w, f'原印{m.group(1)}局墓向，推得{j}局')
        m = re.search(r'([火水金木])局胎向', fa)
        if m: chk(st(m.group(1), k) == '胎' and e['宫'] == g, w, f'称{m.group(1)}局胎向胎方，{k}在{m.group(1)}局为{st(m.group(1), k)}')
        if e['评'] in ('吉', '吉（慎用）') and not e['宫'] == g and '穴後' not in e['左右']:
            chk((g, e['宫']) in JIFA, w, '评为吉，但卷五十一条无此立向法')
    chk(len(c['辩']) == 1, c['坐向'], '辩图应 1 条')


# ---------- 3. 与已收他书互核：《永吉通书》卷八二十四山（B078-24shan.json）「放水宜某方；黄泉（煞）忌某方」 ----------
# 永吉按坐山说，向＝对宫；本书卷七按向说。放水宜的方位，本书该水口应为吉／吉（慎用）；黄泉忌的方位，本书应为凶。
B078 = json.loads((ROOT / 'docs/sources/data/B078-24shan.json').read_text())
RING = '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'
hu_ok, hu_bad = 0, []
for e in B078['shan']:
    m = re.search(r'放水宜([^；"]*?)方[^；"]*；黄泉[煞]?(?:忌|宜)([^；"]*?)方', json.dumps(e, ensure_ascii=False))
    if not m: continue
    zuo = e['shan']; xiang = RING[(RING.index(zuo) + 12) % 24]
    c = next(c for c in XX['向'] if xiang in c['向宫'])
    def at(ch):  # 卷七该向出 ch 字的水口：先找单字（天干出水），再找所在宫
        hit = [x for x in c['水口'] if x['水口'][0] == ch and x['单字']] or [x for x in c['水口'] if ch in x['宫'] and not x['单字']]
        return hit[0] if hit else None
    for ch in m.group(1):
        x = at(ch)
        if x and x['评'] in ('吉', '吉（慎用）'): hu_ok += 1
        elif x: hu_bad.append(f"{zuo}山{xiang}向：永吉放水宜{ch}，本书图{x['图']}出{x['水口']}为{x['评']}（{x['名目'][:16]}）")
    for ch in m.group(2):
        x = at(ch)
        if x and x['评'] in ('凶', '吉凶相半'): hu_ok += 1
        elif x: hu_bad.append(f"{zuo}山{xiang}向：永吉黄泉忌{ch}，本书图{x['图']}出{x['水口']}为{x['评']}（{x['名目'][:16]}）")

print('== 格数 ==')
for name, got, want in cnt: print(f"  {'✓' if got == want else '✗'} {name}：{got}（应 {want}）")
print(f'== 推法比对 == 通过 {ok} 项，不合 {len(bad)} 项')
for b in bad: print('  ✗', b)
print(f'== 与《永吉通书》卷八二十四山放水／黄泉互核 == 一致 {hu_ok} 处，不同 {len(hu_bad)} 处（两说并存，不算错）')
for b in hu_bad: print('  ≠', b)
sys.exit(1 if fail_cnt else 0)
