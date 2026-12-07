# Item-level check of the OCR draft 「文字」 (all years jumbled into 壬午/癸未) against y15.json image text.
import json, re
dr = json.load(open("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-nianbiao.json", encoding="utf-8"))["years"]
me = json.load(open("y15.json", encoding="utf-8"))["years"]
have = {}
def walk(o, gz):
    for k, v in o.items():
        if isinstance(v, dict): walk(v, gz)
        else: have.setdefault(k + v.replace(" ", ""), set()).add(gz)
for y in me:
    walk(y["ji_text"], y["year"]); walk(y["xiong_text"], y["year"])
keys = sorted({k for y in me for g in (y["ji_text"], y["xiong_text"]) for k in
               [kk for kk, vv in g.items() if not isinstance(vv, dict)] + [k2 for vv in g.values() if isinstance(vv, dict) for k2, v2 in vv.items() if not isinstance(v2, dict)]}, key=len, reverse=True)
pat = re.compile("(" + "|".join(map(re.escape, keys)) + ")")
bad = []
for gz in ["壬午", "癸未"]:
    for s in dr[gz]["文字"]:
        s = s.replace(" ", "")
        parts = pat.split(s)
        for i in range(1, len(parts) - 1, 2):
            k, v = parts[i], parts[i + 1]
            if not v or k in ("十二吉山宜",): continue
            if k + v not in have: bad.append(f"{k}{v}")
print(len(bad)); print(sorted(set(bad)))
