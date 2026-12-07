"""B090《罗经解定》卷一（PDF p015–p036）可机读表：生成 + 自检。

用法：python -I build_juan1_tables.py <输出json>
- 「录」= 逐格照扫描本看图转录；「推」= 按书中所述推法用程序推出。
- 凡书中同时有转录表与推法者，断言两者逐格一致（防转录错）。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, sys

SHAN24 = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"  # 顺时针
assert len(SHAN24) == 24 and len(set(SHAN24)) == 24

# 三爻，自下而上，1=阳
GUA = {"乾": (1, 1, 1), "兑": (1, 1, 0), "离": (1, 0, 1), "震": (1, 0, 0),
       "巽": (0, 1, 1), "坎": (0, 1, 0), "艮": (0, 0, 1), "坤": (0, 0, 0)}
BY_LINES = {v: k for k, v in GUA.items()}
ORDER8 = "兑震坤坎巽艮离乾"  # 书中表行序


def flip(g, i):  # i: 0下 1中 2上
    l = list(GUA[g]); l[i] ^= 1
    return BY_LINES[tuple(l)]


def chain(g, steps):
    out = []
    for s in steps:
        g = flip(g, s); out.append(g)
    return out


# p019-p022 翻卦（乾→兑上→震中→坤下→坎中→巽上→艮中→离下→乾中）
FAN_STEPS = [2, 1, 0, 1, 2, 1, 0]

# ---- 录：p022 天地卦（一名本宫卦、大八卦）列：生气 天医 绝体 游魂 五鬼 福德 绝命 ----
TIANDI_COLS = ["生气", "天医", "绝体", "游魂", "五鬼", "福德", "绝命"]
TIANDI = {"兑": "乾离艮巽坎坤震", "震": "离乾巽艮坤坎兑", "坤": "艮巽乾离震兑坎",
          "坎": "巽艮离乾兑震坤", "巽": "坎坤震兑乾离艮", "艮": "坤坎兑震离乾巽",
          "离": "震兑坎坤艮巽乾", "乾": "兑震坤坎巽艮离"}
# ---- 录：p023 辅星卦（一名洞明卦）列：辅弼 武曲 破军 廉贞 贪狼 巨门 禄存 文曲 ----
FU_COLS = ["辅弼", "武曲", "破军", "廉贞", "贪狼", "巨门", "禄存", "文曲"]
# 原表：横排星名（右起定局、辅弼…文曲），每格自右而左对应定局 兑震坤坎巽艮离乾；此处按卦转置。
FUXING = {"兑": "兑震坤坎巽艮离乾", "震": "震兑坎坤艮巽乾离", "坤": "坤坎震兑离乾巽艮",
          "坎": "坎坤兑震乾离艮巽", "巽": "巽艮离乾兑震坤坎", "艮": "艮巽乾离震兑坎坤",
          "离": "离乾巽艮坤坎兑震", "乾": "乾离艮巽坎坤震兑"}
# 辅星卦推法（本段自归纳，书未明言）：各星与本卦的爻变（下,中,上）固定。
FU_XOR = {"辅弼": (0, 0, 0), "武曲": (0, 1, 0), "破军": (1, 1, 0), "廉贞": (1, 0, 0),
          "贪狼": (1, 0, 1), "巨门": (1, 1, 1), "禄存": (0, 1, 1), "文曲": (0, 0, 1)}
# 印本坤、坎两列的破军/廉贞与上述推法互换（疑印误或另有口径），如实保留，下面单列断言。
FU_ANOMALY = {("坤", "破军"), ("坤", "廉贞"), ("坎", "破军"), ("坎", "廉贞")}
# ---- 录：p024 八宅番卦 列：生气 五鬼 延年 六煞 祸害 天医 绝命 伏位 ----
BAZHAI_COLS = ["生气", "五鬼", "延年", "六煞", "祸害", "天医", "绝命", "伏位"]
BAZHAI_STAR = {"生气": "贪狼木", "五鬼": "廉贞火", "延年": "武曲金", "六煞": "文曲水",
               "祸害": "禄存土", "天医": "巨门土", "绝命": "破军金"}
BAZHAI = {"兑": "乾离艮巽坎坤震兑", "震": "离乾巽艮坤坎兑震", "坤": "艮巽乾离震兑坎坤",
          "坎": "巽艮离乾兑震坤坎", "巽": "坎坤震兑乾离艮巽", "艮": "坤坎兑震离乾巽艮",
          "离": "震兑坎坤艮巽乾离", "乾": "兑震坤坎巽艮离乾"}

for g in ORDER8:
    assert len(TIANDI[g]) == 7 and len(FUXING[g]) == 8 and len(BAZHAI[g]) == 8
    assert list(TIANDI[g]) == chain(g, FAN_STEPS), ("天地卦", g)
    for col, x in zip(FU_COLS, FUXING[g]):
        want = BY_LINES[tuple(a ^ b for a, b in zip(GUA[g], FU_XOR[col]))]
        assert (x == want) != ((g, col) in FU_ANOMALY), ("辅星卦", g, col, x, want)
    assert sorted(FUXING[g]) == sorted(ORDER8)
    assert BAZHAI[g][:7] == TIANDI[g] and BAZHAI[g][7] == g, ("八宅番卦与天地卦同序", g)
    assert sorted(BAZHAI[g]) == sorted(ORDER8)

# p020 阴宅掌诀（天父=乾伏位，地母=坤伏位）对照
ZHANG = {"乾": {"乾": "弼", "离": "破军", "兑": "贪", "震": "巨门", "巽": "廉", "艮": "武曲", "坎": "文", "坤": "禄存"},
         "坤": {"坤": "辅", "巽": "巨门", "震": "廉", "乾": "禄存", "艮": "贪", "兑": "武曲", "离": "文", "坎": "破军"}}
STAR_OF = dict(zip(TIANDI_COLS, ["贪", "巨", "禄", "文", "廉", "武", "破"]))
for ben, m in ZHANG.items():
    for col, g in zip(TIANDI_COLS, TIANDI[ben]):
        assert m[g].startswith(STAR_OF[col]), (ben, col, g, m[g])

# ---- p018-p019 纳甲九星（地母卦取之，坤卦对宫起贪狼）----
NAJIA9 = [("艮丙", "贪狼", "木"), ("巽辛", "巨门", "土"), ("乾甲", "禄存", "土"),
          ("午壬寅戌", "文曲", "水"), ("卯庚亥未", "廉贞", "火"), ("酉丁巳丑", "武曲", "金"),
          ("子癸申辰", "破军", "金"), ("坤乙", "辅弼", None)]
najia_map = {s: (star, wx) for ss, star, wx in NAJIA9 for s in ss}
assert sorted(najia_map) == sorted(SHAN24)

# ---- p031-p032 三合九星：起点贪狼，二十四山顺行，八星三匝 ----
SANHE_STARS = "贪巨禄文廉武破辅"
SANHE = {"土水局": ("乾甲午壬寅戌", "坤"), "金局": ("艮丙卯庚亥未", "巽"),
         "木局": ("巽辛酉丁巳丑", "乾"), "火局": ("坤乙子癸申辰", "艮")}
sanhe_out = {}
for ju, (zuo, start) in SANHE.items():
    i0 = SHAN24.index(start)
    ring = {SHAN24[(i0 + k) % 24]: SANHE_STARS[k % 8] for k in range(24)}
    sanhe_out[ju] = {"坐山": list(zuo), "起贪狼": [SHAN24[(i0 + 8 * k) % 24] for k in range(3)], "环": ring}
assert sanhe_out["土水局"]["起贪狼"] == list("坤壬乙")
assert sanhe_out["金局"]["起贪狼"] == list("巽庚癸")
assert sanhe_out["木局"]["起贪狼"] == list("乾甲丁")
assert sanhe_out["火局"]["起贪狼"] == list("艮丙辛")
# 与图外环可辨字核对（p032 下沿）
for ju, seen in {"土水局": "壬贪子巨癸禄丑文艮廉寅武", "金局": "子辅癸贪丑巨艮禄",
                 "木局": "壬禄子文癸廉丑武艮破", "火局": "壬廉子武癸破丑辅艮贪"}.items():
    for k in range(0, len(seen), 2):
        assert sanhe_out[ju]["环"][seen[k]] == seen[k + 1], (ju, seen[k:k + 2])
assert sorted({s for ju in SANHE.values() for s in ju[0]}) == sorted(SHAN24)

# ---- p033-p034 四墓九星（洪范五行；贪文武弼巨辅廉破禄；养位起）----
# 水土局逐位照录：
SIMU_SHUITU = {"贪狼": "未坤申庚", "文曲": "酉辛戌乾", "武曲": "亥壬子", "右弼": "癸", "巨门": "丑",
               "左辅": "艮", "廉贞": "寅甲卯乙", "破军": "辰巽", "禄存": "巳丙午丁"}
SIMU_ORDER = ["贪狼", "文曲", "武曲", "右弼", "巨门", "左辅", "廉贞", "破军", "禄存"]
SIMU_LEN = [len(SIMU_SHUITU[s]) for s in SIMU_ORDER]
assert sum(SIMU_LEN) == 24


def simu(yang_zhi):
    i = SHAN24.index(yang_zhi); out = {}
    for s, n in zip(SIMU_ORDER, SIMU_LEN):
        out[s] = SHAN24[i:i + n] if i + n <= 24 else SHAN24[i:] + SHAN24[:i + n - 24]
        i = (i + n) % 24
    return out


assert simu("未") == SIMU_SHUITU  # 水土长生申，养在未
HONGFAN = {"水": "甲寅辰巽申辛戌坎", "土": "丑未坤庚癸", "金": "兑丁乾亥", "木": "艮震巳", "火": "离壬丙乙"}
assert sum(len(v) for v in HONGFAN.values()) == 24
simu_out = {"土水局（录）": SIMU_SHUITU, "金局（推，养辰）": simu("辰"),
            "木局（推，养戌）": simu("戌"), "火局（推，养丑）": simu("丑")}

# ---- p036 净阴净阳 ----
JINGYIN = "亥丑艮卯巽巳丙丁未庚酉辛"
JINGYANG = "壬子癸寅甲乙辰午坤申戌乾"
assert sorted(JINGYIN + JINGYANG) == sorted(SHAN24)
XIANG_DENG = [["丙", "丁"], ["庚", "辛"], ["艮", "巽"], ["亥", "卯", "酉"], ["丑", "未", "巳", "诸阳向"]]

# ---- p015 先天/后天消亡水 ----
XIANTIAN = {"乾": "正南", "坤": "正北", "离": "正东", "坎": "正西", "兑": "东南", "震": "东北", "巽": "西南", "艮": "西北"}
HOUTIAN = {"离": "正南", "坎": "正北", "震": "正东", "兑": "正西", "巽": "东南", "艮": "东北", "坤": "西南", "乾": "西北"}
XIAO = {XIANTIAN[g]: HOUTIAN[g] for g in GUA}  # 先天破后天=消
WANG = {HOUTIAN[g]: XIANTIAN[g] for g in GUA}  # 后天破先天=亡
assert XIAO == {"正南": "西北", "正北": "西南", "正东": "正南", "正西": "正北",
                "东南": "正西", "东北": "正东", "西南": "东南", "西北": "东北"}
assert WANG == {"正北": "正西", "东北": "西北", "正东": "东北", "东南": "西南",
                "正南": "正东", "西南": "正北", "正西": "东南", "西北": "正南"}

data = {
    "source": {"书名": "罗经解定", "著者": "前溪胡国桢慎庵父（卷端题署）", "校勘者": "江甯秦慎安（版权页）",
               "版本": "上海文明书局 民国十五年（1926）五月出版发行 全二册 扫描本", "台账": "B090"},
    "pages": "PDF p015–p036（卷一 版心九–三〇）",
    "note": "「录」逐格看图转录；「推」按书中推法程序推出；凡两者并存处已断言逐格一致。AI 录入整理；创始人 2026-12-06 授权默认审定。",
    "二十四山顺序": list(SHAN24),
    "先天破后天_消_水自_流向": XIAO, "后天破先天_亡_水自_流向": WANG,
    "纳甲九星_p018": {s: {"星": najia_map[s][0], "五行": najia_map[s][1]} for s in SHAN24},
    "天地卦_p022_录": {"列": TIANDI_COLS, "行": {g: list(TIANDI[g]) for g in ORDER8}},
    "阴宅掌诀_p020": ZHANG,
    "辅星卦_p023_录": {"列": FU_COLS, "行": {g: list(FUXING[g]) for g in ORDER8},
                   "注": "坤、坎两列破军/廉贞与其余六列的爻变规律互换，照印本保留，疑印误"},
    "八宅番卦_p024_录": {"列": BAZHAI_COLS, "星": BAZHAI_STAR, "行": {g: list(BAZHAI[g]) for g in ORDER8},
                     "东四宅": list("震巽坎离"), "西四宅": list("乾坤艮兑")},
    "三合九星_p031_推": sanhe_out,
    "四墓九星_p034": {"洪范五行": HONGFAN, "星序": SIMU_ORDER, "局": simu_out},
    "净阴净阳_p036": {"阴": list(JINGYIN), "阳": list(JINGYANG), "向五等": XIANG_DENG,
                    "纳甲三合上格向": {"乾": "甲", "坤": "乙", "艮": "丙", "巽": "辛", "兑": "丁", "震": "庚", "离": "壬", "坎": "癸",
                                  "亥": "未", "巳": "丑", "寅": "戌", "申": "辰"}},
}
with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print("ok")
