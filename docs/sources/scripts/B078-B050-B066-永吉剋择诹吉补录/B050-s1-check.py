# B050 上册 s1 段（PDF 1–150）机读表自检，并生成同名 .txt 人读版。
# 运行（仓库根目录）：python "docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/B050-s1-check.py"
# 查：①格数（每行格数＝列数；逐月表 12 格）②干支合法（阴阳同性）③可由推法生成的格与推法逐格比
#     ④与现行代码常量（yuxiaji.ts、b050.ts、xiangzhu.ts）比 ⑤与已收他书同表互核（B050 下册 q7 _std、B050-60nv、B078、B013）
# 原印疑误以 printed.read 为准参与比对（原值照留 cells）。凡「✗」行即不合，须在 books/B050/s1.md 有结论。
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')

ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SRV = ROOT / 'apps/huangli/server'
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [G[i % 10] + Z[i % 12] for i in range(60)]
M12 = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
DAYN = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
NAMES = ['mulu', 'jichu', 'dingju', 'hunyin', 'jili', 'liushen']

OK, BAD, LOG, KNOWN = [0], [], [], []
def chk(cond, msg):
    if cond: OK[0] += 1
    else: BAD.append(msg)
    return cond
def say(s): LOG.append(s); print(s)

docs = {n: json.loads((DATA / f'B050-s1-{n}.json').read_text(encoding='utf-8')) for n in NAMES}
T = {t['id']: t for d in docs.values() for t in d['tables']}

def eff(t):
    """按 printed.read 改读后的 rows（深拷贝）。"""
    rows = [dict(r, cells=list(r['cells'])) for r in t['rows']]
    cols = t.get('cols') or M12
    for p in t.get('printed') or []:
        if p['col'] not in cols: continue
        ci = cols.index(p['col'])
        cand = [r for r in rows if r['key'] == p['row'] or p['row'].startswith(r['key'])]
        hit = [r for r in cand if r['cells'][ci] and (r['cells'][ci] in p['printed'] or p['printed'].startswith(r['cells'][ci]))]
        for r in (hit or cand)[:1]:
            r['cells'][ci] = p['read']
    return rows
def row(tid, key):
    return next(r for r in eff(T[tid]) if r['key'] == key)
def S(s):  # 一格 → 集合（「、」分；无分隔时逐干支／逐字拆）
    s = s.replace('日', '').replace('时', '')
    if not s or s == '○': return set()
    parts = [x for x in re.split('[、，\\s]', s) if x]
    out = set()
    for x in parts:
        gz = re.findall(f'[{G}][{Z}]', x)
        out |= set(gz) if gz and len(''.join(gz)) == len(x) else set(x)
    return out

# ---------- ① 格数 ----------
ncell = 0
for tid, t in T.items():
    cols = t.get('cols') or M12
    if t['kind'] == 'monthly': chk(len(cols) == 12, f'{tid} 逐月表列数 {len(cols)}')
    for r in t['rows']:
        ncell += len(r['cells'])
        chk(len(r['cells']) == len(cols), f'{tid}/{r["key"]} 格数 {len(r["cells"])}≠列数 {len(cols)}')
say(f'① 格数：{len(T)} 张表，{sum(len(t["rows"]) for t in T.values())} 行，{ncell} 格；行格数与列数不合 {sum(1 for b in BAD if "格数" in b or "列数" in b)} 处')

# ---------- ② 干支合法 ----------
nb0, ngz = len(BAD), 0
for tid, t in T.items():
    if tid in ('taixuan',): continue  # 太玄数表的键是「甲己子午」之类干支并列，不是干支
    for r in eff(t):
        for c in [r['key']] + r['cells']:
            for a, b in re.findall(f'([{G}])([{Z}])', c):
                ngz += 1
                chk(G.index(a) % 2 == Z.index(b) % 2, f'{tid}/{r["key"]} 干支不合法：{a}{b}（「{c[:20]}」）')
say(f'② 干支合法：查 {ngz} 处干支，阴阳异性 {len(BAD) - nb0} 处')

