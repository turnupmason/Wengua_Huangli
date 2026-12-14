# B092《五行起名详解》PDF p001–p040（前言、目录、第一章、第二章、第三章 §1–§2 开头）可机读表：生成并自检
# 用法：python -X utf8 -I build_p001_p040.py <仓库根目录>
#   → docs/sources/data/B092-zi-wuxing.json（汉字五行：字例、偏旁规则、笔形规则、声韵规则）
#   → docs/sources/data/B092-p001-p040-ganzhi.json（阴阳五行、干支诸表与推算公式）
# 原则：书中直接给出的表照录；能推出的（旺相休囚、十二长生、纳音、年月日时干支）另算一遍与书逐格对照（assert）。
# 现代著作有版权：只录事实性属性（字、五行、阴阳、笔画、干支），不录释义与成段原文。
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
import datetime as dt
import json
import os
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(ROOT, 'docs', 'sources', 'data')
SRC = {'title': '五行起名详解', 'authors': '毛上文、温芳 编著', 'publisher': '气象出版社（书名页社标 China Meteorological Press）',
       'ledger': 'B092', 'preface_date': '2010-10-18',
       'copyright': '现代著作，有版权；本表只录字、五行、阴阳、笔画、干支等事实属性，不录释义原文'}
WX = '木火土金水'
GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}   # p015 书9
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
GAN_WX = dict(zip(GAN, '木木火火土土金金水水'))                      # p025 书19
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))                  # p028 书22

# ───────────────────────── 一、汉字五行（p020–p023 书14–17） ─────────────────────────
# 1) 字形（偏旁）分阴阳五行：书 p020 书14 十组例字。笔画＝整理者按规范简体字形计数（书本段未给笔画）。
ZI_GROUPS = [
    ('阳木', '木字旁', '木4 树9 林8 枝8 栅9 桓10 森12 彬11 杉7 权6 柱9 栋9 松8 柏9'),
    ('阴木', '草字头', '草9 萌11 蓝13 蕙15 蔡14 葱12 芳7 芸7 芬7 花7 芹7 芙7 英8 莲10'),
    ('阳火', '火字旁', '火4 炎8 炳9 煤13 炮9 烽11 炜8 炉8 烧10 焱12 炬8 炫9 熔14 煜13'),
    ('阴火', '日字旁', '光6 电5 早6 时7 晓10 晨11 智12 日4 旮6 晃10 晶12 旭6 映9 晖10'),
    ('阳土', '土字旁', '土3 坦8 垸10 塬13 塔12 墨15 坤8 寺6 坊7 坛7 城9 域11 培11 佳8'),
    ('阴土', '山字旁', '山3 岚7 岛7 岩8 崔11 炭9 幽9 峨10 岳8 峰10 崎11 岱8 屿6 峦9'),
    ('阳金', '金字旁', '金8 鑫24 银11 针7 钦9 钠9 铁10 铮11 钢9 铉10 锋12 鉴13 钟9 锌12'),
    ('阴金', '刀字旁', '剑9 刚6 利7 列6 刊5 划6 别7 制8 剧10 刘6 则6 剩12 到8 刮8'),
    ('阳水', '水字旁', '水4 淼12 沁7 涯11 淞11 潍14 江6 河8 湖12 海10 洋9 波8 涛10 洪9'),
    ('阴水', '雨字头', '雨8 雷13 雹13 霖16 雯12 云4 霓16 雪11 霏16 霆14 雾13 霭19 霍16 露21'),
]
# 简体字形里看不到所称偏旁的例字（书照列；整理者注，见知识稿「疑点」）
ZI_NOTE = {'佳': '左为亻，右「圭」含土', '炭': '上为山', '幽': '字中含山形', '寺': '上为土',
           '光': '无日旁', '电': '简体形近日；繁体「電」从雨', '云': '简体无雨；繁体「雲」从雨',
           '早': '上为日', '智': '下为日', '旮': '下为日', '晃': '上为日', '晶': '三日',
           '岚': '上为山', '岛': '下为山', '岩': '上为山', '崔': '上为山', '岳': '下为山', '岱': '下为山',
           '峦': '下为山', '墨': '下为土', '鉴': '下为金', '鑫': '三金', '焱': '三火', '淼': '三水',
           '森': '三木', '林': '双木'}
