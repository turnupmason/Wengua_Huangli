# B015《董公选择日要览》机读数据自检（STANDARD S2、S4、S5）。
# 运行（仓库根目录）：python -X utf8 "docs/sources/scripts/B015-董公选择日要览/check.py" [--docx <董公选择日要览.docx>]
# 不给 --docx 时跳过「对原文」各项（docx 不进 Git，创始人本机 Desktop\Huangli\Recorded\）。
# 检查项：
#  A 结构：12 月 × 建除 12 日、日支顺序、干支细判键合法（六十甲子、地支与该日同）、等级用词在词表内
#  B 对原文：每日在原文中定位到段号与起讫；细判干支、宜忌用事、日下神煞逐项在该日原文中找得到（概括改写的列白名单并说明）
#  C 覆盖：208 个非空段逐段归属（序论／月头／某月某日／书末某表），漏段 0、重段 0
#  D 推法：逐日所标天德、月德、天赦、正四废、火星、往亡、受死、月厌、天贼、黄沙、小红沙、冰消、勾绞、天富、天喜、天成、天狗、十恶、
#          煞（白虎）入中宫、天地转煞，与本书书末表、代码（apps/huangli/server/yuxiaji.ts）、他书同表（B013 鳌头、B008 考原）逐条比对
#  E 书末表：34 张表逐格与原文段对读；与代码常量（TIANZEI、YUEYAN、SHOUSI、WANGWANG、HUOXING、SIFEI、DATOUXIU、BAIHU_ZHONG、QIXING、
#          SHIE、ZHUAN_SHA）、金符经九星推法（jiuxing）、B013 鳌头同名表互核
#  F 现行董公一票：按 docs/sources/data/duizhao_build.py 的取法从本 JSON 重算 720 格，与 apps/huangli/server/data/duizhao-720.json
#          及 docs/sources/data/duizhao-720.json 的 dong 栏逐格比对（yi、ji、buyi、xi、xl）
# 结构性错误 assert 中止；推法与原文不合的逐条列出（已在知识库第六节逐条核定）。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
JC = '建除满平定执破危成收开闭'
CNM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
LEVELS = {'上吉', '大吉', '吉', '次吉', '又次吉', '小吉', '可用', '小用', '平', '慎用', '疑', '不利', '不吉', '不宜', '更不吉', '凶', '大凶',
          '不可用', '忌用', '忌', '不用（按语）', '—', '分干支'}
d = json.loads((DATA / 'B015-dong-yueri.json').read_text(encoding='utf-8'))
M = d['months']
T = d['tables']
fails, notes = [], []


def norm(s):
    return s.replace('戍', '戌').replace('已', '巳') if s else s


def mzhi(m):  # 节气月 → 月建
    return ZHI[(m + 1) % 12]


def grp(m):  # 孟 0 仲 1 季 2
    return (m - 1) % 3


def season(m):
    return (m - 1) // 3


# ---------- A 结构 ----------
assert len(M) == 12
nday = nxi = 0
for m in M:
    assert m['yuejian'] == mzhi(m['month']), m['month']
    assert [x['jianchu'] for x in m['days']] == list(JC), m['month']
    s = ZHI.index(m['yuejian'])
    assert [x['zhi'] for x in m['days']] == [ZHI[(s + i) % 12] for i in range(12)], m['month']
    for x in m['days']:
        nday += 1
        assert x['verdict'] in LEVELS, (m['month'], x['zhi'], x['verdict'])
        for g, v in x['ganzhi'].items():
            nxi += 1
            assert (g.startswith('余') and g[1] == x['zhi']) or (g in JIAZI and g[1] == x['zhi']), (m['month'], g)
            assert v['level'] in LEVELS, (m['month'], g, v['level'])
assert nday == 144, nday
print(f'A 结构：12 月 × 12 日 = {nday} 日；干支细判 {nxi} 条；地支顺序、建除顺序、干支键、等级用词 全部合格')

