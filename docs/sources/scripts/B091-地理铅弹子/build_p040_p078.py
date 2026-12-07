# B091《地理正義鉛彈子砂水要訣》PDF p040–p078（卷二「天地定位」至卷終、卷三砂法要訣前段）可機讀表：生成並自檢
# 用法：python -I build_p040_p078.py <仓库根目录>   → 写 docs/sources/data/B091-p040-p078-juan2-liqi.json
# 原则：书中直接给出的表照录为 book_*；能按书中所说推法算出的，另算一遍与书逐格对照（assert）；
#       书中印误处不改原文，在 note / misprint 里写明，并让自检显式覆盖这些例外。
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
import json, os, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
WX = '木火土金水'
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))


def gz(s):  # 干支 → 0..59
    g, z = GAN.index(s[0]), ZHI.index(s[1])
    for n in range(60):
        if n % 10 == g and n % 12 == z:
            return n
    raise ValueError(s)


def gz_name(n):
    n %= 60
    return GAN[n % 10] + ZHI[n % 12]


def liuqin(gong_wx, zhi):
    w = ZHI_WX[zhi]
    if w == gong_wx: return '兄弟'
    if SHENG[w] == gong_wx: return '父母'
    if SHENG[gong_wx] == w: return '子孫'
    if KE[w] == gong_wx: return '官鬼'
    return '妻財'


# —— 1. 納甲月相（p041 左，書頁81）——
BOOK_NAJIA_YUE = [
    # 卦, 所納, 五行, 月相, 爻象, 見時, 方位（照印）
    ('乾', '甲', '金', '十五六望月全明', '三陽俱足', '戌時', '印「在申」，按圖與上下文應為甲方'),
    ('坤', '乙', '土', '三十初一晦月純黑', '三陰全備', '卯時', '乙'),
    ('艮', '丙', '土', '二十四五之月', '二陰下一陽上', '卯時', '丙'),
    ('巽', '辛', '木', '十八九之月', '一陰下二陽上', '卯時', '辛'),
    ('震', '庚亥未', '木', '初三四之月', '一陽下二陰上', '戌時', '庚'),
    ('兌', '丁巳丑', '金', '初八九之月', '二陽下一陰上', '戌時', '丁'),
    ('離', '壬寅戌', '火', '太陽，無消無滅，施光於月', '中爻陰，卜易納己；羅經無己，取乾外卦之壬', '—', '後天居正南乾位'),
    ('坎', '癸申辰', '水', '太陰，月之本體', '中爻陽，卜易納戊；羅經無戊，取坤外卦之癸', '—', '後天居正北坤位'),
]
NAJIA_SHAN = {'乾': '乾甲', '坤': '坤乙', '艮': '艮丙', '巽': '巽辛',
              '震': '卯庚亥未', '兌': '酉丁巳丑', '離': '午壬寅戌', '坎': '子癸申辰'}
assert sorted(''.join(NAJIA_SHAN.values())) == sorted(SHAN24)
GUA_WX = {'乾': '金', '兌': '金', '離': '火', '震': '木', '巽': '木', '坎': '水', '艮': '土', '坤': '土'}