zi = []
for yy_wx, pang, s in ZI_GROUPS:
    for tok in s.split():
        ch, n = tok[0], int(tok[1:])
        zi.append({'zi': ch, 'wuxing': yy_wx[1], 'yinyang': yy_wx[0], 'basis': f'字形：带{pang}',
                   'bihua': n, 'bihua_basis': '简体规范字形，整理者计（书未给）',
                   'page': 'p020（书14）', **({'note': ZI_NOTE[ch]} if ch in ZI_NOTE else {})})
# 书 p020 正文开头另举三例（带三点水属水，未分阴阳）
for ch, n in (('清', 11), ('河', 8), ('淇', 11)):
    if ch != '河':
        zi.append({'zi': ch, 'wuxing': '水', 'yinyang': None, 'basis': '字形：带三点水', 'bihua': n,
                   'bihua_basis': '简体规范字形，整理者计（书未给）', 'page': 'p020（书14）'})
# 河 已在阳水组，另记一次出处
next(z for z in zi if z['zi'] == '河')['page'] = 'p020（书14，正文开头与阳水组两处）'

# 偏旁→阴阳五行（由十组例字归纳；书原文为「等带×字旁的字」）
PANG_RULE = {'木': '阳木', '艹': '阴木', '火': '阳火', '日': '阴火', '土': '阳土', '山': '阴土',
             '金/钅': '阳金', '刀/刂': '阴金', '水/氵': '阳水', '雨/⻗': '阴水'}

# 2) 基本笔画与部首分五行：p021 书15（「土」组第三项 2026-12-14 放大 10 倍看图，字形同「々」，照形录；所指部件无从核定）
BUSHOU = {'木': '丨 乙 卩 三 弓 东 禾 户 木 门 竹 瓜 舟',
          '火': '丿 乂 忄 心 火 丙 赤 目',
          '土': '一 阝 々 幺 扌 尸 土 辰 丑 田 艮',
          '金': '丶 口 几 刀 戈 匕 刂 玉 石 皿 金 西 贝 兑 辛',
          '水': '亠 冫 氵 辶 月 子 水 耳 鱼 黑 雨 川 癸 亥'}
BUSHOU = {k: v.split() for k, v in BUSHOU.items()}
# 3) 「辨别汉字笔画五行歌诀」六首（p021–p022 书15–16）：整理者转述成笔形→五行条目，不录全文
BIXING = [
    (1, '横画连钩', '（书只言「作上称」，未明五行）'), (1, '一挑一捺', '金'), (1, '撇（长短）', '火'),
    (1, '横直相交', '土'), (1, '直而不斜', '木'),
    (2, '一点悬空', '土'), (2, '三直相连', '水'), (2, '孤直无依', '木（冷木）'), (2, '腹中横短', '金（囊金）'),
    (2, '点旁带撇', '火（炎火）'),
    (3, '三横两短无钩', '木（湿木，木在水中）'), (3, '两点如挑', '金在水'), (3, '八字两笔相须', '火'),
    (3, '空「云」形独作', '金（寒金）'), (3, '己、心之钩', '木（舟）'),
    (4, '无钩之画', '土（稍寒）'), (4, '直而不正', '木（休）'), (4, '围中横满', '水（无源水）'),
    (4, '口小而方', '金'), (4, '四框无缺', '（书言「全五事」，义不明）'),
    (5, '穿心捺撇', '火炼金'), (5, '走之平稳', '水'), (5, '直中一捺', '金伤木'), (5, '提起无尖', '不作金'),
    (5, '数点笔连', '不作火'), (5, '奇偶相间之点', '水'),
    (6, '无直无钩只有横', '水用土化'), (6, '点挑撇捺相聚', '化土'), (6, '四点不连', '火（书印「金化火」，疑「全化火」）'),
    (6, '孤行一笔', '与所在五行同'),
]
# 4) 声韵五行（p022 书16）：以普通话拼音为准
SHENG_MU = {'木': 'g k h', '火': 'd t n l', '金': 'j q x zh ch sh r z c s y', '水': 'b p m f w'}
SHENG_MU = {i: w for w, s in SHENG_MU.items() for i in s.split()}
YUN_TU = 'a o e ai ei ao ou an en un iang ün üan ing ang eng ong ie üe in iao uen ueng'.split()  # 书列＋书举复韵母
YUN_SHUI = {'u', 'ü', 'v'}