# ---------- B、C 对原文 ----------
docx = None
if '--docx' in sys.argv:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from extract import paras  # noqa: E402
    ps = [t for _, t in paras(sys.argv[sys.argv.index('--docx') + 1]) if t.strip()]
    docx = {i + 1: re.sub(r'\s+', '', t) for i, t in enumerate(ps)}
    assert len(docx) == 208, len(docx)

# 概括改写、原文用异字的条目（JSON 词 → 原文里实际的字）；逐条看过，非漏录
ALIAS = {'乾巽二宫起造': '干巽二宫', '修造（百事俱吉）': '修造百事俱吉', '作生基（寿木,生基）': '作生基', '屋外修为': '屋外修为',
         '家内动作': '向家内动作', '结婚姻': '结婚姻', '婚姻嫁娶': '婚姻嫁娶', '一切营为': '一切营为', '百事，小小营为亦不利': '小小营为亦不利',
         '起造（不载）': '起造二事不载', '别事': '别事', '万不得已择时小小急用': '万不得已', '小小营为（福生）': '小小营为', '大用': '大用',
         '清魂入墓（安葬）': '清魂入墓', '大作': '大作', '偷修': '偷修', '小可修（甲子,戊子）': '小可修', '兴工动土': '兴工动土',
         '娶亲问名（小吉）': '娶亲问名', '埋葬（次吉）': '埋葬次吉', '小葬（仅备急用）': '小葬', '合板作生基；平常小用': '合板作生基',
         '小用': '小用', '二十四向诸煞朝天偷修': '诸煞朝天偷修', '作仓廪牛羊猪栏': '作仓廪牛羊猪栏', '起造仓库': '起造仓库',
         '斩草开山': '斩草', '造架': '造架', '诸事': '诸事', '百事': '百事', '营为': '营为', '徙居': '徙居', '商贾': '商贾', '钉门': '钉门',
         '鼓乐喧哗': '鼓乐喧哗', '修理': '修理'}
