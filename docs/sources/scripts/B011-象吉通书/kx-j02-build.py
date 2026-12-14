#!/usr/bin/env python3
"""B011《象吉通书》康熙本卷二（斗首，PDF 74–111）机读表生成与自检。代号 j02。

用法：python3 -X utf8 -P -E kx-j02-build.py <仓库根>
- 表格数据照原刻逐格录入（「printed」），整理者改定的格另记「value」与「note」；
- 生成 docs/sources/data/B011-kx-j02-<表名>.json 与同名 .txt；
- 自检：格数、干支／五行合法、按起例推法逐格复算（星名＝化气对山五行生克，
  所注五行＝五鼠遁到本山地支所得天干之化气）、课例四柱的五虎遁／五鼠遁、
  长生十二宫复算、二十八宿七曜对照、与 B050《剋择讲义》七层斗首例题互核、
  与 B007《协纪辨方书》卷三引《田家五行》鹤神互核。全部通过退出码 0。
整理：Claude（AI），2026-12-14。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json
import sys
from pathlib import Path

GAN = "甲乙丙丁戊己庚辛壬癸"
ZHI = "子丑寅卯辰巳午未申酉戌亥"
WX = "土火木水金"  # 斗首双山五行循环次序
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
PAIRS = ["甲己", "乙庚", "丙辛", "丁壬", "戊癸"]
HUA = {"甲己": "土", "乙庚": "金", "丙辛": "水", "丁壬": "木", "戊癸": "火"}
SHAN = ["壬子", "癸丑", "艮寅", "甲卯", "乙辰", "巽巳", "丙午", "丁未", "坤申", "庚酉", "辛戌", "乾亥"]
STAR_SEQ = "元廉武破贪"  # 起例：甲己起元、乙庚起廉、丙辛起武、丁壬起破、戊癸起贪（PDF 76–77）
STAR_FULL = {"元": "元辰", "廉": "廉子", "武": "武财", "破": "破鬼", "贪": "贪官"}
SHA8 = "5eb1bf47"
REVIEW = "AI 录入整理；创始人 2026-12-06 授权默认审定"
SCRIPT = "docs/sources/scripts/B011-象吉通书/kx-j02-build.py"
PDF = "SSID-13600106_新增象吉備要通書_卷1-7_二思堂藏版_康熙六十年刻本.pdf"


def pair_of(gan):
    return GAN.index(gan) % 5


def shan_wx(i):
    return WX[i % 5]


def rel_star(me, other):
    """以 me 为我：同元、我生廉、我克武、生我贪、克我破。"""
    if me == other:
        return "元"
    if SHENG[me] == other:
        return "廉"
    if KE[me] == other:
        return "武"
    if SHENG[other] == me:
        return "贪"
    if KE[other] == me:
        return "破"
    raise ValueError((me, other))


def dun_gan(p, zhi_idx):
    """五鼠遁：甲己甲子、乙庚丙子、丙辛戊子、丁壬庚子、戊癸壬子，遁到 zhi_idx。"""
    return GAN[(2 * p + zhi_idx) % 10]


def cell(p, i):
    """立成定局第 i 山、第 p 组天干：星名（天层）、五行（五鼠遁化气）。"""
    star = rel_star(shan_wx(i), HUA[PAIRS[p]])
    assert star == STAR_SEQ[(p + i) % 5], "起例与化气生克不一致"
    g = dun_gan(p, ZHI.index(SHAN[i][1]))
    return star, HUA[PAIRS[pair_of(g)]]


def wuhu_month_gan(year_gan, month_zhi):
    # 五虎遁：甲己丙寅、乙庚戊寅、丙辛庚寅、丁壬壬寅、戊癸甲寅
    return GAN[(2 * pair_of(year_gan) + 2 + (ZHI.index(month_zhi) - 2) % 12) % 10]


def wushu_hour_gan(day_gan, hour_zhi):
    return dun_gan(pair_of(day_gan), ZHI.index(hour_zhi))


def legal_gz(gz):
    return len(gz) == 2 and gz[0] in GAN and gz[1] in ZHI and GAN.index(gz[0]) % 2 == ZHI.index(gz[1]) % 2


# ---------------- 表一：斗首双山五行（PDF 74 圆图、起例诗） ----------------
SHUANGSHAN = [  # printed
    ("壬子", "土"), ("癸丑", "火"), ("艮寅", "木"), ("甲卯", "水"), ("乙辰", "金"), ("巽巳", "土"),
    ("丙午", "火"), ("丁未", "木"), ("坤申", "水"), ("庚酉", "金"), ("辛戌", "土"), ("乾亥", "火"),
]

# ---------------- 表二：年月日时元辰五气立成定局（PDF 75 下栏） ----------------
# 每行：山、行首所刻山五行、五组天干各格「星＋五行」，照原刻（「坖」「王」形读作土）。
DINGJU_PRINTED = [
    ("壬子", "土", ["元土", "廉水", "武火", "破金", "贪木"]),
    ("癸丑", "火", ["廉金", "武木", "破土", "贪水", "元火"]),
    ("艮寅", "木", ["武水", "破火", "贪金", "元木", "廉土"]),
    ("甲卯", "水", ["破水", "贪土", "元水", "廉火", "武金"]),
    ("乙辰", "金", ["贪火", "元金", "廉水", "武土", "破水"]),
    ("巽巳", "土", ["元土", "廉水", "武火", "破金", "贪木"]),
    ("丙午", "火", ["廉金", "武木", "破土", "贪水", "元火"]),
    ("丁未", "水", ["武水", "破火", "贪金", "元木", "廉土"]),
    ("坤申", "水", ["破木", "贪土", "元水", "廉火", "武金"]),
    ("庚酉", "金", ["贪火", "元金", "廉木", "武土", "破水"]),
    ("辛戌", "土", ["元土", "廉水", "武火", "破金", "贪木"]),
    ("乾亥", "火", ["廉金", "武木", "破土", "贪水", "元火"]),
]
DINGJU_FIX = {  # (山, 组) -> (改定, 结论)；组 -1 指行首山五行
    ("甲卯", 0): ("破木", "据本表推法（甲己遁至卯得丁，丁壬化木）、PDF 88 五炁立成「水山甲己破鬼木（小注：子）」改作木；本版木、水刻形近（PDF 87「木生亥」亦刻近水）"),
    ("乙辰", 2): ("廉木", "据本表推法（丙辛遁至辰得壬，化木）、同表庚酉行「廉木」、PDF 88「金山丙辛廉子木（小注：财）」改作木"),
    ("丁未", -1): ("木", "据 PDF 74 圆图与起例诗「艮寅丁未木」、PDF 88「艮寅、丁未四山属木」改作木山"),
}

# ---------------- 表三：五炁立成（PDF 88 下栏） ----------------
# 组：山五行 -> 五组天干「星名＋五行」及小注（人层星）。火山组无小注；木山甲己格无小注。
WUQI_PRINTED = {
    "土": [("元辰土", "元"), ("廉子水", "财"), ("武财火", "官"), ("破鬼金", "子"), ("贪官木", "破")],
    "火": [("廉子金", None), ("武财木", None), ("破鬼土", None), ("贪官水", None), ("元辰火", None)],
    "木": [("武财水", None), ("破鬼火", "子"), ("贪官金", "鬼"), ("元辰木", "元"), ("廉子土", "财")],
    "水": [("破鬼木", "子"), ("贪官土", "鬼"), ("元辰水", "元"), ("廉子火", "财"), ("武财金", "贪")],
    "金": [("贪官火", "鬼"), ("元辰金", "元"), ("廉子木", "财"), ("武财土", "贪"), ("破鬼水", "子")],
}
NOTE_STAR = {"元": "元", "财": "武", "官": "贪", "贪": "贪", "子": "廉", "鬼": "破", "破": "破"}

# ---------------- 表四：命犯元辰（PDF 77 下栏、PDF 82 下栏） ----------------
YUANCHEN_MING = {
    "甲己": ["甲子", "甲戌", "己巳"], "乙庚": ["乙酉", "庚辰"], "丙辛": ["丙申", "辛卯"],
    "丁壬": ["壬寅", "丁未"], "戊癸": ["戊午", "癸丑", "癸亥"],
}

# ---------------- 表五：元辰兴衰（PDF 82–83 下栏），(元辰五行, 地支, 书中所说) ----------------
CS12 = ["长生", "沐浴", "冠带", "临官", "帝旺", "衰", "病", "死", "墓", "绝", "胎", "养"]
CS_START = {"土": "申", "水": "申", "金": "巳", "木": "亥", "火": "寅"}  # 土随水
XINGSHUAI = [
    ("土", "子", "帝旺", "坎山元辰最旺"), ("土", "戌", "冠带", "戌山冠带"), ("土", "巳", "绝", "巳山元辰逢绝"),
    ("土", "申", "长生", "申年元辰（长生）"), ("土", "辰", "墓", "辰年元辰入墓"),
    ("金", "酉", "帝旺", "酉山元辰旺"), ("金", "巳", "长生", "巳年逢生"), ("金", "丑", "墓", "丑年入墓"),
    ("金", "未", "冠带", "未年冠带"), ("金", "亥", "病", "乙亥年无气，病"),
    ("木", "亥", "长生", "木生在亥／丁亥年生"), ("木", "寅", "临官", "寅年值临官"), ("木", "卯", "帝旺", "丁卯年旺"),
    ("木", "未", "墓", "丁未年墓库"), ("木", "辰", "衰", "壬辰年衰"), ("木", "巳", "病", "巳年病"),
    ("水", "申", "长生", "丙申年水长生"), ("水", "卯", "死", "卯山逢死炁"), ("水", "子", "帝旺", "丙子正旺"),
    ("水", "辰", "墓", "丙辰年入墓"), ("水", "戌", "冠带", "丙戌年冠带"), ("水", "寅", "死", "寅年死气"),
    ("火", "寅", "长生", "戊寅年逢生"), ("火", "辰", "冠带", "戊辰年冠带"), ("火", "申", "败", "戊申逢败"),
    ("火", "戌", "墓", "戊戌年入墓"), ("火", "亥", "绝", "癸亥年火绝"),
]
XINGSHUAI_NOTE = {
    ("水", "寅"): "两说并存：十二长生水病在寅、死在卯；本书称寅年「死气」，系泛指衰病之炁，与长生法字面不同，照两说记",
    ("火", "申"): "两说并存：十二长生火病在申；本书称「败」，与 PDF 86「火居败死」同用「败」泛指衰败，非沐浴（败地），照两说记",
}

# ---------------- 表六：课例（PDF 85–106） ----------------
# (编号, PDF, 山, 四柱, 各柱所注星＋五行, 改定)
KELI = [
    (1, 85, "庚酉", ["己酉", "乙亥", "乙亥", "己卯"], ["贪火", "元金", "元金", "贪火"]),
    (2, 88, "乾亥", ["乙酉", "甲申", "己酉", "乙丑"], ["武水", "廉金", "廉金", "武木"]),
    (3, 89, "癸丑", ["癸丑", "壬戌", "丁卯", "癸卯"], ["元火", "贪水", "贪水", "元火"]),
    (4, 90, "巽巳", ["甲午", "甲申", "甲戌", "庚午"], ["元土", "元土", "元土", "廉水"]),
    (5, 91, "癸丑", ["己亥", "癸酉", "戊寅", "癸丑"], ["廉金", "元火", "元火", "元火"]),
    (6, 91, "壬子", ["己亥", "丙子", "丙辰", None], ["元土", "武火", "武火", None]),
    (7, 92, "巽巳", ["辛卯", "辛卯", "辛卯", "辛卯"], ["武火", "武火", "武火", "武火"]),
    (8, 93, "巽巳", ["甲申", "癸酉", "癸亥", "辛酉"], ["元土", "贪木", "贪木", "武火"]),
    (9, 94, "艮寅", ["庚子", "己丑", "甲申", "丁卯"], ["破火", "武水", "武水", "元木"]),
    (10, 94, "乙辰", ["壬寅", "癸丑", "壬子", "壬寅"], ["武土", "破水", "武土", "武土"]),
    (11, 95, "巽巳", ["壬寅", "癸丑", "癸卯", "癸丑"], ["破金", "贪木", "贪木", "贪木"]),
    (12, 96, "艮寅", ["癸巳", "癸亥", "戊午", "戊午"], ["廉土", "廉土", "廉土", "廉土"]),
    (13, 97, "乾亥", ["丁酉", "壬寅", "丁巳", "壬寅"], ["贪水", "贪水", "贪水", "贪水"]),
    (14, 98, "丙午", ["丁丑", "辛丑", "丙申", "丙申"], ["破土", "破土", "破土", "破土"]),
    (15, 99, "甲卯", ["辛丑", "丁酉", "壬午", "壬寅"], ["元水", "廉火", "廉火", "廉火"]),
    (16, 99, "乾亥", ["己酉", "辛未", "庚辰", "乙酉"], ["廉金", "破土", "武木", "武木"]),
    (17, 100, "艮寅", ["庚子", "己丑", "丁酉", "甲辰"], ["破火", "武水", "元木", "武水"]),
    (18, 101, "坤申", ["庚子", "己丑", "乙酉", "庚辰"], ["贪土", "破木", "贪土", "贪土"]),
    (19, 102, "辛戌", ["甲申", "丙子", "辛丑", "戊子"], ["元土", "武火", "武火", "贪水"]),
    (20, 103, "庚酉", ["壬寅", "壬寅", "戊午", "戊午"], ["武土", "武土", "破水", "破水"]),
    (21, 105, "壬子", ["己酉", "丁丑", "戊寅", "癸丑"], ["元土", "破金", "贪木", "贪木"]),
    (22, 105, "巽巳", ["癸丑", "乙丑", "壬午", "戊申"], ["贪木", "廉水", "破金", "贪木"]),
    (23, 106, "甲卯", ["癸酉", "癸亥", "戊午", "戊午"], ["武火", "武火", "武火", "武火"]),
]
# 改定与结论。kind: fix＝改字；add＝补柱；keep＝不改（无从核定／两说并存），自检按预期不合处理。
KELI_FIX = {
    (2, 0, "el"): ("fix", "木", "据 PDF 75 乾亥行乙庚格「武木」、同课时柱乙丑「武财木」及下文「中心克出两头」改作木"),
    (6, 3, "gz"): ("add", "丙申", "原刻只三柱；据本课下文「三武火」「三丙助之」与五鼠遁（丙日遁戊子，至申得丙申）补第四柱丙申、武财火"),
    (14, 0, "gz"): ("fix", "辛丑", "据本课星五行（丁壬对火山为贪水，不得为破鬼土；丙辛方为破土）与五虎遁（辛丑年正月庚寅，丑月得辛丑；丁丑年丑月当为癸丑）改作辛丑"),
    (19, 3, "el"): ("fix", "木", "据 PDF 75 辛戌行戊癸格「贪木」、本课下文「贪官之木」「贪官木乃克元辰之鬼」改作木"),
    (4, 1, "gz"): ("keep", None, "无从核定（已看过：PDF 90 原刻 300 dpi、五虎遁、本课下文）：甲午年不能有甲申月（甲午年申月为壬申）；若读作甲午年、甲戌月、甲申日、庚午时则四柱合法，原刻柱序疑倒，星、五行不受影响"),
    (23, 0, "el"): ("keep", None, "无从核定（已看过：PDF 75 甲卯行戊癸格作「武金」、PDF 88 五炁立成「水山戊癸武财金」、五鼠遁戊癸遁至卯得乙化金）：本课四柱皆注「火」，与本书两表不合；「火」恰为戊癸本身化气（天层），疑刻者误以天层化气代人层，星名武财不误，四格五行均照两说记"),
}
for _k in (1, 2, 3):
    KELI_FIX[(23, _k, "el")] = KELI_FIX[(23, 0, "el")]

# ---------------- 表七：二十八宿登垣（PDF 94–107） ----------------
DENGYUAN = {  # 七曜: [(宿名, 登垣日支, 出处 PDF, 注)]
    "日": [("虚日鼠", "子", 94, "忌伏断"), ("星日马", "午", 94, ""), ("昴日鸡", "卯", 94, ""), ("房日兔", "酉", 94, "原刻形近「居克」")],
    "月": [("心月狐", "寅", 96, ""), ("毕月乌", "申", 96, "原刻「甲日」"), ("危月燕", "丑", 96, ""), ("张月鹿", "未", 96, "伏断")],
    "火": [("翼火蛇", "子", 100, ""), ("室火猪", "午", 100, ""), ("尾火虎", "卯", 100, ""), ("觜火猴", "酉", 100, "犯伏断")],
    "水": [("箕水豹", "辰", 102, "犯伏断"), ("参水猿", "戌", 102, ""), ("轸水蚓", "巳", 102, ""), ("壁水貐", "亥", 102, "")],
    "木": [("角木蛟", "寅", 103, ""), ("奎木狼", "申", 103, ""), ("斗木獬", "丑", 103, ""), ("井木犴", "未", 103, "伏断")],
    "金": [("鬼金羊", "子", 104, ""), ("牛金牛", "午", 104, ""), ("亢金龙", "卯", 104, ""), ("娄金狗", "酉", 104, "")],
    "土": [("氐土貉", "辰", 106, ""), ("胃土雉", "戌", 106, "伏断"), ("柳土獐", "巳", 106, ""), ("女土蝠", "亥", 106, "")],
}
DENGYUAN_FIX = {"毕月乌": "据本页歌诀「实毕申月登垣」「申有张未」与月禽寅申丑未之例改作申（「甲」形近）"}
QIYAO_NAME = {"日": "善（喜）", "月": "善", "火": "燥", "水": "弱（懦）", "木": "文", "金": "威", "土": "怒"}
# PDF 107 下栏七曜歌：七组宿名
QIYAO_SONG = {"日": "虚昴星房", "月": "危毕心张", "火": "觜室尾翼", "水": "箕轸参壁", "木": "角奎斗井", "金": "亢牛娄鬼", "土": "胃柳氐女"}
# 通行二十八宿七曜（角亢氐房心尾箕，斗牛女虚危室壁，奎娄胃昴毕觜参，井鬼柳星张翼轸）
XIU28 = "角木蛟 亢金龙 氐土貉 房日兔 心月狐 尾火虎 箕水豹 斗木獬 牛金牛 女土蝠 虚日鼠 危月燕 室火猪 壁水貐 奎木狼 娄金狗 胃土雉 昴日鸡 毕月乌 觜火猴 参水猿 井木犴 鬼金羊 柳土獐 星日马 张月鹿 翼火蛇 轸水蚓".split()

# ---------------- 表八：鹤神（PDF 103 下栏） ----------------
HESHEN_PRINTED = [
    ("己酉", None, "下地东北"), ("乙卯", 5, "正东"), ("庚申", None, "东南"), ("丙寅", 6, "正南"),
    ("辛未", 6, "西南"), ("丁丑", 5, "正南"), ("壬午", None, "正北"), ("癸未", None, "天上北"),
    ("戊戌", None, "天上南"), ("甲辰", None, "天上东"), ("己酉", None, "下地（周而复始）"),
]
# B007 卷三 p151–153 引《田家五行》及附鹤神图
HESHEN_B007 = [("己酉", 6, "东北"), ("乙卯", 5, "正东"), ("庚申", 6, "东南"), ("丙寅", 5, "正南"),
               ("辛未", 6, "西南"), ("丁丑", 5, "正西"), ("壬午", 6, "西北"), ("戊子", 5, "正北"),
               ("癸巳", None, "天上北"), ("戊戌", None, "天上南"), ("甲辰", None, "天上东")]

# ---------------- 表九：十二星所属（PDF 108 下栏），照原刻句读 ----------------
SHIERXING = [("建", "计（都）"), ("除", "月"), ("满", "罗（睺）"), ("平", "火"), ("定", "金"), ("执", "水"),
             ("破", "土"), ("危", "（太）阳"), ("成", "土"), ("收", "炁"), ("开", "金"), ("闭", "孛")]

# ---------------- 表十：翻化（PDF 87 上栏） ----------------
FANHUA = {"元": "元", "武": "贪", "贪": "破", "破": "廉", "廉": "武"}
# B050 七层斗首例（坐乾，庚午年己丑月甲申日乙亥时）前三层：天、地、人
B050_EX = {"庚午": "武贪贪", "己丑": "廉武武", "甲申": "廉武武", "乙亥": "武贪贪"}


def build(root):
    errs, notes = [], []
    out = {}
    src = lambda pages: {"book": "B011《新增象吉备要通书》康熙六十年二思堂刻本 卷二 斗首", "pdf": PDF,
                         "sha256_prefix": SHA8, "pdf_pages": pages, "check": "已逐格对图（110 dpi 全页＋210–400 dpi 放大）"}

    # 表一
    rows = []
    for i, (s, w) in enumerate(SHUANGSHAN):
        if s != SHAN[i] or w != shan_wx(i):
            errs.append(f"双山五行 {s}{w} 与起例不合")
        rows.append({"shan": s, "wuxing": w})
    out["shuangshan"] = ({**{"_source": src("74"), "_review": REVIEW, "_script": SCRIPT}, "changed_cells": 0, "rows": rows},
                         ["山\t五行"] + [f"{r['shan']}\t{r['wuxing']}" for r in rows])

    # 表二
    rows, changed, n_cells = [], 0, 0
    for i, (s, hw, cells) in enumerate(DINGJU_PRINTED):
        n_cells += 1 + len(cells)
        head_val = hw
        fx = DINGJU_FIX.get((s, -1))
        if fx:
            head_val, changed = fx[0], changed + 1
        if head_val != shan_wx(i):
            errs.append(f"立成定局 {s} 行首 {head_val} 不合")
        r = {"shan": s, "shan_wuxing_printed": hw, "shan_wuxing": head_val, "cells": []}
        if fx:
            r["shan_wuxing_note"] = fx[1]
        for p, c in enumerate(cells):
            val, note = c, None
            fx = DINGJU_FIX.get((s, p))
            if fx:
                val, note, changed = fx[0], fx[1], changed + 1
            st, el = cell(p, i)
            if val != st + el:
                errs.append(f"立成定局 {s}/{PAIRS[p]} {val} ≠ 推算 {st}{el}")
            d = {"gan": PAIRS[p], "printed": c, "value": val, "star": STAR_FULL[val[0]], "wuxing": val[1]}
            if note:
                d["note"] = note
            r["cells"].append(d)
        rows.append(r)
    if n_cells != 72:
        errs.append(f"立成定局格数 {n_cells}")
    txt = ["山\t山五行\t" + "\t".join(PAIRS)] + [
        f"{r['shan']}\t{r['shan_wuxing']}\t" + "\t".join(c["value"] + ("*" if c["value"] != c["printed"] else "") for c in r["cells"]) for r in rows]
    txt.append("（* 为整理者据推法改定之格；原刻见 json printed）")
    out["yuanchen-dingju"] = ({"_source": src("75"), "_review": REVIEW, "_script": SCRIPT,
                               "rule": "星名：本山五行为我，天干化气为他；同元辰、我生廉子、我克武财、生我贪官、克我破鬼。五行：五鼠遁至本山地支所得天干之化气（PDF 89「俱以四柱干头起五子元遁至本山止」）。",
                               "cells_total": n_cells, "changed_cells": changed, "rows": rows}, txt)

    # 表三
    rows, n_notes = [], 0
    for w, items in WUQI_PRINTED.items():
        i = WX.index(w)  # 该组第一座山
        for p, (v, nt) in enumerate(items):
            st, el = cell(p, i)
            if v[0] != st or v[2] != el:
                errs.append(f"五炁立成 {w}山/{PAIRS[p]} {v} ≠ {st}{el}")
            if nt:
                n_notes += 1
                if NOTE_STAR[nt] != rel_star(w, el):
                    errs.append(f"五炁立成小注 {w}山/{PAIRS[p]} {nt} 与人层 {rel_star(w, el)} 不合")
            rows.append({"shan_wuxing": w, "shan": [s for k, s in enumerate(SHAN) if shan_wx(k) == w],
                         "gan": PAIRS[p], "printed": v, "note_printed": nt,
                         "renceng_star": STAR_FULL[rel_star(w, el)]})
    out["wuqi-licheng"] = ({"_source": src("88"), "_review": REVIEW, "_script": SCRIPT,
                            "note": "小注为人层星（所注五行对山五行论）；火山组无小注，木山甲己格无小注。土山戊癸格小注「化木」之「木」刻近水，据推法读木。",
                            "cells_total": len(rows) + n_notes, "changed_cells": 0, "rows": rows},
                           ["山五行\t天干\t星五行\t小注"] + [f"{r['shan_wuxing']}\t{r['gan']}\t{r['printed']}\t{r['note_printed'] or ''}" for r in rows])

    # 表四
    rows = []
    for p, pair in enumerate(PAIRS):
        exp = sorted(dun_gan(p, ZHI.index(s[1])) + s[1] for i, s in enumerate(SHAN) if cell(p, i)[0] == "元")
        got = YUANCHEN_MING[pair]
        if sorted(got) != exp or not all(legal_gz(g) for g in got):
            errs.append(f"命犯元辰 {pair} {got} ≠ {exp}")
        rows.append({"year_gan": pair, "ming": got, "yuanchen_shan": [s for i, s in enumerate(SHAN) if cell(p, i)[0] == "元"]})
    out["yuanchen-ming"] = ({"_source": src("77, 82"), "_review": REVIEW, "_script": SCRIPT,
                             "rule": "各年干之元辰山，以五鼠遁所得干支为忌命；修造忌生命，安葬忌亡命。",
                             "cells_total": sum(len(r["ming"]) for r in rows), "changed_cells": 0, "rows": rows},
                            ["年干\t忌命\t元辰山"] + [f"{r['year_gan']}\t{'、'.join(r['ming'])}\t{'、'.join(r['yuanchen_shan'])}" for r in rows])

    # 表五
    rows, n_two = [], 0
    for w, z, said, quote in XINGSHUAI:
        calc = CS12[(ZHI.index(z) - ZHI.index(CS_START[w])) % 12]
        r = {"wuxing": w, "zhi": z, "book": said, "quote": quote, "changsheng": calc}
        if calc != said:
            nt = XINGSHUAI_NOTE.get((w, z))
            if not nt:
                errs.append(f"元辰兴衰 {w}{z} 书 {said} ≠ 长生 {calc}")
            else:
                r["note"], n_two = nt, n_two + 1
        rows.append(r)
    out["yuanchen-xingshuai"] = ({"_source": src("82–83"), "_review": REVIEW, "_script": SCRIPT,
                                  "rule": "十二长生，土随水生申；金生巳，木生亥，火生寅。",
                                  "cells_total": len(rows), "changed_cells": 0, "rows": rows},
                                 ["五行\t地支\t书\t长生\t原文"] + [f"{r['wuxing']}\t{r['zhi']}\t{r['book']}\t{r['changsheng']}\t{r['quote']}" for r in rows])

    # 表六
    rows, changed, n_cells, expect_bad = [], 0, 0, 0
    for no, pdf, shan, gz, se in KELI:
        i = SHAN.index(shan)
        gz, se = list(gz), list(se)
        r = {"no": no, "pdf": pdf, "shan": shan, "shan_wuxing": shan_wx(i), "printed": [], "pillars": []}
        for k in range(4):
            r["printed"].append({"gz": gz[k], "star_wuxing": se[k]})
            fx_g, fx_e = KELI_FIX.get((no, k, "gz")), KELI_FIX.get((no, k, "el"))
            note = None
            for fx, part in ((fx_g, "gz"), (fx_e, "el")):
                if fx and fx[0] in ("fix", "add"):
                    changed += 1
                    if part == "gz":
                        gz[k] = fx[1]
                        if se[k] is None:
                            p_ = pair_of(gz[k][0])
                            st, el = cell(p_, i)
                            se[k] = st + el
                    else:
                        se[k] = se[k][0] + fx[1]
                if fx:
                    note = fx[2]
            n_cells += 2
            if not legal_gz(gz[k]):
                errs.append(f"课例{no} 柱{k} {gz[k]} 非法干支")
            st, el = cell(pair_of(gz[k][0]), i)
            ok = se[k] == st + el
            keep = (fx_e and fx_e[0] == "keep")
            if not ok and not keep:
                errs.append(f"课例{no} 柱{k} {gz[k]} {se[k]} ≠ 推算 {st}{el}")
            if not ok and keep:
                expect_bad += 1
            d = {"gz": gz[k], "star": STAR_FULL[se[k][0]], "wuxing": se[k][1], "calc": st + el}
            if note:
                d["note"] = note
            r["pillars"].append(d)
        y, m, dd, h = gz
        okm = wuhu_month_gan(y[0], m[1]) == m[0]
        okh = wushu_hour_gan(dd[0], h[1]) == h[0]
        r["wuhu_ok"], r["wushu_ok"] = okm, okh
        if not (okm and okh):
            if KELI_FIX.get((no, 1, "gz"), ("",))[0] == "keep":
                expect_bad += 1
            else:
                errs.append(f"课例{no} 遁干不合：月 {okm} 时 {okh}")
        rows.append(r)
    out["keli"] = ({"_source": src("85–106"), "_review": REVIEW, "_script": SCRIPT,
                    "rule": "各柱星名、五行按立成定局复算；月柱按五虎遁、时柱按五鼠遁核。",
                    "cells_total": n_cells, "changed_cells": changed, "rows": rows},
                   ["课\tPDF\t山\t年\t月\t日\t时"] + [f"{r['no']}\t{r['pdf']}\t{r['shan']}\t" + "\t".join(p["gz"] + p["star"] + p["wuxing"] for p in r["pillars"]) for r in rows])
    notes.append(f"课例：{len(rows)} 课 {n_cells} 格，改定 {changed} 处，按结论保留不合 {expect_bad} 处（课例四柱序 1、课例二十三五行 4）")

    # 表七
    rows, seen = [], []
    for yao, items in DENGYUAN.items():
        names = "".join(n[0] for n, *_ in items)
        if sorted(names) != sorted(QIYAO_SONG[yao]):
            errs.append(f"登垣 {yao} 组宿名 {names} 与 PDF 107 歌 {QIYAO_SONG[yao]} 不合")
        zs = {z for _, z, *_ in items}
        for n, z, pdf, nt in items:
            if n not in XIU28 or n[1] != yao:
                errs.append(f"宿名 {n} 与通行二十八宿七曜不合")
            seen.append(n)
            d = {"qiyao": yao, "xiu": n, "dengyuan_zhi": z, "pdf": pdf, "note_printed": nt}
            if n in DENGYUAN_FIX:
                d["note"] = DENGYUAN_FIX[n]
            rows.append(d)
        if zs not in ({"子", "午", "卯", "酉"}, {"寅", "申", "丑", "未"}, {"辰", "戌", "巳", "亥"}):
            errs.append(f"登垣 {yao} 组日支 {zs} 不成四正／四生墓之组")
    if sorted(seen) != sorted(XIU28):
        errs.append("登垣表未覆盖二十八宿")
    out["qin-dengyuan"] = ({"_source": src("94–107"), "_review": REVIEW, "_script": SCRIPT,
                            "qiyao_name": QIYAO_NAME, "cells_total": len(rows) * 2, "changed_cells": len(DENGYUAN_FIX), "rows": rows},
                           ["七曜\t宿\t登垣日\tPDF\t注"] + [f"{r['qiyao']}\t{r['xiu']}\t{r['dengyuan_zhi']}\t{r['pdf']}\t{r['note_printed']}" for r in rows])

    # 表八
    rows = []
    b007 = {g: (n, d) for g, n, d in HESHEN_B007}
    n_diff = 0
    for g, n, d in HESHEN_PRINTED:
        if not legal_gz(g):
            errs.append(f"鹤神 {g} 非法")
        ref = b007.get(g)
        same = ref is not None and ref[1] in d and (n is None or n == ref[0])
        r = {"start_gz": g, "days_printed": n, "fang_printed": d, "b007": ref and {"days": ref[0], "fang": ref[1]}}
        if not same and not d.startswith("下地（"):
            n_diff += 1
            r["conclusion"] = "据他书 B007《协纪辨方书》卷三 p151–153 引《田家五行》及附鹤神图改作" + (f"「{ref[1]}」{ref[0] or ''}日" if ref else "（B007 无此起日；原刻「癸未」当作「癸巳」，壬午西北下脱「戊子转正北」一句）")
        rows.append(r)
    out["heshen"] = ({"_source": src("103"), "_review": REVIEW, "_script": SCRIPT,
                      "cells_total": len(rows) * 3, "changed_cells": n_diff, "rows": rows},
                     ["起日\t日数\t方位（原刻）\tB007"] + [f"{r['start_gz']}\t{r['days_printed'] or ''}\t{r['fang_printed']}\t{(r['b007'] or {}).get('fang', '')}" for r in rows])
    notes.append(f"鹤神：与 B007 不合 {n_diff} 处，均据 B007 改定")

    # 表九
    out["shierxing"] = ({"_source": src("108"), "_review": REVIEW, "_script": SCRIPT,
                         "note": "十二建配十一曜，照原刻句读；原刻缺木曜、土金各二，无从核定，两存。",
                         "cells_total": 24, "changed_cells": 0, "rows": [{"jian": j, "yao": y} for j, y in SHIERXING]},
                        ["建除\t曜"] + [f"{j}\t{y}" for j, y in SHIERXING])
    if [j for j, _ in SHIERXING] != list("建除满平定执破危成收开闭"):
        errs.append("十二星次序不合")

    # 表十 + B050 互核
    for gz, layers in B050_EX.items():
        st, el = cell(pair_of(gz[0]), SHAN.index("乾亥"))
        tian, di, ren = layers
        if tian != st or di != FANHUA[st] or ren != rel_star("火", el):
            errs.append(f"B050 例 {gz} 天地人 {layers} 与本卷 {st}{FANHUA[st]}{rel_star('火', el)} 不合")
    out["fanhua"] = ({"_source": src("87"), "_review": REVIEW, "_script": SCRIPT,
                      "note": "B050《剋择讲义》七层斗首地层同此，另有「元化武（只两柱是元）」一条，本书无。",
                      "cells_total": 10, "changed_cells": 0, "rows": [{"from": STAR_FULL[a], "to": STAR_FULL[b]} for a, b in FANHUA.items()]},
                     ["本星\t翻化"] + [f"{STAR_FULL[a]}\t{STAR_FULL[b]}" for a, b in FANHUA.items()])
    notes.append("B050 七层斗首例（坐乾，庚午、己丑、甲申、乙亥）天、地、人三层 12 格与本卷立成定局＋翻化逐格互核")

    data = Path(root) / "docs/sources/data"
    total_cells = total_changed = 0
    for name, (obj, txt) in out.items():
        (data / f"B011-kx-j02-{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        (data / f"B011-kx-j02-{name}.txt").write_text("\n".join(txt) + "\n", encoding="utf-8")
        total_cells += obj.get("cells_total", len(obj.get("rows", [])) * 2)
        total_changed += obj.get("changed_cells", 0)
    print(f"表 {len(out)} 张，共 {total_cells} 格，改定 {total_changed} 格")
    for n in notes:
        print(n)
    if errs:
        print("自检失败：")
        for e in errs:
            print("  ", e)
        return 1
    print("自检通过：立成定局 60 格＋行首 12、五炁立成 25 格＋小注 19、命犯元辰、长生、课例遁干、登垣七曜、鹤神、B050 互核")
    return 0


if __name__ == "__main__":
    sys.exit(build(sys.argv[1] if len(sys.argv) > 1 else "."))
