# B092《五行起名详解》PDF p041–p080（第三章 §2 后半—§8、第四章五维全息法、第五章实例 1–15）可机读表：生成并自检
# 用法：python -X utf8 -I build_p041_p080.py [仓库根目录]
#   → docs/sources/data/B092-81shu.json   （1–81 数：书中标记 ○吉／□半吉／▲凶、数名、整理者自拟要点）
#   → docs/sources/data/B092-shili.json   （五格例解、歌星例、第五章实例 1–15：笔画、书中五格与标注、八字、取用、结论）
# 自检：81 数 1–81 齐全；按书中五格公式重算每个候选名、比对书中格数／五行／「吉」标注；八字五行个数与书中所写比对；
#       同笔画替代名按公式算五格并看人格、总格是否为 ○ 数。八字本身另用 check_p041_p080_bazi.cjs（lunar-javascript）回验。
# 现代著作有版权：只录数、字、笔画、五行、干支等事实属性；判语、释义一律不录原文，要点为整理者自拟。
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
import json
import os
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')
OUT = os.path.join(ROOT, 'docs', 'sources', 'data')
SRC = {'title': '五行起名详解', 'authors': '毛上文、温芳 编著', 'ledger': 'B092',
       'copyright': '现代著作，有版权；只录数、字、笔画、五行、干支等事实属性，不录判语、释义原文；要点为整理者自拟'}
STROKE_BASIS = ('书中自定：明文规定按繁体字笔画、不用简体（p044 书38），并列「艹」四种计法（敬 12、黄 12 作 3／4 画；芳花蕾作 6 画；'
                '荣 14、莹 15 作 8 画）。实例实际做法是繁体＋偏旁还原（氵4、王(玉)5、阝左(阜)8、阝右(邑)7、辶(辵)7、艹6、忄(心)4、礻(示)5、'
                '灬(火)4），但有若干字与此口径不合（梦 13、妙 9、珊 8、汇 14、厉 17、盈 10、书 6、熙 14、溆 13、蒋 15；杰 一处 8 一处 12），'
                '照书录入，见知识稿「疑点」')