SEGS = {}
if docx:
    used = {}
    for i in (1, 2, 3, 4, 5, 6, 7):
        used[i] = '序、论略' if i < 7 else '引语'
    hdr = {}
    for m in M:
        a, b = map(int, m['para'].split('-'))
        used[a] = f'{CNM[m["month"] - 1]}月 月名'
        used[a + 1] = f'{CNM[m["month"] - 1]}月 节气、三煞、四离四绝'
        assert m['yuejian'] in docx[a], (m['month'], docx[a])
        sq = m['sansha'][:3]
        assert sq in docx[a + 1], (m['month'], sq)
        for x in m['days']:
            key = f"{x['jianchu']}{x['zhi']}日："
            hits = [p for p in range(a, b + 1) if key in docx[p]]
            assert len(hits) == 1, (m['month'], key, hits)
            p = hits[0]
            hdr[(m['month'], x['zhi'])] = p
            used.setdefault(p, '')
            used[p] = (used[p] + '、' if used[p] else '') + f'{CNM[m["month"] - 1]}月{key[:-2]}'
        for p in range(a, b + 1):
            assert p in used, ('月内漏段', m['month'], p)
    # 每日原文段：本日标题起，到同段下一个「X Y日：」或段尾
    for m in M:
        for x in m['days']:
            p = hdr[(m['month'], x['zhi'])]
            t = docx[p]
            s = t.index(f"{x['jianchu']}{x['zhi']}日：")
            nxt = [t.find(f'{j}{z}日：', s + 3) for j in JC for z in ZHI]
            nxt = [k for k in nxt if k > s]
            SEGS[(m['month'], x['zhi'])] = (p, t[s:min(nxt) if nxt else len(t)])
    # 书末表段
    for k, v in T.items():
        pa = str(v['para'])
        lo, hi = (map(int, pa.split('-')) if '-' in pa else (int(pa), int(pa)))
        for p in range(lo, hi + 1):
            used[p] = (used.get(p, '') + '、' if used.get(p) else '') + k
    for p in (172, 174, 179):
        used[p] = (used.get(p, '') + '、' if used.get(p) else '') + '标题'
    miss = [p for p in range(1, 209) if p not in used]
    assert not miss, ('漏段', miss)
    assert sorted(used) == list(range(1, 209))
    print(f'C 覆盖：非空段 208 逐段归属，漏段 0；月内每日在原文唯一定位（144 日）')
    COVER = used

    # B 逐项对原文
    bmiss = []
    for m in M:
        for x in m['days']:
            p, seg = SEGS[(m['month'], x['zhi'])]
            for g in x['ganzhi']:
                if not g.startswith('余') and g not in seg and g[0] not in seg:
                    bmiss.append((m['month'], x['zhi'], '细判', g))
                if g.startswith('余') and not re.search('[馀余]' + g[1], seg) and '其馀' not in seg and '其余' not in seg:
                    bmiss.append((m['month'], x['zhi'], '细判', g))
            for k in ('yi', 'ji'):
                for term in x[k]:
                    probe = ALIAS.get(term, re.sub(r'（.*?）', '', term).split('；')[0])
                    if probe not in seg:
                        bmiss.append((m['month'], x['zhi'], k, term))
            for term in x['shensha']:
                for t2 in re.split('[；，,：]', re.sub(r'（.*?）', '', term)):
                    t2 = t2.replace('吉星', '').strip()
                    if t2 and t2 not in seg and t2 not in ('月破', '月建', '空亡', '同成丑', '阴宫主事', '天赋', '福星'):
                        bmiss.append((m['month'], x['zhi'], '神煞', t2))
    # 白名单：原文分写、JSON 合写或概括（逐条看过）
    OK = {(1, '辰', '神煞', '天富'), (1, '辰', '神煞', '天贼'), (1, '午', '神煞', '田塘月财库贮'), (2, '巳', '神煞', '田塘库贮'),
          (2, '巳', 'yi', '乾巽二宫起造'), (2, '亥', '神煞', '玉堂聚宝'), (3, '未', '神煞', '天罡'), (3, '未', '神煞', '凶绞朱雀'),
          (3, '申', '神煞', '往亡'), (4, '未', '神煞', '修造历云白虎入中宫'), (4, '丑', '神煞', '空亡'),
          (6, '寅', '神煞', '夏为鬼神空亡'), (8, '酉', '神煞', '五行自败之时'), (8, '午', '神煞', '建破来冲'),
          (9, '丑', '神煞', '月建冲破'), (9, '酉', '神煞', '秋冬交界杀伤'), (9, '酉', '神煞', '暴败杀重之日'),
          (10, '寅', '神煞', '到州星'), (10, '子', '神煞', '转煞'), (11, '辰', '神煞', '天罗地网'), (11, '辰', '神煞', '贵人不临'),
          (11, '辰', '神煞', '死气'), (11, '辰', '神煞', '官符劫煞'), (11, '寅', '神煞', '土瘟'), (11, '寅', '神煞', '黄罗紫檀'),
          (11, '寅', '神煞', '天皇地皇'), (11, '酉', '神煞', '到州星'), (12, '丑', '神煞', '红沙'), (12, '卯', '神煞', '土瘟'),
          (12, '卯', '神煞', '六不成六不合之疑'), (12, '辰', '神煞', '到州星'), (12, '巳', '神煞', '官符星'), (12, '巳', '神煞', '死气之日'),
          (12, '戌', '神煞', '到州星'), (2, '寅', '神煞', '黄沙'), (2, '卯', '神煞', '天地转杀'), (5, '午', '神煞', '天地转煞'),
          (7, '亥', '神煞', '螣蛇缠绕'), (7, '丑', '神煞', '螣蛇白虎之煞'), (7, '巳', '神煞', '朱雀勾绞螣蛇'), (8, '酉', '神煞', '天地转煞'),
          (6, '丑', '神煞', '小红沙'), (11, '子', '神煞', '月建'),
          # 以下对应 JSON jiaokan：J42（正月平巳原文无百事，候选 K1）、J43（「不宜用事」折作百事）、J23（原文「馀已」）、J26（推定丙辰）
          (1, '巳', 'ji', '百事'), (1, '亥', 'ji', '百事'), (2, '卯', 'ji', '百事'), (7, '丑', 'ji', '百事'), (6, '巳', '细判', '余巳'), (9, '辰', '细判', '丙辰')}
    left = [b for b in bmiss if b not in OK]
    for b in left:
        print('  B 待看：', b)
    print(f'B 对原文：144 日的细判干支、宜忌用事、神煞逐项在当日原文定位；改写合写 {len([b for b in bmiss if b in OK])} 项已逐条看过（白名单），未解 {len(left)} 项')