# —— 2. 渾天甲子歌（p045 左–p046 右，書頁89–90）：初爻→上爻，干支＋六親，逐字照錄 ——
BOOK_HUNTIAN = {
    '乾': [('初九', '甲子', '子孫'), ('九二', '甲寅', '妻財'), ('九三', '甲辰', '父母'),
           ('九四', '壬午', '官鬼'), ('九五', '壬申', '兄弟'), ('上九', '壬戌', '父母')],
    '坎': [('初六', '戊寅', '子孫'), ('九二', '戊辰', '官鬼'), ('六三', '戊午', '妻財'),
           ('六四', '戊申', '父母'), ('九五', '戊戌', '官鬼'), ('上六', '戊子', '兄弟')],
    '艮': [('初六', '丙辰', '兄弟'), ('六二', '丙午', '父母'), ('九三', '丙申', '子孫'),
           ('六四', '丙戌', '兄弟'), ('六五', '丙子', '妻財'), ('上九', '丙寅', '官鬼')],
    '震': [('初九', '庚子', '父母'), ('六二', '庚寅', '兄弟'), ('六三', '庚辰', '妻財'),
           ('九四', '庚午', '子孫'), ('六五', '庚申', '官鬼'), ('上六', '庚戌', '妻財')],
    '巽': [('初六', '辛丑', '妻財'), ('九二', '辛亥', '父母'), ('九三', '辛酉', '官鬼'),
           ('六四', '辛未', '妻財'), ('九五', '辛巳', '子孫'), ('上九', '辛卯', '兄弟')],
    '離': [('初九', '己卯', '父母'), ('六二', '己丑', '子孫'), ('九三', '己亥', '官鬼'),
           ('九四', '己酉', '妻財'), ('六五', '己未', '子孫'), ('上九', '己巳', '兄弟')],
    '兌': [('初九', '丁巳', '官鬼'), ('九二', '丁卯', '妻財'), ('六三', '丁丑', '父母'),
           ('九四', '丁亥', '子孫'), ('九五', '丁酉', '兄弟'), ('上六', '丁未', '父母')],
    '坤': [('初六', '乙未', '兄弟'), ('六二', '乙巳', '父母'), ('六三', '乙卯', '官鬼'),
           ('六四', '癸丑', '兄弟'), ('六五', '癸亥', '妻財'), ('上六', '癸酉', '子孫')],
}
HUNTIAN_MISPRINT = '乾卦外三爻印作「上九壬戌、九四壬申、九三壬午」，爻位當為上九、九五、九四；本表按正位錄（p045 左）'
assert set(BOOK_HUNTIAN) == set(GUA_WX) and all(len(v) == 6 for v in BOOK_HUNTIAN.values())
for g, yao in BOOK_HUNTIAN.items():
    zs = [ZHI.index(y[1][1]) for y in yao]
    step = 2 if g in '乾坎艮震' else -2          # 「四陽卦順起子寅辰午申戌」「四陰卦逆起丑亥酉未巳卯」
    assert all((zs[i + 1] - zs[i]) % 12 == step % 12 for i in range(5)), g
    for pos, gzs, qin in yao:
        assert liuqin(GUA_WX[g], gzs[1]) == qin, (g, pos, gzs, qin)
YAO_IDX = {'初': 0, '二': 1, '三': 2, '四': 3, '五': 4, '上': 5}


def yao_gz(g, pos):  # pos 如 初九、六二
    k = pos[0] if pos[0] in '初上' else pos[1]
    return BOOK_HUNTIAN[g][YAO_IDX[k]][1]


# —— 3. 八煞＝官鬼爻（p046 右，書頁90）——
BOOK_BASHA_ZHI = {'坎': '辰戌', '坤': '卯', '震': '申', '巽': '酉', '乾': '午', '兌': '巳', '艮': '寅', '離': '亥'}
BOOK_BASHA_GZ = {'坎': ['戊辰', '戊戌'], '坤': ['乙卯'], '震': ['庚申'], '巽': ['辛酉'],
                 '乾': ['壬午'], '兌': ['丁巳'], '艮': ['丙寅'], '離': ['己亥']}
for g in GUA_WX:
    guan = [y[1] for y in BOOK_HUNTIAN[g] if y[2] == '官鬼']
    assert ''.join(sorted(x[1] for x in guan)) == ''.join(sorted(BOOK_BASHA_ZHI[g])), g
    assert sorted(guan) == sorted(BOOK_BASHA_GZ[g]), g

# —— 4. 納甲消滅爻 → 造葬忌日（p042 右–p043 右，書頁82–84）——
GUA_LINES = {'乾': (1, 1, 1), '兌': (1, 1, 0), '離': (1, 0, 1), '震': (1, 0, 0),
             '巽': (0, 1, 1), '坎': (0, 1, 0), '艮': (0, 0, 1), '坤': (0, 0, 0)}  # (初,二,三)
BOOK_XIAOMIE = [
    # 月相, 日段, 時, 本卦, 本卦爻, 被消滅卦, 被消滅爻, 忌山（照印）, 忌日干, 尤忌（照印）
    ('合朔後哉生明', '初三至初七', '戌時', '震', '初九', '坤', '初六', '坤山乙向', '庚', '庚子'),
    ('上弦', '初八至十二', '戌時', '兌', '九二', '震', '六二', '卯山、庚亥未山', '丁', '丁卯'),
    ('將望', '十三至十七', '戌時', '乾', '九三', '兌', '六三', '兌山、丁巳丑山', '甲', '甲辰'),
    ('望後哉生魄', '十八至二十二', '卯時', '巽', '初六', '乾', '初九', '乾山甲山', '辛', '辛丑'),
    ('下弦', '二十三至二十七', '卯時', '艮', '六二', '巽', '九二', '巽山辛山', '丙', '丙子'),
    ('將晦', '二十八至次月初二', '卯時', '坤', '六三', '艮', '九三', '艮山丙山', '乙', '乙卯'),
]
XIAOMIE_MISPRINT = {'艮': '「丙子尤忌」與其餘五條體例（尤忌＝本卦該爻干支）不合，依例應為丙午；照印錄，存疑'}
for _, _, _, g, gy, h, hy, shan, gan, you in BOOK_XIAOMIE:
    i = YAO_IDX[gy[0] if gy[0] in '初上' else gy[1]]
    assert i == YAO_IDX[hy[0] if hy[0] in '初上' else hy[1]]           # 同位爻相替
    l = list(GUA_LINES[h]); l[i] ^= 1
    assert tuple(l) == GUA_LINES[g], (g, h)                              # 變被消卦該爻即得本卦
    assert gan in NAJIA_SHAN[g]
    assert yao_gz(g, gy)[0] == gan
    if g in XIAOMIE_MISPRINT:
        assert you != yao_gz(g, gy)
    else:
        assert you == yao_gz(g, gy), (g, you)