WX_DIGIT = {1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水'}

# ───────────── 一、81 数（p046–p052，书 40–46） ─────────────
# (数, 标记, 数名, 要点, PDF 页)。要点为整理者自拟关键词，不是书中判语。
SHU = [
    (1, '○', '宇宙太极之数', '万物通泰生发不息', 46), (2, '□', '两仪之数', '混沌未分守成劳神', 47),
    (3, '○', '天人地三才之数', '三才调和事业兴盛', 47), (4, '□', '四象之数', '待时而动谨慎经营', 47),
    (5, '○', '五行之数', '生克循环福寿圆通', 47), (6, '○', '六爻之数', '稳妥谋划福荫深', 47),
    (7, '○', '七政之数', '刚毅果决进取', 47), (8, '○', '八卦之数', '意志坚定勤奋成功', 47),
    (9, '□', '大成之数', '暗藏风险成败参半', 47), (10, '▲', '满盈之数', '终局之象劳而无获', 47),
    (11, '○', '旱苗逢雨', '更新顺遂稳健富贵', 47), (12, '▲', '掘井无泉', '力弱虚张谋事难成', 47),
    (13, '○', '春阳牡丹', '多才多艺柔韧成功', 47), (14, '▲', '破败离散', '亲缘薄漂泊不顺', 47),
    (15, '○', '福寿', '福寿兼备立业有成', 47), (16, '○', '厚重', '厚德载物财官两全', 47),
    (17, '□', '坚强', '刚毅宜济以柔德', 48), (18, '○', '铁镜重磨', '谨慎不骄有志名利', 48),
    (19, '□', '多难', '早成辛劳成败未定', 48), (20, '▲', '屋下藏金', '志大辛劳进退两难', 48),
    (21, '○', '明月中天', '受人尊重富贵立业', 48), (22, '▲', '秋草逢霜', '怀才不遇忧愁不顺', 48),
    (23, '○', '壮丽', '如日东升功名渐达', 48), (24, '○', '掘藏得金', '白手起家财路广', 48),
    (25, '○', '英俊', '聪敏才奇诚和成业', 48), (26, '□', '变异', '起伏多侠义出豪杰', 48),
    (27, '□', '增长', '自尊强易遭非议', 48), (28, '▲', '阔水浮萍', '遭难争执漂泊劳苦', 48),
    (29, '○', '智谋', '智略财利成大业', 48), (30, '□', '歧运', '浮沉不定吉凶难分', 48),
    (31, '○', '春日花开', '智勇得志领众成业', 48), (32, '○', '宝马金鞍', '贵人相助财帛丰盛', 49),
    (33, '○', '飞龙升天', '才德兼备家业兴旺', 49), (34, '▲', '破家之数', '难成辛劳灾厄连连', 49),
    (35, '○', '高楼望月', '温和理智文艺有成', 49), (36, '▲', '不平之数', '波折穷困宜静', 49),
    (37, '○', '猛虎出林', '有权威忠诚终身富', 49), (38, '□', '磨铁成针', '有志力弱宜技艺', 49),
    (39, '○', '富贵之数', '德泽广富贵财旺', 49), (40, '□', '退安', '投机浮沉宜守谨慎', 49),
    (41, '○', '德高之数', '德望高名利得', 49), (42, '□', '多才之数', '博学多能专心可成', 49),
    (43, '▲', '散财之数', '破财不顺有才困苦', 49), (44, '□', '怪异之数', '破败不顺乱世怪杰', 49),
    (45, '○', '顺风之数', '顺遂多智富贵', 49), (46, '▲', '浪里淘金', '辛劳离祖孤苦', 49),
    (47, '○', '点石成金', '吉祥通达攻守皆成', 50), (48, '○', '古松立鹤', '德智超群名利两得', 50),
    (49, '□', '转折', '吉凶难定得失反复', 50), (50, '□', '小舟进海', '成败参半防倾覆', 50),
    (51, '□', '沉浮', '盛衰交替浮沉不定', 50), (52, '○', '慧眼', '有远见顺理名利得', 50),
    (53, '▲', '内忧', '外好内患先富后贫', 50), (54, '▲', '横祸', '难成忧闷败家', 50),
    (55, '□', '善恶', '外盛内忧坚志可成', 50), (56, '▲', '浪里行舟', '艰辛违愿祸连', 50),
    (57, '○', '日照春松', '刚坚运转吉顺', 50), (58, '□', '晚行遇月', '先难后吉晚运佳', 50),
    (59, '▲', '寒蝉悲风', '运蹇少耐苦难', 50), (60, '▲', '无谋', '心乱漂泊不安', 50),
    (61, '○', '名利', '修德富贵名利', 50), (62, '▲', '衰败', '失信不合家衰', 51),
    (63, '○', '舟归平海', '化育繁荣顺心如意', 51), (64, '▲', '非命之数', '亲离孤独徒劳', 51),
    (65, '○', '寿荣之数', '家运昌长寿有成', 51), (66, '▲', '不和之数', '进退两难内外失和', 51),
    (67, '○', '通达之数', '利禄通达贵人家旺', 51), (68, '○', '发明之数', '志坚创新勤行发展', 51),
    (69, '▲', '非业', '不安逆境穷困痛苦', 51), (70, '▲', '废亡之数', '空虚忧愁晚景凉', 51),
    (71, '□', '劳苦之数', '心劳乏力进取可成', 51), (72, '▲', '悲运之数', '劳苦外吉内凶', 51),
    (73, '□', '无勇之数', '盛衰交替终得平安', 51), (74, '▲', '逆运之数', '智不得用辛劳沉沦', 51),
    (75, '□', '退守', '宜守忌妄动可成', 51), (76, '▲', '离散', '倾覆骨肉离散', 51),
    (77, '□', '半吉之数', '家和善守苦乐参半', 52), (78, '□', '晚苦之数', '福祸参半晚景凉', 52),
    (79, '▲', '云头望月', '力竭前途暗无功', 52), (80, '□', '遁吉之数', '辛苦多病修德化凶', 52),
    (81, '○', '万物回春', '还本归元重得繁荣', 52),
]
LEVEL = {'○': '吉', '□': '半吉', '▲': '凶'}
SHU_EXTRA = {19: '书附例外：先天五行有金、水者可成巨富、怪杰、伟人（p048）',
             77: '书中判语自身前后两句说法相反（先好后坏与先逆后顺并列，p052）'}
SHU_MAP = {n: m for n, m, *_ in SHU}


def reduce81(n):
    """书 p046：81 以上「除其盈数 80」，例 161 除以 80 余 1 → 按 1 数。
    shortcut: 余 0（80 的倍数，如 160）书未说明，此处按 80 处理；遇到再核书。"""
    if n <= 81:
        return n
    r = n % 80
    return r or 80


def wx(n):
    return WX_DIGIT[n % 10]


# ───────────── 二、五格公式（p043–p044，书 37–38；例 p045） ─────────────
def wuge(sur, giv):
    """sur、giv 为笔画列表。单姓、复姓（含书中四字名按「前二字当姓」处理，p074）；单名、双名。
    天格：复姓两字相加；单姓＋1。人格：姓末字＋名首字。地格：双名两字相加；单名＋1。
    总格：姓名实际笔画相加（不含假数 1）。外格：总格－人格＋必添的数（单姓、单名各添 1）。"""
    assert len(sur) in (1, 2) and len(giv) in (1, 2), (sur, giv)
    tian = sum(sur) if len(sur) == 2 else sur[0] + 1
    ren = sur[-1] + giv[0]
    di = sum(giv) if len(giv) == 2 else giv[0] + 1
    zong = sum(sur) + sum(giv)
    wai = zong - ren + (len(sur) == 1) + (len(giv) == 1)
    return {'tian': tian, 'ren': ren, 'di': di, 'zong': zong, 'wai': wai}


# ───────────── 三、例题数据 ─────────────
def c(s):
    """'程12 歆13 智12' → [('程',12),...]"""
    return [(t[0], int(t[1:])) for t in s.split()]


# 第三章、第四章五格例解
LIJIE = [
    {'id': '第三章例一（单姓双名）', 'page': 'p045', 'surname': c('毛4'), 'given': c('上3 文4'),
     'book': {'tian': 5, 'ren': 7, 'di': 7, 'zong': 11, 'wai': 5},
     'label': {'tian': '土吉', 'ren': '金吉', 'di': '金吉', 'zong': '木吉'}},
    {'id': '第三章例二（复姓双名）', 'page': 'p045', 'surname': c('东8 方4'), 'given': c('文4 辉15'),
     'book': {'tian': 12, 'ren': 8, 'di': 19, 'zong': 31, 'wai': 23},
     'label': {'tian': '木', 'ren': '金吉', 'di': '水', 'zong': '木吉'}},
    {'id': '第四章范例 霍丽至（女，2007-11-20 18:38 山东）', 'page': 'p064', 'surname': c('霍16'), 'given': c('丽19 至6'),
     'book': {'tian': 17, 'ren': 35, 'di': 25, 'zong': 41},
     'label': {'tian': '', 'ren': '土吉', 'di': '土吉', 'zong': '木吉'}},
]
# 李嘉诚：书只给三才五行（p061），笔画为整理者按书口径补（李7 嘉14 誠14），只验五行
LI_JIACHENG = {'name': '李嘉诚', 'page': 'p061–p062', 'strokes_by_compiler': c('李7 嘉14 诚14'),
               'book_sancai_wx': {'tian': '金', 'ren': '木', 'di': '金'}, 'book_bazi': ['戊辰', '戊午', '甲申', '丁卯'],
               'note': '书用以说明「三才相克（2 金克 1 木）未必凶，名字信息与八字五行相符更要紧」；书未给出生日期，八字无从回验'}

# 歌星例（p045–p046）：书只给部分笔画与某一格
GESHOU = [  # (姓名, 书给笔画, 书称的格, 书称格数, 用于计算的 (姓笔画列表, 名笔画列表) 或 None)
    ('郭富城', '郭15 富12', 'ren', 27, ([15], [12, None])),
    ('黎明', '明8', 'di', 8, ([None], [8])), ('满江', '江7', 'wai', 8, ([None], [7])),
    ('陈明', '明8', 'di', 8, ([None], [8])), ('周蕙', '蕙18', 'di', 18, ([None], [18])),
    ('杨坤', '坤8', 'di', 8, ([None], [8])), ('王昆', '昆8', 'di', 8, ([None], [8])),
    ('雪村', '雪11 村7', 'ren', 18, ([11], [7])), ('任静', '静16', 'di', 17, ([None], [16])),
    ('刘欢', '刘15 欢22', 'ren', 37, ([15], [22])), ('蒋大为', '蒋15 大3', 'ren', 18, ([15], [3, None])),
    ('蔡国庆', '蔡17 国11 庆16', 'ren', 28, ([17], [11, 16])), ('周杰伦', '杰8 伦10', 'di', 18, ([None], [8, 10])),
    ('费玉清', '费12 玉5 清12', 'ren', 17, ([12], [5, 12])), ('费玉清', '费12 玉5 清12', 'di', 17, ([12], [5, 12])),
    ('张含韵', '张11 含7', 'ren', 18, ([11], [7, None])), ('陈冠希', '希7', 'wai', 8, ([None], [None, 7])),
    ('陈慧琳', '慧15 琳13', 'di', 28, ([None], [15, 13])), ('王力宏', '宏7', 'wai', 8, ([None], [None, 7])),
    ('邓丽君', '君7', 'wai', 8, ([None], [None, 7])), ('童安格', '童12 安6', 'ren', 18, ([12], [6, None])),
    ('童安格', '童12 安6 格10（格由总格反推）', 'zong', 28, ([12], [6, 10])),
]


def geshou_calc(key, sur, giv):
    """只用书给出的那几画算该格（None＝书未给，计算不用到）；单姓双名外格＝名末字＋1，单名地格＝名＋1。"""
    if key == 'ren':
        return sur[-1] + giv[0]
    if key == 'di':
        return giv[0] + 1 if len(giv) == 1 else giv[0] + giv[1]
    if key == 'zong':
        return sum(sur) + sum(giv)
    if key == 'wai':
        return 2 if len(giv) == 1 else giv[-1] + 1     # 单姓单名外格恒为 2


# 第五章实例 1–15（p065–p079）
def cand(name, sur, giv, t, r, d, z, lt, lr, ld, lz):
    return {'name': name, 'surname': c(sur), 'given': c(giv),
            'book': {'tian': t, 'ren': r, 'di': d, 'zong': z}, 'label': {'tian': lt, 'ren': lr, 'di': ld, 'zong': lz}}


def alt(name, pat):
    return {'name': name, 'pattern': pat}


SHILI = [
    {'no': 1, 'title': '程善慈', 'pages': 'p065–p066', 'gender': '女', 'place': '南京', 'request': '新生儿起名',
     'time': {'calendar': '阴历', 'ymdhm': '2009-01-29 05:30', 'leap': False},
     'bazi': ['己丑', '丙寅', '己亥', '丁卯'], 'wx_count': {'土': 3, '火': 2, '水': 1, '木': 2, '金': 0},
     'analysis': {'rizhu': '己土', 'deling': False, 'support': '得 2 土帮、2 火生', 'strength': '平衡',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补金', 'why': '缺金不利，补齐五行'},
     'candidates': [cand('程歆智', '程12', '歆13 智12', 13, 25, 25, 37, '火吉', '土吉', '土吉', '金吉'),
                    cand('程文莺', '程12', '文4 莺21', 13, 16, 25, 37, '火吉', '土吉', '土吉', '金吉'),
                    cand('程善慈', '程12', '善12 慈13', 13, 24, 25, 37, '火吉', '土吉', '土吉', '金吉')],
     'alternates': [alt('程梦涵', [12, 13, 12]), alt('程诗雅', [12, 13, 12]), alt('程丹艺', [12, 4, 21]),
                    alt('程紫钰', [12, 12, 13]), alt('程惠祺', [12, 12, 13])],
     'bu_zi': {'金': ['钰']}, 'bu_shu': {'金': [37]}, 'induce': [16, 24, 25, 37], 'chosen': ['程善慈']},
    {'no': 2, 'title': '关开阳', 'pages': 'p066–p067', 'gender': '男', 'place': '北京', 'request': '宝宝改名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-11-29 15:08'},
     'bazi': ['己丑', '乙亥', '戊寅', '庚申'], 'wx_count': {'土': 3, '金': 2, '水': 1, '火': 0, '木': 2},
     'analysis': {'rizhu': '戊土', 'deling': False, 'support': '得 2 土帮', 'strength': '相对平衡',
                  'gender_rule': '男性以日元平衡或旺盛为佳', 'yong': '补火', 'why': '缺火不利'},
     'candidates': [cand('关开阳', '关19', '开12 阳17', 20, 31, 29, 48, '水', '木吉', '水吉', '金吉'),
                    cand('关烨新', '关19', '烨16 新13', 20, 35, 29, 48, '水', '木吉', '水吉', '金吉')],
     'alternates': [alt('关开旭', [19, 12, 6]), alt('关晓楷', [19, 16, 13])],
     'bu_zi': {'火': ['阳', '旭', '晓', '烨']}, 'bu_shu': {}, 'induce': [31, 35, 48], 'chosen': ['关开阳']},
    {'no': 3, 'title': '贺筱晴', 'pages': 'p067–p068', 'gender': '女', 'place': '郑州市', 'request': '宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-07-15 09:50', 'lunar_in_book': '2009 年闰五月二十三日'},
     'bazi': ['己丑', '辛未', '辛酉', '癸巳'], 'wx_count': {'土': 3, '火': 1, '水': 1, '木': 0, '金': 3},
     'analysis': {'rizhu': '辛金', 'deling': False, 'support': '得 2 金帮、3 土生', 'strength': '相对旺盛',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补木', 'why': '缺木不利，木是本人财星'},
     'candidates': [cand('贺筱晴', '贺12', '筱13 晴12', 13, 25, 25, 37, '火吉', '土吉', '土吉', '金吉'),
                    cand('贺紫杨', '贺12', '紫12 杨13', 13, 24, 25, 37, '火吉', '火吉', '土吉', '金吉'),
                    cand('贺伊蕾', '贺12', '伊6 蕾19', 13, 18, 25, 37, '火吉', '金吉', '土吉', '金吉')],
     'alternates': [alt('贺愉棋', [12, 13, 12]), alt('贺歆茹', [12, 13, 12]), alt('贺楚雯', [12, 13, 12]),
                    alt('贺梦婷', [12, 13, 12]), alt('贺羽薪', [12, 6, 19])],
     'bu_zi': {'木': ['筱', '棋', '茹', '杨', '楚', '梦', '蕾', '薪']}, 'bu_shu': {}, 'induce': [18, 24, 25, 37],
     'chosen': ['贺筱晴']},
    {'no': 4, 'title': '肖季航', 'pages': 'p068–p069', 'gender': '男', 'place': '上海', 'request': '改名',
     'time': {'calendar': '阳历', 'ymdhm': '1999-07-11 10:50', 'lunar_in_book': '1999 年五月二十八日'},
     'bazi': ['己卯', '辛未', '甲子', '己巳'], 'wx_count': {'土': 3, '火': 1, '水': 1, '金': 1, '木': 2},
     'analysis': {'rizhu': '甲木', 'deling': False, 'support': '得 1 子水生、1 卯木帮', 'strength': '相对弱',
                  'gender_rule': '男性以日元平衡或旺盛为佳', 'yong': '强水或强木', 'why': '五行齐全，扶日元'},
     'candidates': [cand('肖汶轩', '肖7', '汶8 轩10', 8, 15, 18, 25, '金吉', '土吉', '金吉', '土吉'),
                    cand('肖羽程', '肖7', '羽6 程12', 8, 13, 18, 25, '金吉', '火吉', '金吉', '土吉'),
                    cand('肖仁熙', '肖7', '仁4 熙14', 8, 11, 18, 25, '金吉', '木吉', '金吉', '土吉')],
     'alternates': [alt('肖雨恒', [7, 8, 10]), alt('肖季航', [7, 8, 10]), alt('肖至清', [7, 6, 12]),
                    alt('肖名淞', [7, 6, 12]), alt('肖文嘉', [7, 4, 14])],
     'bu_zi': {'水': ['汶', '雨', '清', '淞'], '木': ['季', '程']}, 'bu_shu': {'木': [11]}, 'induce': [11, 13, 15, 25],
     'chosen': ['肖季航']},
    {'no': 5, 'title': '章含', 'pages': 'p069–p070', 'gender': '女', 'place': '太原市', 'request': '宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-03-20 21:23'},
     'bazi': ['己丑', '丁卯', '甲子', '乙亥'], 'wx_count': {'火': 1, '水': 2, '木': 3, '金': 0, '土': 2},
     'analysis': {'rizhu': '甲木', 'deling': True, 'support': '得 2 水生、2 木帮', 'strength': '旺盛',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补金', 'why': '缺金不利'},
     'candidates': [cand('章含', '章11', '含7', 12, 18, 8, 18, '木', '金吉', '金吉', '金吉'),
                    cand('章言', '章11', '言7', 12, 18, 8, 18, '木', '金吉', '金吉', '金吉')],
     'alternates': [alt('章佑', [11, 7]), alt('章彤', [11, 7])],
     'bu_zi': {}, 'bu_shu': {'金': [8, 18]}, 'induce': [18, 8], 'chosen': ['章含']},
    {'no': 6, 'title': '白欣冉', 'pages': 'p070–p071', 'gender': '女', 'place': '昆明', 'request': '宝宝起名',
     'time': {'calendar': '阴历', 'ymdhm': '2009-09-29 05:57', 'leap': False},
     'bazi': ['己丑', '乙亥', '甲子', '丁卯'], 'wx_count': {'水': 2, '木': 3, '土': 2, '金': 0, '火': 1},
     'analysis': {'rizhu': '甲木', 'deling': True, 'support': '得 2 木帮、2 水生', 'strength': '平衡偏旺',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补金（姓「白」已补金，名只求数理吉）', 'why': '缺金不利'},
     'candidates': [cand('白上恩', '白5', '上3 恩10', 6, 8, 13, 18, '土吉', '金吉', '火吉', '金吉'),
                    cand('白亚卉', '白5', '亚8 卉5', 6, 13, 13, 18, '土吉', '火吉', '火吉', '金吉'),
                    cand('白羽希', '白5', '羽6 希7', 6, 11, 13, 18, '土吉', '木吉', '火吉', '金吉')],
     'alternates': [alt('白小桐', [5, 3, 10]), alt('白欣冉', [5, 8, 5]), alt('白伊含', [5, 6, 7])],
     'bu_zi': {'金': ['白']}, 'bu_shu': {'金': [8, 18]}, 'induce': [8, 11, 13, 18], 'chosen': ['白欣冉']},
    {'no': 7, 'title': '董妙言', 'pages': 'p071–p072', 'gender': '女', 'place': '石家庄', 'request': '宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-10-12 14:57', 'lunar_in_book': '2009 年八月二十四日'},
     'bazi': ['己丑', '甲戌', '庚寅', '癸未'], 'wx_count': {'金': 1, '木': 2, '火': 0, '土': 4, '水': 1},
     'analysis': {'rizhu': '庚金', 'deling': False, 'support': '得 4 土生', 'strength': '平衡偏旺',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补火', 'why': '缺火不利，补齐五行'},
     'candidates': [cand('董晓艺', '董15', '晓16 艺21', 16, 31, 37, 52, '土吉', '木吉', '金吉', '木吉'),
                    cand('董妙言', '董15', '妙9 言7', 16, 24, 16, 31, '土吉', '火吉', '土吉', '木吉'),
                    cand('董夏伊', '董15', '夏10 伊6', 16, 25, 16, 31, '土吉', '土吉', '土吉', '木吉')],
     'alternates': [alt('董晓露', [15, 16, 21]), alt('董柔希', [15, 9, 7]), alt('董子暄', [15, 3, 13])],
     'bu_zi': {'火': ['晓', '夏', '暄']}, 'bu_shu': {'火': [24]}, 'induce': [18, 24, 25, 31, 52], 'chosen': ['董妙言']},
    {'no': 8, 'title': '舒心', 'pages': 'p072', 'gender': '女', 'place': '杭州市', 'request': '改名，改成单名',
     'time': {'calendar': '阳历', 'ymdhm': '1993-01-16 10:40'},
     'bazi': ['壬申', '癸丑', '丁酉', '乙巳'], 'wx_count': {'水': 2, '木': 1, '土': 1, '金': 2, '火': 2},
     'analysis': {'rizhu': '丁火', 'deling': False, 'support': '得 1 木生、1 巳火帮', 'strength': '相对平衡',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '无需补，数理吉即最佳', 'why': '五行齐全且平衡'},
     'candidates': [cand('舒心', '舒12', '心4', 13, 16, 5, 16, '火吉', '土吉', '土吉', '土吉')],
     'alternates': [alt('舒丹', [12, 4]), alt('舒月', [12, 4])],
     'bu_zi': {}, 'bu_shu': {}, 'induce': [5, 13, 16], 'chosen': ['舒心']},
    {'no': 9, 'title': '郑暄禾', 'pages': 'p073', 'gender': '女', 'place': '广州市', 'request': '改名',
     'time': {'calendar': '阳历', 'ymdhm': '2002-11-20 06:50'},
     'bazi': ['壬午', '辛亥', '壬辰', '癸卯'], 'wx_count': {'金': 1, '火': 1, '水': 4, '土': 1, '木': 1},
     'analysis': {'rizhu': '壬水', 'deling': True, 'support': '得 3 水帮、1 辛金生', 'strength': '旺盛',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '加强木或火', 'why': '日元旺，泄耗使平衡'},
     'candidates': [cand('郑暄禾', '郑19', '暄13 禾5', 20, 32, 18, 37, '水', '木吉', '金吉', '金吉'),
                    cand('郑羽桐', '郑19', '羽6 桐10', 20, 25, 16, 35, '水', '土吉', '土吉', '土吉'),
                    cand('郑惠竹', '郑19', '惠12 竹6', 20, 31, 18, 37, '水', '木吉', '金吉', '金吉')],
     'alternates': [alt('郑诗卉', [19, 13, 5]), alt('郑梦加', [19, 13, 5]), alt('郑书笑', [19, 6, 10]),
                    alt('郑程伊', [19, 12, 6]), alt('郑乔羽', [19, 12, 6])],
     'bu_zi': {'木': ['禾', '卉', '梦', '桐', '笑', '竹', '程', '乔'], '火': ['暄']}, 'bu_shu': {'木': [31, 32]},
     'induce': [25, 31, 32, 35, 37], 'chosen': ['郑暄禾']},
    {'no': 10, 'title': '熊恩宇泽', 'pages': 'p074', 'gender': '男', 'place': '洛阳市', 'request': '四字名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-06-18 17:50'},
     'bazi': ['己丑', '庚午', '甲午', '癸酉'], 'wx_count': {'土': 2, '火': 2, '水': 1, '木': 1, '金': 2},
     'analysis': {'rizhu': '甲木', 'deling': False, 'support': '（书未列生扶）', 'strength': '很弱',
                  'gender_rule': '男性以日元平衡或旺盛为佳', 'yong': '强化水', 'why': '日元弱，以印生扶'},
     'four_char_rule': '四字名按前两字当「姓」、后两字当「名」算，不加假数（书未明说，由格数反推）',
     'candidates': [cand('熊恩宇泽', '熊14 恩10', '宇6 泽17', 24, 16, 23, 47, '火吉', '土吉', '火吉', '金吉'),
                    cand('熊力楚添', '熊14 力2', '楚13 添12', 16, 15, 25, 41, '土吉', '土吉', '土吉', '木吉')],
     'alternates': [alt('熊洲安翼', [14, 10, 6, 17]), alt('熊心力溆', [14, 4, 2, 13])],
     'bu_zi': {'水': ['泽', '洲', '添', '溆']}, 'bu_shu': {}, 'induce': [6, 15, 16, 41, 33, 47], 'chosen': ['熊恩宇泽']},
    {'no': 11, 'title': '陆美潼', 'pages': 'p075', 'gender': '女', 'place': '福州市', 'request': '宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-11-01 15:30'},
     'bazi': ['己丑', '甲戌', '庚戌', '甲申'], 'wx_count': {'金': 2, '木': 2, '火': 0, '土': 4, '水': 0},
     'analysis': {'rizhu': '庚金', 'deling': False, 'support': '得 4 土生、1 申金帮', 'strength': '相对偏旺',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补水', 'why': '缺火无妨，缺水不利'},
     'candidates': [cand('陆美潼', '陆16', '美9 潼16', 17, 25, 25, 41, '金', '土吉', '土吉', '木吉'),
                    cand('陆沛珊', '陆16', '沛8 珊8', 17, 24, 16, 32, '金', '火吉', '土吉', '木吉'),
                    cand('陆仪凌', '陆16', '仪15 凌10', 17, 31, 25, 41, '金', '木吉', '土吉', '木吉')],
     'alternates': [alt('陆宣霖', [16, 9, 16]), alt('陆妍霏', [16, 9, 16]), alt('陆佳雨', [16, 8, 8]),
                    alt('陆慧洋', [16, 15, 10]), alt('陆漫芯', [16, 15, 10])],
     'bu_zi': {'水': ['潼', '霖', '霏', '沛', '雨', '凌', '洋', '漫']}, 'bu_shu': {}, 'induce': [24, 25, 31, 32, 41],
     'chosen': ['陆美潼']},
    {'no': 12, 'title': '金墨', 'pages': 'p076', 'gender': '男', 'place': '上海', 'request': '宝宝改名（单名）',
     'time': {'calendar': '阴历', 'ymdhm': '1995-05-07 23:26', 'leap': False},
     'bazi': ['乙亥', '辛巳', '丙寅', '庚子'], 'wx_count': {'火': 2, '木': 2, '水': 2, '土': 0, '金': 2},
     'analysis': {'rizhu': '丙火', 'deling': True, 'support': '得 2 木生、1 巳火帮', 'strength': '旺盛',
                  'gender_rule': '男性以日元平衡或旺盛为佳', 'yong': '补土', 'why': '缺土不利'},
     'zi_shi_note': '23:26 子时：日柱仍记当日丙寅，时干按次日（丁日）起作庚子（夜子时排法，书未说明）',
     'candidates': [cand('金城', '金8', '城10', 9, 18, 11, 18, '水', '金吉', '木吉', '金吉'),
                    cand('金远', '金8', '远17', 9, 25, 18, 25, '水', '土吉', '金吉', '土吉'),
                    cand('金墨', '金8', '墨15', 9, 23, 16, 23, '水', '火吉', '土吉', '火吉')],
     'alternates': [], 'bu_zi': {'土': ['城', '墨']}, 'bu_shu': {'土': [25]}, 'induce': [18, 23, 25], 'chosen': ['金墨']},
    {'no': 13, 'title': '许汇恩', 'pages': 'p077', 'gender': '女', 'place': '合肥市', 'request': '宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-10-17 10:19'},
     'bazi': ['己丑', '甲戌', '乙未', '辛巳'], 'wx_count': {'木': 2, '土': 4, '金': 1, '火': 1, '水': 0},
     'analysis': {'rizhu': '乙木', 'deling': False, 'support': '得 1 甲木帮', 'strength': '相对较弱',
                  'gender_rule': '女性以日元平衡为佳', 'yong': '补水', 'why': '缺水不利，水是本人印星，强化印星利学业'},
     'candidates': [cand('许渲婕', '许11', '渲13 婕11', 12, 24, 24, 35, '木', '火吉', '火吉', '土吉'),
                    cand('许汇恩', '许11', '汇14 恩10', 12, 25, 24, 35, '木', '土吉', '火吉', '土吉'),
                    cand('许艺凝', '许11', '艺21 凝16', 12, 32, 37, 48, '木', '木吉', '金吉', '金吉')],
     'alternates': [alt('许梦浠', [11, 13, 11]), alt('许滋悦', [11, 13, 11]), alt('许嘉凌', [11, 14, 10]),
                    alt('许露学', [11, 21, 16]), alt('许鹤洁', [11, 21, 16])],
     'bu_zi': {'水': ['渲', '浠', '滋', '汇', '凌', '凝', '露', '洁']}, 'bu_shu': {}, 'induce': [24, 25, 32, 35, 48],
     'chosen': ['许汇恩']},
    {'no': 14, 'title': '谢松达', 'pages': 'p078', 'gender': '男', 'place': '武汉市', 'request': '谢姓成人改名',
     'time': {'calendar': '阴历', 'ymdhm': '1966-03-12 20:00', 'leap': True, 'hour_in_book': '戌时（具体时刻未给，回验取 20:00）'},
     'bazi': ['丙午', '壬辰', '辛酉', '戊戌'], 'wx_count': {'火': 2, '木': 0, '水': 1, '土': 3, '金': 2},
     'analysis': {'rizhu': '辛金', 'deling': False, 'support': '得 3 土生、1 酉金帮', 'strength': '相对旺',
                  'gender_rule': '男性以日元平衡或旺盛为佳', 'yong': '补木', 'why': '缺木不利，木是本人财星'},
     'candidates': [cand('谢凯杰', '谢17', '凯12 杰12', 18, 29, 24, 41, '金吉', '水吉', '火吉', '木吉'),
                    cand('谢佳橙', '谢17', '佳8 橙16', 18, 25, 24, 41, '金吉', '土吉', '火吉', '木吉')],
     'alternates': [alt('谢咏程', [17, 12, 12]), alt('谢栋发', [17, 12, 12]), alt('谢松达', [17, 8, 16]),
                    alt('谢和兴', [17, 8, 16])],
     'bu_zi': {'木': ['杰', '程', '栋', '橙', '松', '和']}, 'bu_shu': {'木': [41]}, 'induce': [24, 25, 29, 41],
     'chosen': ['谢松达'], 'chooser': '本人'},
    {'no': 15, 'title': '林厉善、林厉志（双胞胎）', 'pages': 'p079', 'gender': '男', 'place': '南宁市', 'request': '双胞胎宝宝起名',
     'time': {'calendar': '阳历', 'ymdhm': '2009-12-18 09:24', 'second_child': '2009-12-18 09:26（同八字）'},
     'bazi': ['己丑', '丙子', '丁酉', '乙巳'], 'wx_count': {'木': 1, '土': 2, '金': 1, '水': 1, '火': 3},
     'analysis': {'rizhu': '丁火', 'deling': False, 'support': '得 1 木生、2 火帮', 'strength': '平衡',
                  'gender_rule': '男性以日元平衡、旺盛为佳', 'yong': '无需补，数理吉即最佳', 'why': '平衡'},
     'pairs': [['林楚丰', '林楚盈'], ['林新浩', '林新然'], ['林厉善', '林厉志']],
     'candidates': [cand('林楚丰', '林8', '楚13 丰18', 9, 21, 31, 39, '水', '木吉', '木吉', '水吉'),
                    cand('林新浩', '林8', '新13 浩11', 9, 21, 24, 32, '水', '木吉', '火吉', '木吉'),
                    cand('林厉善', '林8', '厉17 善12', 9, 25, 29, 37, '水', '土吉', '水吉', '金吉'),
                    cand('林楚盈', '林8', '楚13 盈10', 9, 21, 23, 31, '水', '木吉', '火吉', '木吉'),
                    cand('林新然', '林8', '新13 然12', 9, 21, 25, 33, '水', '木吉', '土吉', '火吉'),
                    cand('林厉志', '林8', '厉17 志7', 9, 25, 24, 32, '水', '土吉', '火吉', '木吉')],
     'alternates': [], 'bu_zi': {}, 'bu_shu': {}, 'induce': [21, 25, 31, 32, 33, 37, 39],
     'chosen': ['林厉善', '林厉志']},
]

