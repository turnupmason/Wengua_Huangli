# Build y15.json from y15_src.txt (image transcription of 卷十五 年表二, 中册 PDF p227-257).
import json, re, os
D = os.path.dirname(os.path.abspath(__file__))
ROWS = ["天道", "天德", "天德合", "月德", "月德合", "月空", "阳贵人", "阴贵人", "飞天禄", "飞天马",
        "月紫白_一白", "月紫白_六白", "月紫白_八白", "月紫白_九紫", "月建", "月破", "月克山家", "阴府太岁",
        "天官符", "地官符", "小月建", "大月建", "飞大煞", "丙丁独火", "月游火", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
XG = {"x1": "开山立向修方凶", "x2": "开山凶", "x3": "立向凶", "x4": "修方凶"}


def kv(s):
    """'a=1 b=2 3 c=' -> {a:'1', b:'2 3', c:''}; bare tokens continue the previous value."""
    out, last = {}, None
    for t in s.split():
        if "=" in t:
            last, v = t.split("=", 1); out[last] = v
        else:
            out[last] += " " + t
    return out


years, cur = [], None
for ln in open(os.path.join(D, "y15_src.txt"), encoding="utf-8"):
    ln = ln.rstrip("\n")
    if not ln.strip() or ln.startswith("#"):
        continue
    tag, _, rest = ln.partition(" ")
    if tag.startswith("@"):
        cur = {"year": tag[1:], "pages": [int(p) for p in rest.split(",")], "head": "",
               "ji_text": {}, "xiong_text": {v: {} for v in XG.values()},
               "month_tables": {}, "sanqi": {}, "print_notes": []}
        years.append(cur)
    elif tag == "head":
        cur["head"] = rest
    elif tag == "ji":
        cur["ji_text"].update(kv(rest))
    elif tag == "zb":
        cur["ji_text"]["三元紫白"] = {k: dict(zip(["一白", "六白", "八白", "九紫"], v.split(","))) for k, v in kv(rest).items()}
    elif tag == "gs":
        cur["ji_text"]["盖山黄道"] = kv(rest)
    elif tag == "ttq":
        cur["ji_text"]["通天窍"] = dict(p.split("=", 1) for p in rest.split("|"))
    elif tag == "zm":
        cur["ji_text"]["走马六壬"] = kv(rest)
    elif tag == "sl":
        cur["ji_text"]["四利三元"] = kv(rest)
    elif tag in XG:
        cur["xiong_text"][XG[tag]] = kv(rest)
    elif tag == "note":
        cur["print_notes"].append(rest)
    elif tag in ("乙", "丙", "丁"):
        cells = ["" if c == "_" else c for c in rest.split()]
        assert len(cells) == 8, (cur["year"], tag, cells)
        cur["sanqi"][tag] = cells
    elif tag in ROWS:
        cells = ["" if c == "_" else c for c in rest.split()]
        assert len(cells) == 12, (cur["year"], tag, len(cells))
        cur["month_tables"][tag] = cells
    else:
        raise SystemExit(f"unknown line: {ln}")

for y in years:  # keep the reference key order
    y["month_tables"] = {k: y["month_tables"][k] for k in ROWS if k in y["month_tables"]}

ref = json.load(open("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json", encoding="utf-8"))
out = {
    "source": "孙正治注译《协纪辨方书》中册（中医古籍出版社 2012）扫描影像 卷十五 年表二（PDF p227-257；书页 = PDF 页 + 408）",
    "range": "p227-257",
    "cell_conventions": {
        "stacked": "两层格（月克山家等）上字在前、下字在后连写；格线缺失时按列位归格",
        "三行格": "天官符、地官符、小月建、大月建、飞大煞 每格三行 上/宫/下 以「/」连；仅宫行有字者只记该字（如「中」）；空行留空（如「/兑/辛」「戌/中/」「丑//寅」）",
        "丙丁独火": "格内两字横排者记「X/Y」（前字丙火、后字丁火）；单字照录",
        "blank": "空格记作 \"\"",
        "照图": "本卷印本多处错行、错字（详见各年 print_notes），JSON 一律照影像录，不复原",
    },
    "month_table_sections": ref["month_table_sections"],
    "month_cols": ref["month_cols"],
    "sanqi_cols": ref["sanqi_cols"],
    "years": years,
}
json.dump(out, open(os.path.join(D, "y15.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("years", [y["year"] for y in years], "rows", [len(y["month_tables"]) for y in years])