seq = [r[3] for r in BOOK_XIAOMIE]
assert seq == ['震', '兌', '乾', '巽', '艮', '坤']                        # 六卦循環，坤→震接續

# —— 5. 九宮弔替法（p046 右–p047 右，書頁90–92）——
GONG_ORDER = [5, 6, 7, 8, 9, 1, 2, 3, 4]           # 中宮起順輪
GONG_GUA = {1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兌', 8: '艮', 9: '離'}
OFFSET = {k: i for i, k in enumerate(GONG_ORDER)}


def diaoti(center_gz, gong):
    return gz_name(gz(center_gz) + OFFSET[gong])


BOOK_DIAOTI = [  # 入中宮干支（年/月/日）, 宮, 到宮干支（八煞）
    ('癸亥', 1, '戊辰'), ('癸巳', 1, '戊戌'), ('己酉', 2, '乙卯'), ('癸丑', 3, '庚申'),
    ('癸丑', 4, '辛酉'), ('辛巳', 6, '壬午'), ('乙卯', 7, '丁巳'), ('癸亥', 8, '丙寅'), ('乙未', 9, '己亥'),
]
for c, k, t in BOOK_DIAOTI:
    assert diaoti(c, k) == t, (c, k, t)
    assert t in BOOK_BASHA_GZ[GONG_GUA[k]]
BOOK_DIAOTI_EX = {'入中': '癸丑', '例': '丁巳年十二月月建癸丑',
                  '到宮': {6: '甲寅', 7: '乙卯', 8: '丙辰', 9: '丁巳', 1: '戊午', 2: '己未', 3: '庚申', 4: '辛酉'},
                  '書斷': {6: '乾納甲、祿在寅、寅戌會局、寅亥合，大利', 7: '卯酉沖，凶', 8: '艮納丙、初爻，大吉',
                           9: '祿地吉，然逢太歲大忌', 1: '沖，凶', 2: '坤雖土、未為伏木宮，不吉',
                           3: '八煞到宮', 4: '亦八煞到宮'},
                  '結論': '此月動作震巽宮大凶，百日內即見'}
for k, t in BOOK_DIAOTI_EX['到宮'].items():
    assert diaoti('癸丑', k) == t
# 推廣（按書中「太歲入中宮順輪，次將月建、日、時」之法）：60 甲子各入中宮時，哪一宮逢本宮八煞干支
DIAOTI_ALL = {}
for n in range(60):
    c = gz_name(n)
    hits = [k for k in GONG_GUA if diaoti(c, k) in BOOK_BASHA_GZ[GONG_GUA[k]]]
    if hits:
        DIAOTI_ALL[c] = [{'宮': k, '卦': GONG_GUA[k], '到宮干支': diaoti(c, k)} for k in hits]
for c, k, _ in BOOK_DIAOTI:
    assert k in [h['宮'] for h in DIAOTI_ALL[c]]
# 八宮九個八煞干支（坎有二）各對應唯一入中干支；癸亥（坎、艮）、癸丑（震、巽）一入中而兩宮同犯，故 7 個入中干支
assert sum(len(v) for v in DIAOTI_ALL.values()) == 9 and len(DIAOTI_ALL) == 7
assert sorted(DIAOTI_ALL) == sorted({c for c, _, _ in BOOK_DIAOTI})   # 恰好就是書中所舉各例

# —— 6. 祿、羊刃、驛馬、貴人（p047 左–p048 左，p051 左–p052 右）——
BOOK_LU = {'甲': '寅', '乙': '卯', '丙': '巳', '戊': '巳', '庚': '申', '辛': '酉', '丁': '午', '己': '午', '壬': '亥', '癸': '子'}
BOOK_REN = {'甲': '卯', '乙': '辰', '丙': '午', '戊': '午', '丁': '未', '己': '未', '庚': '酉', '辛': '戌', '壬': '子', '癸': '丑'}
for g in GAN:
    assert BOOK_REN[g] == ZHI[(ZHI.index(BOOK_LU[g]) + 1) % 12]          # 「祿前一位為刃」
SANHE = {'寅午戌': '申', '申子辰': '寅', '亥卯未': '巳', '巳酉丑': '亥'}   # 驛馬
ZHI_JU = {z: k for k in SANHE for z in k}
BOOK_JIANMA = {  # 八干四維兼向驛馬（p048 右，照印）
    '甲': {'寅': '甲', '卯': '巳'}, '乙': {'卯': '巳', '辰': '寅'}, '丙': {'巳': '亥', '午': '申'},
    '丁': {'午': '申', '未': '巳'}, '庚': {'申': '寅', '酉': '亥'}, '辛': {'酉': '亥', '戌': '申'},
    '壬': {'亥': '己', '子': '寅'}, '癸': {'子': '寅', '丑': '亥'}, '乾': {'戌': '申', '亥': '巳'},
    '坤': {'未': '巳', '申': '寅'}, '艮': {'丑': '亥', '寅': '申'}, '巽': {'辰': '寅', '巳': '亥'},
}
JIANMA_MISPRINT = {('甲', '寅'): ('甲', '申'), ('壬', '亥'): ('己', '巳')}
for s, d in BOOK_JIANMA.items():
    for z, m in d.items():
        want = SANHE[ZHI_JU[z]]
        if (s, z) in JIANMA_MISPRINT:
            assert JIANMA_MISPRINT[(s, z)] == (m, want)
        else:
            assert m == want, (s, z, m)
# 貴人推法（p048 右–左）：先天坤在子順挨（陽貴）、後天坤在申逆行（陰貴）；辰戌不值、與符頭相沖之支不值、符頭不再值
YANG_SEQ = {'甲': '子', '乙': '丑', '丙': '寅', '丁': '卯', '戊': '巳', '己': '未', '庚': '申', '辛': '酉', '壬': '亥', '癸': '丑'}
YIN_SEQ = {'甲': '申', '乙': '未', '丙': '午', '丁': '巳', '戊': '卯', '己': '丑', '庚': '子', '辛': '亥', '壬': '酉', '癸': '未'}
HE = {'甲': '己', '己': '甲', '乙': '庚', '庚': '乙', '丙': '辛', '辛': '丙', '丁': '壬', '壬': '丁', '戊': '癸', '癸': '戊'}
YANG_GUI = {g: YANG_SEQ[HE[g]] for g in GAN}   # 「天干遇所合之干所值之支即為貴人」
YIN_GUI = {g: YIN_SEQ[HE[g]] for g in GAN}
BOOK_GUI_GE = {'甲戊庚': '丑未', '乙己': '子申', '丙丁': '亥酉', '壬癸': '卯巳', '辛': '午寅'}   # 貴人歌
for gs, zs in BOOK_GUI_GE.items():
    for g in gs:
        assert sorted(YANG_GUI[g] + YIN_GUI[g]) == sorted(zs), g
BOOK_XUANRI_GUI = BOOK_GUI_GE   # 「選日造命：坐山、化命、祭主、日主四者之中」遇某干喜用某二支，與歌同
BOOK_DILI_GUI = {'甲': '未', '乙': '申', '丙': '酉', '丁': '亥', '庚': '丑', '辛': '寅午', '壬': '卯', '癸': '巳'}
for g, z in BOOK_DILI_GUI.items():
    assert YANG_GUI[g] in z and (len(z) == 1 or g == '辛'), g        # 地理家只取陽貴；辛印「寅午」二支
# 納甲取祿（p047 左）
BOOK_NAJIA_LU = {'乾': ('甲', '寅'), '坤': ('乙', '卯'), '艮': ('丙', '巳'), '巽': ('辛', '酉'),
                 '震': ('庚', '申'), '兌': ('丁', '午'), '坎': ('癸', '子'), '離': ('壬', '亥')}
for g, (gan, lu) in BOOK_NAJIA_LU.items():
    assert BOOK_LU[gan] == lu
BOOK_LU_GUANFU = {'申子辰': '亥', '寅午戌': '巳', '亥卯未': '寅', '巳酉丑': '申'}   # 選日者以為官符而忌
BOOK_SHAN_JI_LU = {'庚': '申', '壬': '亥', '辛': '酉', '乙': '卯'}             # 消砂納水：坐干忌本祿方

# —— 7. 三合、五合、六合、刑沖破害（p049–p053）——
BOOK_WUHE_HUA = {'甲己': '土', '乙庚': '金', '丙辛': '水', '丁壬': '木', '戊癸': '火'}
BOOK_WUHE_ZAOMING = {'土': ('戊癸', '甲己'), '金': ('甲己', '乙庚'), '水': ('乙庚', '丙辛'),
                     '木': ('丙辛', '丁壬'), '火': ('丁壬', '戊癸')}   # 山或命 → (生之, 助之)
for w, (s, z) in BOOK_WUHE_ZAOMING.items():
    assert SHENG[BOOK_WUHE_HUA[s]] == w and BOOK_WUHE_HUA[z] == w
BOOK_WUHE_SHUI = [('乙', '庚', '淨陰'), ('庚', '乙', '淨陽'), ('丙', '辛', '淨陰'),
                  ('辛', '丙', '淨陽'), ('丁', '壬', '淨陰'), ('壬', '丁', '淨陽')]   # 龍、遇水即向之、或別淨某向（照印）
BOOK_LIUHE = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未']
BOOK_LIUHE_SHUI = [('寅', '亥'), ('亥', '寅'), ('卯', '戌'), ('戌', '卯'), ('辰', '酉'), ('酉', '辰'), ('巳', '申'), ('申', '巳')]
for a, b in BOOK_LIUHE_SHUI:
    assert a + b in BOOK_LIUHE or b + a in BOOK_LIUHE
BOOK_XING = {'無禮': ['子卯'], '無恩': ['寅巳', '巳申', '申寅'], '恃勢': ['丑戌', '戌未', '未丑'], '自刑': ['辰', '午', '酉', '亥']}
BOOK_CHONG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']
for p in BOOK_CHONG:
    assert (ZHI.index(p[1]) - ZHI.index(p[0])) % 12 == 6
BOOK_PO = {'四旺': ['子酉', '卯午'], '四庫': ['丑辰', '戌未'], '四生': ['寅亥', '巳申']}
BOOK_HAI = ['子未', '丑午', '寅巳', '申亥', '酉戌', '辰卯']
for p in BOOK_HAI:
    assert (ZHI.index(p[0]) + ZHI.index(p[1])) % 12 == 7
BOOK_HAI_SHUI = [('申', '亥'), ('亥', '申'), ('寅', '巳'), ('巳', '寅'), ('辰', '卯'), ('卯', '辰'), ('戌', '酉'), ('酉', '戌')]
for a, b in BOOK_HAI_SHUI:
    assert a + b in BOOK_HAI or b + a in BOOK_HAI
BOOK_TAOHUA = {'亥卯未': '子', '巳酉丑': '午', '申子辰': '酉', '寅午戌': '卯'}   # 局 → 桃花（敗地）
BOOK_JU_JINGYINYANG = {'亥卯未': '淨陰', '巳酉丑': '淨陰', '申子辰': '淨陽', '寅午戌': '淨陽'}

# —— 8. 雙山（天盤、人盤）、十干長生、四庫黃泉（p053、p059–p061）——
BOOK_TIANPAN = {'亥卯未': ('乾甲丁', '甲', '乙'), '巳酉丑': ('巽庚癸', '庚', '辛'),
                '寅午戌': ('艮丙辛', '丙', '丁'), '申子辰': ('坤壬乙', '壬', '癸')}   # 局: (從干, 左旋, 右旋)
BOOK_RENPAN = {'亥卯未': '坤壬乙', '巳酉丑': '艮丙辛', '寅午戌': '乾甲丁', '申子辰': '巽庚癸'}
for tab in ({k: v[0] for k, v in BOOK_TIANPAN.items()}, BOOK_RENPAN):
    assert sorted(''.join(k + v for k, v in tab.items())) == sorted(SHAN24)
STAGES = '長生 沐浴 冠帶 臨官 帝旺 衰 病 死 墓 絕 胎 養'.split()
BOOK_CHANGSHENG = {'甲': '亥', '丙': '寅', '戊': '寅', '庚': '巳', '壬': '申', '乙': '午', '丁': '酉', '己': '酉', '辛': '子', '癸': '卯'}


def stage_zhi(g, st):
    d = 1 if GAN.index(g) % 2 == 0 else -1    # 「五陽順數、五陰逆數」
    return ZHI[(ZHI.index(BOOK_CHANGSHENG[g]) + d * STAGES.index(st)) % 12]


BOOK_CS_EX = [('甲', '沐浴', '子'), ('甲', '帝旺', '卯'), ('癸', '沐浴', '寅'), ('癸', '帝旺', '亥'),
              ('庚', '沐浴', '午'), ('庚', '帝旺', '酉'), ('丁', '沐浴', '申'), ('丁', '帝旺', '巳'),
              ('丙', '沐浴', '卯'), ('丙', '帝旺', '午'), ('乙', '沐浴', '巳'), ('乙', '帝旺', '寅'),
              ('壬', '沐浴', '酉'), ('壬', '帝旺', '子'), ('辛', '沐浴', '亥'), ('辛', '帝旺', '申')]
for g, st, z in BOOK_CS_EX:
    assert stage_zhi(g, st) == z, (g, st, z)
BOOK_HUANGQUAN = [
    # 陽干, 陰干, 同墓, 玉尺經句, 天盤同宮, 人盤同宮, 犯黃泉之山向, 黃泉方, 四黃泉歌句, 司馬頭陀局
    ('甲', '癸', '未', '金羊收癸甲之靈', '丁未', '坤未', '甲山庚向、癸山丁向', '坤', '庚丁坤上是黃泉', '丁坤終是萬斯箱'),
    ('庚', '丁', '丑', '丑牛納庚丁之氣', '癸丑', '丑艮', '庚山甲向、丁山癸向', '艮', '甲癸向中憂見艮', '癸歸艮位煥文章'),
    ('丙', '乙', '戌', '乙丙交而趨戌', '辛戌', '戌乾', '乙山辛向、丙山壬向', '乾', '辛壬路上怕當乾', '辛入乾宮百萬莊'),
    ('壬', '辛', '辰', '辛壬會而聚辰', '乙辰', '辰巽', '壬山丙向、辛山乙向', '巽', '乙丙須防巽水先', '乙向巽流清富貴'),
]
for yg, ig, mu, *_ in BOOK_HUANGQUAN:
    assert stage_zhi(yg, '墓') == mu and stage_zhi(ig, '墓') == mu, (yg, ig, mu)
BOOK_KU_JU = [  # 坐庫向局（p059 左）：坐山, 向, 坐干之庫, 喜四路水, 出口, 同局
    ('乙', '辛', '戌', '丁甲癸庚', '乾', '丙山壬向'), ('辛', '乙', '辰', '癸庚丁甲', '巽', '壬山丙向'),
    ('癸', '丁', '未', '乙壬辛丙', '未', '甲山庚向'), ('丁', '癸', '丑', '辛丙乙壬', '丑', '庚山甲向'),
]
for s, x, ku, *_ in BOOK_KU_JU:
    assert stage_zhi(s, '墓') == ku

# —— 9. 大玄空、小玄空五行（p064 左–p065 左）——
BOOK_DAXUANKONG = {'金': '子寅辰乾乙丙', '木': '午申戌坤辛壬', '水': '卯巳丑艮庚丁', '火': '酉亥未巽甲癸'}
BOOK_XIAOXUANKONG = {'火': '丙丁乙酉', '金': '乾坤卯午', '木': '亥癸甲艮', '土': '庚戌丑未', '水': '辰巽巳辛壬子寅申'}
for t in (BOOK_DAXUANKONG, BOOK_XIAOXUANKONG):
    assert sorted(''.join(t.values())) == sorted(SHAN24)
X_OF = {s: w for w, ss in BOOK_XIAOXUANKONG.items() for s in ss}
BOOK_XXK_XIANG = {  # 向五行: 喜(生入, 剋入), 忌(生出, 剋出) ——（照印；「癸亥甲艮」同亥癸甲艮）
    '木': (('水', '金'), ('火', '土')), '火': (('木', '水'), ('土', '金')), '金': (('土', '火'), ('水', '木')),
    '土': (('火', '木'), ('金', '水')), '水': (('金', '土'), ('木', '火')),
}
for w, ((sr, kr), (sc, kc)) in BOOK_XXK_XIANG.items():
    assert SHENG[sr] == w and KE[kr] == w and SHENG[w] == sc and KE[w] == kc, w
BOOK_XXK_JIN_ZHANGSHENG = {'破軍': '丑', '祿存': '寅卯', '貪狼': '辰巳', '文曲': '午未', '武曲': '申酉', '巨門': '戌', '廉貞': '亥子'}
assert sorted(''.join(BOOK_XXK_JIN_ZHANGSHENG.values())) == sorted(ZHI)

# —— 10. 卷二前段：先天四對局、八局合十、納甲砂水（p040–p044）——
BOOK_SITUI = {'天地定位': ('乾甲', '坤乙'), '雷風相薄': ('震庚亥未', '巽辛'),
              '水火不相射': ('坎癸申辰', '離壬寅戌'), '山澤通氣': ('艮丙', '兌丁巳丑')}   # 印「兌丁己丑」
BOOK_HESHI = {'一九': ('坎', '離'), '二八': ('坤', '艮'), '三七': ('震', '兌'), '四六': ('巽', '乾')}
LUOSHU = {'坎': 1, '坤': 2, '震': 3, '巽': 4, '乾': 6, '兌': 7, '艮': 8, '離': 9}
for k, (a, b) in BOOK_HESHI.items():
    assert LUOSHU[a] + LUOSHU[b] == 10 and {LUOSHU[a], LUOSHU[b]} == {'一二三四五六七八九'.index(c) + 1 for c in k}
BOOK_NAJIA_SHASHUI_1 = {'乾': '甲', '坎': '癸', '艮': '丙', '震': '庚', '巽': '辛', '離': '壬', '坤': '乙', '兌': '丁'}  # 卦龍 → 納干水/砂
BOOK_NAJIA_SHASHUI_2 = {'甲': '乾', '乙': '坤', '丙': '艮', '丁巳丑': '兌', '庚亥未': '震', '辛': '巽', '壬寅戌': '離', '癸申辰': '坎'}
for g, n in BOOK_NAJIA_SHASHUI_1.items():
    assert n in NAJIA_SHAN[g]
for s, g in BOOK_NAJIA_SHASHUI_2.items():
    assert all(c in NAJIA_SHAN[g] for c in s)

# —— 11. 砂法五種（p068 左–p069 右）與劃度（p073 左–p074 右）——
def sha_role(fenjin_wx, sha_wx):
    if sha_wx == fenjin_wx: return '旺神（子平比肩）'
    if SHENG[sha_wx] == fenjin_wx: return '食神（貪狼；子平印綬）'
    if KE[sha_wx] == fenjin_wx: return '煞（七煞、破軍）'
    if SHENG[fenjin_wx] == sha_wx: return '洩（子平傷官）'
    return '奴（子平妻財）'


BOOK_SHA_MU = {'水': '食神', '木': '旺神', '土': '奴', '火': '洩', '金': '煞'}   # 分金坐穴屬木之例
for w, r in BOOK_SHA_MU.items():
    assert sha_role('木', w).startswith(r)
BOOK_HUADU = {'星度順看': {'初關': '一度', '中關': '八九度', '末關': '十六七度'},
              '節候逐日挨': {'初關': '十六七度', '中關': '八九度', '末關': '一二度'},
              '進度': {'一二度': '進氣旺度', '八九度': '旺氣之美', '十六七度': '退氣之疵'},
              '例': '室火豬十七度'}

out = {
    'source': {'書名': '地理正義鉛彈子砂水要訣', '著者': '嚴陵張九儀（封面題）', '版本': '1994 台南正海出版社影印排印本，PDF 232 張橫向雙頁掃描', '台賬': 'B091'},
    'pages': 'PDF p040–p078（書頁 78–155：卷二「天地定位」至卷終；卷三目錄、砂法要訣前段）',
    'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。book_* 為照錄；derived_* 為按書中推法計算並已與書逐格對照。印誤不改原文，見各 misprint。',
    'book_najia_yuexiang': [dict(zip(['卦', '所納', '五行', '月相', '爻象', '見時', '方位'], r)) for r in BOOK_NAJIA_YUE],
    'book_huntian_jiazi': {g: [dict(zip(['爻位', '干支', '六親'], y)) for y in v] for g, v in BOOK_HUNTIAN.items()},
    'huntian_misprint': HUNTIAN_MISPRINT,
    'book_basha': {g: {'煞支': BOOK_BASHA_ZHI[g], '造命忌干支（年月日時，八山日時尤不可犯）': BOOK_BASHA_GZ[g],
                       '龍見此水依水立向則變煞為官': BOOK_BASHA_ZHI[g]} for g in GUA_WX},
    'book_xiaomie_jiri': [dict(zip(['月相', '日段', '見時', '本卦', '本卦爻', '被消滅卦', '被消滅爻', '造葬忌山（照印）', '忌日干', '尤忌（照印）'], r)) for r in BOOK_XIAOMIE],
    'xiaomie_misprint': XIAOMIE_MISPRINT,
    'jiugong_diaoti': {'法': '凡造宅、修方、葬地：太歲入中宮順輪（中→乾→兌→艮→離→坎→坤→震→巽），次將月建、日、時同法；八煞干支到本宮＝八煞歸宮，萬不可造該宅、修該方、葬該山，主百日內凶',
                       '順輪位移': {str(k): v for k, v in OFFSET.items()},
                       'book_examples': [{'入中宮': c, '宮': k, '卦': GONG_GUA[k], '到宮': t} for c, k, t in BOOK_DIAOTI],
                       'book_example_month': {**BOOK_DIAOTI_EX, '到宮': {str(k): v for k, v in BOOK_DIAOTI_EX['到宮'].items()},
                                              '書斷': {str(k): v for k, v in BOOK_DIAOTI_EX['書斷'].items()}},
                       'derived_all_60': DIAOTI_ALL},
    'book_lu': BOOK_LU, 'book_yangren': BOOK_REN, 'yangren_note': '作者：陽干有刃、陰干實無；但乙向辰水、辛向戌水、癸向丑水來亦犯「羊刃復行羊刃」；庚見酉、丁見未、壬見子合淨陰淨陽竟不為力',
    'book_lu_guanfu_xuanri': BOOK_LU_GUANFU, 'book_shan_ji_lu_shuisha': BOOK_SHAN_JI_LU, 'book_najia_lu': {g: ''.join(v) for g, v in BOOK_NAJIA_LU.items()},
    'book_yima': SANHE, 'book_jianma': BOOK_JIANMA, 'jianma_misprint': {f'{s}山兼{z}': f'印「{a}」，應為{b}' for (s, z), (a, b) in JIANMA_MISPRINT.items()},
    'derived_yanggui': YANG_GUI, 'derived_yingui': YIN_GUI, 'book_guiren_ge': BOOK_GUI_GE,
    'book_xuanri_zaoming_gui': {'適用': '坐山、化命、祭主、日主四者之干', '喜用支': BOOK_XUANRI_GUI},
    'book_dilijia_gui_shasui': {'說明': '某干龍入首見該支砂起或該支水來為貴人砂、貴人水，俱取陽貴人', '表': BOOK_DILI_GUI},
    'book_wuhe_hua': BOOK_WUHE_HUA, 'book_wuhe_zaoming': {w: {'生之': s, '助之': z} for w, (s, z) in BOOK_WUHE_ZAOMING.items()},
    'book_wuhe_shuifa': [{'龍': a, '遇水即向': b, '或別向': c} for a, b, c in BOOK_WUHE_SHUI],
    'book_liuhe': BOOK_LIUHE, 'book_liuhe_shuifa': [{'龍': a, '水': b, '即向': b} for a, b in BOOK_LIUHE_SHUI],
    'book_sanxing': BOOK_XING, 'book_liuchong': BOOK_CHONG, 'book_sanpo': BOOK_PO, 'book_liuhai': BOOK_HAI,
    'book_liuhai_shuifa': [{'向': a, '水': b} for a, b in BOOK_HAI_SHUI],
    'book_taohua': BOOK_TAOHUA, 'book_ju_jingyinyang': BOOK_JU_JINGYINYANG,
    'book_tianpan_shuangshan': {k: {'從干': a, '左旋': b, '右旋': c} for k, (a, b, c) in BOOK_TIANPAN.items()},
    'book_renpan_shuangshan': BOOK_RENPAN,
    'book_changsheng': BOOK_CHANGSHENG,
    'derived_changsheng_12': {g: {st: stage_zhi(g, st) for st in STAGES} for g in GAN},
    'changsheng_note': '書中列陽順陰逆之法（p060 左），但作者在 p061 左明言陰干逆行之四時不合，僅以山川左右旋言則可',
    'book_huangquan_siku': [dict(zip(['陽干', '陰干', '同墓', '玉尺經', '天盤同宮', '人盤同宮', '犯黃泉山向', '黃泉方', '四黃泉歌', '司馬頭陀局'], r)) for r in BOOK_HUANGQUAN],
    'book_kuju': [dict(zip(['坐山', '向', '坐干之庫', '喜四路水', '出口', '同局'], r)) for r in BOOK_KU_JU],
    'book_daxuankong': BOOK_DAXUANKONG, 'book_xiaoxuankong': BOOK_XIAOXUANKONG,
    'book_xiaoxuankong_xiang': {w: {'喜_生入': a[0], '喜_剋入': a[1], '忌_生出': b[0], '忌_剋出': b[1]} for w, (a, b) in BOOK_XXK_XIANG.items()},
    'book_xiaoxuankong_jin_xiang_changsheng': BOOK_XXK_JIN_ZHANGSHENG,
    'book_situi': BOOK_SITUI, 'book_heshi': {k: list(v) for k, v in BOOK_HESHI.items()},
    'book_najia_shashui_1': BOOK_NAJIA_SHASHUI_1, 'book_najia_shashui_2': BOOK_NAJIA_SHASHUI_2,
    'shafa_wuzhong': {'以分金坐穴五行為我': {w: {s: sha_role(w, s) for s in WX} for w in WX}, 'book_example_木': BOOK_SHA_MU},
    'book_huadu': BOOK_HUADU,
}
p = os.path.join(ROOT, 'docs', 'sources', 'data', 'B091-p040-p078-juan2-liqi.json')
with open(p, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print('ok', p, 'diaoti_hits', len(DIAOTI_ALL))