# 第三、四章正文中的八字例（只回验八字与五行个数；p042、p060、p061、p063）
BAZI_LI = [
    {'page': 'p042', 'desc': '刘姓男孩（起名刘时雨）', 'time': {'calendar': '阳历', 'ymdhm': '1990-07-05 12:10', 'note': '书作「中午 12 点多」'},
     'bazi': ['庚午', '壬午', '辛未', '甲午'], 'wx_count': {'金': 2, '木': 1, '火': 3, '土': 1, '水': 1},
     'conclusion': '辛金午月不得令，火太旺；加水调和、增土'},
    {'page': 'p042', 'desc': '2007-08-14 11:30 生人', 'time': {'calendar': '阳历', 'ymdhm': '2007-08-14 11:30'},
     'bazi': ['丁亥', '戊申', '庚辰', '壬午'], 'wx_count': {'火': 2, '水': 2, '金': 2, '土': 2, '木': 0},
     'conclusion': '庚金申月临官而旺；缺木，选形、数、意属木的字'},
    {'page': 'p060', 'desc': '广州宝宝', 'time': {'calendar': '阳历', 'ymdhm': '2010-01-06 15:56', 'place': '广州'},
     'bazi': ['己丑', '丁丑', '丙辰', '丙申'], 'wx_count': None, 'conclusion': '同一北京时间，出生地不同时柱可不同'},
    {'page': 'p060', 'desc': '乌鲁木齐宝宝（同一北京时间）', 'time': {'calendar': '阳历', 'ymdhm': '2010-01-06 15:56', 'place': '乌鲁木齐',
                                                         'local_mean_time': '2010-01-06 13:46（整理者按东经约 87.6° 折算：比北京时间早约 130 分钟）',
                                                         'check_ymdhm': '2010-01-06 13:46'},
     'bazi': ['己丑', '丁丑', '丙辰', '乙未'], 'wx_count': None, 'conclusion': '书以两地天亮、日出时刻相差约一个时辰说明'},
    {'page': 'p060–p061', 'desc': '其一：2006-10-01 7:39（农历八月初十）', 'time': {'calendar': '阳历', 'ymdhm': '2006-10-01 07:39'},
     'bazi': ['丙戌', '丁酉', '癸亥', '丙辰'], 'wx_count': {'火': 3, '土': 2, '金': 1, '木': 0, '水': 2},
     'conclusion': '癸水偏旺，缺木，补木泄水'},
    {'page': 'p061', 'desc': '其二：女宝宝 2009-12-21 8:45（农历十一月初六）', 'time': {'calendar': '阳历', 'ymdhm': '2009-12-21 08:45'},
     'bazi': ['己丑', '丙子', '庚子', '庚辰'], 'wx_count': {'水': 2, '木': 0, '火': 1, '土': 3, '金': 2},
     'conclusion': '庚金弱中得救；用神土、喜神金、调候用神火；加强火土金，缺木不补'},
    {'page': 'p063', 'desc': '第四章范例（霍丽至）', 'time': {'calendar': '阳历', 'ymdhm': '2007-11-20 18:38', 'place': '山东省'},
     'bazi': ['丁亥', '辛亥', '戊午', '辛酉'], 'wx_count': {'金': 3, '木': 0, '火': 2, '土': 1, '水': 2},
     'conclusion': '戊土不旺；缺木无妨；加强土与火'},
]

