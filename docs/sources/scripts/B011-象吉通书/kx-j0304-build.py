# -*- coding: utf-8 -*-
"""B011《象吉通书》康熙本 卷三（运气）PDF 112–131、卷四（金精）PDF 132–149 数表：生成 json/txt 并自检。

用法：python3 -X utf8 -P -E kx-j0304-build.py <仓库根>
只写 docs/sources/data/B011-kx-j0304-*.json／.txt。
数据为逐格看图录入（AI 录入整理；创始人 2026-12-06 授权默认审定）。
「印」字段＝刻本原样（与录入值不同时才有）；录入值为校正后读法，校正依据见盘点 kx-j0304.md 第四节。
自检：格数；干支／五行／方位合法；按推法复算逐格比对；与已收《素问》运气（B051-yunqi-60.json）互核。
"""
import json, os, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(ROOT, 'docs/sources/data')
SCRIPT = 'docs/sources/scripts/B011-象吉通书/kx-j0304-build.py'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
PDF = 'SSID-13600106_新增象吉備要通書_卷1-7_二思堂藏版_康熙六十年刻本.pdf（sha256 前 8 位 5eb1bf47）'

GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
WX = '木火土金水'
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
GAN_WX = dict(zip(GAN, '木木火火土土金金水水'))
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))
HUA = dict(zip(GAN, '土金水木火土金水木火'))  # 十干化运
YIN = {'木': '角', '火': '徵', '土': '宫', '金': '商', '水': '羽'}
QI_WX = {'厥阴': '木', '少阴': '火', '少阳': '火', '太阴': '土', '阳明': '金', '太阳': '水'}
QI_FULL = {'厥阴': '厥阴风木', '少阴': '少阴君火', '少阳': '少阳相火', '太阴': '太阴湿土', '阳明': '阳明燥金', '太阳': '太阳寒水'}
SEQ = ['厥阴', '少阴', '太阴', '少阳', '阳明', '太阳']  # 客气次序（一阴二阴三阴、一阳二阳三阳）
ZHU = ['厥阴', '少阴', '少阳', '太阴', '阳明', '太阳']  # 主气六步
SITIAN = {'子': '少阴', '午': '少阴', '丑': '太阴', '未': '太阴', '寅': '少阳', '申': '少阳',
          '卯': '阳明', '酉': '阳明', '辰': '太阳', '戌': '太阳', '巳': '厥阴', '亥': '厥阴'}
NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
SHAN_WX = {}
for s in '亥壬子癸': SHAN_WX[s] = '水'
for s in '艮坤辰戌丑未': SHAN_WX[s] = '土'
for s in '申酉庚辛乾': SHAN_WX[s] = '金'
for s in '寅甲卯乙巽': SHAN_WX[s] = '木'
for s in '巳丙午丁': SHAN_WX[s] = '火'
TIAN = {'木': '苍天', '火': '赤天', '土': '黅天', '金': '素天', '水': '玄天'}

ERR = []
LOG = []


def chk(cond, msg):
    if not cond:
        ERR.append(msg)


