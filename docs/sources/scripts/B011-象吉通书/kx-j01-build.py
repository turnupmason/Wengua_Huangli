#!/usr/bin/env python3
"""B011《象吉通书》康熙本卷一（天文历法，PDF 28–73）机读表生成与自检。代号 j01。

用法：python3 -X utf8 -P -E kx-j01-build.py <仓库根>
- 表格照原刻逐格录入（printed），整理者改定的格另记 value 与 note；
- 生成 docs/sources/data/B011-kx-j01-<表名>.json 与同名 .txt；
- 自检：格数；干支／方位合法；月行 13 又 7/19 度逐日复算；斗母太阴按「太阳所到之宫起初一、
  逆行十二宫」逐格复算；时宪／大统逐日躔度逐日递进、节气首尾相接、时宪宿宽对宿度表；
  大统日躔与 PDF 43–44 过宫图「後N日」及「太阳在某宿某度」互核；宫界与过宫诗诀互核；
  十一曜主恩用财难＝同／我生／生我／克我／我克；入垣升殿宿配；闰余（日法 940）复算；
  天帝天将＝中气月建与月将六合；昼夜刻共百刻；神藏煞没时刻跨度；时上下四刻分数；
  与 B010《大统历志》二十八宿距度对照（只报差，不判对错）；PDF 45–46 太阴过宫图十二环日数：每环 1–30 各一、
  两页接缝首末格、圈字所在页、环间逆移约太阳一月行度、初一所在宫对斗母太阴起例、27 日月行与周天差不足一格。
  全部通过退出码 0。
整理：Claude（AI），2026-12-14。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json
import sys
from fractions import Fraction as F
from pathlib import Path

ZHI = "子丑寅卯辰巳午未申酉戌亥"
SHA8 = "5eb1bf47"
REVIEW = "AI 录入整理；创始人 2026-12-06 授权默认审定"
SCRIPT = "docs/sources/scripts/B011-象吉通书/kx-j01-build.py"
PDF = "SSID-13600106_新增象吉備要通書_卷1-7_二思堂藏版_康熙六十年刻本.pdf"
NUM = "零一二三四五六七八九"
JIEQI = ["冬至", "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨", "立夏", "小满", "芒种",
         "夏至", "小暑", "大暑", "立秋", "处暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪"]
FAIL = []


def ok(cond, msg):
    if not cond:
        FAIL.append(msg)


def leaf(p):
    i = p - 27
    return f"{(i + 1) // 2}{'a' if i % 2 else 'b'}"


def src(pages):
    return {"book": "B011 象吉备要通书（康熙六十年二思堂刻本）卷一", "pdf": PDF, "sha256_prefix": SHA8,
            "pdf_pages": pages}


def head(pages, **kw):
    return {"_source": src(pages), "_review": REVIEW, "_script": SCRIPT, **kw}


def cn(n):
    """1–30 → 初一…三十（日序）"""
    if n <= 10:
        return "初" + ("十" if n == 10 else NUM[n])
    if n < 20:
        return "十" + NUM[n - 10]
    if n == 20:
        return "二十"
    if n < 30:
        return "廿" + NUM[n - 20]
    return "三十"


# ---------------- PDF 41 明魄朔望：月行逐日积度（十九分为法） ----------------
# printed：原刻所注；None 表示刻文不清。数值单位：度又十九分之几。
SHUOYUE_PRINTED = {
    1: "十三度十九分之七", 2: "二十六度十四分", 3: "四十度零二分", 4: "五十三度九分", 5: "六十六度十六分",
    6: "八十度零四分", 7: "九十三度十一分", 8: "一百六度十八分", 9: "一百二十度六分", 10: "一百三十三度十三分",
    11: "一百四十七度一分", 12: "一百六十度八分", 13: "一百七十三度十五分", 14: "一百八十七度三分",
    15: "二百度十分", 16: "二百十三度十七分", 17: "二百二十七度五分", 18: "二百四十度七二分",
    19: "二百五十三度十九余", 20: "二百六十七度七分", 21: "二百八十度十四分", 22: "二百九十四度二分",
    23: "三百七度九分", 24: "三百二十度十六分", 25: "三百三十四度四分", 26: "三百四十七度二分",
    27: "三百六十度十八分", 28: "三百七十四度六分", 29: "复行二十二度□□之□", 30: "三十日□□三十□度三八分之□",
}
SHUOYUE_READ = {  # 由 printed 读出的（度, 十九分）；None＝不能读出数
    1: (13, 7), 2: (26, 14), 3: (40, 2), 4: (53, 9), 5: (66, 16), 6: (80, 4), 7: (93, 11), 8: (106, 18),
    9: (120, 6), 10: (133, 13), 11: (147, 1), 12: (160, 8), 13: (173, 15), 14: (187, 3), 15: (200, 10),
    16: (213, 17), 17: (227, 5), 18: (240, 7), 19: (254, 0), 20: (267, 7), 21: (280, 14), 22: (294, 2),
    23: (307, 9), 24: (320, 16), 25: (334, 4), 26: (347, 2), 27: (360, 18), 28: (374, 6), 29: None, 30: None,
}
SHUOYUE_NOTE = {
    1: "日序刻似「二日」，按位次为一日",
    18: "刻「七二分」，按 13 7/19×18＝240 12/19 改作十二分（Q8）",
    19: "「十九余」即满十九分进一度，＝254 度整",
    26: "刻「二分」，按 13 7/19×26＝347 11/19 改作十一分（Q9）",
    29: "过周天后「复行」，按推当 22 8/19（自 365¼ 起算）；刻文 300/450/600 dpi 不清（Q10）",
    30: "按推 35 又 15/19（自 365¼ 起算）；刻文 300/450/600 dpi 不清（Q10）",
}


def build_shuoyue():
    rows, changed = [], 0
    for d in range(1, 31):
        exact = F(254, 19) * d  # 13 7/19 = 254/19
        deg, frac = divmod(exact.numerator * 1, exact.denominator)
        comp = (int(exact), int((exact - int(exact)) * 19))
        rd = SHUOYUE_READ[d]
        row = {"day": d, "printed": SHUOYUE_PRINTED[d], "computed": f"{comp[0]}度{comp[1]}/19"}
        if rd is not None:
            if rd != comp:
                row["value"] = row["computed"]
                changed += 1
                ok(d in (18, 26), f"shuoyue 日{d} 读数 {rd} 与推算 {comp} 不符且未列存疑")
        if d >= 29:
            over = exact - F(1461, 4)
            row["computed_after_zhoutian"] = f"{float(over):.3f}度"
        if d in SHUOYUE_NOTE:
            row["note"] = SHUOYUE_NOTE[d]
        rows.append(row)
    ok(len(rows) == 30, "shuoyue 行数")
    return head("41", leaf="7b", rule="月日行十三度十九分度之七，逐日积之", changed_cells=changed,
                cell_count=30, rows=rows)


# ---------------- PDF 42 十二次日月交会 ----------------
SHIERCI = [("子", "十一月", "玄枵", "刻「玄程」（元／玄避讳并讹）"), ("丑", "十二月", "星纪", ""), ("寅", "正月", "析木", ""),
           ("卯", "二月", "大火", ""), ("辰", "三月", "寿星", ""), ("巳", "四月", "鹑尾", ""), ("午", "五月", "鹑火", ""),
           ("未", "六月", "鹑首", ""), ("申", "七月", "实沈", ""), ("酉", "八月", "大梁", ""), ("戌", "九月", "降娄", ""),
           ("亥", "十月", "娵訾", "")]
# 外环二十八宿度（少＝¼，半＝½，太＝¾）；"?" 表示 260/380 dpi 展开图仍不能确认
RING42 = [("角", "十二", 12, ""), ("亢", "九少", 9.25, ""), ("氐", "十六", 16, ""), ("房", "五太", 5.75, ""),
          ("心", "六少", 6.25, ""), ("尾", "十八少", 18.25, "?"), ("箕", "十", 10, "?"), ("斗", "二十三", 23, "?"),
          ("牛", "七少", 7.25, "?"), ("女", "十一少", 11.25, ""), ("虚", "九少", 9.25, ""), ("危", "十三半", 13.5, "?"),
          ("室", "十七", 17, "?"), ("壁", "九太", 9.75, "?"), ("奎", "十六半", 16.5, ""), ("娄", "十三", 13, "?"),
          ("胃", "十五", 15, ""), ("昴", "十一少", 11.25, ""), ("毕", "十七少", 17.25, ""), ("觜", "半", 0.5, ""),
          ("参", "十（B010 十一，两说并存）", 10, ""), ("井", "三十五", 35, "?"), ("鬼", "二半", 2.5, "?"), ("柳", "十二太", 12.75, "?"),
          ("星", "六太", 6.75, ""), ("张", "十六少", 16.25, "?"), ("翼", "十八太", 18.75, ""), ("轸", "十七", 17, "")]
B010_CHIDAO = {"角": 12.10, "亢": 9.20, "氐": 16.30, "房": 5.60, "心": 6.50, "尾": 19.10, "箕": 10.40, "斗": 25.20,
               "牛": 7.20, "女": 11.35, "虚": 8.9575, "危": 15.40, "室": 17.10, "壁": 8.60, "奎": 16.60, "娄": 11.80,
               "胃": 15.60, "昴": 11.30, "毕": 17.40, "觜": 0.05, "参": 11.10, "井": 33.30, "鬼": 2.20, "柳": 13.30,
               "星": 6.30, "张": 17.25, "翼": 18.75, "轸": 17.30}  # B010 知识库「二十八宿赤道距度（卷八）」


def build_shierci():
    ok(len(SHIERCI) == 12 and [r[0] for r in SHIERCI] == list(ZHI), "shierci 地支序")
    rows = [{"zhi": z, "month": m, "ci": c, **({"note": n} if n else {})} for z, m, c, n in SHIERCI]
    ring = [{"xiu": x, "printed": p, "deg": v, **({"uncertain": True, "value": B010_CHIDAO[x]} if u else {}),
             "b010_chidao": B010_CHIDAO[x], "diff": round(v - B010_CHIDAO[x], 2)} for x, p, v, u in RING42]
    total = sum(r["deg"] for r in ring)
    total_v = round(sum(r.get("value", r["deg"]) for r in ring), 2)
    sure = [abs(r["diff"]) for r in ring if "uncertain" not in r]
    ok(len(ring) == 28, "ring42 宿数")
    ok(sorted(sure)[-2] <= 0.6 and max(sure) <= 1.1, f"ring42 确定读数与 B010 差 {sorted(sure)[-2:]}")  # 参 刻「十」，B010 11.10，两说并存
    ok(abs(total_v - 365.25) < 2, f"ring42 改取后合计 {total_v}")
    return head("42", leaf="8a", rule="月建之支即日月所会之次（本图同支相配，与《汉书·律历志》六合配法不同）",
                changed_cells=sum(1 for r in ring if "value" in r), cell_count=12 + 28, rows=rows, ring=ring, ring_total=total, ring_total_value=total_v,
                ring_note="外环即授时赤道距度取四分之一近似：读得确定的 18 宿与 B010 卷八差均不过 0.6 度（参刻「十」、B010 十一又十分之一，两说并存）；"
                          "展开图（260/380 dpi）读不定的 10 宿据他书 B010《大统历志》卷八赤道距度改取 value（Q11）")


# ---------------- PDF 43–44 太阳躔度过宫图 ----------------
# 中气：时入宫界（大统宿度）、次、宫、中气日太阳所在、「後N日X」（X 按时计）
GUOGONG_ZHONG = [
    ("大寒", "女", 2, "玄枵", "子", "癸", "牛", 4, (5, 3)), ("雨水", "危", 13, "娵訾", "亥", "壬", "危", 8, None),
    ("春分", "奎", 2, "降娄", "戌", "乾", "壁", 4, (6, 10)), ("谷雨", "胃", 4, "大梁", "酉", "辛", "娄", 6, (9, 0)),
    ("小满", "毕", 7, "实沈", "申", "酉", "昴", 9, (9, 8)), ("夏至", "井", 9, "鹑首", "未", "申", "井", 0, (8, 10)),
    ("大暑", "柳", 4, "鹑火", "午", "未", "井", 30, (8, 2)), ("处暑", "张", 15, "鹑尾", "巳", "午", "张", 6, (9, 2)),
    ("秋分", "轸", 10, "寿星", "辰", "巳", "翼", 18, (11, 7)), ("霜降", "氐", 2, "大火", "卯", "辰", "角", 11, (15, 1)),
    ("小雪", "尾", 3, "析木", "寅", "卯", "房", 3, (11, 5)), ("冬至", "斗", 4, "星纪", "丑", "箕", "箕", 5, (8, 8)),
]
GUOGONG_JIE = [("小寒", "丑", "斗", 11, "星纪"), ("立春", "子", "虚", 1, "玄枵"), ("惊蛰", "亥", "室", 7, "娵訾"),
               ("清明", "戌", "奎", 10, "降娄"), ("立夏", "酉", "胃", 10, "大梁"), ("芒种", "庚", "毕", 13, "实沈"),
               ("小暑", "申", "井", 15, "鹑首"), ("立秋", "丁", "柳", 11, "鹑火"), ("白露", "丙", "翼", None, "鹑尾"),
               ("寒露", "巽", "轸", 14, "寿星"), ("立冬", "乙", "氐", 4, "大火"), ("大雪", "甲", "尾", 7, "析木")]
GUOGONG_NOTE = {
    "春分": "时入刻似「大二度」「大三度」，据本图过宫诗诀「奎二过戌」作奎二度（Q12）",
    "雨水": "「後四日入」末字不清（300/450 dpi），不计入互核",
    "霜降": "「後去日一」：去＝十五",
    "冬至": "刻「良斗四度躔星纪之次」，良＝艮；无「时入」二字",
    "立春": "刻似「虚十度」，据本书 PDF 49 大统表立春首日「虚一」改作虚一度（Q13）",
    "大雪": "刻「尾七度」（前读「十七」误），与 PDF 50 大统表大雪首日尾七合",
}
# 过宫诗诀（PDF 43）宫界：奎二过戌、胃四酉、毕七申、井九未、柳四午、张十五巳、轸十辰、氐二卯、尾三寅、斗四丑、女二子、危十三亥
SHIJUE = {"戌": ("奎", 2), "酉": ("胃", 4), "申": ("毕", 7), "未": ("井", 9), "午": ("柳", 4), "巳": ("张", 15),
          "辰": ("轸", 10), "卯": ("氐", 2), "寅": ("尾", 3), "丑": ("斗", 4), "子": ("女", 2), "亥": ("危", 13)}
# PDF 45–46 太阴躔度过宫图 宫界（起止）
TAIYIN_GONG = {"子": (("女", 2), ("危", 12)), "丑": (("斗", 4), ("女", 1)), "寅": (("尾", 3), ("斗", 3)),
               "卯": (("氐", 2), ("尾", 2)), "辰": (("轸", 10), ("氐", 1)), "巳": (("张", 15), ("轸", 9)),
               "午": (("柳", 4), ("张", 14)), "未": (("井", 9), ("柳", 3)), "申": (("毕", 7), ("井", 8)),
               "酉": (("胃", 4), ("毕", 6)), "戌": (("奎", 2), ("胃", 3)), "亥": (("危", 13), ("奎", 1))}


# ---------------- PDF 47–50 逐日躔度表 ----------------
def parse_row(s):
    """'箕2 3 4 斗0 1 x' → [(宿,度)…]；x＝残损；数字后 ? 表示读数存疑"""
    out, cur = [], None
    for t in s.split():
        if t == "x":
            out.append(None)
            continue
        if not t[0].isdigit():
            cur, t = t[0], t[1:]
        out.append((cur, int(t.rstrip("?"))))
    return out


# 时宪（大清，PDF 47–48）：每行 15 日；第二日格旁刻山名（marker）
SHIXIAN = {
    "冬至": ("艮", "箕2 3 4 5 6 7 8 9 斗0 1 2 3 4 5 6"), "小寒": ("丑", "斗7 8 9 10 11 12 13 14 15 16 17 18 19 20 21"),
    "大寒": ("癸", "斗22 23 牛0 1 2 3 4 5 6 7 女1 2 3 4 5"), "立春": ("子", "女6 7 8 9 10 11 虚0 1 2 3 4 5 6 7 8"),
    "雨水": ("壬", "虚9 危0 1 2 3 4 5 6 7 8 9 10 11 12 13"), "惊蛰": (None, "危14 15 16 17 18 19 室0 1 2 3 4 5 6 7 8"),
    "春分": ("乾", "室9 10 11 12 13 14 15 壁1 2 3 4 5 6 7 8"), "清明": ("戌", "壁9 10 11 12 奎0 1 2 3 4 5 6 7 8 9 10"),
    "谷雨": ("辛", "奎11 娄0 1 2 3 4 5 6 7 8 9 10 11 12 胃0"), "立夏": ("酉", "胃1 2 3 4 5 6 7 8 9 10 11 12 昴0 1 2"),
    "小满": ("庚", "昴3 4 5 6 7 8 毕0 1 2 3 4 5 6 7 8"), "芒种": ("申", "毕9 10 11 12 13 参0 觜0 1 2 3 4 5 6 7 8"),
    "夏至": ("坤", "觜9? 10? 井0 1 2 3 4 5 6 7 8 9 10 11 12"), "小暑": ("未", "井13 14 15 16 17 18 19 20 21 22 23 24 25 26 27"),
    "大暑": ("丁", "井28 29 30 鬼0 1 2 3 4 柳0 1 2 3 4 5 6"), "立秋": ("午", "柳7 8 9 10 11 12 13 14 15 16 星0 1 2 3 4"),
    "处暑": ("丙", "星5 6 7 张0 1 2 3 4 5 6 7 8 9 10 11"), "白露": ("巳", "张12 13 14 15 16 17 翼0 1 2 3 4 5 6 7 8"),
    "秋分": ("巽", "翼9 10 11 12 13 14 15 16 轸0 1 2 3 4 5 6"), "寒露": ("辰", "轸7 8 9 10 11 12 角0 1 2 3 4 5 6 7 8"),
    "霜降": ("乙", "角9 10 亢0 1 2 3 4 5 6 7 8 9 10 氐0 2"), "立冬": ("卯", "氐3 4 5 6 7 8 9 10 11 12 13 14 15 16 17"),
    "小雪": ("甲", "房0 1 2 3 4 心0 1 2 3 4 5 6 尾0 1 2"), "大雪": ("寅", "尾3 4 5 6 7 8 9 10 11 12 13 14 15 箕0 1"),
}
SHIXIAN_NOTE = {
    "大寒": "首二格刻「斗廿三」「廿□（似廿二）」，两格互倒；据本表逐日递进与小寒末格斗二十一改作斗二十二、斗二十三（Q14，改 2 格）",
    "惊蛰": "第二日格旁无山名（当为亥）；据他行体例与 PDF 43–44 惊蛰「亥」，无从核定刻工漏刻否（Q15）",
    "夏至": "首二格刻似「觜一／土」，据芒种末格觜八递进作觜九、觜十（Q16，改 2 格）",
    "芒种": "参只一日即入觜；本书 PDF 49 时宪宿度参「初至一度」，按日行不足一度不应跳过参一（Q17）",
    "霜降": "末二格氐初、氐二，缺氐一；第 9–11 日格加框（原刻如此）",
    "春分": "室十五后径入壁一，缺壁初（Q17）",
}
SHIXIAN_XIU = ["角", "亢", "氐", "房", "心", "尾", "箕", "斗", "牛", "女", "虚", "危", "室", "壁", "奎", "娄", "胃", "昴",
               "毕", "参", "觜", "井", "鬼", "柳", "星", "张", "翼", "轸"]  # 时宪参在觜前
SHIXIAN_WIDTH = {"角": 11, "亢": 11, "氐": 18, "房": 5, "心": 7, "尾": 16, "箕": 10, "斗": 24, "牛": 8, "女": 12,
                 "虚": 10, "危": 20, "室": 16, "壁": 13, "奎": 12, "娄": 13, "胃": 13, "昴": 9, "毕": 14, "参": 2,
                 "觜": 12, "井": 31, "鬼": 5, "柳": 17, "星": 8, "张": 18, "翼": 17, "轸": 13}
SHIXIAN_WIDTH_PRINTED = {"参": "初至一度，刻「共七度」（Q18：据「初至一度」改作共二度）",
                         "轸": "PDF 51 首行「轸初至十二共十三度」"}
DATONG = {
    "冬至": ("艮", "箕5 6 7 8 9 斗1 2 3 4 5 6 7 8 9 10"), "小寒": ("丑", "斗11 12 13 14 15 16 17 18 19 20 21 22 23 牛1 2"),
    "大寒": ("癸", "牛3 4 5 6 女0 1 2 3 4 5 6 7 8 9 虚0"), "立春": ("子", "虚1 2 3 4 5 6 7 8 9 危1 2 3 4 5 6"),
    "雨水": ("壬", "危7 8 9 10 11 12 13 14 15 室1 2 3 4 5 6"), "惊蛰": ("亥", "室7 8 9 10 11 12 13 14 15 16 17 壁1 2 3 4"),
    "春分": ("乾", "壁5 6 7 8 9 奎0 1 2 3 4 5 6 7 8 9"), "清明": ("戌", "奎10 11 12 13 14 15 16 17 娄1 2 3 4 5 6 7"),
    "谷雨": ("辛", "娄8 9 10 11 12 胃0 1 2 3 4 5 6 7 8 9"), "立夏": ("酉", "胃10 11 12 13 14 15 昴0 1 2 3 4 5 6 7 8"),
    "小满": ("庚", "昴9 10 毕0 1 2 3 4 5 6 7 8 9 10 11 12"), "芒种": ("申", "毕13 14 15 觜1 参0 1 2 3 4 5 6 7 8 9 10"),
    "夏至": ("坤", "井0 1 2 3 4 5 6 7 8 9 10 11 12 13 14"), "小暑": ("未", "井15 16 17 18 19 20 21 22 23 24 25 26 27 28 29"),
    "大暑": ("丁", "井30 鬼0 1 柳0 1 2 3 4 5 6 7 8 9 10 11"), "立秋": ("午", "柳12 13 星1 2 3 4 5 6 张0 1 2 3 4 5 6"),
    "处暑": ("丙", "张7 8 9 10 11 12 13 14 15 16 17 翼0 1 2 3"), "白露": ("巳", "翼4 5 6 7 8 9 10 11 12 13 14 15 16 17 18"),
    "秋分": ("巽", "翼19 轸0 1 2 3 4 5 6 7 8 9 10 11 12 13"), "寒露": ("辰", "轸14 15 16 17 角0 1 2 3 4 5 6 7 8 9 10"),
    "霜降": ("乙", "角11 12 亢0 1 2 3 4 5 6 7 x x x x x"), "立冬": ("卯", "氐4 5 6 7 8 9 10 x x x x x x x x"),
    "小雪": ("甲", "房3 4 5 心0 1 x x x x x x x x x x"), "大雪": ("寅", "尾7 8 9 x x x x x x x x x x x x"),
}
DATONG_NOTE = {
    "小满": "第三格刻「冐初／胃初」，按上下文为毕初（Q19，改 1 格）",
    "立秋": "第三格宿名漏刻（星），按次格起星度补",
    "霜降": "第 10 日只存「七」半字；第 11–15 日下角残损",
    "立冬": "第 7 日只存「十」半字；以下残损", "小雪": "第 6 日以下残损", "大雪": "第 4 日以下残损",
}


def check_rows(table, name, widths=None, order=None, summer_slow=True):
    seq = []
    for jq in JIEQI:
        cells = parse_row(table[jq][1])
        ok(len(cells) == 15, f"{name} {jq} 格数 {len(cells)}≠15")
        seq.append((jq, cells))
    anomalies = []
    flat = [(jq, i + 1, c) for jq, cells in seq for i, c in enumerate(cells)]
    for (j1, d1, a), (j2, d2, b) in zip(flat, flat[1:]):
        if a is None or b is None:
            continue
        if a[0] == b[0]:
            step = b[1] - a[1]
            if step != 1:
                anomalies.append(f"{j2}第{d2}日 {a[0]}{a[1]}→{b[0]}{b[1]}")
        else:
            if widths and a[1] != widths[a[0]] - 1:
                anomalies.append(f"{j2}第{d2}日 换宿时前宿末度 {a[0]}{a[1]}（宿宽 {widths[a[0]]}）")
            if order and order[(order.index(a[0]) + 1) % 28] != b[0]:
                anomalies.append(f"{j2}第{d2}日 宿序 {a[0]}→{b[0]}")
            if b[1] not in (0, 1):
                anomalies.append(f"{j2}第{d2}日 入新宿起 {b[0]}{b[1]}")
    return seq, anomalies


def build_richan(table, notes, name, pages, widths=None, order=None, changed=0):
    seq, anomalies = check_rows(table, name, widths, order)
    rows = []
    for jq, cells in seq:
        mk = table[jq][0]
        rows.append({"jieqi": jq, "mountain_day2": mk,
                     "days": [None if c is None else f"{c[0]}{c[1]}" for c in cells],
                     **({"note": notes[jq]} if jq in notes else {})})
    n = sum(1 for r in rows for c in r["days"])
    return seq, anomalies, head(pages, changed_cells=changed, cell_count=n, rows=rows,
                                step_anomalies=anomalies,
                                step_note="同宿逐日加一为常；冬季日行稍快可跳一度、夏季稍慢可重一度，表中跳格皆列 step_anomalies，见存疑 Q17")


# ---------------- 宿度表（PDF 49–51 时宪；PDF 51–54 古历） ----------------
GULI = {"角": 13, "亢": 9, "氐": 16, "房": 6, "心": 6, "尾": 18, "箕": 10, "斗": 24, "牛": 7, "女": 12, "虚": 10,
        "危": None, "室": 18, "壁": 10, "奎": 18, "娄": 12, "胃": 16, "昴": 11, "毕": 16, "觜": 1, "参": 10, "井": 31,
        "鬼": 2, "柳": 13, "星": 6, "张": 18, "翼": 20, "轸": 18}
GULI_NOTE = {"心": "刻「初度至五度共七度」，据「初度至五度」改作共六度（Q20）",
             "危": "刻「无初度只有十□度」，末字压栏（150/450 dpi），无从核定；按全周推当十四度（Q21）",
             "觜": "「无初度只有一度」", "亢": "初度至八度共九度", "箕": "初度至九度共十度"}


def build_xiudu():
    sx = [{"xiu": x, "width": SHIXIAN_WIDTH[x], "range": f"初至{SHIXIAN_WIDTH[x] - 1}",
           **({"note": SHIXIAN_WIDTH_PRINTED[x]} if x in SHIXIAN_WIDTH_PRINTED else {})} for x in SHIXIAN_XIU]
    sx_total = sum(SHIXIAN_WIDTH.values())
    gl = [{"xiu": x, "width": GULI[x], "b010_chidao": B010_CHIDAO[x],
           **({"note": GULI_NOTE[x]} if x in GULI_NOTE else {})} for x in B010_CHIDAO]
    known = sum(v for v in GULI.values() if v)
    return head("49–54", changed_cells=2, cell_count=56, shixian=sx, shixian_total=sx_total, guli=gl,
                guli_known_total=known, guli_wei_by_total=365 - known,
                note="时宪各宿「初至N度共N+1度」含零头，合计 365，非 360；古历除危外合计 351，危按 365 推为十四度")


# ---------------- PDF 51–52 斗母太阴临到山方 ----------------
DOUMU_SHAN = ["壬子"] * 3 + ["乾亥"] * 2 + ["辛戌"] * 2 + ["庚酉"] * 3 + ["坤申"] * 2 + ["丁未"] * 2 + \
             ["丙午"] * 3 + ["巽巳"] * 2 + ["乙辰"] * 2 + ["甲卯"] * 3 + ["艮寅"] * 2 + ["癸丑"] * 2
DOUMU_START = [1, 4, 6, 8, 11, 13, 15, 18, 20, 22, 25, 27]  # 正月起子宫第一格，逐月太阳退一宫
# 与推算不同的原刻格（月, 格）：printed
DOUMU_PRINTED_DIFF = {(10, 15): "廿一"}
DOUMU_FORM = {(9, 14): "日三（廿三残作「日」）", (4, 6): "廿十（七刻似十）"}
MONTHS = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]


def build_doumu():
    ok(len(DOUMU_SHAN) == 28, "doumu 山方 28 格")
    # 宫起格：子1 亥4 戌6 酉8 申11 未13 午15 巳18 辰20 卯22 寅25 丑27 —— 按山方格序复算
    starts, prev = [], None
    for i, s in enumerate(DOUMU_SHAN):
        if s != prev:
            starts.append(i + 1)
        prev = s
    ok(starts == DOUMU_START, f"doumu 宫起格 {starts}")
    rows, changed = [], 0
    for m, s in enumerate(DOUMU_START):
        cells = []
        for k in range(1, 29):
            v = cn((k - s) % 28 + 1)
            c = {"shan": DOUMU_SHAN[k - 1], "value": v}
            key = (m + 1, k)
            if key in DOUMU_PRINTED_DIFF:
                c["printed"] = DOUMU_PRINTED_DIFF[key]
                c["note"] = "原刻与前格重出，据本行逐格递加改（Q22）"
                changed += 1
            if key in DOUMU_FORM:
                c["printed_form"] = DOUMU_FORM[key]
            cells.append(c)
        ok(sum(1 for c in cells if c["value"] == "初一") == 1, f"doumu {MONTHS[m]}月 初一唯一")
        rows.append({"month": MONTHS[m] + "月", "sun_gong": "子亥戌酉申未午巳辰卯寅丑"[m], "cells": cells})
    return head("51–52", leaf="12b–13a", changed_cells=changed, cell_count=12 * 28, rows=rows,
                rule="太阴每于太阳所到之宫再起初一，逆行十二宫；月只有子午卯酉宫三日（余宫二日），寻所用之日到山为吉",
                check="336 格全部按起例复算，与原刻逐格对图：335 格同，1 格异（十月第 15 格）")


# ---------------- PDF 54–57 历数太阳过宫硬局 与 二十四山得太阳吉凶 ----------------
YINGJU = [("大寒", 5, "癸", "子"), ("立春", None, "子", "壬"), ("雨水", 4, "壬", "亥"), ("惊蛰", None, "亥", "乾"),
          ("春分", 6, "乾", "戌"), ("清明", None, "戌", "辛"), ("谷雨", 9, "辛", "酉"), ("立夏", None, "酉", "庚"),
          ("小满", 9, "庚", "申"), ("芒种", None, "申", "坤"), ("夏至", 7, "坤", "未"), ("小暑", None, "未", "丁"),
          ("大暑", 9, "丁", "午"), ("立秋", None, "午", "丙"), ("处暑", 11, "丙", "巳"), ("白露", None, "巳", "巽"),
          ("秋分", 12, "巽", "辰"), ("寒露", None, "辰", "乙"), ("霜降", 12, "乙", "卯"), ("立冬", None, "卯", "甲"),
          ("小雪", 11, "甲", "寅"), ("大雪", None, "寅", "艮"), ("冬至", 7, "艮", "丑"), ("小寒", None, "丑", "癸")]
YINGJU_NOTE = {"立秋": "「十五日后过丙」，丙刻似「酉」，据前后行体例作丙（Q23）",
               "秋分": "刻「秋分十二日太阳到／巳巽十五日过辰」，「巳」衍，据体例作到巽（Q23）"}
SHAN12 = [("乾亥", 2, "到山", "吉", 8, "到向", "犯地□杀，次"), ("壬子", 7, "到向", "吉", 1, "到坐", "犯坐三杀，凶"),
          ("癸丑", 12, "到山", "吉", 6, "到向", "冲破山头，凶"), ("艮寅", 5, "到向", "吉", 11, "到山", "犯地杀，凶"),
          ("甲卯", 10, "到山", "吉", 4, "到向", "坐三杀，凶"), ("乙辰", 3, "到向", "吉", 9, "到山", "冲破山头，凶"),
          ("巽巳", 8, "到山", "吉", 2, "到向", "次"), ("丙午", 1, "到向", "吉", 7, "到山", "坐三杀，凶"),
          ("丁未", 6, "到山", "吉", 12, "到向", "冲破山头，凶"), ("坤申", 11, "到向", "吉", 5, "到山", "次"),
          ("庚酉", 4, "到山", "吉", 10, "到向", "坐三杀，凶"), ("辛戌", 9, "到向", "吉", 3, "到山", "冲破山头，凶")]
SUN_GONG_BY_MONTH = "子亥戌酉申未午巳辰卯寅丑"  # 本书：正月太阳在子（雨水后过亥）——以月中为准取所在宫


def build_yingju():
    rows = []
    for jq, n, to, past in YINGJU:
        r = {"jieqi": jq}
        if n:
            r.update(text=f"{jq}{cn(n) if n <= 10 else n}日太阳到{to}，十五日过{past}", days_to=n, to=to, past=past)
        else:
            r.update(text=f"{jq}太阳在{to}十五日后过{past}", at=to, past=past)
        if jq in YINGJU_NOTE:
            r["note"] = YINGJU_NOTE[jq]
        rows.append(r)
    sh, changed = [], 0
    chong = {ZHI[i]: ZHI[(i + 6) % 12] for i in range(12)}
    for shan, m1, k1, j1, m2, k2, j2 in SHAN12:
        zhi = shan[1]
        xiang = chong[zhi]
        # 太阳所在宫（月中）：正月子、二月亥……
        g1, g2 = SUN_GONG_BY_MONTH[m1 - 1], SUN_GONG_BY_MONTH[m2 - 1]
        ok((g1 == zhi) == (k1 == "到山"), f"十二山 {shan} {m1}月 {k1}")
        ok((g1 == zhi) or (g1 == xiang), f"十二山 {shan} {m1}月 太阳 {g1} 不在山向")
        ok({g2} <= {zhi, xiang} and (g2 == zhi) == (k2 in ("到山", "到坐")), f"十二山 {shan} {m2}月 {k2}")
        ok(m1 != m2 and abs(m1 - m2) == 6, f"十二山 {shan} 两月相冲")
        r = {"shan": shan, "ji": f"{m1}月太阳{k1}{j1}", "xiong": f"{m2}月太阳{k2}{j2}"}
        if shan == "庚酉":
            r["printed"] = "六月太阳到向坐三杀凶"
            r["note"] = "刻「六月」；庚酉向甲卯，太阳在卯为十月，且甲卯山条作「十月太阳到山」，据本书本表改作十月（Q24）"
            changed += 1
        # 凶月月建（寅月＝正月）：月破在山，或三杀在山方
        jian = ZHI[(m2 + 1) % 12]
        if "冲破" in j2:
            ok(chong[jian] == zhi, f"十二山 {shan} 冲破：{m2}月建{jian}")
        if "三杀" in j2:
            sansha = {"申": "南", "子": "南", "辰": "南", "寅": "北", "午": "北", "戌": "北", "亥": "西", "卯": "西",
                      "未": "西", "巳": "东", "酉": "东", "丑": "东"}[jian]
            fang = {"子": "北", "亥": "北", "丑": "北", "寅": "东", "卯": "东", "辰": "东", "巳": "南", "午": "南",
                    "未": "南", "申": "西", "酉": "西", "戌": "西"}[zhi]
            ok(sansha == fang, f"十二山 {shan} 三杀：{m2}月建{jian} 三杀在{sansha}，山在{fang}")
        sh.append(r)
    return head("54–57", changed_cells=changed, cell_count=24 + 12 * 2, yingju=rows, shan12=sh,
                note="「按授时历每月中气前后各七日共十五（刻似十三）日为天子之位，月中后七日之外太阳躔之方为地支」（PDF 57–58 框内）")


# ---------------- PDF 53–58 十一曜 ----------------
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
YAO = {  # 星: (五行, 主, 恩, 用, 财, 难, 入垣宫, 庙宿, 大周天年, 小周天, 化禄, 化贵, 化刃, 化杀)
    "木": ("木", "木", "火", "水", "金", "土", "寅亥", "角斗奎井", 83, "十二年", "甲壬", "丙辛", "甲子辰巳酉", None),
    "火": ("火", "火", "土", "木", "水", "金", "卯戌", "尾室觜翼", 79, "越二年", "六乙", "壬癸", "甲", "亥卯未"),
    "土": ("土", "土", "金", "火", "木", "水", "子丑", "女胃柳氐", 59, "二十九年", "六癸", "乙巳甲戌庚", "壬", "寅午戌"),
    "金": ("金", "金", "水", "土", "火", "木", "辰酉", "亢牛娄鬼", 8, "一年", "六辛", "丙丁", "六庚", "巳酉丑"),
    "水": ("水", "水", "木", "金", "土", "火", "巳申", "箕壁参轸", 65, "一年", "丙辛", "壬癸乙巳", None, None),
}
FOUR = {"日": "房虚昴星", "月": "心危毕张", "木": "角斗奎井", "金": "亢牛娄鬼", "土": "氐女胃柳", "火": "尾室觜翼",
        "水": "箕壁参轸"}
XIU_ZHI = {"角": "辰", "亢": "辰", "氐": "卯", "房": "卯", "心": "卯", "尾": "寅", "箕": "寅", "斗": "丑", "牛": "丑",
           "女": "子", "虚": "子", "危": "子", "室": "亥", "壁": "亥", "奎": "戌", "娄": "戌", "胃": "酉", "昴": "酉",
           "毕": "酉", "觜": "申", "参": "申", "井": "未", "鬼": "未", "柳": "午", "星": "午", "张": "午", "翼": "巳",
           "轸": "巳"}
DAZHOU = {"太阳": 19, "木": 83, "火": 79, "土": 59, "金": 8, "水": 65, "紫炁": 28, "月孛": 62, "罗睺": 93, "计都": 93}
GEJUE = {"火": 80, "孛": 63, "金": 9, "土": 60, "炁": 29, "水": 66, "罗计": 94, "木": 84, "太阳": 20}


def build_yao():
    rows = []
    for k, (wx, zhu, en, yong, cai, nan, yuan, miao, dz, xz, lu, gui, ren, sha) in YAO.items():
        ok(zhu == wx and en == SHENG[wx] and yong == [a for a, b in SHENG.items() if b == wx][0]
           and cai == [a for a, b in KE.items() if b == wx][0] and nan == KE[wx], f"十一曜 {k} 主恩用财难")
        ok(set(miao) == set(FOUR[k]), f"十一曜 {k} 庙宿")
        rows.append({"star": k + "星", "wuxing": wx, "zhu": zhu + "山", "en": en + "山", "yong": yong + "山",
                     "cai": cai + "山", "nan": nan + "山", "guiyuan": yuan, "rumiao_xiu": miao, "dazhou_years": dz,
                     "xiaozhou": xz, "hualu": lu, "huagui": gui, "huaren": ren, "huasha": sha})
    # 四日四月四土……分居子午卯酉／辰戌丑未／寅申巳亥（PDF 58 陈抟注）
    grp = {"子午卯酉": "日月土", "辰戌丑未": "木金", "寅申巳亥": "火水"}
    for zs, stars in grp.items():
        for s in stars:
            ok(all(XIU_ZHI[x] in zs for x in FOUR[s]), f"四{s}宿在{zs}")
    # 歌诀「前 N 年」＝大周天年数＋1
    pairs = [("火", "火"), ("孛", "月孛"), ("金", "金"), ("土", "土"), ("炁", "紫炁"), ("水", "水"), ("罗计", "罗睺"),
             ("木", "木"), ("太阳", "太阳")]
    gj = []
    for a, b in pairs:
        ok(GEJUE[a] == DAZHOU[b] + 1, f"大周天歌诀 {a} {GEJUE[a]} vs {DAZHOU[b]}+1")
        gj.append({"gejue": a, "qian_nian": GEJUE[a], "dazhou": DAZHOU[b]})
    return head("53–58, 65–66", changed_cells=0, cell_count=len(rows) * 15 + len(gj), rows=rows, dazhou_gejue=gj,
                four_xiu=FOUR, note="罗睺、计都、紫炁、月孛只有行度与性情，无主恩用财难，见知识库")


# ---------------- PDF 63–64 闰月定时／成岁 ----------------
RIFA, YUEFA = 940, 29 * 940 + 499
SUIYU = 365 * 940 + 235 - (354 * 940 + 348)  # 10827? → 一岁余 10 日 827 分 ＝ 10227 分
RUN_PRINTED_INNER = {3: "三岁闰，复余二千九百二十二分", 5: "五岁再闰，□四千三百八十三分", 8: "八岁三闰，□一千四百六十一分",
                     19: "十九岁七闰，闰余无分"}


def build_runyu():
    ok(YUEFA == 27759, "月法 27759")
    ok(SUIYU == 10227, f"岁余 {SUIYU}")
    ok(12 * YUEFA == 354 * 940 + 348, "岁法 354 日 348 分")
    rows = []
    for n in range(1, 20):
        tot = n * SUIYU
        r = {"year": n, "cum_fen": tot, "cum_text": f"{n}岁余{tot}分"}
        for k, runs in ((3, 1), (5, 2), (8, 3), (11, 4), (13, 5), (16, 6), (19, 7)):
            if n == k:
                r["run_no"] = runs
                r["after_run"] = tot - runs * YUEFA
        if n in RUN_PRINTED_INNER:
            r["printed_inner"] = RUN_PRINTED_INNER[n]
        rows.append(r)
    ok(19 * SUIYU == 7 * YUEFA == 194313, "十九岁七闰无余")
    ok(divmod(194313, 940) == (206, 673), "七闰 206 日 673 分")
    ok(rows[2]["after_run"] == 2922 and rows[4]["after_run"] == -4383 and rows[7]["after_run"] == -1461,
       "闰余 3/5/8 岁")
    return head("63–64", changed_cells=1, cell_count=19, rifa=RIFA, yuefa=YUEFA, suiyu=SUIYU,
                suifa="354 日 348 分", rows=rows,
                note="外环逐岁累积分（一岁余一万二百二十七分……十九岁余十九万四千三百一十三分）可辨者与推算全同；"
                     "内环「三岁一闰、五岁再闰」古法，五岁、八岁、十三岁、十六岁为先借（负余）。"
                     "框外「岁余法一万一百二十七分」刻误，据本页图内「一岁余一万二百二十七分」改（Q25）")


# ---------------- PDF 66 天帝天将 ----------------
TIANDI = [("大寒", "丑", "子"), ("雨水", "寅", "亥"), ("春分", "卯", "戌"), ("谷雨", "辰", "酉"), ("小满", "巳", "申"),
          ("夏至", "午", "未"), ("大暑", "未", "午"), ("处暑", "申", "巳"), ("秋分", "酉", "辰"), ("霜降", "戌", "卯"),
          ("小雪", "亥", "寅"), ("冬至", "子", "丑")]


def build_tiandi():
    he = {a: b for a, b in ("子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未")}
    he.update({b: a for a, b in list(he.items())})
    for jq, di, jiang in TIANDI:
        ok(he[di] == jiang, f"天帝天将 {jq} {di}{jiang} 非六合")
    ok([r[1] for r in TIANDI] == list("丑寅卯辰巳午未申酉戌亥子"), "天帝顺行")
    ok([r[2] for r in TIANDI] == list("子亥戌酉申未午巳辰卯寅丑"), "天将逆行")
    return head("66", changed_cells=0, cell_count=36,
                rows=[{"zhongqi": a, "tiandi": b, "tianjiang": c} for a, b, c in TIANDI],
                note="天将即太阳（月将）；处暑一条原文缺刻，按体例补列（Q26）")


# ---------------- PDF 68 晷影 ----------------
GUIYING = [("冬至", "斗", "一百五十五", "一丈三尺三"), ("小寒", "女", "一百一十三", "一丈二尺一"),
           ("大寒", "虚", "一百一十", "一丈一尺"), ("立春", "危", "一百六", "九尺六寸"), ("雨水", "室", "一百一", "七尺七寸五分"),
           ("惊蛰", "壁", "九十五", "六尺五寸"), ("春分", "奎", "九十一", "五尺二寸"), ("清明", "胃", "八十三", "四尺一寸五分"),
           ("谷雨", "昴", "七十七", "二尺五寸"), ("立夏", "毕", "七十三", "二尺五寸"), ("小满", "参", "六十九", "一尺六寸九分"),
           ("芒种", "井二度", "六十七", "一尺六寸八分"), ("夏至", "井二十五度", "六十七", "一尺六寸"),
           ("小暑", "柳", "六十七", "一尺五寸"), ("大暑", "星", "七十", "二尺"), ("立秋", "张", "七十二", "二尺三寸五分"),
           ("处暑", "翼", "七十八", "一尺三寸"), ("白露", "轸", "八十四", "四尺二寸五分"), ("秋分", "角", "九十一", "五尺五寸二分"),
           ("寒露", "亢", "九十六", "六尺八寸五分"), ("霜降", "氐", "一百八十三", "八尺四寸"), ("立冬", "尾", "一百七", "一丈八寸二分"),
           ("小雪", "箕", "一百八十一", "一丈四寸"), ("大雪", "斗", "一百八十一", "一丈□尺六□五")]
GUIYING_NOTE = {"冬至": "去极刻「一百五十五度」；据他书 B010《大统历志》二至黄赤道内外 24 度（去极≈91.3+23.9）与本表小寒一百一十三度，改作一百一十五度（Q27）",
                "霜降": "去极刻「一百八十三度」，小雪、大雪「一百八十一度」，皆超出 67–115 度；无从核定（已看过 320/450 dpi）（Q28）",
                "小雪": "见霜降（Q28）", "大雪": "去极见霜降；影长刻「一丈□六五」，无从核定（已看过 320/450 dpi）（Q28）",
                "处暑": "刻「日在昱」＝翼；影「一尺三寸」与前后不连（立秋二尺三寸五分、白露四尺二寸五分），无从核定（Q29）",
                "惊蛰": "刻「京直」，本书 PDF 67、68 同，京直＝惊蛰（俗省）",
                "谷雨": "刻「日在昂」＝昴"}


def zh2int(s):
    if s is None:
        return None
    v, cur = 0, 0
    d = {c: i for i, c in enumerate(NUM)}
    for ch in s:
        if ch == "百":
            v += (cur or 1) * 100
            cur = 0
        elif ch == "十":
            v += (cur or 1) * 10
            cur = 0
        else:
            cur = d[ch]
    return v + cur


def build_guiying():
    rows, bad = [], []
    for jq, xiu, qj, ying in GUIYING:
        q = zh2int(qj)
        r = {"jieqi": jq, "ri_zai": xiu, "qu_ji": q, "printed_qu_ji": qj + "度", "ying": ying}
        if jq == "冬至":
            r["value_qu_ji"] = 115
        if not 60 <= (r.get("value_qu_ji") or q) <= 120:
            bad.append(jq)
        if jq in GUIYING_NOTE:
            r["note"] = GUIYING_NOTE[jq]
        rows.append(r)
    ok(len(rows) == 24, "晷影 24 行")
    ok(bad == ["霜降", "小雪", "大雪"], f"去极越界 {bad}")
    return head("68", changed_cells=1, cell_count=24 * 3, rows=rows, out_of_range=bad,
                instrument="量天景尺长四寸八分，宽一寸，厚四分；首着二穴以定南北二极之天表，上穴深一分半，下穴深一分")


# ---------------- PDF 69–70 昼夜刻与日出入 ----------------
ZHOUYE = {"立春": (44, 56), "雨水": (46, 54), "惊蛰": (48, 52), "春分": (50, 50), "清明": (52, 48), "谷雨": (54, 46),
          "立夏": (56, 44), "小满": (57, 43), "芒种": (58, 42), "夏至": (59, 41), "小暑": (58, 42), "大暑": (57, 43),
          "立秋": (56, 44), "处暑": (54, 46), "白露": (52, 48), "秋分": (50, 50), "寒露": (48, 52), "霜降": (46, 54),
          "立冬": (45, 55), "小雪": (43, 57), "大雪": (42, 58), "冬至": (41, 59), "小寒": (42, 58), "大寒": (43, 57)}
ZHOUYE_NOTE = {"白露": "夜刻似「四十六」，据昼五十二、共百刻作四十八（Q30）",
               "寒露": "夜刻似「五十一」，据昼四十八、共百刻作五十二（Q30）",
               "大雪": "夜刻似「五十六」，据昼四十二、共百刻作五十八（Q30）",
               "小寒": "夜刻似「五十六」，据昼四十二、共百刻作五十八（Q30）",
               "夏至": "表作昼五十九；图下注「夏至昼六十刻为日永……冬至昼四十刻」，两说并存（Q31）",
               "冬至": "表作昼四十一；图注作四十，两说并存（Q31）"}
RICHURU = {"冬至": ("辰初初", "酉正四"), "小寒": ("辰初初", "酉初初"), "大寒": ("卯正四", "酉初初"),
           "立春": ("卯正三", "酉初初"), "雨水": ("卯正二", "酉初三"), "惊蛰": ("卯正一", "酉初三"),
           "春分": ("卯初三", "酉正初"), "清明": ("卯初二", "酉正三"), "谷雨": ("卯初一", "酉正二"),
           "立夏": ("卯初一", "酉正三"), "小满": ("寅正四", "戌初初"), "芒种": ("寅正三", "戌初初"),
           "夏至": ("寅正三", "戌初初"), "小暑": ("寅正二", "戌初初"), "大暑": ("寅正一", "戌初初"),
           "立秋": ("卯初初", "酉正二"), "处暑": ("卯初一", "酉正一"), "白露": ("卯初一", "酉正一"),
           "秋分": ("卯初二", "酉正初"), "寒露": ("卯正一", "酉初四"), "霜降": ("卯正二", "酉初二"),
           "立冬": ("卯正二", "酉初二"), "小雪": ("卯正四", "酉初一"), "大雪": ("卯正四", "酉初初")}
RICHURU_NOTE = {"冬至": "入刻「酉正四」，晚于小寒「酉初初」，与昼四十刻不合；据本表小寒格改作申正四（＝酉初初）（Q32）",
                "大雪": "「入」刻作「天」"}


def ke_index(s):
    """'卯正三' → 自子初初起的刻序（一时八刻：初初…初四，正初…正四只取四刻近似；用于比较早晚）"""
    z, half, k = s[0], s[1], "初一二三四".index(s[2])
    return ZHI.index(z) * 10 + (0 if half == "初" else 5) + k


def build_zhouye():
    rows, changed = [], 0
    for jq in JIEQI:
        zh, ye = ZHOUYE[jq]
        ok(zh + ye == 100, f"昼夜刻 {jq}")
        chu, ru = RICHURU[jq]
        r = {"jieqi": jq, "zhou_ke": zh, "ye_ke": ye, "chu": chu, "ru": ru}
        if jq in ZHOUYE_NOTE:
            r["note_ke"] = ZHOUYE_NOTE[jq]
            if "作" in ZHOUYE_NOTE[jq] and "两说" not in ZHOUYE_NOTE[jq]:
                changed += 1
        if jq in RICHURU_NOTE:
            r["note_chuoru"] = RICHURU_NOTE[jq]
            if jq == "冬至":
                r["value_ru"] = "申正四"
                changed += 1
        rows.append(r)
    # 出入时刻单调：夏至前日出渐早、冬至前渐晚（允许相等）
    xs = [ke_index(RICHURU[j][0]) for j in JIEQI]
    order_bad = [JIEQI[i + 1] for i in range(12) if xs[i + 1] > xs[i]]
    return head("69–70", changed_cells=changed, cell_count=24 * 4, rows=rows, chu_monotone_bad=order_bad,
                note="出入时刻为原表所载；整理者只验昼夜共百刻及日出早晚次序，不以实测改")


# ---------------- PDF 71 神藏煞没四大吉时 ----------------
SHENZANG = [("壬", "亥", "子"), ("癸", "子", "丑"), ("艮", "丑", "寅"), ("甲", "寅", "卯"), ("乙", "卯", "辰"),
            ("巽", "辰", "巳"), ("丙", "巳", "午"), ("丁", "午", "未"), ("坤", "未", "申"), ("庚", "申", "酉"),
            ("辛", "酉", "戌"), ("乾", "戌", "亥")]
SHAN24 = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"


def build_shenzang():
    rows = []
    for g, a, b in SHENZANG:
        i = SHAN24.index(g)
        ok(SHAN24[i - 1] == a and SHAN24[(i + 1) % 24] == b, f"神藏煞没 {g} 不在 {a}{b} 之间")
        rows.append({"shi": g + "时", "from": a + "正三刻", "to": b + "初二刻", "span_ke": "正三、正四、初初、初一（至初二）"})
    return head("71", changed_cells=0, cell_count=36, rows=rows,
                note="十二干维时，每时起本支正三刻，止次支初二刻；题「定神藏煞没四大吉时」（「大」刻似「六」）")


# ---------------- PDF 72 时上下四刻分数 ----------------
def build_shike():
    tot_fen = 100 * 60
    per = tot_fen // 12
    ok(per == 500, "一时 500 分")
    ok(10 + 4 * 60 == 250, "上四刻 250 分")
    ok(96 + 4 == 100 and 4 * 60 // 12 == 20, "余四刻分十二时，每时 20 分")
    return head("72", changed_cells=0, cell_count=6, rows=[
        {"item": "一时", "value": "八刻二十分＝五百分"},
        {"item": "初初刻", "value": "一十分"}, {"item": "初一至初四刻", "value": "各六十分"},
        {"item": "上四刻", "value": "初初至初四，共二百五十分"},
        {"item": "正初刻", "value": "一十分"}, {"item": "下四刻", "value": "正初至正四，共二百五十分"}],
        banye="子时上四刻属本日，下四刻属次日（第二日管）；例：成化十八年壬寅四月二十六日甲子夜子时初二刻小满，作二十六日管，故有「夜」字")


# ---------------- PDF 45–46 太阴过宫图 环内日数 ----------------
# 十二环，内一环起。每环逆时针：○（圈字）、初一/廿八、初二/廿九、初三/三十、初四……廿七，共 28 格；
# 内一环廿六、廿七挤刻一格，只 27 格。PDF 46（左半圆）从上到下、接 PDF 45（右半圆）从上到下即逆时针一周。
# 每环：(PDF 46 首格日, PDF 46 末格日, 圈字角度（自正上方顺时针，展开图量）, 初一格外对之宿)
TAIYIN_RINGS = [(13, 25, 160.3, ("危",)), (10, 23, 129.1, ("壁", "奎")), (8, 20, 101.4, ("娄",)),
                (6, 18, 73.2, ("毕",)), (4, 16, 44.1, ("井",)), (2, 15, 9.8, ("鬼", "柳")),
                (26, 13, 346.1, ("张",)), (25, 11, 319.2, ("翼",)), (23, 8, 292.8, ("角",)),
                (20, 6, 261.5, ("氐", "房")), (18, 3, 222.4, ("斗",)), (15, 1, 192.4, ("牛",))]
# 两页接缝处另读：PDF 45 首格日、末格日（与上表推出的应相合）
TAIYIN_SEAM45 = [(26, 12), (24, 9), (21, 7), (19, 5), (17, 3), (16, 1), (14, 25), (12, 24), (9, 22), (7, 19),
                 (4, 17), (2, 14)]
TAIYIN_FORM = {(9, 24): "刻「二十四」三字", (8, 26): "刻「二十六」三字", (8, 27): "刻「二十七」三字",
               (9, 1): "刻作「初□/□八」，「一」「廿」位不显（试 300、600 dpi），据本图其余十一环同位作初一/廿八（Q48）"}


def taiyin_cell(k, ring):
    if k == 0:
        return "○"
    if ring == 1 and k == 26:
        return "廿六/廿七"
    return f"{cn(k)}/{cn(k + 27)}" if k <= 3 else cn(k)


def xiu_in_gong(x, g):
    seq = list(B010_CHIDAO)
    (a, _), (b, _) = TAIYIN_GONG[g]
    i, j, k = seq.index(a), seq.index(b), seq.index(x)
    return (k - i) % 28 <= (j - i) % 28


def build_taiyin_richan():
    rings, n = [], 0
    moon = F(13) + F(7, 19)
    # 27 日月行 360又18/19 度，距周天 365¼ 不足一格（365¼/28），故廿八、廿九、三十回到初一、初二、初三格
    ok(abs(27 * moon - F(1461, 4)) < F(1461, 4) / 28, "太阴 27 日行度与周天差不足一格")
    ok(abs(F(360, 28) - moon) < 1, "每格 360/28 度近太阴日行 13 度")
    prev = None
    for r, ((t46, b46, deg, xiu), (t45, b45)) in enumerate(zip(TAIYIN_RINGS, TAIYIN_SEAM45), 1):
        seq = [k for k in range(28) if not (r == 1 and k == 27)]  # 逆时针格序，0＝圈字
        days = [d for k in seq for d in ((k, k + 27) if 1 <= k <= 3 else (26, 27) if r == 1 and k == 26 else (k,)) if d]
        ok(sorted(days) == list(range(1, 31)), f"太阴第{r}环 日数 1–30 各一")
        ok(len(seq) == (27 if r == 1 else 28), f"太阴第{r}环 格数")
        i0, i1 = seq.index(t46), seq.index(b46)
        walk = seq[i0:] + seq[:i0]
        p46, p45 = walk[:(i1 - i0) % len(seq) + 1], walk[(i1 - i0) % len(seq) + 1:]
        ok((p45[0], p45[-1]) == (t45, b45), f"太阴第{r}环 PDF 45 首末格 {p45[0]},{p45[-1]} 与另读 {t45},{b45}")
        ok((0 in p45) == (0 < deg < 180), f"太阴第{r}环 圈字所在页与角度 {deg}")
        if prev is not None:
            step = (prev - deg) % 360
            ok(20 <= step <= 40, f"太阴第{r}环 较内环逆移 {step:.1f} 度（约太阳一月行度）")
        prev = deg
        m = r - 1
        g_now, g_next = SUN_GONG_BY_MONTH[m], SUN_GONG_BY_MONTH[(m + 1) % 12]
        ok(any(xiu_in_gong(x, g) for x in xiu for g in (g_now, g_next)),
           f"太阴第{r}环 初一对{xiu} 不在{g_now}/{g_next}宫")

        def cells(ks, page):
            out = []
            for k in ks:
                c = {"day": taiyin_cell(k, r), "pdf": page}
                kk = 26 if (r == 1 and k == 26) else k
                if (r, kk) in TAIYIN_FORM:
                    c["printed_form"] = TAIYIN_FORM[(r, kk)]
                out.append(c)
            return out
        rings.append({"ring": r, "month": MONTHS[m] + "月（推定）", "circle_deg": deg, "chuyi_xiu": "／".join(xiu) + ("（格跨宿界，Q51）" if len(xiu) > 1 else ""),
                      "sun_gong_doumu": g_now,
                      "cells": cells(p46, f"46（{leaf(46)}）") + cells(p45, f"45（{leaf(45)}）")})
        n += len(seq)
    ok(abs(sum((TAIYIN_RINGS[i - 1][2] - TAIYIN_RINGS[i][2]) % 360 for i in range(12)) - 360) < 1e-6, "十二环逆移合一周")
    return head("45–46", leaf="9b–10a", changed_cells=0, cell_count=n, rings=rings,
                layout="每环逆时针：○、初一/廿八、初二/廿九、初三/三十、初四……廿七，计 28 格（○＝圈字，Q47）；"
                       "内一环廿六、廿七挤刻一格（Q49），计 27 格。同一角度向外一环日数减二至三，即太阳一月东行之数",
                month_order="图上无月名；按各环初一格外对之宿与斗母太阴表（PDF 51–52）「太阳所到之宫起初一」"
                            "推定内一环正月、外一环十二月（Q50）",
                check="已逐格对图（300 dpi 展开图放大 1.3–2 倍逐段读；圈字、重叠格、挤刻格另以 600 dpi 展开图核），"
                      "改 0 格；格序按 1–30 各一、两页接缝首末格、圈字所在页、环间逆移、初一所在宫自检")


# ---------------- 大统表与 43–44 过宫图互核 ----------------
def cross_guogong(dt_seq):
    rows = dict(dt_seq)
    res = []
    for zq, bx, bd, ci, gong, mk, sx, sd, after in GUOGONG_ZHONG:
        ok(SHIJUE[gong] == (bx, bd), f"过宫 {zq} 时入 {bx}{bd} 与诗诀 {SHIJUE[gong]}")
        ok(TAIYIN_GONG[gong][0] == (bx, bd), f"太阴宫界 {gong} 起 {TAIYIN_GONG[gong][0]}")
        cells = rows[zq]
        first = cells[0]
        r = {"zhongqi": zq, "gong": gong, "boundary": f"{bx}{bd}", "sun_at_printed": f"{sx}{sd}",
             "datong_day1": None if first is None else f"{first[0]}{first[1]}"}
        if first and first[0] == sx:
            r["diff_day1"] = first[1] - sd
        idx = next((i for i, c in enumerate(cells) if c == (bx, bd)), None)
        if after and idx is not None:
            r["after_printed"] = f"後{after[0]}日{after[1]}"
            r["boundary_offset"] = idx
            r["diff"] = round(idx - (after[0] + after[1] / 12), 2)
        res.append(r)
    for jq, mk, sx, sd, ci in GUOGONG_JIE:
        first = rows[jq][0]
        r = {"jie": jq, "sun_at_printed": f"{sx}{sd}", "datong_day1": f"{first[0]}{first[1]}"}
        if sd is not None and first[0] == sx:
            r["diff_day1"] = first[1] - sd
        res.append(r)
    big = [r for r in res if abs(r.get("diff", 0)) > 1.5 or abs(r.get("diff_day1", 0)) > 1]
    return res, big


def dump_txt(name, obj):
    lines = [f"# B011 康熙本卷一 {name}", f"# 出处：PDF {obj['_source']['pdf_pages']}（sha256 {SHA8}）", f"# {REVIEW}",
             f"# 脚本：{SCRIPT}", ""]
    for k, v in obj.items():
        if k.startswith("_"):
            continue
        if isinstance(v, list):
            lines.append(f"## {k}")
            for it in v:
                if isinstance(it, dict):
                    lines.append(" | ".join(f"{a}={json.dumps(b, ensure_ascii=False) if isinstance(b, (list, dict)) else b}"
                                            for a, b in it.items()))
                else:
                    lines.append(str(it))
        else:
            lines.append(f"{k}: {json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v}")
    return "\n".join(lines) + "\n"


def main():
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[4]
    out = {}
    out["shuoyue"] = build_shuoyue()
    out["shierci"] = build_shierci()
    sx_seq, sx_an, out["shixian-richan"] = build_richan(SHIXIAN, SHIXIAN_NOTE, "时宪", "47–48", SHIXIAN_WIDTH,
                                                        SHIXIAN_XIU, changed=4)
    dt_seq, dt_an, out["datong-richan"] = build_richan(DATONG, DATONG_NOTE, "大统", "49–50", changed=1)
    gg, gg_big = cross_guogong(dt_seq)
    out["taiyang-guogong"] = head("43–46", changed_cells=2, cell_count=12 * 6 + 12 * 4 + 12 * 2,
                                  zhongqi=[{"zhongqi": a, "shiru": f"{b}{c}度", "ci": d, "gong": e, "mountain": f,
                                            "sun_at": f"{g}{h}度", "after": None if i is None else f"後{i[0]}日{i[1]}",
                                            **({"note": GUOGONG_NOTE[a]} if a in GUOGONG_NOTE else {})}
                                           for a, b, c, d, e, f, g, h, i in GUOGONG_ZHONG],
                                  jie=[{"jie": a, "mountain": b, "sun_at": f"{c}{d if d is not None else '□'}度", "ci": e,
                                        **({"note": GUOGONG_NOTE[a]} if a in GUOGONG_NOTE else {})}
                                       for a, b, c, d, e in GUOGONG_JIE],
                                  taiyin_gong=[{"gong": g, "from": f"{a[0]}{a[1]}度", "to": f"{b[0]}{b[1]}度"}
                                               for g, (a, b) in TAIYIN_GONG.items()],
                                  cross_datong=gg, cross_big=gg_big,
                                  note="PDF 45–46 太阴过宫图环内逐日日数格见 B011-kx-j01-taiyin-richan")
    out["taiyin-richan"] = build_taiyin_richan()
    out["xiudu"] = build_xiudu()
    out["doumu"] = build_doumu()
    out["yingju"] = build_yingju()
    out["shiyiyao"] = build_yao()
    out["runyu"] = build_runyu()
    out["tiandi-tianjiang"] = build_tiandi()
    out["guiying"] = build_guiying()
    out["zhouye-richuru"] = build_zhouye()
    out["shenzang"] = build_shenzang()
    out["shike"] = build_shike()

    # 时宪宿宽合计 360；太阴宫界首尾相接
    # 各宿「初至 N」计 N+1 度（含零头），合计 365，不等于 360；只核与逐日表换宿处
    ok(out["xiudu"]["shixian_total"] == 365, f"时宪宿宽合计 {out['xiudu']['shixian_total']}")
    gongs = list(TAIYIN_GONG)
    xiu_seq = list(B010_CHIDAO)
    for g in gongs:
        (_, _), (bx, bd) = TAIYIN_GONG[g]
        nxt = [h for h in gongs if TAIYIN_GONG[h][0] in ((bx, bd + 1), (xiu_seq[(xiu_seq.index(bx) + 1) % 28], 1))]
        ok(len(nxt) == 1, f"太阴宫界 {g} 止 {bx}{bd} 后无接续宫")

    data = root / "docs/sources/data"
    total = 0
    for name, obj in out.items():
        (data / f"B011-kx-j01-{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", "utf-8")
        (data / f"B011-kx-j01-{name}.txt").write_text(dump_txt(name, obj), "utf-8")
        total += obj["cell_count"]
    print(f"写出 {len(out)} 表，共 {total} 格")
    print(f"时宪逐日跳格/重格 {len(sx_an)}：", "；".join(sx_an))
    print(f"大统逐日跳格/重格 {len(dt_an)}：", "；".join(dt_an))
    print("十二次外环宿度合计", out["shierci"]["ring_total"], "（周天 365.25）")
    print("古历宿度（除危）合计", out["xiudu"]["guli_known_total"], "→ 危按 365 推", out["xiudu"]["guli_wei_by_total"])
    print("过宫图与大统表差 >1：", [(r.get("zhongqi") or r.get("jie"), r.get("diff", r.get("diff_day1"))) for r in gg_big])
    print("日出早晚次序不合：", out["zhouye-richuru"]["chu_monotone_bad"])
    if FAIL:
        print("自检失败：")
        for f in FAIL:
            print("  -", f)
        sys.exit(1)
    print("自检全部通过")


if __name__ == "__main__":
    main()