# 书中格数／五行／吉标注与公式不合之处（整理者核出，逐条登记；自检要求「实际不合项」与此表完全一致）
KNOWN_LABEL_ERRORS = {
    ('程善慈', 'ren'): '人格 24 书标「土吉」，按尾数 4 应属火（例三同为 24 标「火吉」）',
    ('关烨新', 'ren'): '人格 35 书标「木吉」，按尾数 5 应属土',
}
KNOWN_GESHOU_ERRORS = {
    ('黎明', 'di'): '单名地格按书规则＝8＋1＝9，书作 8', ('陈明', 'di'): '同上，应 9',
    ('杨坤', 'di'): '同上，应 9', ('王昆', 'di'): '同上，应 9', ('周蕙', 'di'): '蕙 18＋1＝19，书作 18',
    ('满江', 'wai'): '单姓单名外格恒为 2；8 是地格（江 7＋1）',
}

GAN_WX = dict(zip('甲乙丙丁戊己庚辛壬癸', '木木火火土土金金水水'))
ZHI_WX = dict(zip('子丑寅卯辰巳午未申酉戌亥', '水土木木土火火土金金土水'))
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}


def count_wx(bazi):
    n = {k: 0 for k in '木火土金水'}
    for gz in bazi:
        n[GAN_WX[gz[0]]] += 1
        n[ZHI_WX[gz[1]]] += 1
    return n