# ---------- D 推法 ----------
TIANDE = dict(zip('寅卯辰巳午未申酉戌亥子丑', '丁申壬辛亥甲癸寅丙乙巳庚'))
YUEDE = dict(zip('寅卯辰巳午未申酉戌亥子丑', '丙甲壬庚丙甲壬庚丙甲壬庚'))
TIANSHE = ['戊寅', '甲午', '戊申', '甲子']
SIFEI = [('庚申', '辛酉'), ('壬子', '癸亥'), ('甲寅', '乙卯'), ('丙午', '丁巳')]
HUOX = [['乙丑', '甲戌', '癸未', '壬辰', '辛丑', '庚戌', '己未'], ['甲子', '癸酉', '壬午', '辛卯', '庚子', '己酉', '戊午'],
        ['壬申', '辛巳', '庚寅', '己亥', '戊申', '丁巳']]
WUL = ['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥']  # 十恶大败（无禄）十日
BH7 = ['戊辰', '丁丑', '丙戌', '乙未', '甲辰', '癸丑', '壬戌']
B013 = json.loads((DATA / 'B013-v4-shensha.json').read_text(encoding='utf-8'))['逐月神煞']
b13 = lambda k: B013[k][0]['正至十二']  # noqa: E731
BY = lambda tk: {int(k): norm(v) for k, v in T[tk]['byMonth'].items()}  # noqa: E731
TABLE = {'往亡': BY('wangwang'), '受死': BY('shousi'), '月厌': BY('yueyan_dahuo'), '天贼': BY('tianzei'), '冰消': BY('bingxiao_wajie'),
         '黄沙': {m: T['huangsha'][['孟月', '仲月', '季月'][grp(m)]] for m in range(1, 13)},
         '小红沙': {m: T['xiaohongsha'][['孟月', '仲月', '季月'][grp(m)]] for m in range(1, 13)},
         '天富': {m: b13('天富')[m - 1] for m in range(1, 13)}, '天成': {m: b13('天成')[m - 1] for m in range(1, 13)},
         '天喜': {m: ZHI[(ZHI.index(mzhi(m)) + 8) % 12] for m in range(1, 13)},  # 天喜即成日（B007 卷四）
         '天狗': {m: ZHI[(ZHI.index(mzhi(m)) - 2) % 12] for m in range(1, 13)}}  # 月建前二辰（B008 考原 页466–467；正月子）
GJ = {'书末表（同受死）': BY('goujiao'), '鳌头·天罡勾绞': {m: b13('天罡勾绞')[m - 1] for m in range(1, 13)},
      '鳌头·河魁勾绞': {m: b13('河魁勾绞')[m - 1] for m in range(1, 13)}}
BX13 = {m: b13('冰消瓦陷')[m - 1] for m in range(1, 13)}
Q7 = json.loads((DATA / 'B050-q7-jili.json').read_text(encoding='utf-8'))
_q7 = json.dumps(Q7, ensure_ascii=False)
def q7(name):  # B050《剋择讲义注解》第七期各事忌例中的同名逐月表（取第一处）
    return json.loads(re.search('"' + name + r'": (\[[^\]]*\])', _q7).group(1))