def split_pinyin(py):
    """去声调符号；返回 (声母, 韵母, 声调1–4/0)。j q x y 后的 u 视为 ü。"""
    tones = {'āēīōūǖ': 1, 'áéíóúǘ': 2, 'ǎěǐǒǔǚ': 3, 'àèìòùǜ': 4}
    base = 'aeiouü' * 4
    tone, s = 0, ''
    for c in py:
        for marks, t in tones.items():
            if c in marks:
                tone, c = t, 'aeiouü'[marks.index(c)]
        s += c
    for ini in ('zh', 'ch', 'sh', *'bpmfdtnlgkhjqxrzcsyw'):
        if s.startswith(ini):
            fin = s[len(ini):]
            if ini in 'jqxy' and fin.startswith('u'):
                fin = 'ü' + fin[1:]
            return ini, fin, tone
    return '', s, tone


def yun_wx(fin):
    if fin in YUN_SHUI:
        return '水'                     # u、ü 单用属水
    if fin == 'i':
        return None                     # 书未给单韵母 i 的五行
    return '土'                         # 书：i/u/ü 与土韵结合成复韵母，一律论土；其余韵母皆在土音表


def yin_wuxing(py):
    """声韵五行。合成规则为整理者据书中五例归纳（书未成文）：
    同行→该行；声生韵→取韵（居 j金+ü水→水）；韵生声→取声（闰 r金+un土→金）；相克→两行并记（凯 k木+ai土→木+土）。"""
    ini, fin, _ = split_pinyin(py)
    a, b = SHENG_MU.get(ini), yun_wx(fin)
    if a is None or b is None:
        return a or b
    if a == b:
        return a
    if SHENG[a] == b:
        return b
    if SHENG[b] == a:
        return a
    return a + '+' + b


YIN_EXAMPLES = [('普', 'pǔ', '水', 12), ('闰', 'rùn', '金', 7), ('凯', 'kǎi', '木+土', 8),
                ('居', 'jū', '水', 8), ('曲', 'qū', '水', 6)]       # 书拼音 ju、qu 未标调，整理者补阴平
for ch, py, w, n in YIN_EXAMPLES:
    assert yin_wuxing(py) == w, (ch, yin_wuxing(py), w)
    zi.append({'zi': ch, 'pinyin': py, 'wuxing': w, 'yinyang': None, 'basis': '读音：声母＋韵母五行',
               'bihua': n, 'bihua_basis': '简体规范字形，整理者计（书未给）', 'page': 'p022–p023（书16–17）'})

# ───────────────────────── 二、阴阳五行诸表（第一章） ─────────────────────────
YINYANG_WANWU = {'阳': '明 日 天 君 男 夫 父 刚 雄 强 上 动 暖 前 乾'.split(),
                 '阴': '暗 月 地 臣 女 妻 子 柔 雌 弱 下 静 寒 后 坤'.split()}     # p009 书3
