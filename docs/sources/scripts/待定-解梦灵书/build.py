# -*- coding: utf-8 -*-
"""《解梦灵书》（待定编号）机读数据生成。

AI 录入整理；创始人 2026-12-06 授权默认审定。

输入：docs/sources/books/待定-解梦灵书/tr/pNN.txt（逐叶录文，pNN＝PDF 页，R＝右半叶先读，L＝左半叶）。
输出（docs/sources/data/）：
  待定-解梦灵书-meng.json/.txt   卷一下栏七言梦象断语（按篇，逐句带页、行、上下）
  待定-解梦灵书-tuti.json/.txt   卷一上栏图题（每半叶右题、左题）
  待定-解梦灵书-zeri.json/.txt   卷一中栏与卷二上栏的择日表（逐月出行吉日等，逐格）
用法：python3 -X utf8 -P -E build.py [输出目录]（默认写入仓库 docs/sources/data/）
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
TR = ROOT / 'docs/sources/books/待定-解梦灵书/tr'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'docs/sources/data'
PREFIX = '待定-解梦灵书'
SRC = '《解梦灵书》（留耕堂新刻，書林楊玉琳發行；京都大学近衞文庫本 8-80，PDF 63 页，sha256 c89c31cb…f8daca）'

CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10}
def cnum(s):
    if s in CN: return CN[s]
    if s.startswith('十'): return 10 + (CN[s[1]] if len(s) > 1 else 0)
    if s.startswith('二十'): return 20 + (CN[s[2]] if len(s) > 2 else 0)
    if s.startswith('廿'): return 20 + (CN[s[1]] if len(s) > 1 else 0)
    return CN[s[0]] * 10 + (CN[s[2]] if len(s) > 2 else 0)

def leaves():
    """按阅读序产出 (页, 'R'|'L', 行列表)。"""
    for n in range(1, 64):
        f = TR / f'p{n:02d}.txt'
        cur, buf = None, []
        for line in f.read_text(encoding='utf8').splitlines():
            m = re.match(r'# p(\d\d)([RL])?', line)
            if m:
                if cur: yield cur + (buf,)
                cur, buf = (int(m.group(1)), m.group(2) or ''), []
            else:
                buf.append(line)
        if cur: yield cur + (buf,)

DOUBT = re.compile(r'〔(.)\?〕')
def clean(t):
    t = re.sub(r'（[^）]*）\s*$', '', t).strip()
    doubt = DOUBT.findall(t)
    return DOUBT.sub(r'\1', t), doubt

def juan1(p, s):
    return (p, s) >= (2, 'L') if p == 2 else 3 <= p <= 36 or (p == 37 and s == 'R')

# ---------------------------------------------------------------- 卷一下栏、上栏
def parse():
    meng, tuti, pian = [], [], None
    for p, s, lines in leaves():
        if not (p == 2 and s == 'L' or 3 <= p <= 36 or (p == 37 and s == 'R')):
            continue
        for ln in lines:
            m = re.match(r'上栏：右题「(.*?)」.*?左题「(.*?)」', ln)
            if m:
                for side, cap in (('右', m.group(1)), ('左', m.group(2))):
                    t, d = clean(cap)
                    tuti.append({'page': f'p{p:02d}{s}', 'side': side, 'ti': t, 'doubt': d})
            m = re.match(r'\s+c(\d+)(上|下)?\s+(.*)$', ln)
            if not m: continue
            col, pos, text = int(m.group(1)), m.group(2), m.group(3)
            h = re.match(r'○夢?(.+?)篇?第(.+)$', text)  # 第十七篇刻作「○船車遊行篇」（無「夢」），第二十七篇無「篇」字
            if h:
                pian = {'no': cnum(h.group(2)), 'name': h.group(1), 'page': f'p{p:02d}{s}'}
                continue
            if not pos: continue
            ju, doubt = clean(text)
            meng.append({'pian': pian['no'], 'pianName': pian['name'], 'page': f'p{p:02d}{s}', 'col': col, 'pos': pos, 'ju': ju, 'doubt': doubt})
    return meng, tuti

# ---------------------------------------------------------------- 择日表（逐格，按录文核对后录入）
M12 = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
def gz(s): return re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', s)

ZERI = [
    {'id': 'chuxing', 'name': '逐月出行吉日', 'pages': 'p02L–p04R', 'basis': '月（按节气月读，与《玉匣记》byMonth 同）', 'kind': 'ganzhi',
     'cells': {'正': '甲子庚子丙寅庚寅丙午', '二': '辛未甲辰乙亥甲申丁未乙未己未', '三': '丙午丁未', '四': '甲子庚子庚午乙卯',
               '五': '乙丑辛未丁丑丁未', '六': '丙寅辛未己亥甲申庚寅辛卯癸卯甲寅乙卯己未', '七': '甲子庚午辛未庚子丙午丁未丙子',
               '八': '乙丑乙亥丁丑癸丑', '九': '庚午丙午庚戌', '十': '庚午甲戌庚子癸酉', '十一': '乙丑乙亥丁丑癸丑',
               '十二': '乙丑丙寅甲申庚寅癸卯甲寅乙卯'},
     'doubt': {'二': '「丁未」下有一小字刻作「卜」形（或「外」），不成干支，未计', '八': '末格「癸丑」之「丑」漫漶，据十一月同列作「丑」'}},
    {'id': 'fanfu', 'name': '增天翻地覆時', 'pages': 'p04L–p05L', 'kind': 'hourZhi',
     'cells': {'正': '巳亥', '二': '辰戌', '三': '申酉', '四': '巳申', '五': '丑卯', '六': '子丑', '七': '亥酉', '八': '戌辰', '九': '卯酉', '十': '午辰', '十一': '寅未', '十二': '巳卯'},
     'text': '以上此時出行切不可犯如犯大凶'},
    {'id': 'wugui', 'name': '定五鬼空亡時', 'pages': 'p05L–p06R', 'kind': 'ge',
     'text': '甲巳申酉鬼來臨　乙庚午未莫開門　丙辛辰巳君須記　丁壬寅卯守黃昏　戊癸子丑高〔堂?〕忌　若犯空亡万事休　凡起造等事俱不宜',
     'cells': {'甲己': '申酉', '乙庚': '午未', '丙辛': '辰巳', '丁壬': '寅卯', '戊癸': '子丑'}, 'note': '「甲巳」之「巳」即「己」'},
    {'id': 'xingchuan', 'name': '逐月行船吉日', 'pages': 'p06R–p07L', 'kind': 'ganzhi',
     'cells': {'正': '壬午辛亥', '二': '己巳乙未己未辛亥', '三': '甲子丁卯己巳庚子', '四': '丁卯辛卯辛酉', '五': '戊辰乙未己未',
               '六': '丁卯辛未辛酉', '七': '甲子乙未庚子', '八': '丙寅己巳丁丑', '九': '甲子庚子辛酉', '十': '丁卯辛卯辛酉',
               '十一': '戊辰丁丑丙辰', '十二': '戊寅庚寅辛巳癸卯乙卯'}},
    {'id': 'longshen', 'name': '許真君傳授龍神行日不可行舡', 'pages': 'p08R–p10R', 'kind': 'lunarDay',
     'cells': {'正': [3, 8, 11, 25], '二': [3, 9, 12], '三': [7, 17, 27], '四': [8, 12, 17, 19], '五': [5, 11, 29], '六': [9, 27],
               '七': [7, 9, 15, 27], '八': [2, 8, 17], '九': [11, 15, 29], '十': [8, 15, 27], '十一': [], '十二': []},
     'label': {'正': '龍神行日', '二': '龍神朝上帝日', '三': '龍神朝星辰日', '四': '龍神會太白日', '五': '天帝龍王朝玉帝日', '六': '地神龍王朝玉皇日',
               '七': '龍神大會日', '八': '神殺入會日', '九': '龍神見玉皇日', '十': '東府君朝玉皇日'}, 'text': '其餘十一月十二無忌'},
    {'id': 'zhengxiong', 'name': '天地爭雄日', 'pages': 'p10R–p11R', 'kind': 'dayZhi',
     'cells': {'正': '巳午', '二': '亥子', '三': '午未', '四': '子丑', '五': '未申', '六': '丑寅', '七': '申酉', '八': '寅卯', '九': '酉戌', '十': '卯辰', '十一': '戌亥', '十二': '辰巳'}},
    {'id': 'tianzei', 'name': '天賊日', 'pages': 'p11R–p12R', 'kind': 'dayZhi', 'text': '孟月滿日　仲月破日　季月開日',
     'cells': {'正': '辰', '二': '酉', '三': '寅', '四': '未', '五': '子', '六': '巳', '七': '寅', '八': '卯', '九': '申', '十': '丑', '十一': '', '十二': '亥'},
     'doubt': {'七': '通书排法作「戌」，本书刻「寅」', '九': '「申」字漫漶', '十': '「丑」字漫漶', '十一': '原书无此格'}},
    {'id': 'wangwang', 'name': '往亡日', 'pages': 'p12R–p12L', 'kind': 'dayZhi',
     'cells': {'正': '寅', '二': '巳', '三': '申', '四': '亥', '五': '卯', '六': '午', '七': '酉', '八': '子', '九': '辰', '十': '未', '十一': '戌', '十二': '丑'}},
    {'id': 'tianbai', 'name': '天敗六不成日', 'pages': 'p12L–p13R', 'kind': 'dayZhi', 'text': '已上興工造作起手俱忌',
     'cells': {'正': '寅', '二': '午', '三': '戌', '四': '巳', '五': '酉', '六': '丑', '七': '申', '八': '子', '九': '辰', '十': '亥', '十一': '卯', '十二': '未'}},
    {'id': 'changxing', 'name': '長星日', 'pages': 'p13R–p14R', 'kind': 'lunarDay',
     'cells': {'正': [7], '二': [4], '三': [1], '四': [9], '五': [15], '六': [9], '七': [8], '八': [2, 5], '九': [3, 4], '十': [1], '十一': [12], '十二': [9]},
     'doubt': {'六': '通书作初十，本书刻「初九」'}},
    {'id': 'duanxing', 'name': '短星日', 'pages': 'p14R–p15R', 'kind': 'lunarDay',
     'cells': {'正': [21], '二': [19], '三': [16], '四': [25], '五': [25], '六': [20], '七': [22], '八': [18, 19], '九': [16, 17], '十': [14], '十一': [22], '十二': [25]},
     'doubt': {'十二': '「廿」「五」左右并排刻，读「廿五」；通书十二月短星作二十五（现行同），不误'}},
    {'id': 'muli', 'name': '木離日', 'pages': 'p15L–p16R', 'kind': 'dayZhi',
     'cells': {'正': '辰', '二': '丑', '三': '戌', '四': '辰', '五': '寅', '六': '子', '七': '酉', '八': '午', '九': '亥', '十': '卯', '十一': '申', '十二': '巳'},
     'doubt': {'四': '「辰」字漫漶，与正月重'}},
    {'id': 'silijue', 'name': '四離日、四絕日、四順日', 'pages': 'p16R–p16L', 'kind': 'text',
     'text': '四離日：春分秋分夏至冬至離前一日是。四絕日：立春立夏立秋立冬絕前一日是。四順日：春戊寅　夏甲午　秋戊申　冬甲子',
     'cells': {'四順': {'春': '戊寅', '夏': '甲午', '秋': '戊申', '冬': '甲子'}}},
    {'id': 'xiongbai', 'name': '天地凶敗日', 'pages': 'p16L–p17L', 'kind': 'lunarDay',
     'cells': {'正': [7, 21], '二': [8, 19], '三': [1, 12], '四': [9, 25], '五': [15, 25], '六': [1, 20], '七': [8, 21], '八': [1, 18], '九': [3, 16], '十': [1, 14], '十一': [14, 15], '十二': [9, 25]}},
    {'id': 'xiufei', 'name': '天休廢日', 'pages': 'p17L–p18L', 'kind': 'lunarDay',
     'cells': {'正': [4, 9], '二': [13, 18], '三': [22, 27], '四': [4, 9], '五': [13, 18], '六': [17, 28], '七': [4, 9], '八': [13, 18], '九': [22, 27], '十': [4, 9], '十一': [13, 18], '十二': [22, 27]},
     'doubt': {'六': '三月一循环，六月当作廿二廿七，本书刻「十七廿八」'}},
    {'id': 'sifanghao', 'name': '四方耗日', 'pages': 'p18L–p19R', 'kind': 'lunarDay',
     'cells': {'正': [2], '五': [2], '九': [2], '三': [4], '七': [4], '十一': [4], '四': [5], '八': [5], '十二': [5], '二': [], '六': [], '十': []},
     'doubt': {'二': '原书无「二六十月」一格（按序当为初三）'}},
    {'id': 'fuduan', 'name': '伏斷日', 'pages': 'p19R–p20R', 'kind': 'text',
     'cells': {'正': '子虛', '二': '丑斗', '三': '寅室', '四': '卯女', '五': '辰箕', '六': '巳房', '七': '午角', '八': '未張', '九': '申鬼', '十': '酉觜', '十一': '戌胃', '十二': '亥壁'},
     'doubt': {'*': '标作月份，实为通行「子虛丑斗寅室……」按日支配宿之法（日支与当日值宿相合为伏斷），非按月'}},
    {'id': 'sibuxiang', 'name': '四不祥日', 'pages': 'p20R', 'kind': 'lunarDay', 'text': '每月初四初七十六十九日忌上官不吉',
     'cells': {m: [4, 7, 16, 19] for m in M12}},
    {'id': 'yanggong', 'name': '楊公忌日', 'pages': 'p20L–p21L', 'kind': 'lunarDay', 'text': '已上十三日上官移居安葬嫁娶出行裝載交易俱不可用',
     'cells': {'正': [13], '二': [11], '三': [9], '四': [7], '五': [5], '六': [3], '七': [1, 29], '八': [27], '九': [25], '十': [23], '十一': [21], '十二': [19]}},
    {'id': 'chikou', 'name': '赤口日', 'pages': 'p21L–p23R', 'kind': 'lunarDay',
     'cells': {'正': [3, 9, 15, 21, 27], '七': [3, 9, 15, 21, 27], '二': [2, 8, 14, 20, 26], '八': [2, 8, 14, 20, 26], '三': [1, 7, 13, 19, 25], '九': [1, 7, 13, 19, 25],
               '四': [6, 12, 18, 24, 30], '十': [6, 12, 18, 24, 30], '五': [5, 11, 17, 23, 29], '十一': [5, 11, 17, 23, 29], '六': [4, 10, 16, 22, 28], '十二': [4, 10, 16, 22, 28]}},
    {'id': 'dakong', 'name': '大空亡日', 'pages': 'p23R–p24R', 'kind': 'lunarDay',
     'cells': {'正': [6, 14, 22, 30], '七': [6, 14, 22, 30], '二': [5, 13, 21, 29], '八': [5, 13, 21, 29], '三': [4, 12, 20, 28], '九': [4, 12, 20, 28],
               '四': [3, 11, 19, 27], '十': [3, 11, 19, 27], '五': [2, 10, 18, 26], '十一': [2, 10, 18, 26], '六': [1, 9, 17, 25], '十二': [1, 9, 17, 25]}},
    {'id': 'xiaokong', 'name': '小空亡日', 'pages': 'p24R–p25L', 'kind': 'lunarDay',
     'cells': {'正': [2, 10, 18, 26], '九': [2, 10, 18, 26], '二': [1, 9, 17, 25], '十': [1, 9, 17, 25], '三': [8, 16, 24], '十一': [8, 16, 24],
               '四': [7, 15, 23], '十二': [7, 15, 23], '五': [6, 14, 22, 30], '六': [5, 13, 21, 29], '七': [4, 12, 20, 28], '八': [3, 11, 19, 27]}},
    {'id': 'huangwu', 'name': '天地荒蕪日', 'pages': 'p25L–p26R', 'kind': 'dayZhi',
     'cells': {'正': '巳', '二': '酉', '三': '丑', '四': '申', '五': '子', '六': '辰', '七': '亥', '八': '卯', '九': '未', '十': '寅', '十一': '午', '十二': '戌'}},
    {'id': 'qiyue', 'name': '立契交易吉日', 'pages': 'p26R–p26L', 'kind': 'ganzhi', 'list': '丁未丙子丁丑壬午癸未甲申辛卯乙未壬辰庚子戊申壬子癸卯丁未己未甲寅乙卯辛酉',
     'text': '宜用執成建定日　忌空亡破日長短星赤口荒蕪日又擇吉時為妙', 'doubt': {'*': '「丁未」前后两见；《玉匣记》首作「辛未」、末作「乙未」重出，本书首「丁未」、末「己未」'}},
    {'id': 'kaicang', 'name': '開倉庫店吉日', 'pages': 'p27R–p27L', 'kind': 'ganzhi', 'list': '甲子乙丑甲寅乙巳庚午辛未甲戌乙亥丙子己卯壬午癸未甲申庚寅辛卯乙未己亥庚子癸卯丙午壬子甲寅乙卯己未庚申辛酉',
     'text': '宜天德六合要安滿成開日　忌空亡滅沒日', 'doubt': {'*': '「甲寅」前后两见'}},
    {'id': 'xiuzao', 'name': '修造動土吉日', 'pages': 'p27L–p28R', 'kind': 'ganzhi', 'list': '甲子癸酉戊寅己卯庚辰辛巳甲申丙戌甲午丙申戊戌己亥庚子甲辰癸丑戊午',
     'text': '宜天德月德開滿定收平日'},
    {'id': 'jiawu', 'name': '架屋吉日', 'pages': 'p28R–p28L', 'kind': 'ganzhi', 'list': '甲子乙丑己巳壬申癸酉乙亥辛巳戊子庚寅乙未丁酉庚子壬寅癸卯甲辰乙巳壬子癸丑乙卯庚申'},
    {'id': 'gaiwu', 'name': '蓋屋吉日', 'pages': 'p28L–p29R', 'kind': 'ganzhi', 'list': '甲子戊子壬子乙丑辛丑甲寅戊寅庚寅己卯癸卯甲辰戊辰己巳乙巳癸巳癸未乙未甲申戊申癸酉乙酉己酉己亥辛亥'},
    {'id': 'chaiwu', 'name': '拆屋吉日', 'pages': 'p29L–p30R', 'kind': 'ganzhi', 'list': '甲子戊子庚子乙丑癸丑壬寅乙卯癸卯庚辰壬辰乙巳辛巳癸巳甲午乙未辛未癸未庚申癸亥', 'text': '又宜建除破日'},
    {'id': 'zuomen', 'name': '作門吉日', 'pages': 'p30R', 'kind': 'ganzhi', 'list': '甲子乙丑辛未癸酉甲戌壬午甲申辛卯癸巳乙巳壬子甲寅丙辰戊午'},
    {'id': 'chuanjing', 'name': '穿井吉日', 'pages': 'p30R–p30L', 'kind': 'ganzhi', 'list': '甲子乙丑甲午庚子辛丑壬寅乙巳辛亥辛酉癸酉'},
    {'id': 'kaice', 'name': '開〔廁?〕吉日', 'pages': 'p30L', 'kind': 'ganzhi', 'list': '甲子乙丑辛未己卯庚辰丙戌戊申', 'text': '宜用平日', 'doubt': {'*': '标题第二字漫漶，似「廁」'}},
    {'id': 'titou', 'name': '剃頭吉日', 'pages': 'p31R', 'kind': 'ganzhi', 'list': '乙丑壬申丙子己卯壬午丙戌甲寅辛酉', 'text': '又忌建破丁日每月十五日',
     'doubt': {'*': '第四格「甲□□酉」中二字漫漶，读「甲寅」「辛酉」两日'}},
    {'id': 'xitou', 'name': '洗頭吉凶日', 'pages': 'p31R–p33L', 'kind': 'lunarDayWord',
     'cells': {1: '短命', 2: '吉慶', 3: '富貴', 4: '官事', 5: '落髮', 6: '損容', 7: '招官', 8: '長命', 9: '成婚', 10: '加官', 11: '眼明', 12: '多〔石?〕',
               13: '生男', 14: '招財', 15: '大吉', 16: '大凶', 17: '黑面', 18: '招盜', 19: '大空', 20: '貧窮', 21: '多病', 22: '大吉', 23: '次吉', 24: '口舌',
               25: '損子', 26: '大吉', 27: '清閑', 28: '爭鬪', 29: '大凶', 30: '招鬼'}},
    {'id': 'poqun', 'name': '破群日', 'pages': 'p34R', 'kind': 'ganzhi', 'list': '甲寅庚寅壬辰戊辰己卯庚申', 'text': '甲寅及庚寅，壬辰與戊辰，若問破群日，己卯及庚申'},
    {'id': 'chufei', 'name': '六畜肥日', 'pages': 'p34R–p35R', 'kind': 'dayZhi', 'text': '凡遇此日宜買豢猪牛犬馬雞鴨之類',
     'cells': {'正': '申', '二': '子', '三': '辰', '四': '寅', '五': '卯', '六': '午', '七': '午', '八': '午', '九': '戌', '十': '巳', '十一': '酉', '十二': '丑'},
     'doubt': {'*': '六、七、八月三格同刻「午」'}},
    {'id': 'choushou', 'name': '六畜瘦日', 'pages': 'p35R–p35L', 'kind': 'dayZhi', 'text': '已上忌納六畜之日',
     'cells': {'正': '寅', '二': '午', '三': '戌', '四': '巳', '五': '酉', '六': '丑', '七': '申', '八': '子', '九': '辰', '十': '亥', '十一': '卯', '十二': '未'}},
    {'id': 'zaojiu', 'name': '造酒吉日', 'pages': 'p35L–p36R', 'kind': 'ganzhi', 'list': '丁卯癸未庚午甲午己未', 'text': '又宜滿成開日　忌滅沒日'},
    {'id': 'fangzhai', 'name': '放債吉日', 'pages': 'p36R', 'kind': 'ganzhi', 'list': '己卯庚子己亥', 'text': '宜滿成日'},
    {'id': 'shouzhai', 'name': '收債吉日', 'pages': 'p36R–p36L', 'kind': 'seasonZhi', 'cells': {'春': '戌', '夏': '丑', '秋': '辰', '冬': '未'}, 'text': '宜除滿成開日'},
    {'id': 'chucai', 'name': '出財吉日', 'pages': 'p36L', 'kind': 'ganzhi', 'list': '乙酉庚辰辛酉丙戌辛亥丁丑癸巳'},
    {'id': 'nacai', 'name': '納財吉日', 'pages': 'p36L–p37R', 'kind': 'ganzhi', 'list': '甲子乙丑丙寅庚寅丙午庚子壬子甲寅', 'text': '宜天恩月德天德又宜收開日吉'},
    # 卷二上栏
    {'id': 'jiaqu_zhoutang', 'name': '嫁娶周堂', 'pages': 'p39R', 'kind': 'ring', 'ring': '夫姑堂翁第竈婦廚',
     'text': '其法只論月大小不論節氣大月從夫順行小月從婦向竈逆行遇第堂廚竈用之則吉', 'good': '第堂廚竈'},
    {'id': 'naxu_zhoutang', 'name': '納婿周堂', 'pages': 'p39L', 'kind': 'ring', 'ring': '夫姑第翁門竈廚戶',
     'text': '其法亦論月分大小不論節氣大月從夫向姑順行小月從戶向廚逆行遇第門廚竈戶吉', 'good': '第門廚竈戶'},
    {'id': 'zhaibu', 'name': '債不日（放債分居周堂）', 'pages': 'p40R', 'kind': 'ring', 'ring': '爵祿自如債不財帛興旺爭訟平等福壽',
     'text': '此日最忌放債及分居周堂。大月從初一起爵祿向自如順行初三十一十九廿七日是；小月從初一起財帛向債不逆行初二初十十八廿六日是',
     'cells': {'大月': [3, 11, 19, 27], '小月': [2, 10, 18, 26]}},
    {'id': 'shangguan_zhang', 'name': '上官出行指掌之圖', 'pages': 'p37L–p38R', 'kind': 'text',
     'text': '其訣從月建上起初一坐宮起，假如正月寅上起、二月卯上起，順行一日一位。歌曰：子午黃恩并大赦，丑未双隅入青雲，辰戌帶枷須入獄，巳亥寺〔鐘?〕〔聲?〕〔漸?〕明',
     'note': '寅申卯酉两句未见，疑原刻省略或在掌图内；下文未续'},
    {'id': 'wangren_zhang', 'name': '亡人掌中訣指掌之圖', 'pages': 'p38R–p38L', 'kind': 'text',
     'text': '其法男一十起坎二十艮三十巽四十離五十坤六十乾；如女一十起離二十巽三十艮四十坎五十乾六十坤逆行，月從年下生，日從月下生，看亡人年月到處，遇吉則吉，遇凶則當更改，多如落枕即停喪候吉用之。泊乾凶是餓鬼，泊坎吉是青龍，泊艮吉是祿庫，泊巽凶是朱雀，泊離半吉是玄武，泊坤凶是勾陳'},
    {'id': 'zhanbing', 'name': '論病吉凶同失物', 'pages': 'p51R', 'kind': 'lunarDaySet',
     'cells': {'內圈': [1, 2, 3, 8, 9, 10, 11, 14, 15, 16, 21, 22, 23, 28], '外圈': [4, 5, 6, 7, 12, 13, 17, 18, 19, 20, 24, 25, 26, 27, 29, 30]},
     'text': '凡占病在圈外者三五七日便好若在圈內九死一生縱好亦遲併失物在圈內可尋者在圈外難尋'},
    {'id': 'jianguai', 'name': '占逐日見怪之圖', 'pages': 'p52R', 'kind': 'lunarDaySet',
     'cells': {'朱雀': [1, 9, 17, 25], '虎頭': [2, 10, 18, 26], '虎脇': [3, 11, 19, 27], '虎足': [4, 12, 20, 28], '玄武': [5, 13, 21, 29], '龍頭': [6, 14, 22, 30], '龍腰': [7, 15, 23], '龍足': [8, 16, 24]},
     'note': '圆盘字斜排漫漶，按八位与三十日循环推定，圈中可辨字（玄武含十三廿一廿九、一扇含三十）与之不相违'},
]

def normalize(t):
    out = dict(t)
    if t['kind'] == 'ganzhi':
        if 'cells' in t:
            out['cells'] = {m: gz(v) for m, v in t['cells'].items()}
        else:
            out['list'] = gz(t['list'])
    return out

def txt_meng(meng):
    rows, last = [], None
    for e in meng:
        if e['pian'] != last:
            rows.append(f"\n# 第{e['pian']}篇　夢{e['pianName']}篇")
            last = e['pian']
        d = f"　〔存疑：{'、'.join(e['doubt'])}〕" if e['doubt'] else ''
        rows.append(f"{e['page']} c{e['col']}{e['pos']}\t{e['ju']}{d}")
    return '\n'.join(rows).lstrip() + '\n'

def txt_tuti(tuti):
    return ''.join(f"{t['page']}\t{t['side']}\t{t['ti']}{'　〔存疑：' + '、'.join(t['doubt']) + '〕' if t['doubt'] else ''}\n" for t in tuti)

def txt_zeri(zeri):
    rows = []
    for t in zeri:
        rows.append(f"# {t['name']}（{t['pages']}）")
        if 'list' in t: rows.append('  ' + '、'.join(t['list']))
        for k, v in (t.get('cells') or {}).items():
            vv = '、'.join(v) if isinstance(v, list) and v and isinstance(v[0], str) else ('、'.join(map(str, v)) if isinstance(v, list) else (json.dumps(v, ensure_ascii=False) if isinstance(v, dict) else v))
            rows.append(f"  {k}\t{vv or '（无）'}")
        if t.get('text'): rows.append(f"  原文：{t['text']}")
        for k, v in (t.get('doubt') or {}).items(): rows.append(f"  存疑（{k}）：{v}")
        if t.get('note'): rows.append(f"  注：{t['note']}")
    return '\n'.join(rows) + '\n'

def main():
    meng, tuti = parse()
    zeri = [normalize(t) for t in ZERI]
    OUT.mkdir(parents=True, exist_ok=True)
    head = {'source': SRC, 'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。逐叶录文见 docs/sources/books/待定-解梦灵书/tr/；〔X?〕为存疑字，doubt 列出。'}
    files = {
        'meng': ({**head, 'fields': {'pian': '篇序', 'pianName': '篇名', 'page': 'PDF 页＋半叶', 'col': '下栏行', 'pos': '上/下句', 'ju': '原句（存疑字已取推定读）', 'doubt': '存疑字'}, 'count': len(meng), 'entries': meng}, txt_meng(meng)),
        'tuti': ({**head, 'count': len(tuti), 'entries': tuti}, txt_tuti(tuti)),
        'zeri': ({**head, 'monthBasis': '表中「正月」等按节气月读（玉匣记 byMonth 同）；按农历日的表按农历月读', 'count': len(zeri), 'tables': zeri}, txt_zeri(zeri)),
    }
    for k, (j, t) in files.items():
        (OUT / f'{PREFIX}-{k}.json').write_text(json.dumps(j, ensure_ascii=False, indent=1) + '\n', encoding='utf8')
        (OUT / f'{PREFIX}-{k}.txt').write_text(t, encoding='utf8')
    print(f'meng {len(meng)}  tuti {len(tuti)}  zeri {len(zeri)}  -> {OUT}')

if __name__ == '__main__':
    main()