TABLE['天瘟'] = dict(enumerate(q7('天瘟'), 1))
TABLE['土瘟'] = dict(enumerate(q7('土瘟'), 1))
if docx:
    D = []
    for m in M:
        mo = m['month']
        for x in m['days']:
            p, seg = SEGS[(mo, x['zhi'])]
            z = x['zhi']
            for name, tab in TABLE.items():
                kw = {'冰消': '冰消', '小红沙': '红沙', '黄沙': '黄沙'}.get(name, name)
                hit = kw in seg or (name == '黄沙' and '沙黄' in seg) or (name == '冰消' and '瓦解' in seg)
                if name == '小红沙' and '红沙' in seg:
                    hit = True
                if hit and tab[mo] != z:
                    D.append((mo, z, p, f'标「{name}」，书末/推法该月在{tab[mo]}'))
                if not hit and tab[mo] == z and name in ('往亡', '受死', '月厌', '天贼', '黄沙', '小红沙'):
                    D.append((mo, z, p, f'表中该月{name}在{z}，逐日未标'))
            if '勾绞' in seg:
                fit = [k for k, tab in GJ.items() if tab[mo] == z]
                D.append((mo, z, p, f'标勾绞；合：{"、".join(fit) or "三表皆不合"}'))
            # 带干支的神煞：取该词前面最近的干支串
            def before(kw):
                out = []
                for mt in re.finditer(kw, seg):
                    pre = seg[max(0, mt.start() - 14):mt.start()]
                    tail = re.search('((?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥][、]?)+)(?:日|一日|二日|三日)?(?:乃|又|亦有|因有|亦|有|虽有|虽|却|是|俱有)?$', pre)
                    gzs = re.findall('[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', tail.group(1)) if tail else []
                    if not gzs:  # 「火星甲戌」式：词后接干支
                        post = re.findall('^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', seg[mt.end():])
                        gzs = post
                    out.append(gzs)
                return out
            for gzs in before('天赦'):
                for g in gzs[-1:]:
                    if g != TIANSHE[season(mo)]:
                        D.append((mo, z, p, f'{g}称天赦，该季天赦为{TIANSHE[season(mo)]}'))
            for gzs in before('正四废'):
                for g in gzs[-1:]:
                    if g not in SIFEI[season(mo)]:
                        D.append((mo, z, p, f'{g}称正四废，该季为{"、".join(SIFEI[season(mo)])}'))
            for gzs in before('火星'):
                for g in gzs:
                    if g not in HUOX[grp(mo)]:
                        D.append((mo, z, p, f'{g}称火星，书末火星表（代码 HUOXING）该月无'))
                if not gzs:
                    D.append((mo, z, p, '「俱有火星」类泛称，未指干支'))
            for kw, tab, nm in (('天月二德', None, '天月二德'), ('天德', TIANDE, '天德'), ('月德', YUEDE, '月德')):
                for gzs in before(kw):
                    for g in gzs[-1:]:
                        mz = mzhi(mo)
                        if nm == '天月二德':
                            okd = (TIANDE[mz] in g) and YUEDE[mz] == g[0]
                            if not okd:
                                D.append((mo, z, p, f'{g}称天月二德；该月天德{TIANDE[mz]}、月德{YUEDE[mz]}'))
                        elif not (tab[mz] in g):
                            D.append((mo, z, p, f'{g}称{nm}；该月{nm}{tab[mz]}'))
            for gzs in before('十恶'):
                for g in gzs:
                    if g not in WUL:
                        D.append((mo, z, p, f'{g}称十恶，不在十恶大败（无禄）十日'))
            for kw in ('入中宫', '集中宫'):
                for gzs in before('煞' + kw) + before('白虎' + kw) + before('杀' + kw):
                    for g in gzs:
                        if g not in BH7:
                            D.append((mo, z, p, f'{g}称煞（白虎）入中宫，书末/代码七日无'))
            if '转煞' in seg or '转杀' in seg or '天转' in seg:
                D.append((mo, z, p, f'言转煞；该季天转地转为{["乙卯、辛卯", "丙午、戊午", "辛酉、癸酉", "壬子、丙子"][season(mo)]}'))
    print(f'D 推法比对：{len(D)} 条（逐条核定见 JSON jiaokan、知识库第六节）')
    for r in D:
        print('  D', f'{CNM[r[0] - 1]}月{r[1]}日 段{r[2]}：{r[3]}')

# ---------- E 书末表 ----------
yx = (ROOT / 'apps/huangli/server/yuxiaji.ts').read_text(encoding='utf-8')