def support(bazi):
    """整理者统计（书未给公式）：除日干外 7 字中与日干同五行（比劫）、生日干（印）的个数；月支是否同我或生我。"""
    me = GAN_WX[bazi[2][0]]
    mother = [k for k, v in SHENG.items() if v == me][0]
    chars = [bazi[0][0], bazi[0][1], bazi[1][0], bazi[1][1], bazi[2][1], bazi[3][0], bazi[3][1]]
    els = [GAN_WX.get(ch) or ZHI_WX[ch] for ch in chars]
    month = ZHI_WX[bazi[1][1]]
    return {'bi': els.count(me), 'yin': els.count(mother), 'month_same_or_sheng': month in (me, mother),
            'changsheng': changsheng(bazi[2][0], bazi[1][1]), 'wangxiang': wangxiang(me, bazi[1][1])}


ZHI = '子丑寅卯辰巳午未申酉戌亥'
CS12 = '长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养'.split()
CS_START = dict(zip('甲乙丙丁戊己庚辛壬癸', '亥午寅酉寅酉巳子申卯'))   # 阳干顺行、阴干逆行（第一章 p027 表的通行排法）


def changsheng(gan, zhi):
    step = 1 if '甲丙戊庚壬'.find(gan) >= 0 else -1
    return CS12[(step * (ZHI.index(zhi) - ZHI.index(CS_START[gan]))) % 12]