SEASON = {'春': '木', '夏': '火', '四季末': '土', '秋': '金', '冬': '水'}
WANG_BOOK = {  # p018 书12 五行四时旺相休囚表：状态→{五行: 季}
    '旺': dict(zip(WX, ['春', '夏', '四季末', '秋', '冬'])),
    '相': dict(zip(WX, ['冬', '春', '夏', '四季末', '秋'])),
    '休': dict(zip(WX, ['夏', '四季末', '秋', '冬', '春'])),
    '囚': dict(zip(WX, ['四季末', '秋', '冬', '春', '夏'])),
    '死': dict(zip(WX, ['秋', '冬', '春', '夏', '四季末'])),
}
INV = {v: k for k, v in SHENG.items()}           # 生我者
KE_INV = {v: k for k, v in KE.items()}           # 克我者
for season, ling in SEASON.items():              # 书 p018：当令者旺，我生者相，生我者休，克我者囚，我克者死
    calc = {'旺': ling, '相': SHENG[ling], '休': INV[ling], '囚': KE_INV[ling], '死': KE[ling]}
    for st, w in calc.items():
        assert WANG_BOOK[st][w] == season, (season, st, w)
DANGLING = {'木': '立春后至立夏前19天止', '火': '立夏后至立秋前19天止', '土': '四立前18天到四立止',
            '金': '立秋后至立冬前19天止', '水': '立冬后至立春前19天止'}            # p017 书11（19/18 照印）
WANWU_WX = {  # p019 书13（照印；五星「振星」照录）
    '天干': '甲乙 丙丁 戊己 庚辛 壬癸', '地支': '寅卯 巳午 辰戌丑未 申酉 子亥', '五方': '东 南 中 西 北',
    '五季': '春 夏 长夏 秋 冬', '五时': '平旦 日中 日西 合夜 夜半', '五色': '青 赤 黄 白 黑',
    '五气': '风 暑 湿 燥 寒', '五化': '生 长 化 收 藏', '五味': '酸 苦 甘 辛 咸', '五音': '角 徵 宫 商 羽',
    '五脏': '肝 心 脾 肺 肾', '五腑': '胆 小肠 胃 大肠 膀胱', '五窍': '目 舌 口 鼻 耳',
    '五体': '筋 脉 肌肉 皮毛 骨髓', '五津': '泪 汗 涎 涕 唾', '五腧': '井 荥 腧 经 合',
    '五元': '元性 元神 元气 元情 元精', '五德': '仁 礼 信 义 智', '五情': '喜 乐 欲 怒 哀',
    '五魔': '财 贵 胜 杀 淫', '五星': '岁星 荧惑 振星 太白 辰星'}
WANWU_WX = {k: dict(zip(WX, v.split())) for k, v in WANWU_WX.items()}
assert all(len(v) == 5 for v in WANWU_WX.values())
for w, gg in WANWU_WX['天干'].items():
    assert all(GAN_WX[g] == w for g in gg)
for w, zz in WANWU_WX['地支'].items():
    assert all(ZHI_WX[z] == w for z in zz)