def code_map(name):
    mt = re.search(r'const ' + name + r": Record<string, string> = \{([^}]*)\}", yx)
    return dict(re.findall(r"(\S): '(\S)'", mt.group(1)))


def code_str(name):
    return re.search(r"const " + name + r" = '([^']*)'", yx).group(1)


def gzl(text):  # 同代码 ganzhiList 的校字：阴干后「已」为巳，其余「已」为己；末→未，戍→戌
    t = re.sub('([乙丁己辛癸])已', r'\1巳', text)
    t = re.sub('已(?=[子丑寅卯辰巳午未申酉戌亥])', '己', t).replace('末', '未').replace('戍', '戌')
    return [g for g in re.findall('[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', t) if g in JIAZI]


E = []
TZ = code_map('TIANZEI')
for mo in range(1, 13):
    if norm(T['tianzei']['byMonth'][str(mo)]) != TZ[mzhi(mo)]:
        E.append(f'天贼 {mo} 月与代码 TIANZEI 不合')
for nm, key in (('WANGWANG', 'wangwang'), ('YUEYAN', 'yueyan_dahuo'), ('SHOUSI', 'shousi')):
    s = code_str(nm)
    for mo in range(1, 13):
        if norm(T[key]['byMonth'][str(mo)]) != s[mo - 1]:
            E.append(f'{key} {mo} 月与代码 {nm} 不合')
hx = re.search(r"const HUOXING = \[(.*?)\];", yx).group(1)
hxs = [gzl(x) for x in re.findall(r"ganzhiList\('([^']*)'\)", hx)]
for i, k in enumerate(['孟月(正四七十)', '仲月(二五八十一)', '季月(三六九十二)']):
    if [norm(g) for g in T['huoxing'][k]] != hxs[i]:
        E.append(f'火星 {k} 与代码 HUOXING 不合')
sf = re.search(r"const SIFEI = \[(.*?)\]", yx).group(1)
sfs = re.findall(r"'(\S\S)(\S\S)'", sf)
for i, ssn in enumerate('春夏秋冬'):
    if tuple(T['zhengsifei'][ssn]) != sfs[i]:
        E.append(f'正四废{ssn}：本书 {"、".join(T["zhengsifei"][ssn])}，代码 SIFEI {"、".join(sfs[i])}')
dtx = gzl(re.search(r"const DATOUXIU = ganzhiList\('([^']*)'\)", yx).group(1))
if T['touxiu_jiri']['days'] != dtx:
    E.append('偷修吉日与代码 DATOUXIU 不合')
bhz = re.findall(r"'(\S\S)'", re.search(r"const BAIHU_ZHONG = \[(.*?)\]", yx).group(1))
for a, b in zip([norm(g) for g in T['baihu_zhonggong']['days']], bhz):
    if a != b:
        E.append(f'白虎入中宫：本书 {a}，代码 BAIHU_ZHONG {b}')
qx = re.findall(r"'(\S)'", re.search(r"const QIXING = \[(.*?)\]", yx).group(1))
if sorted(T['jinshen_qisha']['xiu']) != sorted(qx):
    E.append('金神七煞与代码 QIXING 不合')
zs = re.findall(r"\['(\S\S)', '(\S\S)'\]", re.search(r"const ZHUAN_SHA = \[(.*?)\];", yx).group(1))
for i, ssn in enumerate('春夏秋冬'):
    if tuple(T['tiandi_zhuansha'][ssn]) != zs[i]:
        E.append(f'天地转煞{ssn}与代码 ZHUAN_SHA 不合')
# 十恶大败（按年干）
she = re.search(r"const SHIE: Record<string, Record<number, string\[\]>> = \{(.*?)\n\};", yx, flags=re.S).group(1)
for yk, body in re.findall(r"(\S\S): \{([^}]*)\}", she):
    code = {int(a): b for a, b in re.findall(r"(\d+): \['(\S\S)'\]", body)}
    book = {int(a): norm(b) for a, b in T['shie_dabai'][yk + '年'].items()}
    if code != book:
        E.append(f'十恶大败 {yk}年：本书 {book}，代码 SHIE {code}')
