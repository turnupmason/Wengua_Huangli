"""B090《罗经解定》S7：择日相关候选的影响天数（2025-01-01～2028-12-31，共 1461 天，24 山）。

用法：
  node s7_dump_pillars.cjs <lunar-javascript 目录> <pillars.json>
  python -X utf8 -P -E s7_impact.py <pillars.json>

只读：docs/sources/data/B090-p041-080.json、B090-卷二諸表.json、B007-nianbiao.json，apps/huangli/server/data/B007-kaishan.json。
结果写到标准输出；数字抄进 docs/rules/candidates/B090-buqi.md。脚本内断言自检（锚点、纳音、墓运例、与协纪年表全合）。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json
import sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
SHAN_ZHI = {s: (s if s in ZHI else SHAN24[i + 1]) for i, s in enumerate(SHAN24)}  # 双山地支，同 xiangzhu.ts SHAN_ZHI
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
WX_GAN = dict(zip(GAN, '木木火火土土金金水水'))
WX_ZHI = dict(zip(ZHI, '水土木木土火火土金金土水'))
ke = lambda a, b: KE[a] == b  # a 克 b

B = json.loads((DATA / 'B090-p041-080.json').read_text('utf-8'))
J2 = json.loads((DATA / 'B090-卷二諸表.json').read_text('utf-8'))['tables']
KS = json.loads((ROOT / 'apps/huangli/server/data/B007-kaishan.json').read_text('utf-8'))['years']
NB = {x['year']: x for x in json.loads((DATA / 'B007-nianbiao.json').read_text('utf-8'))['years']}

# ---------------------------------------------------------------- 纳音（本书 p059 推法：干支本数相加，除五余数 1火2土3木4金5水；印本「火二」依例题作火一）
BENSHU = B['納音']['干支本數']
YU = {'1': '火', '2': '土', '3': '木', '4': '金', '5': '水'}
def nayin(gz: str) -> str:
    # 两柱：本柱与同纳音的配对柱（甲子乙丑同纳音），书法以两柱本数相加
    i = JZ.index(gz)
    a, b = (JZ[i], JZ[i + 1]) if i % 2 == 0 else (JZ[i - 1], JZ[i])
    s = sum(BENSHU[c] for c in a + b)
    r = s % 5 or 5
    return YU[str(r)]
for row in B['納音']['表']:  # 自检：三十组与书表全合
    assert nayin(row['干支']) == row['納音'][-1], row
assert nayin('甲子') == '金' and nayin('丙寅') == '火' and nayin('庚午') == '土' and nayin('乙亥') == '火'

# ---------------------------------------------------------------- 逐日四柱（lunar-javascript 导出）与锚点
P = json.loads(Path(sys.argv[1]).read_text('utf-8'))
DAYS, JQ = P['days'], P['jq']
assert len(DAYS) == 1461 and DAYS[0]['date'] == '2025-01-01' and DAYS[-1]['date'] == '2028-12-31'
def jd_gz(ds: str) -> str:  # 自算日柱：儒略日数 +49 取六十余数（2000-01-01 戊午）
    y, m, d = map(int, ds.split('-'))
    return JZ[(date(y, m, d).toordinal() + 1721425 + 49) % 60]
assert jd_gz('2000-01-01') == '戊午'
for x in DAYS:
    assert jd_gz(x['date']) == x['d'], x
assert DAYS[0]['d'] == '庚午'  # 锚点：2025-01-01 日柱庚午（lunar-javascript 与儒略日两法一致；不是庚戌）
byd = {x['date']: x for x in DAYS}
assert byd['2025-02-02']['y'] == '甲辰' and byd['2025-02-03']['y'] == '乙巳'  # 立春当天换年（同 dayFacts）
assert byd['2025-01-05']['m'] == '丁丑' and byd['2025-01-04']['m'] == '丙子'  # 交节当天换月

def jq(y: int, name: str) -> str:
    return JQ[f'{y}:{name}']
def after_dongzhi(ds: str) -> bool:
    """冬至到立春前一天（金山换用本年墓神那一段）；同 xiangzhu.ts afterDongzhi。"""
    y = int(ds[:4])
    return ds >= jq(y, 'DONG_ZHI') or ds < jq(y, '立春')

# ---------------------------------------------------------------- 山家墓运（p053）
HF = {r['山']: r['洪範五行'] for r in B['五家五行']['表']}
MU = B['山家墓運']['墓']
WUHU = B['山家墓運']['五虎遁']
WUSHU = dict(zip('甲乙丙丁戊己庚辛壬癸', '甲丙戊庚壬甲丙戊庚壬'))
def muyun(shan: str, ygan: str, dz_after: bool) -> str:
    """墓运干支。年干五虎遁从寅数到墓支；金山（墓丑）冬至前用岁首前一丑（＝五鼠遁之丑，协纪同），冬至后用本年之丑（「方用今岁墓神」）。"""
    m = MU[HF[shan]]
    if m == '丑' and not dz_after:
        return GAN[(GAN.index(WUSHU[ygan]) + 1) % 10] + '丑'
    k = (ZHI.index(m) - 2) % 12
    return GAN[(GAN.index(WUHU[ygan]) + k) % 10] + m
assert muyun('乾', '癸', True) == '乙丑' and nayin('乙丑') == '金'  # 书例 p053：癸亥年冬至后乾山得乙丑金
assert muyun('乾', '甲', False) == '乙丑' and muyun('子', '甲', False) == '戊辰'  # 协纪例：甲年金山乙丑、水土山戊辰
for gpair, row in B['山家墓運']['表'].items():  # 本书表（按本年五虎遁直推＝冬至后）
    for zhi, v in row.items():
        sh = next(s for s in SHAN24 if MU[HF[s]] == zhi)
        assert muyun(sh, gpair[0], True) == v['干支'], (gpair, zhi)

GUA = {'坎': '子', '离': '午', '震': '卯', '兑': '酉', '離': '午', '兌': '酉'}
norm = lambda s: {GUA.get(c, c) for c in s}
JIN = set('乾亥酉丁')
def nianke(ygz: str, dz_after: bool) -> set:
    return {s for s in SHAN24 if ke(nayin(ygz), nayin(muyun(s, ygz[0], dz_after)))}
# 自检：本书推法与协纪年表（现行 xiangzhu.ts 所用 B007-kaishan.json）60 年两栏逐格全合
for ygz, row in KS.items():
    assert nianke(ygz, False) == norm(row['年克山家']), ygz
    code_after = (norm(row['年克山家']) - JIN) | norm(row['冬至后年克山家'])
    assert nianke(ygz, True) == code_after, ygz

# ---------------------------------------------------------------- 逐日统计
cnt = Counter()
dates_hit = {k: set() for k in ('月克', '日克', '日克有制', '时克', '日吉')}
per_shan_month = Counter()
for x in DAYS:
    ds, ygz, mgz, dgz = x['date'], x['y'], x['m'], x['d']
    dza = after_dongzhi(ds)
    hours = [GAN[(GAN.index(WUSHU[dgz[0]]) + i) % 10] + ZHI[i] for i in range(12)]
    for s in SHAN24:
        mu = nayin(muyun(s, ygz[0], dza))
        yv, mv, dv = nayin(ygz), nayin(mgz), nayin(dgz)
        if ke(yv, mu):
            cnt['年克'] += 1
        if ke(mv, mu):
            cnt['月克'] += 1; dates_hit['月克'].add(ds); per_shan_month[s] += 1
            if s in JIN and mgz[1] == '子' and not dza:
                cnt['月克·金山子月冬至前（协纪月表整月按冬至后，不列）'] += 1
        if ke(dv, mu):
            cnt['日克'] += 1; dates_hit['日克'].add(ds)
            # 有制无妨：年、月柱纳音克日柱纳音（时柱未定，不计）
            if not any(ke(v, dv) for v in (yv, mv)):
                cnt['日克无制'] += 1
        elif ke(mu, dv) or mu == dv or SHENG[dv] == mu:
            cnt['日吉（财局、比和、印绶）'] += 1
        hk = sum(ke(nayin(h), mu) for h in hours)
        cnt['时克（山×时）'] += hk
        if hk:
            cnt['时克（山×日，至少一个时辰）'] += 1
        # 现行（xiangzhu.ts shanNianSha）年克：同一推法，应与上面「年克」相同
        row = KS[ygz]
        code = (norm(row['年克山家']) - JIN) | norm(row['冬至后年克山家']) if dza else norm(row['年克山家'])
        if s in code:
            cnt['现行年克'] += 1
assert cnt['年克'] == cnt['现行年克']

# 月克与协纪年表「月克山家」（B007-nianbiao.json，两个月一组竖排）对照：2025–2028 四年
GROUP = {'水山': set('甲寅辰巽戌子辛申'), '土': set('丑癸坤庚未')}
def cell_set(c: str) -> set:
    return GROUP.get(c, norm(c)) if c else set()
mismatch = []
for ygz in ('乙巳', '丙午', '丁未', '戊申'):
    cells = NB[ygz]['month_tables']['月克山家']
    for k in range(6):  # 正二、三四……十一十二
        xj = cell_set(cells[2 * k]) | cell_set(cells[2 * k + 1])
        b = set()
        for mi in (2 * k, 2 * k + 1):
            mgz = GAN[(GAN.index(WUHU[ygz[0]]) + mi) % 10] + ZHI[(mi + 2) % 12]
            b |= {s for s in SHAN24 if ke(nayin(mgz), nayin(muyun(s, ygz[0], mi == 11)))}
        if xj != b:
            mismatch.append((ygz, k, ''.join(sorted(xj)), ''.join(sorted(b))))

# ---------------------------------------------------------------- 阴府（p052）：本书化气表 vs 现行（协纪年表正傍阴府，xiangzhu.ts NAJIA）
YF = {}
for r in B['陰府']['表']:
    for g in r['化氣干']:
        YF[g] = norm(r['所剋山'])
NAJIA = {'乾': '乾甲', '坤': '坤乙', '艮': '艮丙', '巽': '巽辛', '坎': '子癸申辰', '离': '午壬寅戌', '震': '卯庚亥未', '兑': '酉丁巳丑'}
def yinfu_code(ygz: str) -> set:
    return {s for g in KS[ygz]['阴府太岁'] for s in NAJIA[g]}
yf_diff_years = {}
for ygz in KS:
    a, b = YF[ygz[0]], yinfu_code(ygz)
    if a != b:
        yf_diff_years.setdefault(ygz[0], (''.join(sorted(b - a)), ''.join(sorted(a - b))))
yf = Counter()
for x in DAYS:
    ygz = x['y']
    a, b = YF[ygz[0]], yinfu_code(ygz)
    yf['现行年阴府'] += len(b); yf['本书年阴府'] += len(a)
    yf['现行多出'] += len(b - a); yf['本书多出'] += len(a - b)
    yf['若按月干'] += len(YF[x['m'][0]]); yf['若按日干'] += len(YF[x['d'][0]])

# ---------------------------------------------------------------- 坐山正五行得月令（ZHENGLI 13.2「吉」；本书 R204 旺相休囚）
ZHENG = dict(zip(SHAN24, '水水水土土木木木木土木火火火火土土金金金金土金水'))
wx = Counter()
for x in DAYS:
    mwx = WX_ZHI[x['m'][1]]
    for s in SHAN24:
        z = ZHENG[s]
        st = '旺' if z == mwx else '相' if SHENG[mwx] == z else '休' if SHENG[z] == mwx else '囚' if KE[z] == mwx else '死'
        wx[st] += 1

# ---------------------------------------------------------------- 运气（p103–p104）：运气年以大寒为界（同 today-extra.ts）
HUAYUN = dict(zip('甲乙丙丁戊己庚辛壬癸', '土金水木火土金水木火'))
SITIAN = dict(zip(ZHI, '火土火金水木火土火金水木'))  # 子午君火、丑未湿土、寅申相火、卯酉燥金、辰戌寒水、巳亥风木
def yq_year(ds: str, ygz_lichun: str) -> str:
    """大寒起运气年：大寒到立春前一天算下一年。"""
    y = int(ds[:4])
    if jq(y, '大寒') <= ds < jq(y, '立春'):
        i = JZ.index(ygz_lichun)
        return JZ[(i + 1) % 60]
    return ygz_lichun
yq = Counter()
qi_bounds = []  # (起日, 气序) 初气大寒、二气春分、三气小满、四气大暑、五气秋分、六气小雪
for y in range(2024, 2029):
    for i, n in enumerate(('大寒', '春分', '小满', '大暑', '秋分', '小雪')):
        qi_bounds.append((jq(y, n), '初二三四五六'[i]))
qi_bounds.sort()
SX = {}
for r in J2['主客氣']['rows']:
    for z in r['年支']:
        SX[(r['氣'], z)] = r['受邪']
xie_days = set()
for x in DAYS:
    ds = x['date']
    ygz = yq_year(ds, x['y'])
    yun, qi = HUAYUN[ygz[0]], SITIAN[ygz[1]]
    yang = GAN.index(ygz[0]) % 2 == 0
    xie = KE[yun] if yang else yun  # 天运空亡：太过以所克之运为邪，不及以本运为邪（p103）
    for s in SHAN24:
        v = HF[s]  # 山音＝洪范本音（p201「乾亥兑丁四神金」）
        if ke(yun, v) or ke(qi, v):
            yq['运或司天气克山音（山×日）'] += 1
        if ke(yun, v):
            yq['年运克山音（山×日）'] += 1
        if v == xie:
            yq['天运空亡邪气遇山音（山×日）'] += 1
    qn = [q for d0, q in qi_bounds if d0 <= ds][-1]
    if nayin(x['d']) == SX[(qn, ygz[1])]:
        xie_days.add(ds)

# ---------------------------------------------------------------- 太阳到山到向（p099、p194）：按中气太阳过宫近似（不计岁差、真太阳宿度、分金）
GUO = [('雨水', '亥'), ('春分', '戌'), ('谷雨', '酉'), ('小满', '申'), ('夏至', '未'), ('大暑', '午'), ('处暑', '巳'), ('秋分', '辰'), ('霜降', '卯'), ('小雪', '寅'), ('冬至', '丑'), ('大寒', '子')]
gb = []
for y in range(2024, 2029):
    for n, z in GUO:
        gb.append((jq(y, 'DONG_ZHI' if n == '冬至' else n), z))
gb.sort()
sun = Counter()
for x in DAYS:
    z = [g for d0, g in gb if d0 <= x['date']][-1]
    for s in SHAN24:
        sz = SHAN_ZHI[s]
        if z == sz:
            sun['到山'] += 1
        elif (ZHI.index(z) + 6) % 12 == ZHI.index(sz):
            sun['到向'] += 1

# ---------------------------------------------------------------- 输出
N = 1461 * 24
print(f'天数 1461，坐山×日 {N}')
print('山家墓运：', dict(cnt))
print('  月克涉及日期', len(dates_hit['月克']), '日克涉及日期', len(dates_hit['日克']))
print('  月克按山（山×日）', dict(per_shan_month))
print('  月克与协纪月克山家表对照不合：', mismatch or '全合（2025–2028 四年 24 组）')
print('阴府：本书与现行不同的年干（现行多出, 本书多出）', yf_diff_years, dict(yf))
print('坐山正五行与月令（山×日）', dict(wx))
print('运气：', dict(yq), '运气受邪日（纳音＝受邪五行）', len(xie_days))
print('太阳到山到向（近似，山×日）', dict(sun))
assert sum(wx.values()) == N
