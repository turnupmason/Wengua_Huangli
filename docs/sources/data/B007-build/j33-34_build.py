# Build j33-34.json (tables of 协纪 卷33-34). Run: python -I -W ignore j33-34_build.py
import json, re, sys
from importlib import util
HERE = __file__.replace("\\", "/").rsplit("/", 1)[0]
spec = util.spec_from_file_location("so", HERE + "/j33-34_sunocr.py"); so = util.module_from_spec(spec); spec.loader.exec_module(so)
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
NAYIN = "海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
NY = {JZ[i]: NAYIN[i // 2] for i in range(60)}
EL = {n: n[-1] for n in NAYIN}
KE = {"金": "木", "木": "土", "土": "水", "水": "火", "火": "金"}  # x 克 KE[x]
tables = []
# --- [4405] 葬日纳音克化命纳音且地支相冲
src = open(HERE.replace("notes2", "juan") + "/j33.txt", encoding="utf-8").read().split("\n")
i0 = next(i for i, l in enumerate(src) if l.startswith("[4405] <表"))
cells = []
for l in src[i0 + 1:]:
    if l.strip() == "</表>": break
    cells += [c.strip() for c in l.strip().strip("|").split("|")]
rows = {}
for n, c in enumerate(cells):
    m = re.match(r"(..)忌(..)", c)
    ming, day = m.group(1), m.group(2)
    exp_day = next(g + Z[(Z.index(JZ[n][1]) + 6) % 12] for g in G
                   if (g + Z[(Z.index(JZ[n][1]) + 6) % 12]) in NY and KE[EL[NY[g + Z[(Z.index(JZ[n][1]) + 6) % 12]]]] == EL[NY[JZ[n]]])
    r = {"printed": c, "化命": JZ[n], "忌日": exp_day if day != exp_day else day}
    if ming != JZ[n]: r["note"] = f"OCR/print 命 {ming} -> {JZ[n]} (60甲子 order)"
    if day != exp_day: r["note"] = (r.get("note", "") + f"; printed 忌 {day} does not fit rule; rule gives {exp_day}").lstrip("; ")
    rows[JZ[n]] = r
tables.append({"table": "葬日纳音克化命纳音而地支相冲（化命忌日）", "block": 4405, "juan": 33,
               "cols": ["化命(亡者生年干支)", "忌日干支"], "rule": "忌日地支 = 化命地支之冲；忌日纳音五行克化命纳音五行（五干中唯一）",
               "layout": "printed 3 per row, 60甲子 order row-major", "rows": rows})
# --- 太阳到方时刻表
cols = list(so.REC.keys())
rows = {}
for d in so.DIRS:
    rows[d] = {}
    for col in cols:
        v, st = so.REC[col][d]
        cell = so.result[col][d]
        rows[d][col] = {"ocr": cell["ocr"], "value": so.fmt(v) if v is not None else None, "status": st,
                        "recomputed": so.fmt(cell["comp"]), "diff_min": (v - cell["comp"] + 720) % 1440 - 720 if v is not None else None}
    rows[d]["夏至"] = {"ocr": None, "value": None, "status": "not in text layer (image?)", "recomputed": so.fmt(so.tomin(so.sun.table()["夏至"][d]))}
rows["午"]["夏至"].update(value="午初三05", status="from text [4705] worked example")
rows["丁"]["夏至"].update(value="午正初10", status="from text [4705] worked example")
tables.append({"table": "太阳到方时刻表（京师北极出地三十九度五十五分）", "block": [4774, 4778, 4812, 4818], "juan": 34,
               "cols": ["地平方位(太阳入此方之时刻)"] + cols + ["夏至"],
               "value_format": "时(X初/X正) + 刻(初一二三) + 分(00-14); apparent solar time; time when the sun's azimuth enters the 15° sector of that direction",
               "note": ("OCR columns parsed per row; 节气 pairs share one column (same declination). Reconstruction uses the book's own symmetry "
                        "t(dir k)+t(dir 25-k)=24h (pairs 子癸 丑壬 艮亥 寅乾 甲戌 卯辛 乙酉 辰庚 巽申 巳坤 丙未 午丁, ±1 min rounding) plus a recomputation "
                        "(φ=39°55', ε=23°29'30\"; script j33-34_sun.py) to choose among OCR-ambiguous strokes. status: ok = OCR reading taken; corrected = one "
                        "OCR stroke/初正 or unreadable minutes restored from the symmetric partner; corrected? = both partners needed correction (doubtful); "
                        "supplied = cell missing in OCR (亥 row of table [4778]) restored from partner. 夏至 column absent from the text layer."),
               "rows": rows})
# --- inline lists of the original text (small lookup tables)
inline = [
 {"table": "年天喜方", "block": 4414, "juan": 33, "cols": ["年支", "天喜方"], "rows": dict(zip(Z, "酉申未午巳辰卯寅丑子亥戌"))},
 {"table": "天罡四煞（本命煞）", "block": [4384, 4385], "juan": 33, "cols": ["生年三合", "忌年月日时支", "忌作之向"],
  "rows": {"寅午戌(火)": ["丑", "甲乙庚辛"], "申子辰(水)": ["未", "甲乙庚辛"], "巳酉丑(金)": ["辰", "丙丁壬癸"], "亥卯未(木)": ["戌", "丙丁壬癸"]},
  "note": "凶 = 用该支(年月日时任一)且作该四向；原注：二者俱犯乃凶（又云犯一个字亦凶，文自相出入）"},
 {"table": "天吏日（三合死地）", "block": 4672, "juan": 34, "cols": ["月", "忌日支"], "rows": {"寅午戌": "酉", "亥卯未": "午", "申子辰": "卯", "巳酉丑": "子"}},
 {"table": "荒芜日（宗镜）", "block": 4675, "juan": 34, "cols": ["季", "荒芜支", "宗镜每月只忌"],
  "rows": {"春": ["巳酉丑", "正巳 二酉 三丑"], "夏": ["申子辰", "四申 五子 六辰"], "秋": ["亥卯未", "七亥 八卯 九未"], "冬": ["寅午戌", "十寅 十一午 十二戌"]},
  "note": "夏秋冬按「三季仿此」推出；按语否定「一月只忌一字」"},
 {"table": "四废荒芜相兼日", "block": 4676, "juan": 34, "cols": ["季", "日支"], "rows": {"春": "酉", "夏": "子", "秋": "卯", "冬": "午"}},
 {"table": "四大吉时（宗镜；按语谓误以四煞没时为神藏煞没）", "block": 4700, "juan": 34, "cols": ["月", "时(二十四山名)"],
  "rows": {"孟月(寅申巳亥)": "甲丙庚壬", "仲月(子午卯酉)": "艮巽坤乾", "季月(辰戌丑未)": "乙辛丁癸"}},
 {"table": "得令得禄日（上吉）", "block": 4670, "juan": 34, "cols": ["月", "日干", "等第"],
  "rows": {"寅": ["甲", "得令得禄"], "卯": ["乙", "得令得禄"], "巳": ["丙", "得令得禄"], "午": ["丁", "得令得禄"], "申": ["庚", "得令得禄"],
           "酉": ["辛", "得令得禄"], "亥": ["壬", "得令得禄"], "子": ["癸", "得令得禄"], "辰": ["戊", "得令不得禄 中吉"], "戌": ["戊", "得令不得禄 中吉"],
           "丑": ["己", "得令不得禄 中吉"], "未": ["己", "得令不得禄 中吉"]}},
 {"table": "月令旺相日", "block": 4668, "juan": 34, "cols": ["月", "旺", "相"],
  "rows": {"寅卯": ["甲乙寅卯", "丙丁巳午"], "巳午": ["丙丁巳午", "戊己辰戌丑未"], "申酉": ["庚辛申酉", "壬癸亥子"], "亥子": ["壬癸亥子", "甲乙寅卯"],
           "辰戌丑未": ["戊己", "庚辛申酉"]}},
 {"table": "转煞（宗镜）", "block": 4668, "juan": 34, "cols": ["月", "日支"], "rows": {"二月": "卯", "五月": "午", "八月": "酉", "十一月": "子"},
  "note": "宗镜自注古人葬课四卯四午四酉不忌"},
 {"table": "月金匮方", "block": 4624, "juan": 34, "cols": ["月", "方"], "rows": {"寅午戌": "午", "巳酉丑": "酉", "申子辰": "子", "亥卯未": "卯"}},
 {"table": "三煞方与制煞三合局（宗镜）", "block": 4552, "juan": 34, "cols": ["三煞所在", "五行", "制用月日时"],
  "rows": {"巳午未(南)": ["火", "申子辰"], "寅卯辰(东)": ["木", "巳酉丑"], "申酉戌(西)": ["金", "寅午戌"], "亥子丑(北)": ["水", "无土局不能制；忌辰戌丑未相冲"]}},
 {"table": "巡山罗喉位", "block": [4603, 4606], "juan": 34, "cols": ["年", "位", "与太岁同宫"],
  "rows": {"子": ["癸", True], "丑": ["艮", True], "寅": ["甲", False], "卯": ["乙", True], "辰": ["巽", True], "巳": ["丙", False],
           "午": ["丁", True], "未": ["坤", True], "申": ["庚", False], "酉": ["辛", True], "戌": ["乾", True], "亥": ["壬", False]},
  "note": "原文只举寅甲巳丙申庚亥壬（不同宫）与子癸丑艮戌乾（同宫）；其余按「太岁前一位」推，白话本列出卯乙辰巽午丁未坤酉辛（同宫）"},
 {"table": "大月建与本月建同宫（还位）之月", "block": 4652, "juan": 34, "cols": ["年支", "月"],
  "rows": {"子午卯酉": "正月、七月", "辰戌丑未": "八月、九月", "寅申巳亥": "十一月"}},
]
tables += inline
json.dump(tables, open(HERE + "/j33-34.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
sys.stdout.reconfigure(encoding="utf-8")
print("tables:", len(tables))
for t in tables[0]["rows"].values():
    if "note" in t: print(t)