# 金符经九星：煞贡（第 4 星）、直星（第 5 星）、人专（第 8 星）
for gi, k in enumerate(['孟月(正四七十)', '仲月(二五八十一)', '季月(三六九十二)']):
    for star, idx in (('煞贡', 3), ('直星', 4), ('人专', 7)):
        want = [g for g in JIAZI if (gi + JIAZI.index(g)) % 9 == idx]
        got = [norm(g) for g in T['shagong_zhixing_renzhuan'][k][star]]
        bad = [g for g in got if g not in want]
        lost = [g for g in want if g not in got]
        if bad or lost:
            E.append(f'{k}{star}：原书 {"、".join(got)}；推法应为 {"、".join(want)}（原书多出 {"、".join(bad) or "无"}，缺 {"、".join(lost) or "无"}）')
# 他书同表
bx = T['bingxiao_wajie']['byMonth']
for mo in range(1, 13):
    if norm(bx[str(mo)]) != BX13[mo]:
        E.append(f'冰消瓦解 {mo} 月：本书 {norm(bx[str(mo)])}，B013 鳌头「冰消瓦陷」（页244、252、255、264）{BX13[mo]}')
gj = {int(k): norm(v) for k, v in T['goujiao']['byMonth'].items()}
if gj == {int(k): norm(v) for k, v in T['shousi']['byMonth'].items()}:
    E.append('勾绞表与受死表逐月全同（鳌头勾绞两种：天罡勾绞 正巳二子…，河魁勾绞 正亥二午…；都不同于本表）')
hs = q7('红纱')
for mo in range(1, 13):
    if T['xiaohongsha'][['孟月', '仲月', '季月'][grp(mo)]] != hs[mo - 1]:
        E.append(f'小红沙 {mo} 月：本书 {T["xiaohongsha"][["孟月", "仲月", "季月"][grp(mo)]]}，B050 剋择讲义「红纱」{hs[mo - 1]}')
for nm, k13 in (('wangwang', '往亡'), ('shousi', '受死'), ('yueyan_dahuo', '月厌'), ('tianzei', '天贼')):
    s13 = b13(k13)
    for mo in range(1, 13):
        if norm(T[nm]['byMonth'][str(mo)]) != s13[mo - 1]:
            E.append(f'{nm} {mo} 月与 B013 鳌头 {k13} 不合')
