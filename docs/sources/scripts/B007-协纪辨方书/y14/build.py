# build notes3/y14.json from y14/t.txt and diff vs 刘本 (B007-p399-415.json) and OCR draft (B007-nianbiao.json)
import json, sys
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
liu = json.load(open(R + "/B007-p399-415.json", encoding="utf8"))
ocr = json.load(open(R + "/B007-nianbiao.json", encoding="utf8"))["years"]
def kv(s):
    out = {}
    for part in s.split("|"):
        k, v = part.split(" ", 1); out[k] = v
    return out
years = []
for blk in open(S + "/y14/t.txt", encoding="utf8").read().split("=== ")[1:]:
    lines = blk.strip().split("\n"); h = lines[0].split()
    y = {"year": h[0], "pages": [int(p) for p in h[1:]], "head": "", "ji_text": {}, "xiong_text": {}, "month_tables": {}, "sanqi": {}, "print_notes": []}
    for ln in lines[1:]:
        tag, rest = ln.split(" ", 1)
        if tag == "head": y["head"] = rest
        elif tag == "吉": y["ji_text"].update(kv(rest))
        elif tag == "紫白":
            z = {}
            for part in rest.split("|"):
                a = part.split(); z[a[0]] = dict(zip(["一白", "六白", "八白", "九紫"], a[1:]))
            y["ji_text"]["三元紫白"] = z
        elif tag == "盖山": y["ji_text"]["盖山黄道"] = kv(rest)
        elif tag == "通天窍":
            a = rest.split("|"); y["ji_text"]["通天窍"] = {"三合前方": a[0], "三合后方": a[1], "十二吉山宜": a[2]}
        elif tag == "六壬":
            a = rest.split("|"); d = kv("|".join(a[:6])); d["十二吉山宜"] = a[6]; y["ji_text"]["走马六壬"] = d
        elif tag == "四利": y["ji_text"]["四利三元"] = kv(rest)
        elif tag == "凶": y["xiong_text"]["开山立向修方凶"] = kv(rest)
        elif tag == "开山": y["xiong_text"]["开山凶"] = kv(rest)
        elif tag == "立向": y["xiong_text"]["立向凶"] = kv(rest)
        elif tag == "修方": y["xiong_text"]["修方凶"] = kv(rest)
        elif tag == "M":
            a = rest.split(); y["month_tables"][a[0]] = ["" if c == "_" else c for c in a[1:]]
        elif tag == "Q":
            a = rest.split(); y["sanqi"][a[0]] = a[1:]
        elif tag == "NOTE": y["print_notes"].append(rest)
        else: raise SystemExit("bad tag " + tag)
    years.append(y)
order = [k for k in liu["years"][0]["month_tables"]]
for y in years:  # same key order as 刘本
    y["month_tables"] = {k: y["month_tables"][k] for k in order}
out = {k: liu[k] for k in ("cell_conventions", "month_table_sections", "month_cols", "sanqi_cols")}
out = {"source": "孙正治注译《协纪辨方书》（中医古籍出版社2012）中册 卷十四 年表一，PDF p180–p226（印本页 588–634）；按页图逐格录",
       "range": "中册 PDF p180-p226", **out,
       "cell_conventions_extra": "丙丁独火 孙本横排两字（左丙右丁）记作「丙/丁」；月克山家 两行格按上下连写（「乾兑」=上乾下兑）；印误照录，于 print_notes 说明",
       "derived_pattern_flying_table_by_zhi": liu["derived_pattern_flying_table_by_zhi"], "years": years}
json.dump(out, open(S + "/notes3/y14.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
# ---- diffs
def flat(y):
    f = {}
    def walk(p, v):
        if isinstance(v, dict):
            for k, w in v.items(): walk(p + [k], w)
        elif isinstance(v, list):
            for i, w in enumerate(v): f["/".join(p) + f"[{i+1}]"] = w
        else: f["/".join(p)] = v
    walk([], {"head": y["head"], "ji": y["ji_text"], "xiong": y["xiong_text"], "M": y["month_tables"], "Q": y["sanqi"]})
    return f
norm = lambda s: (s or "").replace(" ", "").replace("，", "").replace("。", "")
L = {y["year"]: y for y in liu["years"]}
res = []
for y in years:
    a, b = flat(y), flat(L[y["year"]])
    for k in sorted(set(a) | set(b), key=lambda k: list(a).index(k) if k in a else 9999):
        if norm(a.get(k)) != norm(b.get(k)):
            res.append((y["year"], k, b.get(k), a.get(k)))
json.dump(res, open(S + "/y14/diff_liu.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
for r in res: print("LIU", *r)
# OCR draft (月表 only + 文字 tokens)
oc = []
for y in years:
    d = ocr.get(y["year"], {}); m = d.get("月表", {})
    for k, v in y["month_tables"].items():
        ov = m.get(k)
        if ov is None: oc.append((y["year"], k, "缺行", "")); continue
        for i in range(12):
            o = ov[i].replace("/", "") if i < len(ov) else "(缺)"
            if norm(o) != norm(v[i].replace("/", "")): oc.append((y["year"], f"{k}[{i+1}]", o, v[i]))
    oq = m.get("三奇", {})
    for g, v in y["sanqi"].items():
        ov = oq.get(g, [])
        for i in range(8):
            o = ov[i] if i < len(ov) else "(缺)"
            if o != v[i]: oc.append((y["year"], f"三奇{g}[{i+1}]", o, v[i]))
json.dump(oc, open(S + "/y14/diff_ocr.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
from collections import Counter
print("OCR diffs per year:", Counter(r[0] for r in oc))