def wangxiang(me, zhi):
    season = {'寅': '木', '卯': '木', '巳': '火', '午': '火', '申': '金', '酉': '金', '亥': '水', '子': '水'}.get(zhi, '土')
    order = '木火土金水'
    k = (order.index(me) - order.index(season)) % 5      # 当令者旺，令生者相，生令者休，克令者囚，令克者死
    return '旺相死囚休'[k]


def main():
    os.makedirs(OUT, exist_ok=True)
    errs = []

    # 81 数
    assert [s[0] for s in SHU] == list(range(1, 82)), '81 数不齐'
    for n, m, name, key, pg in SHU:
        assert m in LEVEL and name and 3 <= len(key) <= 9 and 46 <= pg <= 52, (n, key)
    assert reduce81(161) == 1 and reduce81(81) == 81 and reduce81(82) == 2
    shu_rows = [{'n': n, 'mark': m, 'level': LEVEL[m], 'name': name, 'keywords': key, 'wuxing_by_digit': wx(n),
                 'page': f'p{pg:03d}', **({'extra': SHU_EXTRA[n]} if n in SHU_EXTRA else {})} for n, m, name, key, pg in SHU]
    cnt = {k: sum(r['level'] == k for r in shu_rows) for k in ('吉', '半吉', '凶')}
    shu = {'source': SRC, 'pages': 'PDF p046–p052（书页 40–46）', 'stroke_basis': STROKE_BASIS,
           'marks': {'○': '诱导力为吉', '□': '感应力为半吉', '▲': '感应力为凶'},
           'wrap_rule': '81 以上「除其盈数 80」取余数（书例 161→1）；余 0 书未说明',
           'wuxing_by_last_digit': {str(k): v for k, v in WX_DIGIT.items()},
           'count': cnt, 'shu': shu_rows,
           'note': '数名照书；keywords 为整理者自拟要点，非书中判语。书称吉凶为统计经验，详见作者《起名技巧大全》第十章第三节；'
                   '实例页引用的判语与本表有多处字句不同（16、18、24、25、32、33、35、37、47、48），见知识稿「疑点」。'
                   '作者另称凶数（如 10、20、26、28、54）若其五行为本人八字所喜，可反凶为吉（p045）。'}

    # 五格回验
    def check(name, sur, giv, book, label):
        g = wuge([n for _, n in sur], [n for _, n in giv])
        for k, v in book.items():
            if g[k] != v:
                errs.append(f'{name} {k}: 书 {v} ≠ 算 {g[k]}')
        bad = []
        for k, lab in label.items():
            if not lab:
                continue
            n = g[k]
            want_wx, want_ji = wx(n), SHU_MAP[reduce81(n)] == '○'
            if lab[0] != want_wx or lab.endswith('吉') != want_ji:
                bad.append(k)
        return g, bad

    label_bad = {}
    out_lijie = []
    for e in LIJIE:
        g, bad = check(e['id'], e['surname'], e['given'], e['book'], e['label'])
        label_bad.update({(e['id'], k): 1 for k in bad})
        out_lijie.append({**e, 'computed': g})
    # 李嘉诚：只验三才五行
    s = [n for _, n in LI_JIACHENG['strokes_by_compiler']]
    g = wuge(s[:1], s[1:])
    assert {k: wx(g[k]) for k in ('tian', 'ren', 'di')} == LI_JIACHENG['book_sancai_wx'], g

    out_shili = []
    alt_report = []
    for ex in SHILI:
        assert count_wx(ex['bazi']) == {k: ex['wx_count'][k] for k in '木火土金水'}, (ex['no'], count_wx(ex['bazi']))
        assert sum(ex['wx_count'].values()) == 8
        cands = []
        for cd in ex['candidates']:
            g, bad = check(cd['name'], cd['surname'], cd['given'], cd['book'], cd['label'])
            label_bad.update({(cd['name'], k): 1 for k in bad})
            cands.append({**cd, 'computed': g})
        alts = []
        for a in ex['alternates']:
            p = a['pattern']
            sur, giv = (p[:2], p[2:]) if len(p) == 4 else (p[:1], p[1:])
            g = wuge(sur, giv)
            ok = all(SHU_MAP[reduce81(g[k])] == '○' for k in ('ren', 'di', 'zong'))
            alts.append({**a, 'computed': g, 'ren_di_zong_all_ji': ok})
            if not ok:
                alt_report.append((a['name'], g))
        out_shili.append({**ex, 'candidates': cands, 'alternates': alts, 'support_count_by_compiler': support(ex['bazi'])})
        # 书中「诱导暗示」所列数都应出现在本例候选或替代名的人格、总格、地格里，且都是 ○ 数
        nums = {x['computed'][k] for x in cands + alts for k in ('ren', 'di', 'zong', 'tian')}
        for n in ex['induce']:
            assert n in nums, (ex['no'], n)
            assert SHU_MAP[n] == '○', (ex['no'], n)
        assert set(ex['chosen']) <= {x['name'] for x in cands + alts}, ex['chosen']

    # 整理者发现：书中「得时令」与否，15 例全部等于日干在月支的十二长生是否为 长生／临官／帝旺（第二章「天干五行十二月令发展变化表」）
    for e in out_shili:
        assert e['analysis']['deling'] == (e['support_count_by_compiler']['changsheng'] in ('长生', '临官', '帝旺')), e['no']

    for b in BAZI_LI:
        if b['wx_count']:
            assert count_wx(b['bazi']) == {k: b['wx_count'][k] for k in '木火土金水'}, b

    # 标注不合项必须与登记表一致
    assert set(label_bad) == set(KNOWN_LABEL_ERRORS), sorted(label_bad)
    assert not errs, errs

    # 歌星例
    ges = []
    ges_bad = set()
    for name, strokes, key, claim, (sur, giv) in GESHOU:
        calc = geshou_calc(key, sur, giv)
        if calc != claim:
            ges_bad.add((name, key))
        ges.append({'name': name, 'strokes_in_book': strokes, 'ge': key, 'book': claim, 'computed': calc,
                    'tail_digit_book': claim % 10, 'tail_digit_computed': calc % 10,
                    **({'note': KNOWN_GESHOU_ERRORS[(name, key)]} if (name, key) in KNOWN_GESHOU_ERRORS else {})})
    assert ges_bad == set(KNOWN_GESHOU_ERRORS), sorted(ges_bad)

    shili = {'source': SRC, 'pages': 'PDF p045–p046（五格例解、歌星例）、p061–p064（李嘉诚、范例）、p065–p079（第五章实例 1–15）',
             'stroke_basis': STROKE_BASIS,
             'wuge_rules': {'tian': '复姓：两字相加；单姓：姓＋1', 'ren': '姓末字＋名首字',
                            'di': '双名：两字相加；单名：名＋1', 'zong': '姓名实际笔画相加（不含假数）',
                            'wai': '总格－人格＋必添的数（单姓、单名各添 1；单姓单名恒为 2）',
                            'four_char': '四字名按前二后二（如熊恩｜宇泽），由第五章例十反推',
                            'wuxing': '格数尾数 1、2 木，3、4 火，5、6 土，7、8 金，9、0 水',
                            'ji_label': '书中格旁标「吉」者恰为 81 数中 ○ 数；□、▲ 数不标'},
             'wuge_lijie': out_lijie, 'li_jiacheng': LI_JIACHENG, 'geshou': ges, 'bazi_examples': BAZI_LI, 'shili': out_shili,
             'known_label_errors': [{'name': k[0], 'ge': k[1], 'note': v} for k, v in KNOWN_LABEL_ERRORS.items()],
             'note': '书中五格格数全部可按公式重算吻合；吉凶／五行标注只有 known_label_errors 两处不合。'
                     'support_count_by_compiler 为整理者统计，书未给旺衰计分公式。八字回验见 check_p041_p080_bazi.cjs。'}

    for fn, obj in (('B092-81shu.json', shu), ('B092-shili.json', shili)):
        with open(os.path.join(OUT, fn), 'w', encoding='utf-8', newline='\n') as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print('81 数：', cnt)
    print('五格：例解 %d 个、实例候选 %d 个全部格数吻合；标注不合 %d 处（已登记）' %
          (len(out_lijie), sum(len(e['candidates']) for e in out_shili), len(label_bad)))
    print('替代名 %d 个；人地总格非全 ○ 的：%s' % (sum(len(e['alternates']) for e in out_shili),
                                            [(n, g['ren'], g['di'], g['zong']) for n, g in alt_report] or '无'))
    print('歌星例 %d 条，与公式不合 %d 条（已登记）' % (len(ges), len(ges_bad)))
    print('旺衰统计（整理者）：')
    for e in out_shili:
        s = e['support_count_by_compiler']
        print(f"  例{e['no']:>2} {e['analysis']['rizhu']} 月{e['bazi'][1][1]} 长生{s['changsheng']} 旺相{s['wangxiang']} "
              f"书得令={e['analysis']['deling']!s:5} 比{s['bi']} 印{s['yin']} → 书判「{e['analysis']['strength']}」")


if __name__ == '__main__':
    main()