# 对原文：书末表逐格（干支、地支按出现顺序）
if docx:
    def zseq(p):
        return re.findall('([正二三四五六七八九十一]+)　?月[：:]\\s*([子丑寅卯辰巳午未申酉戌戍亥])', docx[p])
    cn = {'正': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12}
    for key in ('tianzei', 'yueyan_dahuo', 'bingxiao_wajie', 'shousi', 'wangwang', 'goujiao', 'zhuque_heidao', 'baihu_heidao'):
        p = T[key]['para']
        got = {cn[a]: b for a, b in zseq(p)}
        if got != {int(k): v for k, v in T[key]['byMonth'].items()}:
            E.append(f'{key} 与原文段 {p} 不合：{got}')
    t199 = docx[199]
    i = t199.index('勾陈')
    for key, part in (('yuanwu_heidao', t199[:i]), ('gouchen_heidao', t199[i:])):
        got = {cn[a]: b for a, b in re.findall('([正二三四五六七八九十一]+)　?月[：:]\\s*([子丑寅卯辰巳午未申酉戌戍亥])', part)}
        if got != {int(k): v for k, v in T[key]['byMonth'].items()}:
            E.append(f'{key} 与原文段 199 不合')
    for key, p in (('touxiu_jiri', 181), ('baihu_zhonggong', 201), ('jiu_tugui', 202)):
        if [norm(g) for g in T[key]['days']] != gzl(docx[p].split('：', 1)[1] if key != 'touxiu_jiri' else docx[p][docx[p].index('偷修吉日'):docx[p].index('喜神歌')]):
            E.append(f'{key} 与原文段 {p} 不合')
    hxt = gzl(docx[188])
    if hxt != [norm(g) for k in ('孟月(正四七十)', '仲月(二五八十一)', '季月(三六九十二)') for g in T['huoxing'][k]]:
        E.append('火星表与原文段 188 不合')
    st = gzl(''.join(docx[p] for p in (175, 176, 177)))
    sj = [norm(g) for k in ('孟月(正四七十)', '仲月(二五八十一)', '季月(三六九十二)') for s in ('煞贡', '直星', '人专') for g in T['shagong_zhixing_renzhuan'][k][s]]
    if st != sj:
        E.append('煞贡直星人专与原文段 175–177 不合')
    for ssn, part in zip('春夏秋冬', re.split('[春夏秋冬]', docx[187].split('。', 1)[1])[1:]):
        if gzl(part) != T['zhengsifei'][ssn]:
            E.append(f'正四废{ssn}与原文段 187 不合')
    for ssn, part in zip('春夏秋冬', re.split('[春夏秋冬]', docx[186].split('。', 1)[1])[1:]):
        if gzl(part) != T['tiandi_zhuansha'][ssn]:
            E.append(f'天地转煞{ssn}与原文段 186 不合')
    ac = docx[208]
    for mo in range(1, 13):
        seg = re.search('(?<![十])' + CNM[mo - 1] + '月：(.*?)(?:[正一二三四五六七八九十]+月：|上述)', ac).group(1)
        if gzl(seg) != [g for g in T['anchuang_jiri']['byMonth'][str(mo)] if g in JIAZI]:
            E.append(f'安床吉日 {mo} 月与原文段 208 不合：{gzl(seg)}')
print(f'E 书末表：{len(E)} 条与代码／推法／他书／原文不合（逐条核定见 JSON jiaokan、知识库第六节）')
for e in E:
    print('  E', e)

# ---------- F 现行董公一票 ----------
DONG_BAD = {'凶', '大凶', '不可用', '不吉', '不宜', '不利', '忌用', '忌', '更不吉', '不用（按语）'}
DONG_GOOD = {'上吉', '大吉', '吉', '次吉', '又次吉', '小吉', '可用'}
dz_app = json.loads((ROOT / 'apps/huangli/server/data/duizhao-720.json').read_text(encoding='utf-8'))['months']
dz_doc = json.loads((DATA / 'duizhao-720.json').read_text(encoding='utf-8'))['months']
diff = 0
for mo in M:
    m = mo['month']
    for day in mo['days']:
        for gz in (g for g in JIAZI if g[1] == day['zhi']):
            det = day['ganzhi'].get(gz) or day['ganzhi'].get('余' + gz[1]) or {}
            lv = det.get('level') or day['verdict']
            ok = lv not in DONG_BAD and (lv in DONG_GOOD or day['verdict'] in DONG_GOOD | {'分干支'})
            cell = {'jishen': [], 'xiongshen': [], 'yi': list(day['yi']) if ok else [], 'ji': list(day['ji']),
                    'buyi': any('百事' in t or '诸事' in t for t in day['ji'])}
            why, keys = det.get('why') or '', list(day['ganzhi'])
            while why == '同上' or (why.startswith('同') and why[1:] in day['ganzhi']):
                ref = keys[keys.index(next(k for k in keys if day['ganzhi'][k] is det)) - 1] if why == '同上' else why[1:]
                det = day['ganzhi'][ref]
                why = det.get('why') or ''
            if why:
                cell['xi'], cell['xl'] = why, lv
            for name, dz in (('app', dz_app), ('docs', dz_doc)):
                if dz[str(m)][gz]['dong'] != cell:
                    diff += 1
                    print('  F 不合', name, m, gz, dz[str(m)][gz]['dong'], cell)
print(f'F 现行董公一票：本 JSON 重算 720 格 × 2 份（app、docs）逐格比对，不合 {diff} 格')
assert diff == 0
if '--cover' in sys.argv and docx:
    for p in range(1, 209):
        print(f'COVER\t{p}\t{COVER[p]}')
