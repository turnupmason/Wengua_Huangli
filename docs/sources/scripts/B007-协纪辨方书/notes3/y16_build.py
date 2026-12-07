# build y16.json from y16_data.py (image readings) + diff against OCR draft B007-nianbiao.json
import json, sys, os
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from y16_data import YEARS
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
ref = json.load(open(REPO + "B007-p399-415.json", encoding="utf-8"))
draft = json.load(open(REPO + "B007-nianbiao.json", encoding="utf-8"))["years"]
ORDER = list(ref["years"][0]["month_tables"].keys())

def row(s): return ["" if c == "_" else c for c in s.split()]
def kv(s): return {k: v.replace("~", " ") for k, v in (t.split("=", 1) for t in s.split())}

out_years = []
for y in YEARS:
    zb = {}
    for part in y["zibai"].split("|"):
        name, *cells = part.split()
        zb[name] = {c[:2]: c[2:] for c in sorted(cells, key=lambda c: ["一白", "六白", "八白", "九紫"].index(c[:2]))}
    ji = kv(y["ji"]); ji["三元紫白"] = zb
    ji["盖山黄道"] = kv(y["gaishan"]); ji["通天窍"] = kv(y["tongtian"])
    ji["走马六壬"] = kv(y["zouma"]); ji["四利三元"] = kv(y["sili"])
    xiong = {"开山立向修方凶": kv(y["x1"]), "开山凶": kv(y["x2"]), "立向凶": kv(y["x3"]), "修方凶": kv(y["x4"])}
    mt = {k: row(y["m"][k]) for k in ORDER}
    sq = dict(zip("乙丙丁", (row(r) for r in y["sanqi"].split("|"))))
    out_years.append({"year": y["year"], "pages": y["pages"], "head": y["head"], "ji_text": ji,
                      "xiong_text": xiong, "month_tables": mt, "sanqi": sq, "print_notes": y["notes"]})

doc = {
    "source": "孙正治注译《协纪辨方书》中册（中医古籍出版社 2012）卷十六 年表三 甲申—癸巳；据扫描页图像逐格录入（PDF p258 目录，p259-288 正文；书页 666-696）",
    "range": "中册 PDF p258-288",
    "cell_conventions": {
        "stacked": "月克山家等两行格按自上而下连写（如「乾兑」）；三行一组格（天官符、地官符、小月建、大月建、飞大煞）记作「上/宫/下」，只印中宫一字者记「中」；错位格保留空位，如「戌/乾/」「/中/亥」。去掉「/」即卷十四（B007-p399-415.json）写法",
        "丙丁独火": "「X/Y」= 格内左字/右字（本卷两字横排，按体例左为丙火、右为丁火）；单字「中」= 只印一字",
        "blank": "空格记作 \"\"",
        "as_printed": "一律照图录印本原样（含错位、错字），推定正字写在各年 print_notes，不改格值",
    },
    "month_table_sections": ref["month_table_sections"],
    "month_cols": ref["month_cols"],
    "sanqi_cols": ref["sanqi_cols"],
    "years": out_years,
}
json.dump(doc, open(os.path.join(HERE, "y16.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("wrote y16.json", len(out_years), "years")

# ---- diff vs OCR draft ----
def norm(c): return c.replace("/", "")
report = []
for y in out_years:
    d = draft[y["year"]]; dm = d["月表"]
    diffs = []
    for k in ORDER:
        mine = [norm(c) for c in y["month_tables"][k]]
        theirs = [norm(c) for c in dm.get(k, [""] * 12)]
        theirs += [""] * (12 - len(theirs))
        for i, (a, b) in enumerate(zip(mine, theirs)):
            if a != b: diffs.append((k, i, b, a))
    for s in "乙丙丁":
        theirs = dm.get("三奇", {}).get(s, [""] * 8)
        for i, (a, b) in enumerate(zip(y["sanqi"][s], theirs)):
            if a != b: diffs.append(("三奇" + s, i, b, a))
    # text: each key+value must appear in the joined draft text
    dtext = "".join(d["文字"]).replace(" ", "")
    tdiff = []
    def walk(obj, pre=""):
        for k, v in obj.items():
            if isinstance(v, dict): walk(v, k)
            else:
                key = k if pre not in ("上元", "中元", "下元") else k
                probe = (key + v).replace(" ", "")
                if probe not in dtext: tdiff.append((pre, k, v))
    walk(y["ji_text"]); walk(y["xiong_text"])
    if y["head"].replace("，", "").replace("。", "") not in dtext: tdiff.append(("", "head", y["head"]))
    report.append({"year": y["year"], "cells": diffs, "text": tdiff})
json.dump(report, open(os.path.join(HERE, "y16_diff.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
for r in report:
    print(r["year"], "cell diffs:", len(r["cells"]), "text diffs:", len(r["text"]))
