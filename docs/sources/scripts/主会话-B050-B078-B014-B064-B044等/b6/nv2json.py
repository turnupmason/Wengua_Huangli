"""KZ_60nv.txt -> B050-60nv.json"""
import json, re, sys
t = open(sys.argv[1], encoding="utf-8").read()
out = {"source": "B050《克择讲义注解》嫁娶六十女逐女列便吉凶总局（AI 逐页看图录入，未经人工校对）", "women": [], "notes": []}
for b in re.split(r"^## ", t, flags=re.M)[1:]:
    head, *lines = b.strip().split("\n")
    name, *pages = [s.strip() for s in head.split("|")]
    if not name.endswith("女"):
        out["notes"].append({"title": name, "pages": " | ".join(pages), "lines": lines})
        continue
    w = {"nv": name[:2], "pages": " | ".join(pages), "days": {}, "notes": []}
    for l in lines:
        k, _, v = l.partition(" ")
        if k == "月":
            w["months"] = {p.split()[0]: [int(x) for x in p.split()[1].split(",")] for p in v.split("|")}
        elif k == "产忌":
            w["chanji"] = v
        elif k == "夫星":
            a, b2 = v.split("|")
            w["fuxing"], w["fuxing_chong"] = a.split()[0], a.split()[1].replace("正冲", "")
            w["tiansi"], w["tiansi_chong"] = b2.split()[1], b2.split()[2].replace("正冲", "")
        elif k == "宫":
            p = v.split("|")
            w["gong"] = {"命": p[0][1:], "男女": p[1][2:], "夫妻": p[2][2:], "胎元": p[3][2:]}
        elif k == "日":
            zhi, grade, *items = v.split()
            w["days"][zhi] = {"grade": {"○": "吉", "◐": "半", "●": "凶"}[grade], "items": items}
        elif k == "忌":
            w["ji"] = {p.split()[0]: " ".join(p.split()[1:]) for p in v.split("|")}
        elif l.startswith("#"):
            w["notes"].append(l.lstrip("# "))
    assert len(w["days"]) == 12 and "gong" in w and "ji" in w, name
    out["women"].append(w)
assert len(out["women"]) == 60
# 第二遍全栏补录：配、产忌解、六神、制化、食神有气、逐支注语、时辰、时解（KZ_60nv_extra.txt）
if len(sys.argv) > 3:
    ex = {}
    for b in re.split(r"^## ", open(sys.argv[3], encoding="utf-8").read(), flags=re.M)[1:]:
        head, *lines = b.strip().split(chr(10))
        e = ex[head.strip()[:2]] = {"pei": [], "liushen": {}, "zhihua": [], "zhu": {}, "shi": [], "notes": []}
        for l in lines:
            k, _, v = l.partition(" ")
            if k == "配": e["pei"] = v.split("|")
            elif k == "产忌解": e["chanji_jie"] = v
            elif k == "六神": e["liushen"] = {x[1]: {"grade": {"○": "吉", "◐": "半", "●": "凶"}[x[0]], "shen": x[2:]} for x in v.split()}
            elif k == "制化": e["zhihua"] = v.split("|")
            elif k == "食神有气": e["shishen_youqi"] = v.split("|")
            elif k == "注": e["zhu"][v[0]] = v[2:]
            elif k == "时": e["shi"] = v.split("|")
            elif k == "时解": e["shi_jie"] = v
            elif l.startswith("#"): e["notes"].append(l.lstrip("# "))
            elif l.strip(): raise ValueError(l)
        assert len(e["zhu"]) == 12 and len(e["liushen"]) == 10 and e["shi"], head
    assert len(ex) == 60
    for w in out["women"]:
        e = ex[w["nv"]]
        w["notes"] += e.pop("notes")
        w.update(e)
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(out["women"]))