def nayin(gz):
    return NAYIN[JIAZI.index(gz) // 2]


def sitian(z):
    return SITIAN[z]


def keqi(z, step):  # step 1..6，司天居三之气
    s = SEQ.index(sitian(z))
    return SEQ[(s + step - 3) % 6]


def zaiquan(z):
    return keqi(z, 6)


def is_yang(g):
    return GAN.index(g) % 2 == 0


def write(name, title, source, data, txt_lines, note=''):
    obj = {'_source': f'{PDF}；{source}', '_review': REVIEW, '_script': SCRIPT, 'title': title}
    if note:
        obj['note'] = note
    obj['data'] = data
    p = os.path.join(OUT, f'B011-kx-j0304-{name}')
    with open(p + '.json', 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(p + '.txt', 'w', encoding='utf-8') as f:
        f.write(f'# {title}\n# 出处：{source}\n# {REVIEW}；生成脚本 {SCRIPT}\n')
        if note:
            f.write(f'# 说明：{note}\n')
        f.write('\n'.join(txt_lines) + '\n')


def cells_of(x):
    """数非空叶子格。"""
    if isinstance(x, dict):
        return sum(cells_of(v) for k, v in x.items() if k not in ('印', 'note'))
    if isinstance(x, list):
        return sum(cells_of(v) for v in x)
    return 0 if x in ('', None) else 1


COUNTS = {}

# ───────────────────────── 卷三 ─────────────────────────
# 1. 十干运气表（PDF 115 下栏）
SG = [
    # 数, 干, 纪, 运, 气行, 邪干, 音孤虚, 印
    ('六', '甲', '敦阜', '岁土太过', '湿气盛行', '水', '羽音为孤', {'气行': '阴气盛行'}),
    ('二', '乙', '从革', '岁金不及', '炎火盛行', '金', '商音为虚', {}),
    ('六', '丙', '流衍', '岁水太过', '寒气流行', '火', '徵音为孤', {'纪': '漫衍'}),
    ('四', '丁', '委和', '岁木不及', '燥金盛行', '木', '角音为虚', {}),
    ('四', '戊', '赫曦', '岁火太过', '炎暑盛行', '金', '商音为孤', {'纪': '赤羲'}),
    ('四', '己', '卑监', '岁土不及', '风气盛行', '土', '宫音为虚', {'邪干': '上'}),
    ('二', '庚', '坚成', '岁金太过', '燥金盛行', '木', '角音为孤', {}),
    ('四', '辛', '涸流', '岁水不及', '湿土盛行', '水', '羽音为虚', {}),
    ('六', '壬', '发生', '岁木太过', '风气盛行', '土', '宫音为孤', {'邪干': '水', '音': '羽音为孤'}),
    ('四', '癸', '伏明', '岁火不及', '寒气盛行', '火', '徵音为虚', {}),
]
# 2. 平气十八年与太过不及之纪（PDF 115–116）
PINGQI = [
    ('升明', '火', ['戊辰', '戊戌'], '火本太过，上逢天刑克之，减而得其平'),
    ('升明', '火', ['癸巳', '癸亥'], '火本不及，上逢顺化天气生之，助而得其平'),
    ('备化', '土', ['己丑', '己未'], '上逢太乙天符助之'),
    ('审平', '金', ['庚子', '庚午'], '上逢君火，天刑克之'),
    ('审平', '金', ['庚寅', '庚申'], '上逢相火，天刑克之'),
    ('审平', '金', ['乙丑', '乙未'], '上逢顺化生之'),
    ('审平', '金', ['乙卯'], '天符助之'),
    ('审平', '金', ['乙酉'], '太乙天符助之'),
    ('静顺', '水', ['辛酉', '辛卯'], '上逢顺化生之'),
    ('敷和', '木', ['丁巳', '丁亥'], '岁木不及，上逢天符助之'),
]
GUOBUJI = [
    ('发生', '壬', ['壬子', '壬寅', '壬辰', '壬午', '壬申', '壬戌'], '土', '岁星明见', '六壬之年'),
    ('赫曦', '戊', ['戊子', '戊午', '戊寅', '戊申'], '金', '荧惑星明见', ''),
    ('敦阜', '甲', ['甲子', '甲寅', '甲辰', '甲午', '甲申', '甲戌'], '水', '镇星明见', '六甲之年'),
    ('坚成', '庚', ['庚辰', '庚戌'], '木', '太白星明见', ''),
    ('流衍', '丙', ['丙子', '丙午', '丙寅', '丙申'], '火', '辰星明见', '印「切行」'),
    ('委和', '丁', ['丁未', '丁丑', '丁卯', '丁酉'], '木', '太白星光芒', '反受邪'),
    ('伏明', '癸', ['癸丑', '癸未', '癸卯', '癸酉'], '火', '辰星光芒', '反受邪'),
    ('卑监', '己', ['己卯', '己酉', '己巳', '己亥'], '土', '岁星光芒', '反受邪'),
    ('从革', '乙', ['乙巳', '乙亥'], '金', '荧惑星光芒', '反受邪'),
    ('涸流', '辛', ['辛丑', '辛未', '辛巳', '辛亥'], '水', '镇星光见', '反受邪；镇印「错」'),
]
JI_NAME = {('木', 1): '发生', ('火', 1): '赫曦', ('土', 1): '敦阜', ('金', 1): '坚成', ('水', 1): '流衍',
           ('木', 0): '委和', ('火', 0): '伏明', ('土', 0): '卑监', ('金', 0): '从革', ('水', 0): '涸流'}
PING_NAME = {'木': '敷和', '火': '升明', '土': '备化', '金': '审平', '水': '静顺'}
QI_XING_TG = {'土': '湿气', '金': '燥金', '水': '寒气', '火': '炎暑', '木': '风气'}
QI_XING_BJ = {'金': '炎火', '木': '燥金', '土': '风气', '水': '湿土', '火': '寒气'}
CN_NUM = {'二': 2, '四': 4, '六': 6}

# 天符、岁会等（PDF 124–125、128–129）
TIANFU = ['丙辰', '丙戌', '丁巳', '丁亥', '戊子', '戊午', '戊寅', '戊申', '乙卯', '乙酉', '己丑', '己未']
SUIHUI12 = ['丙子', '辛亥', '丁卯', '壬寅', '戊午', '癸巳', '乙酉', '庚申', '甲辰', '甲戌', '己丑', '己未']
CISUIHUI = ['壬寅', '庚申', '辛亥', '癸巳']
TONGTIANFU = ['壬寅', '壬申', '庚子', '庚午', '甲辰', '甲戌']
TONGSUIHUI = ['辛丑', '辛未', '癸卯', '癸酉', '癸巳', '癸亥']
TAIYI = ['戊午', '乙酉', '己丑', '己未']
ZHENGWEI = {'水': '子', '木': '卯', '火': '午', '金': '酉'}  # 正旺；土为辰戌丑未

# 主客气（PDF 117–118）：行＝年支，六步客气；「印」为刻本字形（阴、阳多刻近「明」）
ZK_ROWS = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']
ZK_PRINT = [
    ['太阳', '厥阴', '少阴', '太明', '少明', '阳明'],
    ['厥明', '少明', '太明', '少阳', '明明', '太明'],
    ['少明', '太明', '少明', '明明', '太明', '厥明'],
    ['太明', '少明', '明明', '太明', '厥明', '小明'],
    ['少明', '明明', '太明', '厥明', '小明', '太明'],
    ['明明', '太明', '厥明', '小明', '太明', '少明'],
]  # 外层＝步（初→终），内层＝年（子午→巳亥）
ZK_READ = [
    ['太阳', '厥阴', '少阴', '太阴', '少阳', '阳明'],
    ['厥阴', '少阴', '太阴', '少阳', '阳明', '太阳'],
    ['少阴', '太阴', '少阳', '阳明', '太阳', '厥阴'],
    ['太阴', '少阳', '阳明', '太阳', '厥阴', '少阴'],
    ['少阳', '阳明', '太阳', '厥阴', '少阴', '太阴'],
    ['阳明', '太阳', '厥阴', '少阴', '太阴', '少阳'],
]

# 交六气时日（PDF 118–119）：每格（始支, 始位, 终支, 终位, 印文要点）；始位「初」或「正之中」，终位「正之中」或「正四刻」
JL_ROWS = ['申子辰', '巳酉丑', '寅午戌', '亥卯未']
JL = {
    '申子辰': [('寅', '初', '子', '正之中', '初之炁始于寅初初刻，终于子正之中，八十七刻半'),
            ('子', '正之中', '戌', '正四刻', '二之炁始于丑（推作子）〔正之中〕八十七刻〔六分〕，终于戌正四刻'),
            ('亥', '初', '酉', '正之中', '三之炁始于亥初初刻，终于酉正之中'),
            ('酉', '正之中', '未', '正四刻', '四之炁始于酉〔正之中〕六十二刻〔六分〕，终于未正四刻'),
            ('申', '初', '午', '正之中', '五之炁始于申初初刻，终于午正之中'),
            ('午', '正之中', '辰', '正四刻', '六之炁始于午（印似「生」）正三十七刻〔六分〕，终于辰正四刻')],
    '巳酉丑': [('巳', '初', '卯', '正之中', '初之炁始于卯（推作巳）……正初刻（？），终于□十二刻半正之中'),
            ('卯', '正之中', '丑', '正四刻', '二之炁始于卯〔正之中〕一十二刻六分，终于丑〔正〕四刻'),
            ('寅', '初', '子', '正之中', '三之炁始于寅初一刻，终于子正八十〔七〕刻〔半〕'),
            ('子', '正之中', '戌', '正四刻', '四之炁始于子（印似「十」）〔正之中〕八十七刻六分，终于戌正四刻'),
            ('亥', '初', '酉', '正之中', '五之炁始于亥初刻，终于酉正〔之〕中'),
            ('酉', '正之中', '未', '正四刻', '六之炁始于酉〔正之中〕六十二刻〔六分〕，终于未正四刻')],
    '寅午戌': [('申', '初', '午', '正之中', '初之炁始于申初一刻，终于午正之中'),
            ('午', '正之中', '辰', '正四刻', '二之炁始于午〔正之中〕三十七刻〔六分〕，终于辰正□刻'),
            ('巳', '初', '卯', '正之中', '三之炁始于巳初一刻，终于未（推作卯）正一十二刻半'),
            ('卯', '正之中', '丑', '正四刻', '四之炁始于卯〔正之中〕一十二刻六分，终于丑正四刻'),
            ('寅', '初', '子', '正之中', '五之炁始于寅初一刻，终于子〔正之中〕八十七刻半'),
            ('子', '正之中', '戌', '正四刻', '六之炁始于子〔正之中〕八十七刻〔六分〕，终于戌正四刻')],
    '亥卯未': [('亥', '初', '酉', '正之中', '初之炁始于亥初一刻，终于酉正之中'),
            ('酉', '正之中', '未', '正四刻', '二之炁始于酉〔正之中〕六十二刻〔六分〕，终于未初刻（推作正四刻）'),
            ('申', '初', '午', '正之中', '三之炁始于申初一刻，终于午正之中'),
            ('午', '正之中', '辰', '正四刻', '四之炁始于子（推作午）〔正之中〕三十七刻〔六分〕，终于辰正四刻'),
            ('巳', '初', '卯', '正之中', '五之炁始于巳初一刻，终于卯正一十二刻〔半〕'),
            ('卯', '正之中', '丑', '正四刻', '六之炁始于卯（印似「爾」）〔正之中〕一十二刻六分，终于丑正四刻')],
}
# 《素问·六微旨大论》各步始终刻数（甲子岁起，四年一周）
SUWEN_KE = {'申子辰': (1, 87.5), '巳酉丑': (26, 12.5), '寅午戌': (51, 37.5), '亥卯未': (76, 62.5)}

# 六气玄机（PDF 119–121）：年 -> (司天, 在泉, 大字, 皇极, 小注, [(主, 客, 受邪)×6], 印)
XJ = {
    '子午': ('少阴君火', '阳明燥金', '火胜金衰', '水', '壬子 壬午',
           [('厥阴风木', '太阳寒水', '土'), ('少阴君火', '厥阴风木', '金'), ('少阳相火', '少阴君火', '金'),
            ('太阴湿土', '太阴湿土', '水'), ('阳明燥金', '少阳相火', '金'), ('太阳寒水', '阳明燥金', '火')], {}),
    '卯酉': ('阳明燥金', '少阴君火', '金胜火衰', '木', '乙卯 乙酉',
           [('厥阴风木', '太阴湿土', '土'), ('少阴君火', '少阳相火', '金'), ('少阳相火', '阳明燥金', '金'),
            ('太阴湿土', '太阳寒水', '水'), ('阳明燥金', '厥阴风木', '木'), ('太阳寒水', '少阴君火', '火')],
           {'初受邪': '金', '五受邪': '水'}),
    '辰戌': ('太阳寒水', '太阴湿土', '土胜金衰', '土', '甲辰 甲戌',
           [('厥阴风木', '少阳相火', '金'), ('少阴君火', '阳明燥金', '金'), ('少阳相火', '太阳寒水', '火'),
            ('太阴湿土', '厥阴风木', '土'), ('阳明燥金', '少阴君火', '金'), ('太阳寒水', '太阴湿土', '水')], {}),
    '丑未': ('太阴湿土', '太阳寒水', '土胜水衰', '木', '己丑 己未',
           [('厥阴风木', '厥阴风木', '土'), ('少阴君火', '少阴君火', '金'), ('少阳相火', '太阴湿土', '水'),
            ('太阴湿土', '少阳相火', '水'), ('阳明燥金', '阳明燥金', '木'), ('太阳寒水', '太阳寒水', '火')], {}),
    '寅申': ('少阳相火', '厥阴风木', '火胜金衰', '水', '戊申 戊寅',
           [('厥阴风木', '少阴君火', '金'), ('少阴君火', '太阴湿土', '水'), ('少阳相火', '少阳相火', '金'),
            ('太阴湿土', '阳明燥金', '木'), ('阳明燥金', '太阳寒水', '火'), ('太阳寒水', '厥阴风木', '土')],
           {'在泉': '太阳寒水', '司天': '少阳相火月天'}),
    '巳亥': ('厥阴风木', '少阳相火', '火胜金衰', '水', '辛巳 辛亥',
           [('厥阴风木', '阳明燥金', '木'), ('少阴君火', '太阳寒水', '火'), ('少阳相火', '厥阴风木', '金'),
            ('太阴湿土', '少阴君火', '水'), ('阳明燥金', '太阴湿土', '木'), ('太阳寒水', '少阳相火', '火')],
           {'六受邪': '水'}),
}
XJ_TIME = ['大寒至春分', '春分至小满', '小满至大暑', '大暑至秋分', '秋分至小雪', '小雪至大寒']

# 纳音受邪忌日（PDF 122 下栏）
NY_DAYS = {
    '金': '甲子 乙丑 壬申 癸酉 庚辰 辛巳 甲午 乙未 壬寅 癸卯 庚戌 辛亥',
    '木': '壬子 癸丑 庚申 辛酉 戊辰 己巳 壬午 癸未 庚寅 辛卯 戊戌 己亥',
    '水': '丙子 丁丑 甲申 乙酉 壬辰 癸巳 丙午 丁未 甲寅 乙卯 壬戌 癸亥',
    '火': '丙寅 丁卯 甲戌 乙亥 戊子 己丑 丙申 丁酉 甲辰 乙巳 戊午 己未',
    '土': '庚子 辛丑 戊寅 己卯 丙戌 丁亥 庚午 辛未 戊申 己酉 丙辰 丁巳',
}
NY_WANG = {'木': '寅卯', '火': '巳午', '金': '申酉', '水': '亥子', '土': '辰戌丑未'}

# 二十四山炁运（PDF 123 下栏；六气诀 PDF 125–126；六气应 PDF 126）
ES = [
    ('大寒至惊蛰', '厥阴风木', '生', '丑艮寅甲', '丑', '艮', '寅', '甲', '苍天', {'节': '京直'}),
    ('春分至立夏', '少阴君火', '舒', '卯乙辰巽', '卯', '乙', '辰', '巽', '丹天', {'天': '叮天', '在': '乎'}),
    ('小满至小暑', '少阳相火', '长', '巳丙午丁', '巳', '丙', '午', '丁', '赤天', {}),
    ('大暑至白露', '太阴湿土', '化', '未坤申庚', '未', '坤', '申', '庚', '黅天', {}),
    ('秋分至立冬', '阳明燥金', '收', '酉辛戌乾', '酉', '辛', '戌', '乾', '素天', {'名': '政／敢'}),
    ('小雪至小寒', '太阳寒水', '藏', '亥壬子癸', '亥', '壬', '子', '癸', '玄天', {}),
]

# 山家孤虚平（PDF 127–128）
GX = [
    # 五行, 山, 音, 主气, 天, 节段, 炁名, 墓, 孤, 虚, 平气年, 造葬大吉, 次吉, 印
    ('水', '亥壬坎癸', '羽', '太阳寒水', '玄天', '小雪至小寒', '藏', '辰', '甲', '辛', ['丙子', '辛亥'], '申子辰亥', '戊午未',
     {'平气年': '甲子 辛亥', '造葬大吉': '甲子辰亥'}),
    ('土', '艮坤辰戌丑未', '宫', '太阴湿土', '黅天', '大暑至白露', '化', '辰', '壬', '己', ['甲辰', '甲戌', '己丑', '己未'], '申子辰亥', '戊午未',
     {'平气年': '壬辰 壬戌 己丑 己未', '造葬大吉': '甲子辰亥'}),
    ('金', '申兑庚辛乾', '商', '阳明燥金', '素天', '秋分至立冬', '收', '丑', '戊', '乙', ['庚申', '乙酉'], '巳酉丑申', '未卯辰',
     {'音': '南', '墓': '五', '平气年': '丙戌中 乙酉', '炁名': '敛'}),
    ('木', '震巽寅甲乙', '角', '厥阴风木', '苍天', '大寒至惊蛰', '生', '未', '庚', '丁', ['壬寅', '丁卯'], '亥卯未寅', '丑戌',
     {'山': '辰巽寅甲乙', '墓': '水山墓未', '平气年': '巳寅 丁卯'}),
    ('火', '离丙巳丁', '徵', '君相二火', '丹天', '春分至小暑', '舒、长', '戌', '丙', '癸', ['戊午', '癸巳'], '寅午戌巳', '辰丑',
     {'孤': '（折缝半隐）', '平气年': '〔戊〕午 癸巳'}),
]
CHANGSHENG_START = {'木': '亥', '火': '寅', '土': '寅', '金': '巳', '水': '申'}

# 运气年月专看相克（PDF 129）
XK = [('丙辛', '辰戌', '寒水', '子午寅申', '君相火', '戊癸', '化火'),
      ('乙庚', '卯酉', '燥金', '巳亥', '风木', '丁壬', '化木'),
      ('丁壬', '巳亥', '风木', '丑未', '湿土', '甲己', '化土'),
      ('甲己', '丑未', '湿土', '辰戌', '寒水', '丙辛', '化水'),
      ('戊癸', '子午寅申', '君相火', '卯酉', '燥金', '乙庚', '燥金')]
QI_NAME_WX = {'寒水': '水', '燥金': '金', '风木': '木', '湿土': '土', '君相火': '火'}

# 化合论（PDF 115–116）
HH = [('东', '壬子', '丁巳', '丁壬', '木', '甲辰'), ('南', '戊子', '癸巳', '戊癸', '火', '丙辰'),
      ('西', '庚子', '乙巳', '乙庚', '金', '庚辰'), ('中', '甲子', '己巳', '甲己', '土', '戊辰'),
      ('北', '丙子', '辛巳', '丙辛', '水', '壬辰')]

# ───────────────────────── 卷四 ─────────────────────────
# 金精额定爻（PDF 132）
EDING = {'乾坤艮巽': (6, '天穴清'), '子午卯酉': (5, '天穴浊'), '寅申巳亥': (4, '人穴清'),
         '辰戌丑未': (3, '人穴浊'), '甲庚壬丙': (2, '地穴清'), '乙辛丁癸': (1, '地穴浊')}
GUA_SHAN = {'坎': '壬子癸', '艮': '丑艮寅', '震': '卯甲乙', '巽': '辰巽巳', '离': '午丙丁', '坤': '未坤申', '兑': '庚酉辛', '乾': '戌乾亥'}
GUA_START = {'乾': '亥', '震': '亥', '坎': '丑', '艮': '卯', '坤': '戌', '巽': '辰', '离': '午', '兑': '寅'}
NAJIA = {  # 初爻→六爻
    '乾': ['甲子', '甲寅', '甲辰', '壬午', '壬申', '壬戌'], '坤': ['乙未', '乙巳', '乙卯', '癸丑', '癸亥', '癸酉'],
    '震': ['庚子', '庚寅', '庚辰', '庚午', '庚申', '庚戌'], '巽': ['辛丑', '辛亥', '辛酉', '辛未', '辛巳', '辛卯'],
    '坎': ['戊寅', '戊辰', '戊午', '戊申', '戊戌', '戊子'], '离': ['己卯', '己丑', '己亥', '己酉', '己未', '己巳'],
    '艮': ['丙辰', '丙午', '丙申', '丙戌', '丙子', '丙寅'], '兑': ['丁巳', '丁卯', '丁丑', '丁亥', '丁酉', '丁未']}
YANG_GUA = '乾坎艮震'
LING_YANG = {'木': '甲', '火': '丁', '土': '戊', '金': '庚', '水': '癸'}
LING_YIN = {'木': '乙', '火': '丙', '土': '己', '金': '辛', '水': '壬'}
QI_SHORT = {'木': '苍', '火': '赤', '土': '黅', '金': '素', '水': '玄'}
# 金精定局（PDF 133–135）：卦 -> 六爻→初爻 的 (太岁, 得炁, 炁, 令)；印见 DJ_PRINT
DJ = {
    '坎': ('子午 巳亥 辰戌 卯酉 寅申 丑未', '戊子水 戊戌土 戊申金 戊午火 戊辰土 戊寅木', '玄 黅 素 赤 黅 苍', '癸 戊 庚 丁 戊 甲'),
    '艮': ('寅申 丑未 子午 巳亥 辰戌 卯酉', '丙寅木 丙子水 丙戌土 丙申金 丙午火 丙辰土', '苍 玄 黅 素 赤 黅', '甲 癸 戊 庚 丁 戊'),
    '震': ('辰戌 卯酉 寅申 丑未 子午 巳亥', '庚戌土 庚申金 庚午火 庚辰土 庚寅木 庚子水', '黅 素 赤 黅 苍 玄', '戊 庚 丁 戊 甲 癸'),
    '巽': ('卯酉 寅申 丑未 子午 巳亥 辰戌', '辛卯木 辛巳火 辛未土 辛酉金 辛亥水 辛丑土', '苍 赤 黅 素 玄 黅', '乙 丙 己 辛 壬 己'),
    '离': ('巳亥 辰戌 卯酉 寅申 丑未 子午', '己巳火 己未土 己酉金 己亥水 己丑土 己卯木', '赤 黅 素 玄 黅 苍', '丙 己 辛 壬 己 乙'),
    '坤': ('卯酉 寅申 丑未 子午 巳亥 辰戌', '癸酉金 癸亥水 癸丑土 乙卯木 乙巳火 乙未土', '素 玄 黅 苍 赤 黅', '辛 壬 己 乙 丙 己'),
    '兑': ('丑未 子午 巳亥 辰戌 卯酉 寅申', '丁未土 丁酉金 丁亥水 丁丑土 丁卯木 丁巳火', '黅 素 玄 黅 苍 赤', '己 辛 壬 己 乙 丙'),
    '乾': ('辰戌 卯酉 寅申 丑未 子午 巳亥', '壬戌土 壬申金 壬午火 甲辰土 甲寅木 甲子水', '黅 素 赤 黅 苍 玄', '戊 庚 丁 戊 甲 癸'),
}
DJ_PRINT = {('坎', '五爻', '得炁'): '戊戌上', ('艮', '六爻', '得炁'): '丙（印似「酉」）寅木', ('艮', '三爻', '得炁'): '丙甲金',
            ('艮', '二爻', '得炁'): '丙作火', ('艮', '初爻', '得炁'): '（空格）', ('巽', '四爻', '炁'): '镇（似）天炁',
            ('巽', '四爻', '令'): '巳土司令', ('离', '六爻', '得炁'): '巳巳火',
            ('坤', '六爻', '得炁'): '癸酉全', ('坤', '四爻', '得炁'): '癸丑上', ('坤', '三爻', '得炁'): '乙卯水'}  # 二次对图补记坤三格
YAO = ['六爻', '五爻', '四爻', '三爻', '二爻', '初爻']
NUM_NAME = {1: '一甲', 2: '二辛', 3: '三丙', 4: '四乙', 5: '五庚', 6: '六丁'}
PAIRS = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']
# 造葬流年（PDF 135–136）：年 -> 一甲…六丁 的山组；月华到穴定局（PDF 136–137）同组，行序 一甲 六丁 五庚 四乙 三丙 二辛
GRP = {'A': '寅甲辰丁未酉', 'B': '癸巳丙申戌', 'C': '壬艮辛亥', 'D': '卯巽坤庚', 'E': '午乾', 'F': '子丑乙'}
ZZ = {'子午': 'AFEDCB', '丑未': 'BAFEDC', '寅申': 'CBAFED', '卯酉': 'DCBAFE', '辰戌': 'EDCBAF', '巳亥': 'FEDCBA'}
YH_ORDER = [1, 6, 5, 4, 3, 2]
YH = {'子午': 'ABCDEF', '丑未': 'BCDEFA', '寅申': 'CDEFAB', '卯酉': 'DEFABC', '辰戌': 'EFABCD', '巳亥': 'FABCDE'}
# 按日定局（PDF 137）
RI_COLS = ['初一至初五', '初六至初十', '十一至十五', '十六至二十', '廿一至廿五', '廿六至三十']
RI = ['五庚 六丁 一甲 二辛 三丙 四乙', '六丁 一甲 二辛 三丙 四乙 五庚', '一甲 二辛 三丙 四乙 五庚 六丁',
      '二辛 三丙 四乙 五庚 六丁 一甲', '三丙 四乙 五庚 六丁 一甲 二辛', '四乙 五庚 六丁 一甲 二辛 三丙']
RI_PRINT = {(5, 3): '二甲'}
# 五天炁治定局十二支（PDF 137–138），子→亥
CS = {
    '甲': '败 冠 官 旺 衰 病 死 库 绝 胎 养 生', '乙': '病 衰 旺 官 冠 败 生 养 胎 绝 库 死',
    '丙': '胎 养 生 败 冠 官 旺 衰 病 死 墓 绝', '丁': '绝 库 死 病 衰 旺 官 冠 败 生 养 胎',
    '戊': '胎 养 生 败 冠 官 旺 衰 病 死 墓 绝', '己': '绝 库 死 病 衰 旺 官 冠 败 生 养 胎',
    '庚': '死 库 绝 胎 养 生 败 冠 官 旺 衰 病', '辛': '生 养 胎 绝 库 死 病 衰 旺 官 冠 败',
    '壬': '旺 衰 病 死 库 绝 胎 养 生 败 冠 官', '癸': '官 冠 败 生 养 胎 绝 库 死 病 衰 旺'}
CS_PRINT = {('乙', '丑'): '死', ('丙', '子'): '治', ('丙', '巳'): '宫'}
CS_YEARS_BOX = ['八十一年', '六十四年', '三十四年', '四十年', '四十九年', '二十九年', '二十六年', '三十六年']  # 框内字横刻；二次对图（450 dpi）改三格
STAGES = ['生', '败', '冠', '官', '旺', '衰', '病', '死', '墓', '绝', '胎', '养']
CS_START = {'甲': '亥', '丙': '寅', '戊': '寅', '庚': '巳', '壬': '申', '乙': '午', '丁': '酉', '己': '酉', '辛': '子', '癸': '卯'}
# 五气到山图（PDF 140–142）
DS = {  # 天 -> (生冠官旺墓 五支, 胎养 二支, 绝败衰病死 五支)
    '木': ('亥卯未寅丑', '酉戌', '申子辰巳午'), '火': ('寅午戌巳辰', '子丑', '亥卯未申酉'),
    '土': ('寅午辰巳戌', '午未', '巳酉丑寅卯'), '金': ('巳酉丑申未', '卯辰', '寅午戌亥子'),
    '水': ('申子辰亥戌', '午未', '巳酉丑寅卯')}
DS_PRINT = {('木', '生旺'): '亥卯未寅辰（末字似「辰」，或作「巽」）', ('金', '天'): '余天'}
# 五炁正垣、会垣、五气尊论（PDF 142、143、146–148）
ZY = {
    '木': {'142': ('丁壬甲乙', '亥卯未', '角亢氐房心尾箕', '甲卯乙辰', 34), '143': ('丁壬甲乙', '天市垣', 34),
          '146': ('甲乙', '天市垣', '艮寅甲卯乙辰', '亥卯未丑戌', 34), '147': ('甲乙丁壬', '', '艮寅甲卯乙辰', '亥卯未丑戌', 24)},
    '火': {'142': ('戊癸丙丁', '寅午戌', '井鬼柳星张翼轸', '巽巳丙午丁未', 49), '143': ('戊癸丙丁', '太微垣', 49),
          '147': ('丙丁', '太微垣', '巽巳丙午丁未', '寅午戌', 49), '148': ('丙丁戊癸', '太微垣', '巽巳丙午丁未', '寅午戌', 49)},
    '土': {'142': ('甲戊己', '申子辰', '', '乾坤艮巽', 100), '143': ('甲戊己', '勾陈金阙', 100),
          '146': ('戊己', '勾陈金阙垣', '乾坤艮巽', '申子辰', 100)},
    '金': {'142': ('乙庚辛', '巳酉丑', '奎娄胃昴毕觜参', '坤申庚酉辛戌', 26), '143': ('乙庚辛', '天苑垣', 26),
          '147': ('庚辛', '天苑垣', '坤申庚酉辛戌', '巳酉丑', 26), '148': ('乙庚丙辛', '', '坤申庚兑辛', '巳酉丑申辰', 26)},
    '水': {'142': ('丙辛壬癸', '申子辰', '斗牛女虚危室壁', '乾亥壬子癸丑', 81), '143': ('壬癸丙辛', '紫微垣', 82),
          '147': ('壬癸', '紫微垣', '亥壬子癸丑乾', '申子辰', 81), '148': ('壬癸丙辛', '紫微垣', '亥壬子癸丑乾', '申子辰亥未', 81)},
}
ZY_PRINT = {('土', '142'): '荫丁白年', ('木', '147'): '全旺二十四年（字似）', ('水', '143'): '八十二年'}
XIU7 = {'木': '角亢氐房心尾箕', '火': '井鬼柳星张翼轸', '金': '奎娄胃昴毕觜参', '水': '斗牛女虚危室壁'}
SANHE = {'木': '亥卯未', '火': '寅午戌', '金': '巳酉丑', '水': '申子辰'}
# 诸局（PDF 144–145）：骈俪、护旺、朝元、泄气
PIANLI = [('甲己', '土'), ('乙庚', '金'), ('丙辛', '水'), ('丁壬', '木'), ('戊癸', '火')]
HUWANG = {'木': '甲乙', '金': '庚辛', '火': '丙丁', '水': '壬癸', '土': '戊己'}
CHAOYUAN = {'木': ('丙辛', '壬癸', '水'), '火': ('丁壬', '甲乙', '木'), '土': ('戊癸', '丙丁', '火'),
            '金': ('甲己', '戊己', '土'), '水': ('乙庚', '庚辛', '金')}
XIEQI = {'木': ('丙丁', '巳午', '火', '寅午戌'), '火': ('戊己', '辰戌丑未', '土', '申子辰'), '土': ('庚辛', '申酉', '金', '巳酉丑'),
         '金': ('壬癸', '亥子', '水', '申子辰'), '水': ('甲乙', '寅卯', '木', '亥卯未')}
# 五运六气配金精（PDF 146–149）
PJ = [
    ('冬至 小寒 大寒 立春', '厥阴风木', {'本': '寅甲卯乙巽', '生': '巳丙午丁', '财': '庚兑辛申乾', '克': '辰戌丑未艮坤', '泄': '亥壬子癸'}),
    ('雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种', '少阴君火、少阳相火', {'本': '巳丙午丁', '生': '辰戌丑未艮坤', '财': '亥壬子癸', '克': '庚兑辛申乾', '泄': '寅甲卯乙巽'}),
    ('夏至 小暑 大暑 立秋', '太阴湿土', {'本': '辰戌丑未艮坤', '生': '庚兑辛申乾', '财': '寅甲卯乙', '克': '亥壬子癸', '泄': '巳丙午丁'}),
    ('处暑 白露 秋分 寒露', '阳明燥金', {'本': '庚兑辛申乾', '生': '亥壬子癸', '财': '巳丙午丁', '克': '寅甲卯乙巽', '泄': '辰戌丑未艮坤'}),
    ('霜降 立冬 小雪 大雪', '太阳寒水', {'本': '亥壬子癸', '生': '寅甲卯乙巽', '财': '辰戌丑未艮坤', '克': '巳丙午丁', '泄': '庚兑辛申乾'}),
]
PJ_JUDGE = {'本': '极吉', '生': '亦吉', '财': '次吉', '克': '极凶', '泄': '次凶'}
# 金精起例（PDF 138–140）：山, 年, [(柱, 干支, 气, 年数)], 合计印, 司令, 到穴
LIJU = [
    ('乾', '丁丑', '戊', [('年', '丁丑', '养', 64), ('月', '癸丑', '养', 64), ('日', '甲寅', '生', 64), ('时', '丙寅', '生', 64)], 256, '四乙', 'PDF 138–139 杨筠松大中十一年丁丑修乾山巽向'),
    ('亥', '乙亥', '癸', [('年', '乙亥', '旺', 36), ('月', '辛巳', '胎', 40), ('日', '丁卯', '生', 34), ('时', '癸卯', '生', 34)], 145, '四乙', 'PDF 139 大中九年乙亥修亥山巳向'),
    ('艮', '庚寅', '甲', [('年', '庚寅', '官', 64), ('月', '庚辰', '衰', 41), ('日', '丙申', '绝', 23), ('时', '癸巳', '病', 41)], 111, '一甲', 'PDF 139–140 庚寅年艮山凶局（月日时减炁合计印一百一十一）'),
    ('酉', '己巳', '壬', [('年', '己巳', '绝', 41), ('月', '癸酉', '败', 25), ('日', '乙卯', '死', 34), ('时', '丁丑', '衰', 64)], 165, '六丁', 'PDF 140 己巳年兑山震向（第八局）'),
]


def jinjing(shan, year_zhi):
    g = next(k for k, v in GUA_SHAN.items() if shan in v)
    p = next(v[0] for k, v in EDING.items() if shan in k)
    s = ZHI.index(GUA_START[g])
    t = ((ZHI.index(year_zhi) - s) % 6) + 1
    return ((t - p) % 6) + 1


def cs_stage(g, z):
    s = ZHI.index(CS_START[g])
    i = ZHI.index(z)
    return STAGES[(i - s) % 12] if is_yang(g) else STAGES[(s - i) % 12]


def norm_stage(x):
    return {'库': '墓'}.get(x, x)


def main():
    os.makedirs(OUT, exist_ok=True)
    pq_years = [y for _, _, ys, _ in PINGQI for y in ys]

    # 1 shigan-yunqi
    data, txt = [], ['数\t干\t纪\t运\t气行\t其邪干\t音']
    for n, g, ji, yun, qx, xie, yin, pr in SG:
        e = HUA[g]; yang = is_yang(g)
        chk(yun == f"岁{e}{'太过' if yang else '不及'}", f'shigan {g} 运')
        chk(ji == JI_NAME[(e, int(yang))], f'shigan {g} 纪')
        chk(xie == (KE[e] if yang else e), f'shigan {g} 邪干')
        chk(yin == YIN[xie] + ('音为孤' if yang else '音为虚'), f'shigan {g} 音')
        chk(qx.startswith((QI_XING_TG if yang else QI_XING_BJ)[e]), f'shigan {g} 气行')
        chk(CN_NUM[n] == 6 - sum(1 for y in pq_years if y[0] == g), f'shigan {g} 年数（6－平气年）')
        row = {'数': n, '干': g, '纪': ji, '运': yun, '气行': qx, '其邪干': xie, '音': yin}
        if pr: row['印'] = pr
        data.append(row); txt.append('\t'.join([n, g, ji, yun, qx, xie, yin]) + (f'\t印{pr}' if pr else ''))
    COUNTS['shigan-yunqi'] = (len(data) * 7, sum(len(r.get('印', {})) for r in data))
    write('shigan-yunqi', '十干运气表（其邪所干、孤虚）', '卷三 PDF 115（＝卷三 2b）下栏', data, txt,
          '数＝该干六年中真太过／不及之年数（六减平气年）。邪干：太过干所克之行，不及干本行。')

    # 2 pingqi
    pdata = {'平气': [{'纪': a, '运': b, '年': ys, '理由': r} for a, b, ys, r in PINGQI],
             '太过不及': [{'纪': a, '干': g, '年': ys, '受邪': x, '星': s, '注': n} for a, g, ys, x, s, n in GUOBUJI]}
    for a, b, ys, r in PINGQI:
        chk(a == PING_NAME[b], f'pingqi {a}')
        for y in ys:
            chk(HUA[y[0]] == b, f'pingqi {y} 运')
            st = QI_WX[sitian(y[1])]
            if is_yang(y[0]):
                chk(KE[st] == b, f'pingqi {y} 太过须司天克运')
            else:
                chk(SHENG[st] == b or st == b, f'pingqi {y} 不及须司天生运或同运')
    chk(len(pq_years) == 18 and len(set(pq_years)) == 18, 'pingqi 十八年')
    gbj_years = [y for row in GUOBUJI for y in row[2]]
    for a, g, ys, x, s, n in GUOBUJI:
        e = HUA[g]; yang = is_yang(g)
        chk(a == JI_NAME[(e, int(yang))], f'guobuji {a}')
        chk(x == (KE[e] if yang else e), f'guobuji {a} 受邪')
        chk(all(y[0] == g for y in ys), f'guobuji {a} 干')
    missing = [y for y in JIAZI if y not in pq_years and y not in gbj_years]
    LOG.append(f'pingqi：平气 {len(pq_years)} 年＋太过不及 {len(gbj_years)} 年＝{len(pq_years) + len(gbj_years)}，六十年中未列：{" ".join(missing)}（天符，见存疑 Q6）')
    # 与《素问》B051 互核：五常政大论「同正」之年
    b051 = os.path.join(ROOT, 'docs/sources/data/B051-yunqi-60.json')
    if os.path.exists(b051):
        bj = json.load(open(b051, encoding='utf-8'))
        t2s = str.maketrans('陰陽濕風過宮', '阴阳湿风过宫')
        bpq = [y['ganzhi'] for y in bj['years'] if y['pingqi_tongzheng']]
        both = [y for y in pq_years if y in bpq]
        LOG.append(f'pingqi 与 B051《素问》同正年互核：本书 18 年，B051 {len(bpq)} 年，共有 {len(both)} 年（{" ".join(both)}）；'
                   f'本书独有 {" ".join(y for y in pq_years if y not in bpq)}；两书取法不同（本书取司天克／生运与天符，B051 取五常政大论同正），两说并存')
        # 主客气互核
        zk_ok = 0
        for y in bj['years']:
            z = y['ganzhi'][1]
            r = next(i for i, p in enumerate(ZK_ROWS) if z in p)
            for k, step in enumerate(y['kezhu']):
                if step['keqi'].translate(t2s)[:2] == ZK_READ[k][r]:
                    zk_ok += 1
                else:
                    ERR.append(f'zhuke 与 B051 不合 {y["ganzhi"]} 第{k + 1}步')
        LOG.append(f'zhuke-sitian 与 B051 六十年客气逐步互核：{zk_ok}/360 合')
        dy = sum(1 for y in bj['years'] if y['dayun']['wuxing'] == HUA[y['ganzhi'][0]]
                 and (y['dayun']['taiguo_buji'].translate(t2s) == ('太过' if is_yang(y['ganzhi'][0]) else '不及')))
        LOG.append(f'shigan-yunqi 十干化运、太过不及与 B051 六十年大运互核：{dy}/60 合')
    else:
        ERR.append('缺 B051-yunqi-60.json，未能互核')
    write('pingqi', '平气十八年与太过不及之纪', '卷三 PDF 115–116（＝卷三 2b–3a）下栏', pdata,
          ['【平气】'] + [f'{a}（{b}）\t{" ".join(ys)}\t{r}' for a, b, ys, r in PINGQI] +
          ['【太过不及之纪】'] + [f'{a}\t{g}\t{" ".join(ys)}\t{x}受邪\t{s}\t{n}' for a, g, ys, x, s, n in GUOBUJI],
          '平气按天刑（司天克太过之运）、顺化（司天生不及之运）、天符、太乙天符得平。')
    COUNTS['pingqi'] = (cells_of(pdata), 1)

    # 3 huahe
    hd = []
    for fang, a, b, he, e, long_ in HH:
        chk(JIAZI.index(b) - JIAZI.index(a) == 5, f'huahe {fang} 子至巳六数')
        chk(set(he) == {a[0], b[0]} and HUA[a[0]] == e, f'huahe {fang} 合化')
        # 五虎遁：合干之年正月建寅，遁至辰
        g0 = GAN.index(he[0]) % 5
        yin_gan = GAN[(g0 * 2 + 2) % 10]
        chen = GAN[(GAN.index(yin_gan) + 2) % 10] + '辰'
        chk(chen == long_ and GAN_WX[long_[0]] == e, f'huahe {fang} 统龙')
        hd.append({'方': fang, '自': a, '至': b, '合': he, '化': e, '统龙': long_})
    write('huahe', '十干化合（遇六则合，遁辰统龙）', '卷三 PDF 115–116（＝卷三 2b–3a）上栏；卷四 PDF 132 论天符临御同', hd,
          [f'{d["方"]}\t{d["自"]}至{d["至"]}六数\t{d["合"]}合化{d["化"]}\t统龙{d["统龙"]}' for d in hd])
    COUNTS['huahe'] = (cells_of(hd), 0)

    # 4 zhuke-sitian
    zd, ztxt, zch = [], ['年\t司天\t初\t二\t三\t四\t五\t终\t在泉'], 0
    for r, yz in enumerate(ZK_ROWS):
        steps = []
        for k in range(6):
            calc = keqi(yz[0], k + 1)
            chk(ZK_READ[k][r] == calc, f'zhuke {yz} 第{k + 1}步')
            cell = {'主气': ZHU[k], '客气': ZK_READ[k][r]}
            if ZK_PRINT[k][r] != ZK_READ[k][r]:
                cell['印'] = ZK_PRINT[k][r]; zch += 1
            steps.append(cell)
        chk(sitian(yz[0]) == ZK_READ[2][r] and zaiquan(yz[0]) == ZK_READ[5][r], f'zhuke {yz} 司天在泉')
        zd.append({'年': yz, '司天': QI_FULL[sitian(yz[0])], '六步': steps})
        ztxt.append('\t'.join([yz, sitian(yz[0])] + [s['客气'] + (f'（印{s["印"]}）' if '印' in s else '') for s in steps] + [zaiquan(yz[0])]))
    write('zhuke-sitian', '六十年主客气（主气司天）', '卷三 PDF 117 左下＋118 右上（＝卷三 3b–4a）下栏', zd, ztxt,
          '主气六步：厥阴、少阴、少阳、太阴、阳明、太阳。客气：司天居三之气，在泉居终之气。刻本「阴」「阳」多刻作近「明」形，录作正字，原形记在「印」。物候语见知识库。')
    COUNTS['zhuke-sitian'] = (36, zch)

    # 5 jiao-liuqi
    def point(e, end):
        idx = int(round(e * 12 / 100, 6) // 1)
        r = e - idx * 100 / 12
        if abs(r) < 1e-6:
            return (ZHI[(2 + idx - 1) % 12], '正四刻') if end else (ZHI[(2 + idx) % 12], '初')
        chk(abs(r - 50 / 12) < 1e-6, f'jiao point {e}')
        return (ZHI[(2 + idx) % 12], '正之中')
    jd, jt, jok = {}, ['年\t步\t印文（〔〕补，（）注）\t复算始\t复算终\t始刻\t终刻'], 0
    for row in JL_ROWS:
        s0, _ = SUWEN_KE[row]
        cells = []
        for k in range(6):
            start = (s0 - 1 + k * 87.5) % 100       # 自寅初起已过之刻
            end = (start + 87.5) % 100 or 100
            sk = round(start + 1 if abs(start - round(start)) < 1e-6 else start + 0.1, 1)
            calc = point(start, False) + point(end, True)
            rec = JL[row][k]
            ok = tuple(rec[:4]) == calc
            jok += ok
            chk(ok, f'jiao {row} 第{k + 1}步 录{rec[:4]} 算{calc}')
            cells.append({'步': k + 1, '始': rec[0] + rec[1], '终': rec[2] + rec[3], '印文': rec[4], '始刻': sk, '终刻': end})
            jt.append(f'{row}\t{k + 1}\t{rec[4]}\t{calc[0]}{calc[1]}\t{calc[2]}{calc[3]}\t{sk}\t{end}')
        jd[row] = cells
    LOG.append(f'jiao-liuqi：24 格按《素问·六微旨大论》刻数（初气始于水下一刻＝寅初，每步八十七刻半）复算，校正后 {jok}/24 合')
    write('jiao-liuqi', '交六气时日', '卷三 PDF 118 下栏＋119 下栏右（＝卷三 4a–4b）', jd, jt,
          '各格刻本文字跨格连写，按位置分格；始刻、终刻为一日百刻、寅初为第一刻的复算值。印文与推法不合处见存疑。')
    COUNTS['jiao-liuqi'] = (24 * 2, 6)

    # 6 liuqi-xuanji
    def shouxie(zhu, ke):
        a, b = QI_WX[zhu[:2]], QI_WX[ke[:2]]
        if a == b: sheng = a
        elif SHENG[b] == a: sheng = a      # 客生主
        elif SHENG[a] == b: sheng = b      # 主生客
        elif KE[b] == a: sheng = b         # 客克主
        else: sheng = a                    # 主克客
        return KE[sheng]
    xd, xt, xch, xrule = {}, ['年\t步\t时段\t主气\t客气\t受邪\t121 例复算'], 0, 0
    for yz, (st, zq, big, hj, zhu_, steps, pr) in XJ.items():
        chk(st == QI_FULL[sitian(yz[0])] and zq == QI_FULL[zaiquan(yz[0])], f'xuanji {yz} 司天在泉')
        out = []
        for k, (zh, ke, sx) in enumerate(steps):
            chk(zh == QI_FULL[ZHU[k]], f'xuanji {yz} 第{k + 1}步主气')
            chk(ke == QI_FULL[keqi(yz[0], k + 1)], f'xuanji {yz} 第{k + 1}步客气')
            calc = shouxie(zh, ke)
            key = ['初', '二', '三', '四', '五', '六'][k] + '受邪'
            if key in pr:
                xch += 1
            if sx == calc:
                xrule += 1
            else:
                ERR.append(f'xuanji {yz} 第{k + 1}步受邪 录{sx} 按 121 例算{calc}')
            out.append({'步': k + 1, '时段': XJ_TIME[k], '主气': zh, '客气': ke, '受邪': sx})
            xt.append(f'{yz}\t{k + 1}\t{XJ_TIME[k]}\t{zh}\t{ke}\t{sx}{"（印" + pr[key] + "）" if key in pr else ""}\t{calc}')
        xd[yz] = {'司天': st, '在泉': zq, '大字': big, '皇极属': hj, '小注': zhu_, '六步': out, **({'印': pr} if pr else {})}
    LOG.append(f'liuqi-xuanji：主气、客气 72 格与推法逐格合；受邪 36 格按 PDF 121「以胜者为盛，比之所胜者即受邪」复算 {xrule}/36 合（刻本 3 格不合，已据 121 改，见存疑）')
    write('liuqi-xuanji', '六气玄机（各年六步主客与受邪）', '卷三 PDF 119 下栏左＋120 下栏＋121 下栏（＝卷三 4b–5b）', xd, xt,
          '受邪：主客同气则该气为盛；客生主则主盛；主生客则客盛；相克则克者盛；盛者所克之行受邪（PDF 121）。')
    COUNTS['liuqi-xuanji'] = (6 * 5 + 36 * 4, xch + 1)

    # 7 nayin-shouxie
    nd, nt = {}, []
    for e, ds in NY_DAYS.items():
        L = ds.split()
        chk(len(L) == 12 and len(set(L)) == 12, f'nayin {e} 12 日')
        for d in L:
            chk(d in JIAZI and nayin(d) == e, f'nayin {d} 非{e}')
        nd[e] = {'忌日': L, '其候（旺月不受邪）': NY_WANG[e]}
        nt.append(f'{e}气受邪忌纳音{e}日\t{" ".join(L)}\t其候在{NY_WANG[e]}月')
    chk(sum(len(v['忌日']) for v in nd.values()) == 60, 'nayin 合计 60')
    write('nayin-shouxie', '各气受邪忌用纳音日', '卷三 PDF 122（＝卷三 6a）下栏', nd, nt)
    COUNTS['nayin-shouxie'] = (60 + 5, 0)

    # 8 ershisi-shan
    ed, et, allshan = [], [], ''
    for jie, qi, ming, shan, zai, shi, zhong, zhong2, tian, pr in ES:
        allshan += shan
        chk(set(shan) == {zai, shi, zhong, zhong2}, f'ershisi {qi} 六气诀与临山')
        row = {'节段': jie, '主气': qi, '名': ming + '气', '临山': list(shan), '六气诀': f'{zai}，始{shi}中{zhong}终{zhong2}', '天': tian}
        if pr: row['印'] = pr
        ed.append(row); et.append(f'{jie}\t{qi}\t{ming}气\t临{shan}\t在{zai} 始{shi}中{zhong}终{zhong2}\t{tian}')
    chk(sorted(allshan) == sorted(SHAN24), 'ershisi 二十四山各一次')
    write('ershisi-shan', '二十四山炁运（六气临山）', '卷三 PDF 123 下栏、125–126 下栏（六气诀、六气应）', ed, et,
          '本卷 126「六气应」以君火为丹天、相火为赤天；卷四 140–142 五运以赤天为火、丹天亦为火，见存疑。')
    COUNTS['ershisi-shan'] = (cells_of([{k: v for k, v in r.items() if k != '印'} for r in ed]), 0)

    # 9 tianfu-suihui
    for y in TIANFU: chk(HUA[y[0]] == QI_WX[sitian(y[1])], f'天符 {y}')
    for y in SUIHUI12:
        e = HUA[y[0]]; chk(ZHI_WX[y[1]] == e, f'岁会 {y}')
    suihui8 = [y for y in SUIHUI12 if y not in CISUIHUI]
    for y in suihui8:
        e = HUA[y[0]]; chk(y[1] == ZHENGWEI.get(e, y[1]) and (e != '土' or y[1] in '辰戌丑未'), f'岁会正位 {y}')
    for y in TONGTIANFU: chk(is_yang(y[0]) and HUA[y[0]] == QI_WX[zaiquan(y[1])], f'同天符 {y}')
    for y in TONGSUIHUI: chk(not is_yang(y[0]) and HUA[y[0]] == QI_WX[zaiquan(y[1])], f'同岁会 {y}')
    chk(sorted(TAIYI) == sorted(set(TIANFU) & set(suihui8)), '太乙天符＝天符∩岁会')
    # 全六十年穷举复核
    calc_tf = [y for y in JIAZI if HUA[y[0]] == QI_WX[sitian(y[1])]]
    calc_tt = [y for y in JIAZI if is_yang(y[0]) and HUA[y[0]] == QI_WX[zaiquan(y[1])]]
    calc_ts = [y for y in JIAZI if not is_yang(y[0]) and HUA[y[0]] == QI_WX[zaiquan(y[1])]]
    chk(sorted(calc_tf) == sorted(TIANFU) and sorted(calc_tt) == sorted(TONGTIANFU) and sorted(calc_ts) == sorted(TONGSUIHUI), '六十年穷举')
    total = len(TAIYI) + len(TIANFU) + len(suihui8) + len(CISUIHUI) + len(TONGTIANFU) + len(TONGSUIHUI)
    union = set(TAIYI) | set(TIANFU) | set(suihui8) | set(CISUIHUI) | set(TONGTIANFU) | set(TONGSUIHUI)
    union_no_ci = set(TAIYI) | set(TIANFU) | set(suihui8) | set(TONGTIANFU) | set(TONGSUIHUI)
    LOG.append(f'tianfu-suihui：分计 {total} 年（书「共四十年」）；并集 {len(union)} 年（书「合而言之只有二十九年」）；不计次岁会 {len(union_no_ci)} 年')
    td = {'天符': TIANFU, '岁会（连次岁会十二年）': SUIHUI12, '次岁会': CISUIHUI, '岁会（正）': suihui8,
          '同天符': TONGTIANFU, '同岁会': TONGSUIHUI, '太乙天符': TAIYI,
          '复算': {'分计': total, '并集': len(union), '并集年': [y for y in JIAZI if y in union]}}
    write('tianfu-suihui', '天符、岁会、次岁会、同天符、同岁会、太乙天符', '卷三 PDF 124–125（＝卷三 7a–7b）下栏，128–129 下栏', td,
          [f'{k}\t{" ".join(v)}' for k, v in td.items() if k != '复算'] + [f'复算\t分计 {total}；并集 {len(union)}：{" ".join(td["复算"]["并集年"])}'])
    COUNTS['tianfu-suihui'] = (len(TIANFU) + len(SUIHUI12) + len(TONGTIANFU) + len(TONGSUIHUI) + len(TAIYI), 0)

    # 10 shan-guxu
    gd, gt, gch = [], [], 0
    for e, shan, yin, qi, tian, jie, ming, mu, gu, xu, ping, da, ci, pr in GX:
        chk(all(SHAN_WX.get({'坎': '子', '兑': '酉', '震': '卯', '离': '午'}.get(s, s)) == e for s in shan), f'guxu {e} 山')
        chk(yin == YIN[e], f'guxu {e} 音')
        chk(QI_WX.get(qi[:2], '火') == e, f'guxu {e} 气')
        chk(cs_stage({'木': '甲', '火': '丙', '土': '壬', '金': '庚', '水': '壬'}[e], mu) == '墓', f'guxu {e} 墓（水土同墓）')
        chk(is_yang(gu) and KE[HUA[gu]] == e, f'guxu {e} 孤')
        chk(not is_yang(xu) and HUA[xu] == e, f'guxu {e} 虚')
        chk(sorted(ping) == sorted(y for y in SUIHUI12 if HUA[y[0]] == e), f'guxu {e} 平气年＝岁会')
        e2 = '水' if e == '土' else e
        chk(set(da) == set(SANHE[e2]) | {ZHI[(ZHI.index(CHANGSHENG_START[e2]) + 3) % 12]}, f'guxu {e} 大吉＝三合加临官')
        gch += len(pr)
        row = {'五行': e, '山': shan, '音': yin, '主气': qi, '天': tian, '节段': ming + '炁 ' + jie, '墓': mu, '孤年': gu, '虚年': xu,
               '平炁吉年': ping, '造葬大吉': da, '造葬次吉': ci}
        if pr: row['印'] = pr
        gd.append(row)
        gt.append(f'{e}\t{shan}\t{yin}\t{qi}\t{tian}\t{ming}炁{jie}\t墓{mu}\t{gu}孤\t{xu}虚\t平{" ".join(ping)}\t大吉{da}\t次吉{ci}' + (f'\t印{pr}' if pr else ''))
    write('shan-guxu', '山家正五行孤虚平炁与造葬年月', '卷三 PDF 127–128（＝卷三 8b–9a）下栏', gd, gt,
          '孤＝太过之运所克（115 表），虚＝本行不及之年；平炁吉年即岁会（124）。水土同墓辰。土山造葬与水山同用申子辰亥。')
    COUNTS['shan-guxu'] = (cells_of([{k: v for k, v in r.items() if k != '印'} for r in gd]), gch)

    # 11 yunqi-xiangke
    xd2 = []
    for g, z, q, zs, qs, gs, hs in XK:
        a = QI_NAME_WX[q]
        chk(HUA[g[0]] == HUA[g[1]] == a, f'xiangke {g} 化')
        chk(all(QI_WX[sitian(c)] == a for c in z), f'xiangke {z} 司天')
        b = QI_NAME_WX[qs]
        chk(KE[a] == b and HUA[gs[0]] == b and all(QI_WX[sitian(c)] == b for c in zs), f'xiangke {g} 所克')
        xd2.append({'年月干': g, '年月支': z, '气': q, '不可下': {'支': zs, '气': qs, '干': gs, '化': hs}, '末格': '山及穴'})
    write('yunqi-xiangke', '运气年月专看相克', '卷三 PDF 129（＝卷三 9b）下栏', xd2,
          [f'{d["年月干"]}、{d["年月支"]}{d["气"]}年月\t不可下 {d["不可下"]["支"]}{d["不可下"]["气"]}、{d["不可下"]["干"]}{d["不可下"]["化"]}山及穴' for d in xd2])
    COUNTS['yunqi-xiangke'] = (cells_of(xd2), 0)

    # 12 jinjing-eding
    ee = {}
    for k, (p, xue) in EDING.items():
        for s in k: ee[s] = {'爻': p, '穴': xue}
    chk(sorted(ee) == sorted(SHAN24), 'eding 二十四山')
    write('jinjing-eding', '二十四山金精额定爻与穴', '卷四 PDF 132（＝卷四 1a）下栏', ee,
          [f'{s}\t{ee[s]["爻"]}爻\t{ee[s]["穴"]}' for s in SHAN24])
    COUNTS['jinjing-eding'] = (48, 0)

    # 13 jinjing-dingju
    dd, dt = {}, ['卦\t山\t爻\t太岁\t得炁\t穴\t炁\t令']
    xue = ['天穴清', '天穴浊', '人穴清', '人穴浊', '地穴清', '地穴浊']
    for g, (ts, dq, qi, ling) in DJ.items():
        ts, dq, qi, ling = ts.split(), dq.split(), qi.split(), ling.split()
        rows = []
        for i in range(6):
            k = 6 - i  # 爻序
            zb = ZHI[(ZHI.index(GUA_START[g]) + k - 1) % 12]
            chk(zb in ts[i] and ts[i] in PAIRS, f'dingju {g}{YAO[i]} 太岁')
            chk(dq[i][:2] == NAJIA[g][k - 1], f'dingju {g}{YAO[i]} 纳甲')
            e = ZHI_WX[dq[i][1]]
            chk(dq[i][2] == e and QI_SHORT[e] == qi[i], f'dingju {g}{YAO[i]} 炁')
            chk(ling[i] == (LING_YANG if g in YANG_GUA else LING_YIN)[e], f'dingju {g}{YAO[i]} 令')
            cell = {'爻': YAO[i], '太岁': ts[i] + '年', '得炁': dq[i], '穴': xue[i], '炁': qi[i] + '天炁', '令': ling[i] + e + '司令'}
            for key in ('得炁', '炁', '令'):
                if (g, YAO[i], key) in DJ_PRINT: cell.setdefault('印', {})[key] = DJ_PRINT[(g, YAO[i], key)]
            rows.append(cell)
            dt.append('\t'.join([g, GUA_SHAN[g], YAO[i], cell['太岁'], dq[i], xue[i], cell['炁'], cell['令']]) + (f'\t印{cell["印"]}' if '印' in cell else ''))
        dd[g] = {'山': GUA_SHAN[g], '六爻': rows}
    write('jinjing-dingju', '金精定局（八卦二十四山六爻太岁、得炁、穴、炁、司令）', '卷四 PDF 133–135（＝卷四 1b–2b）下栏', dd, dt,
          '得炁＝该卦纳甲爻干支，炁按地支五行；阳卦（乾坎艮震）令取甲丁戊庚癸，阴卦（坤离巽兑）令取乙丙己辛壬。'
          '刻本「玄天炁」七处刻作「立天炁」（艮五、震初、巽二、离三、坤五、兑四、乾初），「己」十四处刻作「巳」（巽令二、离得炁六、离令二、坤令二、兑令二），录作正字，不逐格记。')
    COUNTS['jinjing-dingju'] = (8 * 6 * 6, len(DJ_PRINT))

    # 14 zaozang-liunian / yuehua
    def grp_of(pair, n):
        return ''.join(s for s in SHAN24 if jinjing(s, pair[0]) == n)
    zd2, zt2 = {}, ['年\t' + '\t'.join(NUM_NAME[n] for n in range(1, 7))]
    for pair, seq in ZZ.items():
        row = {}
        for n in range(1, 7):
            got = GRP[seq[n - 1]]
            chk(sorted(got) == sorted(grp_of(pair, n)), f'zaozang {pair} {NUM_NAME[n]}')
            row[NUM_NAME[n]] = got
        zd2[pair + '年'] = row
        zt2.append(pair + '年\t' + '\t'.join(row[NUM_NAME[n]] for n in range(1, 7)))
    write('zaozang-liunian', '造葬流年金精到穴（一甲至六丁所值山）', '卷四 PDF 135 下栏左＋136 下栏右（＝卷四 2b–3a）', zd2, zt2,
          '一甲二辛三丙为暗凶（后天散），四乙五庚六丁为明吉（先天盈）。逐格按金精起法（太岁支爻起一甲）复算。')
    COUNTS['zaozang-liunian'] = (36, 0)
    yd, yt = {}, ['年\t' + '\t'.join(NUM_NAME[n] for n in YH_ORDER)]
    for pair, seq in YH.items():
        row = {}
        for j, n in enumerate(YH_ORDER):
            got = GRP[seq[j]]
            chk(sorted(got) == sorted(grp_of(pair, n)), f'yuehua {pair} {NUM_NAME[n]}')
            chk(got == GRP[ZZ[pair][n - 1]], f'yuehua 与造葬流年 {pair} {NUM_NAME[n]}')
            row[NUM_NAME[n]] = got
        yd[pair + '年'] = row
        yt.append(pair + '年\t' + '\t'.join(row[NUM_NAME[n]] for n in YH_ORDER))
    write('yuehua', '月华金精到穴定局（按年）', '卷四 PDF 136 下栏左＋137 下栏右（＝卷四 3a–3b）', yd, yt,
          '行序照刻本：一甲、六丁、五庚、四乙、三丙、二辛。内容与造葬流年表全同。')
    COUNTS['yuehua'] = (36, 0)

    # 15 yuehua-ri
    rd, rt, rch = {}, [], 0
    for r, col in enumerate(RI_COLS):
        L = RI[r].split()
        for j in range(6):
            n = ((4 + j + r) % 6) + 1
            chk(L[j] == NUM_NAME[n], f'ri {col} 第{j + 1}格')
        cells = [{'值': x, '明暗': '○明' if x[0] in '四五六' else '●暗'} for x in L]
        for (rr, jj), v in RI_PRINT.items():
            if rr == r: cells[jj]['印'] = v; rch += 1
        rd[col] = cells
        rt.append(col + '\t' + ' '.join(('○' if x[0] in '四五六' else '●') + x for x in L))
    write('yuehua-ri', '月华金精按日定局（六旬日段）', '卷四 PDF 137（＝卷四 3b）下栏', rd, rt,
          '每段较前段顺移一位；○明（四乙五庚六丁）●暗（一甲二辛三丙）。刻本未标六格所指，按次第录。')
    COUNTS['yuehua-ri'] = (36, rch)

    # 16 changsheng
    cd, ct = {}, ['司令\t' + '\t'.join(ZHI)]
    for g, s in CS.items():
        L = s.split()
        chk(len(L) == 12, f'cs {g}')
        row = {}
        for i, z in enumerate(ZHI):
            chk(norm_stage(L[i]) == cs_stage(g, z), f'cs {g}{z} 录{L[i]} 算{cs_stage(g, z)}')
            row[z] = L[i]
            if (g, z) in CS_PRINT: row.setdefault('印', {})[z] = CS_PRINT[(g, z)]
        cd[g + GAN_WX[g] + '司令'] = row
        ct.append(g + GAN_WX[g] + '\t' + '\t'.join(L) + (f'\t印{row["印"]}' if '印' in row else ''))
    cd['年数框（自上而下，刻本未注所配）'] = CS_YEARS_BOX
    write('changsheng', '五天炁治定局（十干司令十二支长生）', '卷四 PDF 137 下栏左＋138 下栏右（＝卷四 3b–4a）', cd, ct + ['年数框\t' + ' '.join(CS_YEARS_BOX)],
          '败＝沐浴，冠＝冠带，官＝临官，库／墓同。戊随丙、己随丁。注：「惟墓库败半吉，得年数减半论之，年月日时同」。')
    COUNTS['changsheng'] = (120 + 8, len(CS_PRINT))

    # 17 wuqi-daoshan
    yg = {'木': '甲', '火': '丙', '土': '戊', '金': '庚', '水': '壬'}
    wd, wt = {}, []
    for e, (a, b, c) in DS.items():
        g = yg[e]; gw = '壬' if e == '土' else g  # 土之胎养、衰败按图随水
        st_a = [cs_stage(g, z) for z in a]
        chk(st_a == ['生', '冠', '官', '旺', '墓'] or sorted(st_a) == sorted(['生', '冠', '官', '旺', '墓']), f'daoshan {e} 生旺 {st_a}')
        chk([cs_stage(gw, z) for z in b] == ['胎', '养'], f'daoshan {e} 胎养')
        chk(sorted(cs_stage(gw, z) for z in c) == sorted(['绝', '败', '衰', '病', '死']), f'daoshan {e} 衰败')
        if e == '土':
            LOG.append(f'wuqi-daoshan：土之生旺随火（寅午辰巳戌），胎养随水（{b}）、衰败随水（{c}）；按戊随丙则胎养当作子丑、衰败当作亥卯未申酉——两说并存')
        wd[TIAN[e] + e] = {'长生冠带临官帝旺墓库': list(a), '子孙胎养': list(b), '贫贱衰败（绝败衰病死）': list(c)}
        if (e, '生旺') in DS_PRINT: wd[TIAN[e] + e]['印'] = DS_PRINT[(e, '生旺')]
        wt.append(f'{TIAN[e]}{e}\t生旺 {a}\t胎养 {b}\t衰败 {c}')
    write('wuqi-daoshan', '二十四山五气到山图（生旺局、子孙胎养局、贫贱衰败局）', '卷四 PDF 140 下栏、141 下栏、142 下栏（＝卷四 5a–6a）', wd, wt,
          '三图中心「得」，底注「年月日时」。木之冠带刻本末字似「辰」，按长生法当作丑（见存疑）。')
    COUNTS['wuqi-daoshan'] = (5 * 12, 1)

    # 18 zhengyuan
    zyd, zyt, zych = {}, [], 0
    for e, srcs in ZY.items():
        yrs = {k: v[-1] for k, v in srcs.items()}
        main_y = srcs['142'][-1]
        for k, y in yrs.items():
            if y != main_y:
                LOG.append(f'zhengyuan {TIAN[e]}：PDF {k} 作 {y} 年，142 作 {main_y} 年（见存疑）')
        if e in XIU7: chk(srcs['142'][2] == XIU7[e], f'zhengyuan {e} 宿')
        if e in SANHE: chk(srcs['142'][1] == SANHE[e], f'zhengyuan {e} 年支三合')
        chk(GAN_WX[srcs['142'][0][-1]] == e or e == '土', f'zhengyuan {e} 干')
        zyd[TIAN[e] + e] = {f'PDF{k}': list(v) for k, v in srcs.items()}
        zych += sum(1 for k in srcs if (e, k) in ZY_PRINT)
        for k, v in srcs.items():
            zyt.append(f'{TIAN[e]}{e}\tPDF {k}\t' + '\t'.join(str(x) for x in v) + (f'\t印{ZY_PRINT[(e, k)]}' if (e, k) in ZY_PRINT else ''))
    zyd['印'] = {f'{TIAN[a]}·PDF{b}': v for (a, b), v in ZY_PRINT.items()}
    write('zhengyuan', '五炁正垣局、吉炁会垣局、五气尊论（干、年支、宿、山、荫／护旺年数）', '卷四 PDF 142 下栏、143 下栏、146–148 下栏', zyd, zyt,
          'PDF142 列：干、年支、宿、山向、荫年；PDF143 列：齐全之干、垣、护旺年；PDF146–148 列：干、垣、宜作山、进气年支、添旺年。')
    COUNTS['zhengyuan'] = (cells_of({k: v for k, v in zyd.items() if k != '印'}), zych)

    # 19 wuqi-ju
    jd2 = {'骈俪贵福': [], '元炁护旺': {}, '生炁朝元': {}, '减福泄气': {}}
    for he, e in PIANLI:
        chk(HUA[he[0]] == HUA[he[1]] == e, f'pianli {he}'); jd2['骈俪贵福'].append({'合': he, '化': TIAN[e] + e})
    for e, g in HUWANG.items():
        chk(all(GAN_WX[x] == e for x in g), f'huwang {e}'); jd2['元炁护旺'][TIAN[e] + e] = g
    for e, (hg, zg, ny) in CHAOYUAN.items():
        chk(SHENG[HUA[hg[0]]] == e and all(SHENG[GAN_WX[x]] == e for x in zg) and SHENG[ny] == e, f'chaoyuan {e}')
        jd2['生炁朝元'][TIAN[e] + e] = {'化干': hg, '正干': zg, '纳音': ny}
    for e, (g, z, ny, sh) in XIEQI.items():
        chk(all(SHENG[e] == GAN_WX[x] for x in g) and all(SHENG[e] == ZHI_WX[x] for x in z) and SHENG[e] == ny, f'xieqi {e}')
        jd2['减福泄气'][TIAN[e] + e] = {'干': g, '支': z, '纳音': ny, '三字齐全': sh}
    LOG.append('wuqi-ju：减福泄气「赤天火得…或申子辰三字齐全」——土无三合，刻本取申子辰（水土同局），刻本如此、不改（土寄水同局之说）')
    write('wuqi-ju', '金精诸局：骈俪贵福、元炁护旺、生炁朝元、减福泄气', '卷四 PDF 144–145（＝卷四 7a–7b）下栏', jd2,
          [f'{k}\t{json.dumps(v, ensure_ascii=False)}' for k, v in jd2.items()],
          '骈俪＝干合化得本天；护旺＝比和；朝元＝生我（化干、正干、纳音）；泄气＝我生。')
    COUNTS['wuqi-ju'] = (cells_of(jd2), 0)

    # 20 liuqi-peijinjing
    pd, pt = [], []
    for jie, qi, m in PJ:
        e = QI_WX[qi[:2]]
        for k, shan in m.items():
            for s in shan:
                se = SHAN_WX[{'兑': '酉'}.get(s, s)]
                want = {'本': se == e, '生': SHENG[e] == se, '财': KE[se] == e, '克': KE[e] == se, '泄': SHENG[se] == e}[k]
                chk(want, f'peijinjing {qi} {k} {s}')
        allm = ''.join(m.values())
        if len(allm) != 24:
            LOG.append(f'liuqi-peijinjing {qi}：五类合计 {len(allm)} 山（缺 {"".join(x for x in SHAN24.replace("酉", "兑") if x not in allm)}）')
        pd.append({'节气': jie.split(), '司令': qi, **{f'{k}气（{PJ_JUDGE[k]}）': list(v) for k, v in m.items()}})
        pt.append(f'{jie}\t{qi}\t' + '\t'.join(f'{k}{PJ_JUDGE[k]}:{v}' for k, v in m.items()))
    write('liuqi-peijinjing', '五运六气配金精吉凶（二十四节气司令与二十四山）', '卷四 PDF 146–149（＝卷四 8a–9b）上栏', pd, pt,
          '以山为主：气同山为本气，气生山为生气，山克气为财气，气克山为克气，山生气为泄气。本卷以冬至起厥阴，与卷三大寒起初气不同。')
    COUNTS['liuqi-peijinjing'] = (cells_of(pd), 0)

    # 21 jinjing-liju
    ld, lt = [], []
    for shan, yz, ling, cols, total_pr, dao, note in LIJU:
        chk(NUM_NAME[jinjing(shan, yz[1])] == dao, f'liju {shan}{yz} 到穴')
        s = 0
        for col, gz, qi, n in cols:
            chk(norm_stage(cs_stage(ling, gz[1])) == qi, f'liju {shan} {col}{gz} 气 录{qi} 算{cs_stage(ling, gz[1])}')
            if not (shan == '艮' and col == '年'):  # 艮山例刻本合计只算月日时减炁
                s += n
        if s != total_pr:
            LOG.append(f'jinjing-liju {shan}山 {yz}：四柱年数相加 {s}，刻本合计 {total_pr}（见存疑）')
        ld.append({'山': shan, '太岁': yz, '司令': ling + GAN_WX[ling], '到穴': dao, '四柱': [{'柱': a, '干支': b, '气': c, '年数': d} for a, b, c, d in cols],
                   '刻本合计': total_pr, '相加': s, '出处': note})
        lt.append(f'{shan}山\t{yz}\t{ling}司令\t{dao}\t' + ' '.join(f'{a}{b}{c}{d}' for a, b, c, d in cols) + f'\t合计印{total_pr}\t相加{s}')
    write('jinjing-liju', '金精起例四局（杨曾教法）', '卷四 PDF 138–140（＝卷四 4a–5a）下栏', ld, lt)
    COUNTS['jinjing-liju'] = (cells_of(ld), 0)

    # 汇总
    print('== B011 康熙本卷三卷四 kx-j0304 自检 ==')
    tot = 0
    for k, (n, ch) in COUNTS.items():
        tot += n
        print(f'{k}\t{n} 格\t刻本异文／校正 {ch} 处')
    print(f'合计 {len(COUNTS)} 表 {tot} 格')
    for m in LOG:
        print('·', m)
    if ERR:
        print(f'不合 {len(ERR)} 处：')
        for e in ERR:
            print('  ✗', e)
        sys.exit(1)
    print('自检全部通过')


if __name__ == '__main__':
    main()
