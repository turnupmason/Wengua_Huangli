# Build j32v.json = B007-j32.json re-verified against page images xia p202-p231. Run: python -W ignore j32v_build.py
# Image check found every name in every cell identical to the docx transcription; this script only
# (a) replaces OCR-noisy `printed` strings with the image text, (b) adds page numbers,
# (c) marks print errors that the old notes had filed as OCR errors, (d) rewrites the 壬子/辛亥 provenance.
import json, sys, os, copy
sys.stdout.reconfigure(encoding="utf-8")
H = os.path.dirname(os.path.abspath(__file__))
SRC = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-j32.json"
d = json.load(open(SRC, encoding="utf-8"))
o = copy.deepcopy(d)
G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
days = [G[i % 10] + Z[i % 12] for i in range(60)]
# PDF page of each day table: p204 甲子乙丑丙寅 ... p219 己酉庚戌辛亥(+壬子戌亥 rows), p220 癸丑... p223 壬戌癸亥
PAGE = {}
order = [x for x in days if x != "壬子"]
for i, x in enumerate(order):
    PAGE[x] = 204 + i // 3
PAGE["壬子"] = 219
# print errors in the 2012 edition (seen on the image; old notes listed them as OCR noise)
PRINT_ERR = {("壬午", "辰"): ("开牢", "天牢"), ("乙酉", "申"): ("大官贵人", "天官贵人"),
             ("丙戌", "亥"): ("天堂", "玉堂"), ("戊子", "卯"): ("玉常", "玉堂"),
             ("癸巳", "卯"): ("福星贵从", "福星贵人")}
o["source"] = ("《钦定协纪辨方书》卷三十二 日表（中医古籍出版社2012 孙正治注译本 下册 PDF p202–p231 = 书页 1073–1102；"
               "据扫描页图逐格核对，原 docx OCR 录文见 B007-j32.json）")
o["pages"] = {"目录": 202, "日表小序": 203, "六十日时辰定局": [204, 223], "贵登天门时定局": [224, 227], "四大吉时定局": [228, 231]}
for day in days:
    for r in o["shichen"][day]:
        b = r["shi"][0]
        r["page"] = PAGE[day]
        names = r["ji"] + r["xiong"]
        r["printed"] = " ".join(names)
        if (day, b) in PRINT_ERR:
            bad, good = PRINT_ERR[(day, b)]
            r["printed"] = r["printed"].replace(good, bad)
            r["print_error"] = {"印作": bad, "当作": good}
        if day == "庚寅" and b == "子":
            r["printed"] = "青龙、五不遇"
        if r.get("flag"):
            r["flag"]["image"] = "图版印作如此（非 OCR 之误）"
        r.pop("source", None)
# 辛亥 戌亥 and 壬子: the printed book itself has no 壬子 table (p219→p220 continuous, 书页 1090→1091);
# 辛亥 table rows 戌/亥 print 壬子's 戌/亥 values.
for r in o["shichen"]["辛亥"]:
    if r["shi"][0] in "戌亥":
        r["printed"] = {"戌": "天刑", "亥": "日禄 朱雀"}[r["shi"][0]]
        r["source"] = ("按卷七起例重建：印本（p219）辛亥表此行印作「%s」，实为壬子日%s之值；"
                       "印本漏排辛亥戌亥二行与壬子表头及子至酉十行" % (r["printed"], r["shi"]))
for r in o["shichen"]["壬子"]:
    b = r["shi"][0]
    if b in "戌亥":
        r["printed"] = {"戌": "天刑", "亥": "日禄 朱雀"}[b]
        r["source"] = "印本误接在辛亥表末（p219 第 11–12 行），合起例"
    else:
        r["printed"] = None
        r["page"] = None
        r["source"] = "按卷七起例重建：2012 印本本身无壬子表（非 OCR 漏页）"
m = o["shichen_meta"]
m["note"] = ("图版核实：每日一表，表头「某某日十二时」，行首只印「子时…亥时」与神煞名，**不印时干支，也不印吉凶断语**；"
             "hour 为按五鼠遁推出的时干支，verdict 一律 null。ji/xiong：吉=贵人禄马喜神日建日合与六黄道；凶=破害刑五不遇路空旬空与六黑道。"
             "printed=图版原文（名目间以空格隔开；误字照印，另记 print_error）。凡与卷七起例不合之格加 flag，图版逐格核实均印作如此。"
             "2012 印本无壬子表：辛亥表末两行印的是壬子戌亥之值；壬子子至酉十格与辛亥戌亥二格按卷七起例重建，source 注明。")
m["pages"] = PAGE
# 贵登天门
GP = {"雨水": 224, "春分": 224, "谷雨": 224, "小满": 225, "夏至": 225, "大暑": 225,
      "处暑": 226, "秋分": 226, "霜降": 226, "小雪": 227, "冬至": 227, "大寒": 227}
for k, s in o["guideng"]["sections"].items():
    s["page"] = GP[k]
    s["heading_printed"] = s["heading"]
    prev = None
    for r in s["rows"]:
        shi = r["shi"] + "时"
        if (k, r["day"], r["shi"]) in (("小雪", "乙", "巳"), ("冬至", "甲", "巳")):
            shi = "己时"
            r["print_error"] = {"印作": "己时", "当作": "巳时"}
        r["printed"] = [(r["day"] + "日 " if r["day"] != prev else "") + shi, r["jiang_jia"], r["gui"]]
        prev = r["day"]
o["guideng"]["note"] += " 图版核实：12 节 137 行与 docx 录文全同；夏至戊亥「阳贵未」、秋分丁辰「阴贵亥」、冬至癸酉「阴贵巳」、大寒丁寅「阳贵酉」、小雪无壬日行，均印本如此。"
# 四大吉时
SP = {"雨水": 228, "春分": 228, "谷雨": 228, "小满": 229, "夏至": 229, "大暑": 229,
      "处暑": 230, "秋分": 230, "霜降": 230, "小雪": 231, "冬至": 231, "大寒": 231}
for k, s in o["sida"]["sections"].items():
    s["page"] = SP[k]
    s["heading_printed"] = s["heading"].replace("日躔在", "日躔大") if k in ("小满", "大寒") else s["heading"]
    s["flags"] = [f for f in s.get("flags", []) if "OCR" not in f]
    if k == "春分":
        s["print_errors"] = [{"格": "乙日坤", "印作": "坤太阳", "当作": "坤太阴"}, {"格": "丙日艮", "印作": "艮太后", "当作": "艮天后"}]
    if k in ("小满", "大寒"):
        s["print_errors"] = [{"格": "表头", "印作": s["heading_printed"], "当作": s["heading"]}]
    if not s["flags"]:
        del s["flags"]
o["sida"]["note"] += " 图版核实：432 格与 docx 录文全同（腾蛇印作「螣蛇」，此处统一作腾蛇）。"
json.dump(o, open(os.path.join(H, "j32v.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("written", sum(len(v) for v in o["shichen"].values()), "shichen cells")