# 纳音 p023 书17（「佛灯火」照印，通行作「覆灯火」）
NAYIN_NAMES = ('海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城墙土 白腊金 杨柳木 泉中水 屋上土 '
               '霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 佛灯火 天河水 大驿土 钗钏金 '
               '桑松木 大溪水 沙中土 天上火 石榴木 大海水').split()
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]       # p030 书24 六十甲子序（1 甲子 … 60 癸亥）
NAYIN = {JIAZI[i]: NAYIN_NAMES[i // 2] for i in range(60)}
assert len(set(NAYIN_NAMES)) == 30 and len(NAYIN) == 60
assert NAYIN['甲子'] == '海中金' and NAYIN['壬戌'] == '大海水' and NAYIN['甲辰'] == '佛灯火'
# 纳音五行按每名末字（书各名末字即五行）
NAYIN_WX = {k: v[-1] for k, v in NAYIN.items()}
assert set(NAYIN_WX.values()) == set(WX) and all(list(NAYIN_WX.values()).count(w) == 12 for w in WX)

# ───────────────────────── 三、天干地支（第二章） ─────────────────────────
GAN_YY = {g: '阳' if i % 2 == 0 else '阴' for i, g in enumerate(GAN)}
ZHI_YY = {z: '阳' if i % 2 == 0 else '阴' for i, z in enumerate(ZHI)}
GAN_XIANG = dict(zip(GAN, '大树 花草 太阳 灯光 大地 庭院 矿藏 首饰 汪洋 夜露'.split()))  # p026 书20 比喻
GAN_HE = {'甲己': '土', '乙庚': '金', '丙辛': '水', '丁壬': '木', '戊癸': '火'}       # p026 书20
GAN_KE = '甲戊 乙己 丙庚 丁辛 戊壬 己癸 庚甲 辛乙 壬丙 癸丁'.split()                  # p027 书21
for a, b in GAN_KE:
    assert KE[GAN_WX[a]] == GAN_WX[b] and GAN_YY[a] == GAN_YY[b]
for pair, w in GAN_HE.items():
    assert GAN.index(pair[1]) - GAN.index(pair[0]) == 5
STAGES = '长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养'.split()
CHANGSHENG_BOOK = {  # p027 书21，每干自长生至养
    '甲': '亥子丑寅卯辰巳午未申酉戌', '丙': '寅卯辰巳午未申酉戌亥子丑', '戊': '寅卯辰巳午未申酉戌亥子丑',
    '庚': '巳午未申酉戌亥子丑寅卯辰', '壬': '申酉戌亥子丑寅卯辰巳午未',
    '乙': '午巳辰卯寅丑子亥戌酉申未', '丁': '酉申未午巳辰卯寅丑子亥戌', '己': '酉申未午巳辰卯寅丑子亥戌',
    '辛': '子亥戌酉申未午巳辰卯寅丑', '癸': '卯寅丑子亥戌酉申未午巳辰'}
for g, seq in CHANGSHENG_BOOK.items():                       # 阳干顺行、阴干逆行
    step = 1 if GAN_YY[g] == '阳' else -1
    start = ZHI.index(seq[0])
    assert seq == ''.join(ZHI[(start + step * i) % 12] for i in range(12)), g
CHANGSHENG = {g: dict(zip(STAGES, seq)) for g, seq in CHANGSHENG_BOOK.items()}
SHENGXIAO = dict(zip(ZHI, '鼠牛虎兔龙蛇马羊猴鸡狗猪'))
LIUHE = '子丑 寅亥 卯戌 辰酉 巳申 午未'.split()
LIUCHONG_BOOK = '子午 丑未 寅申 辰戌 巳亥'.split()        # 书只印五对，缺卯酉（疑漏）
for a, b in LIUCHONG_BOOK:
    assert (ZHI.index(b) - ZHI.index(a)) % 12 == 6
XING = {'子卯相刑': '子卯', '丑未戌三刑': '丑未戌', '寅巳申三刑': '寅巳申', '辰午酉亥自刑': '辰午酉亥'}
SANHE = {'申子辰': '水', '寅午戌': '火', '亥卯未': '木', '巳酉丑': '金'}
SANHUI = {'寅卯辰': '木', '巳午未': '火', '申酉戌': '金', '亥子丑': '水', '辰戌丑未': '土'}
for k, w in SANHE.items():
    assert ZHI_WX[k[1]] == w                                  # 三合以中神为局
for k, w in list(SANHUI.items())[:4]:
    assert all(ZHI_WX[z] == w or ZHI_WX[z] == '土' for z in k)
SHICHEN = {z: f'{(23 + 2 * i) % 24}–{(1 + 2 * i) % 24}点' for i, z in enumerate(ZHI)}   # p036 书30
GAN_BODY = {  # p037 书31（1）
    '甲': ('头', None, '胆'), '乙': ('肓', '肝', None), '丙': ('额', None, '小肠'), '丁': ('齿', '心', None),
    '戊': ('鼻', None, '胃'), '己': ('面', '脾', None), '庚': ('筋', None, '大肠'), '辛': ('胸', '肺', None),
    '壬': ('胫', None, '膀胱'), '癸': ('足', '肾', None)}
ZHI_BODY = {  # p037 书31（2）照印列位；五脏、六腑两行与五行分栏错位（疑排版错，见知识稿）
    '寅': ('手', None, '胆'), '卯': ('指', '肝', None), '午': ('眼', None, '小肠'), '巳': ('面、咽喉', '心', None),
    '辰': ('肓、胸、命门、腿足', None, '胃'), '戌': ('肓、胸、命门、腿足', '脾', None),
    '丑': ('胞肝、背脊', None, '大肠'), '未': ('胞肝、背脊', '肺', None), '申': ('经络', None, '膀胱'),
    '酉': ('精血', '肾', None), '子': ('耳', None, None), '亥': ('头', None, None)}
assert set(ZHI_BODY) == set(ZHI) and set(GAN_BODY) == set(GAN)


def gz(i):  # 序数 1–60 → 干支
    return JIAZI[(i - 1) % 60]


def year_gz(y):
    """书 p032 书26 公式：(年数−3)÷60 取余；干序＝余数逢10去10（0作10），支序＝余数逢12去12（0作12）。年以立春分界。"""
    r = (y - 3) % 60
    return GAN[(r - 1) % 10] + ZHI[(r - 1) % 12]


def year_by_known(y, known_y, known_gz):
    """书 p032 书26 方法一：差数个位＝干推数，差数÷12 余数＝支推数（负数逆推）。"""
    d = y - known_y
    gd = int(str(abs(d))[-1]) * (1 if d >= 0 else -1)
    zd = abs(d) % 12 * (1 if d >= 0 else -1)
    return GAN[(GAN.index(known_gz[0]) + gd) % 10] + ZHI[(ZHI.index(known_gz[1]) + zd) % 12]


def month_gz(year_for_month, yuefen):
    """书 p033 书27：月干序＝(年个位＋2)×2＋月数，月支序＝月数＋2（寅月为 1 … 丑月为 12；节气定月）。"""
    gs = ((year_for_month % 10 + 2) * 2 + yuefen) % 10 or 10
    zs = (yuefen + 2) % 12 or 12
    return GAN[gs - 1] + ZHI[zs - 1]


def day_gz(d):
    """书 p034 书28：[(Y−1)×5＋(Y−1)÷4 取整＋当年日数] ÷60 取余（余0作60）；书称适用 1901 年起。"""
    y = d.year
    r = ((y - 1) * 5 + (y - 1) // 4 + d.timetuple().tm_yday) % 60 or 60
    return gz(r)


def day_gz_jdn(d):  # 独立核验：儒略日数法（JDN+49）mod 60，0＝甲子
    return JIAZI[(d.toordinal() + 1721425 + 49) % 60]


WUSHU = {'甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬'}


def hour_zhi(h):
    return ZHI[((h + 1) // 2) % 12]


def hour_gz(day_gan, h):
    """书 p035–p036 五鼠遁：日干定子时干，顺推。23 点起为子时（书：子时为一天开始）。"""
    zi = ZHI.index(hour_zhi(h))
    return GAN[(GAN.index(WUSHU[day_gan]) + zi) % 10] + ZHI[zi]


# 书中例题回验
assert year_by_known(1999, 1986, '丙寅') == '己卯' == year_gz(1999)            # 书26
assert year_by_known(1932, 1985, '乙丑') == '壬申' == year_gz(1932)            # 书26
assert year_gz(1986) == '丙寅' and year_gz(1985) == '乙丑' and year_gz(2008) == '戊子'
assert month_gz(1999, 12) == '丁丑'                                            # 书27–28：2000-01-28 立春前
assert month_gz(1999, 1) == '丙寅' and month_gz(2004, 1) == '丙寅'             # 甲己之年丙作首
assert day_gz(dt.date(1991, 3, 8)) == '丁丑'                                   # 书28
assert day_gz(dt.date(1966, 10, 13)) == '乙巳'                                 # 书29
assert hour_gz('庚', 8) == '庚辰'                                              # 书30：庚寅日辰时
BAZI_EXAMPLES = [  # (公历, 时, 年用年, 月数, 书四柱)
    (dt.date(2002, 1, 2), 13, 2001, 11, '辛巳 庚子 庚午 癸未'),                 # 书30–31（13:02）
    (dt.date(2008, 1, 3), 13, 2007, 11, '丁亥 壬子 壬寅 丁未'),                 # 书32（13:19）
]
for d, h, yy, m, book in BAZI_EXAMPLES:
    dg = day_gz(d)
    got = ' '.join([year_gz(yy), month_gz(yy, m), dg, hour_gz(dg[0], h)])
    assert got == book, (d, got, book)
# 日柱公式与儒略日法：1901-01-01 至 2099-12-31 逐日一致
d = dt.date(1901, 1, 1)
while d.year < 2100:
    assert day_gz(d) == day_gz_jdn(d), d
    d += dt.timedelta(days=1)
# 书「1801–1900 加 1」：整理者核验该段实际偏差（写入 JSON 供疑点引用）
d, bad = dt.date(1801, 1, 1), {}
while d.year <= 1900:
    off = (JIAZI.index(day_gz_jdn(d)) - JIAZI.index(day_gz(d))) % 60
    bad[off] = bad.get(off, 0) + 1
    d += dt.timedelta(days=1)
DAY_1801_1900_OFFSETS = bad


def bazi_wuxing_count(sizhu):
    """书 p038 书32 例：八字八个字各按本五行计数（不取藏干）。"""
    cnt = dict.fromkeys(WX, 0)
    for pillar in sizhu.split():
        cnt[GAN_WX[pillar[0]]] += 1
        cnt[ZHI_WX[pillar[1]]] += 1
    return cnt


assert bazi_wuxing_count('丁亥 壬子 壬寅 丁未') == {'木': 1, '火': 2, '土': 1, '金': 0, '水': 4}  # 书32

# ───────────────────────── 四、姓名阴阳（p039–p040 书33–34） ─────────────────────────


def shu_yinyang(n):
    """五格数化简为 1–10（取个位，0 作 10）后：单数阳、双数阴。"""
    k = n % 10 or 10
    return '阳' if k % 2 else '阴'


SHU_YY_BOOK = {i: '阳' if i % 2 else '阴' for i in range(1, 11)}   # p040 书34 表
assert all(shu_yinyang(i) == v for i, v in SHU_YY_BOOK.items())
assert [n for n in range(1, 29) if shu_yinyang(n) == '阳'] == list(range(1, 28, 2))   # 书33 列至 27/28
TONE_YY = {1: '阴', 2: '阳', 3: '阳', 4: '阴'}                     # 书33：阳平、上声为阳；阴平、去声为阴
assert split_pinyin('pǔ')[2] == 3 and TONE_YY[split_pinyin('rùn')[2]] == '阴'

# ───────────────────────── 自检：字库 ─────────────────────────
assert len([z for z in zi if z['yinyang']]) == 140
for z in zi:
    assert len(z['zi']) == 1 and z['wuxing'] and set(z['wuxing'].replace('+', '')) <= set(WX), z
    assert isinstance(z['bihua'], int) and z['bihua'] > 0, z
assert len({z['zi'] for z in zi}) == len(zi), '字重复'
assert set(BUSHOU) == set(WX) and sum(map(len, BUSHOU.values())) == 61
assert len(BIXING) == 30 and {s for s, _, _ in BIXING} == set(range(1, 7))

# ───────────────────────── 写出 ─────────────────────────
os.makedirs(OUT, exist_ok=True)
zi_doc = {
    'source': SRC, 'pages': 'PDF p020–p023（书页 14–17）',
    'stroke_basis': '书本段未给任何字的笔画；字例 bihua 一律为整理者按规范简体字形计数，仅供核对用。'
                    '书的五格笔画口径为繁体（康熙）笔画并有「艹」等特例，见 PDF p043 起，另段整理；不可把本表笔画直接用于五格。',
    'note': '书定字五行两途：字形（偏旁、基本笔画、笔形歌诀）与音韵（普通话声母、韵母），以字形为主、音韵为辅（书17）。'
            '声韵合成规则（同行/相生/相克）为整理者据书中五例归纳，书未成文。',
    'priority': ['字形五行为主', '音韵五行为辅'],
    'pang_rule': PANG_RULE,
    'bushou_bihua': BUSHOU,
    'bushou_note': '土组第三项放大看图字形同「々」，照形录；所指部件（夂？）无从核定（p021 书15；B085、B095 字形歌均无此部首表）',
    'bixing_gejue': [{'shou': s, 'bixing': b, 'wuxing': w} for s, b, w in BIXING],
    'shengmu_wuxing': SHENG_MU,
    'yunmu_tu': YUN_TU, 'yunmu_shui': ['u', 'ü'], 'yunmu_i': '书未给（单韵母 i 未入任何一行）',
    'yin_examples': [{'zi': c, 'pinyin': p, 'wuxing': w} for c, p, w, _ in YIN_EXAMPLES],
    'zi': zi,
}
gz_doc = {
    'source': SRC, 'pages': 'PDF p007–p040（书页 1–34）',
    'stroke_basis': '本表不含笔画（五格数阴阳只按数的奇偶）',
    'note': '书中直接给出的表照录；旺相休囚、十二长生、纳音、年月日时干支公式均另算并 assert 回验。'
            '地支相冲书只印五对（缺卯酉）、纳音「佛灯火」、五星「振星」、当令天数 19/18 均照印。',
    'yinyang_wanwu': YINYANG_WANWU, 'season_ling': SEASON, 'wang_xiang_xiu_qiu_si': WANG_BOOK,
    'dangling_shijian': DANGLING, 'wanwu_wuxing': WANWU_WX,
    'gan': {g: {'wuxing': GAN_WX[g], 'yinyang': GAN_YY[g], 'xiang': GAN_XIANG[g], 'xu': i + 1} for i, g in enumerate(GAN)},
    'zhi': {z: {'wuxing': ZHI_WX[z], 'yinyang': ZHI_YY[z], 'shengxiao': SHENGXIAO[z], 'xu': i + 1,
                'shichen': SHICHEN[z]} for i, z in enumerate(ZHI)},
    'gan_he': GAN_HE, 'gan_ke': GAN_KE, 'changsheng': CHANGSHENG,
    'zhi_liuhe': LIUHE, 'zhi_chong_book': LIUCHONG_BOOK, 'zhi_xing': XING, 'zhi_sanhe': SANHE, 'zhi_sanhui': SANHUI,
    'jiazi': JIAZI, 'nayin': NAYIN, 'nayin_wuxing': NAYIN_WX,
    'gan_body': {g: dict(zip(('shenti', 'zang', 'fu'), v)) for g, v in GAN_BODY.items()},
    'zhi_body_as_printed': {z: dict(zip(('shenti', 'zang', 'fu'), v)) for z, v in ZHI_BODY.items()},
    'formulas': {
        'year': '(年−3) mod 60 → r；干＝r mod 10（0→癸），支＝r mod 12（0→亥）；立春前用上年',
        'month': '干序＝((年个位＋2)×2＋月数) mod 10；支序＝(月数＋2) mod 12；寅月＝1…丑月＝12，按十二节交节',
        'day': '[(Y−1)×5＋⌊(Y−1)/4⌋＋当年日数] mod 60；书称 1901 年起适用，1801–1900 加 1',
        'hour': '五鼠遁：甲己→甲子，乙庚→丙子，丙辛→戊子，丁壬→庚子，戊癸→壬子；23 点起子时',
        'day_1801_1900_offset_check': {str(k): v for k, v in sorted(DAY_1801_1900_OFFSETS.items())},
    },
    'bazi_examples': [{'date': d.isoformat(), 'hour': h, 'sizhu': b, 'wuxing_count': bazi_wuxing_count(b)}
                      for d, h, _, _, b in BAZI_EXAMPLES],
    'wuge_shu_yinyang': SHU_YY_BOOK, 'tone_yinyang': TONE_YY,
}
for name, doc in (('B092-zi-wuxing.json', zi_doc), ('B092-p001-p040-ganzhi.json', gz_doc)):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
print('字例', len(zi), '条；1801–1900 日柱偏差分布', DAY_1801_1900_OFFSETS, '；全部断言通过')