# ---------- ③ 推法 ----------
nb0 = len(BAD)
NAYIN30 = '金火木土金火水土金木水土火木水' * 2
for r in eff(T['nayin-60']):
    chk(r['cells'][0] == NAYIN30[JIAZI.index(r['key']) // 2], f'纳音 {r["key"]}')
WUHU = {g: G.index('丙戊庚壬甲'['甲乙丙丁戊己庚辛壬癸'.index(g) % 5]) for g in G}  # 年干 → 正月天干序
for r in eff(T['wuhudun']):
    m = M12.index(r['key'].split('（')[0])
    for col, c in zip(T['wuhudun']['cols'], r['cells']):
        chk(c == G[(WUHU[col[0]] + m) % 10] + Z[(m + 2) % 12], f'五虎遁 {col}年{r["key"]}月 书={c}')
for r in eff(T['wushudun']):
    h = Z.index(r['key'])
    for col, c in zip(T['wushudun']['cols'][1:], r['cells'][1:]):
        chk(c == G[(G.index('甲丙戊庚壬'[G.index(col[0]) % 5]) + h) % 10] + r['key'], f'五鼠遁 {col}日{r["key"]}时 书={c}')
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
for r in eff(T['luyuan']): chk(r['cells'][0] == LU[r['key']], f'禄元 {r["key"]}')
for r in eff(T['jinlu']):
    for g in S(r['key']): chk(LU[g] == r['cells'][0], f'进禄 {r["key"]}')
GUI = {'甲': '未丑', '乙': '申子', '丙': '酉亥', '丁': '亥酉', '戊': '丑未', '己': '子申', '庚': '丑未', '辛': '寅午', '壬': '卯巳', '癸': '巳卯'}
for r in eff(T['tianyi']): chk(set(r['cells']) == set(GUI[r['key']]), f'天乙贵人 {r["key"]}')
for r in eff(T['jingui']): chk(S(r['cells'][0]) == set(GUI[r['key']]), f'进贵 {r["key"]}')
CS = dict(zip(G, '亥午寅酉寅酉巳子申卯'))
for r in eff(T['changsheng12']):
    g = r['key']; s = Z.index(CS[g]); d = 1 if G.index(g) % 2 == 0 else -1
    chk(r['cells'] == [Z[(s + d * i) % 12] for i in range(12)], f'十二运 {g}')
SANHE = ['申子辰', '寅午戌', '巳酉丑', '亥卯未']
grp = lambda z: next(x for x in SANHE if z in x)
MA = {'申子辰': '寅', '寅午戌': '申', '巳酉丑': '亥', '亥卯未': '巳'}
for r in eff(T['mayuan']):
    m = MA[r['key']]
    chk(r['cells'] == [m, Z[(Z.index(m) + 1) % 12], Z[(Z.index(m) - 1) % 12]], f'马元栏鞭 {r["key"]}')
SHA = {'申子辰': '未', '寅午戌': '丑', '巳酉丑': '辰', '亥卯未': '戌'}
for r in eff(T['sansha-yuanzhu']): chk(r['cells'][0] == SHA[r['key']], f'三杀 {r["key"]}')
for r in eff(T['huitou']): chk(SHA[r['cells'][0]] == r['key'], f'回头贡杀 {r["key"]}')
for r in eff(T['jianren']):
    ren = Z[(Z.index(LU[r['key']]) + 1) % 12]
    chk(S(r['cells'][0]) == {ren, Z[(Z.index(ren) + 6) % 12]}, f'箭刃 {r["key"]}')
# 吉凶神定局：按本期前文定义（书页 22–59）推全表
XING = ['子卯', '丑戌', '戌未', '寅巳', '巳申', '辰辰', '亥亥', '酉酉', '午午']  # 原著九条（书页 48）
WANG = dict(zip(G, '卯寅午巳午巳酉申子亥'))
LIUHE = dict(zip(Z, '丑子亥戌酉申未午巳辰卯寅'))
JR = {g: {Z[(Z.index(LU[g]) + 1) % 12], Z[(Z.index(LU[g]) + 7) % 12]} for g in G}
def dj(gz):
    g, z = gz; gp = grp(z)
    return {'三合': set(gp.replace(z, '')), '六合': {LIUHE[z]}, '堆貴': set(GUI[g]), '進貴': {s for s in G if z in GUI[s]},
            '進長生': {s for s in G if CS[s] == z}, '堆長生': {CS[g]}, '進旺': {s for s in G if WANG[s] == z}, '堆旺': {WANG[g]},
            '進祿': {s for s in G if LU[s] == z}, '堆祿': {LU[g]}, '進馬': {k for k, v in MA.items() if v == z}, '堆馬': {MA[gp]},
            '相沖': {Z[(Z.index(z) + 6) % 12]}, '三殺': {SHA[gp]},
            '回頭貢殺': {k + '全' for k, v in SHA.items() if v == z}, '三刑': {b if a == z else a for a, b in XING if z in (a, b)}, '箭刃': JR[g]}
nd = 0
for r in eff(T['dingju']):
    want = dj(r['key'])
    chk(r['nayin'] == NAYIN30[JIAZI.index(r['key']) // 2], f'定局纳音 {r["key"]}')
    for col, c in zip(T['dingju']['cols'], r['cells']):
        nd += 1
        got = ({c} if c else set()) if col in ('進馬', '回頭貢殺') else S(c)
        chk(got == want[col], f'定局 {r["key"]} {col}：书={c or "空"} 推={"".join(sorted(want[col])) or "空"}')
chk(nd == 1020, f'定局格数 {nd}')
# 嫁娶便例要诀：妻星／天官（男）、夫星／天嗣（女）＝财官食之干，支从本命年干五虎遁；正冲＝天剋地冲
def wuhu_months(yg): return [G[(WUHU[yg] + m) % 10] + Z[(m + 2) % 12] for m in range(12)]
KE = lambda a, b: '土金水木火'['木火土金水'.index(a)] == b  # a 剋 b（五行）
WX = dict(zip(G, '木木火火土土金金水水'))
def shen(me, o):  # 十神
    a, b, same = WX[me], WX[o], G.index(me) % 2 == G.index(o) % 2
    if a == b: return '比肩' if same else '劫财'
    if '木火土金水'[('木火土金水'.index(a) + 1) % 5] == b: return '食神' if same else '伤官'
    if KE(a, b): return '偏财' if same else '正财'
    if KE(b, a): return '七杀' if same else '正官'
    return '偏印' if same else '正印'
def chong_gz(gz):  # 天剋地冲：剋本干且同阴阳之干
    g = next(x for x in G if KE(WX[x], WX[gz[0]]) and G.index(x) % 2 == G.index(gz[0]) % 2)
    return g + Z[(Z.index(gz[1]) + 6) % 12]
for tid, pairs in (('bianli-nan-gan', (('真妻星（从五虎遁）', '正财'), ('真天官（从五虎遁）', '正官'))),
                   ('bianli-nv-gan', (('真夫星（从五虎遁）', '正官'), ('真天嗣（从五虎遁）', '食神')))):
    for key, sh in pairs:
        for g, c in zip(G, row(tid, key)['cells']):
            chk(shen(g, c[0]) == sh and c in wuhu_months(g), f'{tid} {key} {g}：{c}')
for key, base in (('正冲夫星大忌', '真夫星（从五虎遁）'), ('正冲天嗣大忌', '真天嗣（从五虎遁）')):
    for c, b in zip(row('bianli-nv-gan', key)['cells'], row('bianli-nv-gan', base)['cells']):
        chk(c == chong_gz(b), f'便例女 {key}：{c}（{b}）')
for r in eff(T['tiansi-fanchong']):
    if r['key'] == '正冲天嗣':
        for c, b in zip(r['cells'], row('tiansi-fanchong', '真天嗣')['cells']): chk(c == chong_gz(b), f'天嗣犯冲 {c}')
chk(row('tiansi-fanchong', '真天嗣')['cells'] == row('bianli-nv-gan', '真天嗣（从五虎遁）')['cells'], '天嗣两处（书页 78、109）不同')
for tid, ec in (('bianli-nan-zhi', lambda i: Z[(i + 7) % 12]), ('bianli-nv-zhi', lambda i: Z[(3 - i) % 12])):  # 男厄年：未起顺；女产年：卯起逆
    for i, r in enumerate(eff(T[tid])):
        z = r['key']; c = r['cells']
        chk(c[1] == ec(i), f'{tid} {z} 厄／产年 {c[1]}')
        chk(c[2] == Z[(i + 6) % 12], f'{tid} {z} 冲')
        chk(c[3] == SHA[grp(z)], f'{tid} {z} 三杀')
        hx = {k for k, v in SHA.items() if v == z}
        # 河上翁杀＝回头贡杀：辰戌丑未命，三合局三字（本书倒序写，如「戌午寅」）；其余命「○○○」
        chk(set(c[5]) == set(next(iter(hx))) if hx else c[5] == '○○○', f'{tid} {z} 河上翁杀 {c[5]}')
# 阳气阴胎（书页 79）与阳气阴胎日冲（书页 107）：胎元＝生月柱干进一位、支进三位
for tid, off in (('yangqi-yintai', 1), ('yangqi-yintai-richong', 0)):
    for m, r in enumerate(eff(T[tid])):
        for k, yg in enumerate('甲乙丙丁戊'):
            mz = wuhu_months(yg)[m]
            tai = G[(G.index(mz[0]) + 1) % 10] + Z[(Z.index(mz[1]) + 3) % 12]
            chk(r['cells'][off + k] == tai, f'{tid} {r["key"]} {yg}年：{r["cells"][off + k]} 推={tai}')
        chk(r['cells'][-1] == Z[(Z.index(tai[1]) + 6) % 12], f'{tid} {r["key"]} 冲')
# 周堂：八日一轮
for tid in ('nacai-zhoutang-da', 'nacai-zhoutang-xiao'):
    for k, r in enumerate(eff(T[tid])):  # 第 k 行（值星第 k 位）＝ k+1、k+9、k+17、k+25 日
        days = [d for d in r['cells'][:4] if d in DAYN]  # 「○○」＝该月无此日
        chk(days == [DAYN[k + 8 * j] for j in range(4) if k + 8 * j < (30 if tid.endswith('da') else 29)], f'{tid} {r["key"]}：{days}')
for r in eff(T['anchuang-zhoutang']):
    cs = [c for c in r['cells'] if c]
    chk(all(cs[i] == cs[i + 8] for i in range(len(cs) - 8)), f'安床周堂 {r["key"]} 非八日一轮')
# 明星吉时：正月寅起，每月进两位
for m, r in enumerate(eff(T['mingxing-jishi'])):
    chk(r['cells'] == [Z[(2 + 2 * m + i) % 12] for i in range(12)], f'明星吉时 {r["key"]}')
# 女命十二支日（书页 86–89）：冲、三合六合、槟榔三杀、正槟榔杀（女命三合局死墓绝）
SI = {'水': '卯辰巳', '火': '酉戌亥', '金': '子丑寅', '木': '午未申'}
JU = {'申子辰': '水', '寅午戌': '火', '巳酉丑': '金', '亥卯未': '木'}
for r in eff(T['nvming-zhi-ri']):
    z = r['key'][0]
    for d, c in zip(Z, r['cells']):
        if d == Z[(Z.index(z) + 6) % 12]: chk(c == '犯冲大凶', f'女命 {z} {d}日 应犯冲：{c}')
        elif d == SHA[grp(z)]: chk(c == '槟榔三杀', f'女命 {z} {d}日 应槟榔三杀：{c}')
        elif d in SI[JU[grp(z)]]: chk(c == '正槟榔杀', f'女命 {z} {d}日 应正槟榔杀：{c}')
        elif (d in grp(z) or d == LIUHE[z]) and c not in ('盘隔山杀', '刑合贵化'): chk('清吉' in c, f'女命 {z} {d}日 合应清吉：{c}')
# 人隔：正酉起逆行两位
chk(row('renge-ri', '人隔日')['cells'] == [Z[(9 - 2 * m) % 12] for m in range(12)], '人隔日')
# 安床凶方：丧门＋2、白虎＋8、天狗＋10、病符－1（年支）
for i, r in enumerate(eff(T['anchuang-xiongfang'])):
    chk([c[0] for c in r['cells']] == [Z[(i + k) % 12] for k in (2, 8, 10, -1)], f'安床凶方 {r["key"]}')
# 女命六神两表（书页 102 偏印制化、122 对照表）与 60nv
for r in eff(T['nvming-liushen-duizhao']):
    for col, c in zip(T['nvming-liushen-duizhao']['cols'], r['cells']):
        chk(shen(r['key'], c) == col[:2], f'六神对照 {r["key"]}女 {col}：{c}')
for r in eff(T['nvming-liushen']):
    g = r['key'][0]
    chk(shen(g, r['cells'][0]) == '偏印', f'偏印制化 {g}女 偏印 {r["cells"][0]}')
    for part in re.split('、', r['cells'][2] + '、' + r['cells'][3]):
        if part: chk(shen(g, part[0]) == part[1:], f'偏印制化 {g}女 {part}')
# 例课：四柱各柱标的十神＝女命年干对该柱天干
for r in eff(T['jiaqu-liushen-like']):
    me = r['cells'][0][0]
    for c in r['cells'][1:5]:
        nm, gz = c.split()
        chk(shen(me, gz[0]) == nm, f'例课 {r["key"]} {c}（{me}女）')
# 甲女命盘（书页 108）：命宫起本命干禄位逆排，男女宫在第五宫
mp = row('jianv-mingpan', '甲女')['cells']
chk(mp == [Z[(Z.index(LU['甲']) - i) % 12] for i in range(12)], '甲女命盘')
say(f'③ 推法：不合 {len(BAD) - nb0} 处')

# ---------- ④ 现行代码常量 ----------
nb0 = len(BAD)
yx = (SRV / 'yuxiaji.ts').read_text(encoding='utf-8')
def ts_obj(name, src=yx):
    m = re.search(rf'const {name}[^=]*=\s*\{{([^}}]*)\}}', src); return dict(re.findall(r"(\S+?):\s*'([^']*)'", m.group(1)))
ls = {int(k): [int(x) for x in v.split(',')] for k, v in re.findall(r'(\d+):\s*\[([\d, ]+)\]', re.search(r'const LONG_SHORT[^;]*;', yx).group(0))}
for m in range(12):
    book = {DAYN.index(d) + 1 for k in ('长星日', '短星日') for d in row('caiyi-jili', k)['cells'][m].split('、')}
    chk(book == set(ls[m + 1]), f'长短星 {M12[m]}月 书={sorted(book)} 代码={ls[m + 1]}')
hx = [re.findall(f'[{G}][{Z}]', s.replace('末', '未').replace('已', '己')) for s in re.search(r'const HUOXING = \[(.*?)\];', yx).group(1).split('ganzhiList')[1:]]
for tid in ('huoxing-caiyi', 'guanji-jili', 'anchuang-jili-2'):
    rs = [r for r in eff(T[tid]) if r['key'].startswith('火星')]
    for m in range(12):
        got = set().union(*(S(r['cells'][m]) for r in rs))
        chk(got == set(hx[m % 3]), f'{tid} 火星 {M12[m]}月：{sorted(got)}')
TUFU, TIANZEI = ts_obj('TUFU'), ts_obj('TIANZEI')
SHOUSI = re.search(r"const SHOUSI = '(\w+)'", yx).group(1)
MZ = [Z[(m + 2) % 12] for m in range(12)]
for tid in ('liuli-ji-80', 'caiyi-jili', 'guanji-jili', 'zhengrong-jili', 'anchuang-jili-1'):
    for r in eff(T[tid]):
        if r['key'] == '受死日': chk(''.join(r['cells']) == SHOUSI, f'{tid} 受死')
        if r['key'] == '天贼日': chk(r['cells'] == [TIANZEI[z] for z in MZ], f'{tid} 天贼')
for code_name, tbl in (('SANSHA', 'bianli-nan-zhi'),):
    cs = ts_obj(code_name)
    for r in eff(T[tbl]): chk(cs[r['key']] == r['cells'][3], f'{code_name} {r["key"]}')
SX = ts_obj('SANXING')
for tid in ('bianli-nan-zhi', 'bianli-nv-zhi'):
    for r in eff(T[tid]):
        if r['key'] == '戌' and SX['戌'] == '未' and set(r['cells'][4]) == set('未丑'):
            KNOWN.append(f'SANXING 戌：代码只刑未，本书（{tid}）作「未丑」——已知差异，ZHENGLI N5「提醒并列两说」'); continue
        chk(set(SX[r['key']]) == set(r['cells'][4]), f'SANXING {r["key"]}：代码={SX[r["key"]]} 书({tid})={r["cells"][4]}')
HT = ts_obj('HUITOU')
for r in eff(T['huitou']): chk(set(HT[r['key']]) == set(r['cells'][0]), f'HUITOU {r["key"]}')
for name in ('GUIREN', 'LU'):
    cs = ts_obj(name)
    for g in G: chk(set(cs[g]) == (set(GUI[g]) if name == 'GUIREN' else {LU[g]}), f'{name} {g}')
REN = ts_obj('REN')
for r in eff(T['jianren']): chk(REN[r['key']] in S(r['cells'][0]), f'REN {r["key"]}（代码单支应为两支之一）')
xiu = re.findall(r"\['心', '昴'[^\]]*\]", yx)[0]
chk(set(re.findall(r"'(.)'", xiu)) == S(row('maier-xiu', '埋儿宿')['cells'][0]), '造床忌宿与埋儿宿')
say(f'④ 代码常量：不合 {len(BAD) - nb0} 处')

# ---------- ⑤ 他书／本书他处同表互核 ----------
nb0 = len(BAD)
std = json.loads((DATA / 'B050-q7-jili.json').read_text(encoding='utf-8'))['_std']
n5 = 0
for tid in ('liuli-ji-80', 'liuli-ji-83', 'liuli-ji-84', 'caiyi-jili', 'guanji-jili', 'zhengrong-jili', 'anchuang-jili-1', 'anchuang-jili-2', 'anchuang-jili-3', 'xieji-20'):
    for r in eff(T[tid]):
        k = re.sub('（.*?）|日$', '', r['key'])
        k = {'月建': '月建'}.get(k, k)
        if k in std and isinstance(std[k][0], str) and len(std[k]) == 12 and all(len(x) == 1 for x in std[k]):
            n5 += 1; chk([c.replace('日', '') for c in r['cells']] == std[k], f'下册 _std {k} 与 {tid} 不同')
        if k == '正四废':
            n5 += 1; chk(all(S(c) <= set(std['正四废'][m]) for m, c in enumerate(r['cells'])), f'{tid} 正四废')
# 六十女（下册书页 250–371）：夫星、天嗣、正冲、女产忌年、六神、男女宫
nv = json.loads((DATA / 'B050-60nv.json').read_text(encoding='utf-8'))['women']
fx = dict(zip(G, row('bianli-nv-gan', '真夫星（从五虎遁）')['cells'])); ts_ = dict(zip(G, row('bianli-nv-gan', '真天嗣（从五虎遁）')['cells']))
fxc = dict(zip(G, row('bianli-nv-gan', '正冲夫星大忌')['cells'])); tsc = dict(zip(G, row('bianli-nv-gan', '正冲天嗣大忌')['cells']))
chan = {r['key']: r['cells'][1] for r in eff(T['bianli-nv-zhi'])}
ls_ = {r['key']: r['cells'] for r in eff(T['nvming-liushen-duizhao'])}
lcols = [c[:2] for c in T['nvming-liushen-duizhao']['cols']]
nvbad = []
for w in nv:
    g, z = w['nv']
    for a, b, lab in ((w['fuxing'], fx[g], '夫星'), (w['tiansi'], ts_[g], '天嗣'), (w['fuxing_chong'], fxc[g], '正冲夫星'),
                      (w['tiansi_chong'], tsc[g], '正冲天嗣'), (w['chanji'], chan[z], '女产年')):
        n5 += 1
        if not chk(a == b, f'六十女 {w["nv"]} {lab}：60nv={a} 本段={b}'): nvbad.append(w['nv'])
    for gg, v in w['liushen'].items():
        n5 += 1; chk(lcols[ls_[g].index(gg)] == v['shen'], f'六十女 {w["nv"]} 六神 {gg}')
    mg = [Z[(Z.index(LU[g]) - i) % 12] for i in range(12)]
    n5 += 1; chk(w['gong']['命'] == mg[0] and w['gong']['男女'] == mg[4], f'六十女 {w["nv"]} 命宫／男女宫 {w["gong"]} 推={mg[0]}／{mg[4]}')
# 他书：B078 蚩尤、人隔；B013 蚩尤、人隔、死别
b78 = {t['id']: t for t in json.loads((DATA / 'B078-j09-10a.json').read_text(encoding='utf-8'))['tables']}
chk([r[1] for r in b78['j09-guanji-chiyou']['rows']] == row('guanji-jili', '蚩尤日')['cells'], 'B078 蚩尤日（书页 325）');
chk([r[1] for r in b78['j09-naxu-rengeri']['rows']] * 2 == row('renge-ri', '人隔日')['cells'], 'B078 人隔日（书页 335）')
b13 = json.loads((DATA / 'B013-v3-shensha.json').read_text(encoding='utf-8'))['表']
cy = b13['立寨置煙墩吉凶表（頁 158–160；演武、出兵、收捕同看）']['凶']['蚩尤']
chk([cy[m] for m in M12] == row('guanji-jili', '蚩尤日')['cells'], 'B013 蚩尤（页 158）')
rg = b13['入學、上官等用凶日（頁 160–162）']['人隔（忌求賢赴舉）']
chk([rg[k] for k in ('正七', '二八', '三九', '四十', '五十一', '六十二')] * 2 == row('renge-ri', '人隔日')['cells'], 'B013 人隔（页 160）')
sb = json.loads((DATA / 'B013-v4-shensha.json').read_text(encoding='utf-8'))['逐月神煞']['死别'][0]['正至十二']
chk(list(sb) == row('liuli-ji-80', '死别日')['cells'] == row('anchuang-jili-1', '死别日')['cells'], 'B013 死别（页 296）')
n5 += 5
# 本书两处同表：书页 79 与 107 阳气阴胎、书页 80 与 111 死别、书页 83 与 113 白虎中
a = [r['cells'][1:6] for r in eff(T['yangqi-yintai'])]; b = [r['cells'][0:5] for r in eff(T['yangqi-yintai-richong'])]
chk(a == b, '阳气阴胎 书页 79 与 107 不同'); n5 += 1
say(f'⑤ 互核：{n5} 组比对，不合 {len(BAD) - nb0} 处')

# ---------- 胎神：已有 B050-taishen.json 的完整性（逐格复核结论见 s1.md） ----------
tsj = json.loads((DATA / 'B050-taishen.json').read_text(encoding='utf-8'))
chk(len(tsj['day']) == 60 and len(tsj['month']) == 12, 'B050-taishen.json 格数')

say(f'\n合计：通过 {OK[0]} 项，不合 {len(BAD)} 项；已知差异 {len(KNOWN)} 项')
for k in KNOWN: say('  △ ' + k)
for b in BAD: say('  ✗ ' + b)

# ---------- 人读版 .txt ----------
for n, d in docs.items():
    out = [f'# {d["_title"]}', f'# {d["_source"]}；{d["_review"]}；机读版 B050-s1-{n}.json；自检 B050-s1-check.py', f'# {d["_note"]}', '']
    for t in d['tables']:
        cols = t.get('cols') or M12
        out.append(f'## {t["title"]}（书页 {t["book_page"]}，PDF {t["pdf"]}）　[{t["id"]}]')
        out.append('  列：' + '｜'.join(cols))
        for r in t['rows']:
            g = f'（{r["grade"]}）' if r.get('grade') else ''
            extra = f'［{r["nayin"]}］' if r.get('nayin') else ''
            out.append(f'  {r["key"]}{extra}{g}：' + '｜'.join(c or '—' for c in r['cells']) + (f'　〔{r["note"]}〕' if r.get('note') else ''))
        for p in t.get('printed') or []:
            out.append(f'  ＊原印 {p["row"]}·{p["col"]}「{p["printed"]}」→ 读作「{p["read"]}」：{p["why"]}')
        if t.get('note'): out.append(f'  注：{t["note"]}')
        out.append('')
    (DATA / f'B050-s1-{n}.txt').write_text('\n'.join(out), encoding='utf-8')
