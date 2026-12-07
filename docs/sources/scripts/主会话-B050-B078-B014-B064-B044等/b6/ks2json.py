"""KZ_24shan.txt -> B050-24shan.json"""
import json, re, sys
t = open(sys.argv[1], encoding="utf-8").read()
SH = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"
out = {"source": "B050《克择讲义注解》第十、十一期 造葬二十四山各山列便吉凶总局、六十甲子年与二十四山吉凶神（AI 逐页看图录入，未经人工校对）",
       "shan": [], "years": {}, "notes": []}
for b in re.split(r"^## ", t, flags=re.M)[1:]:
    head, *lines = b.rstrip().split("\n")
    title, *pages = [s.strip() for s in head.split("|")]
    if re.fullmatch(r".山", title):
        s = {"shan": title[0], "pages": " | ".join(pages), "notes": []}
        for l in lines:
            if l.startswith("#"):
                s["notes"].append(l.lstrip("# ")); continue
            k, _, v = l.partition(" ")
            parts = v.split("|")
            if k == "杀":
                s["sha"] = {p.split(" ", 1)[0]: p.split(" ", 1)[1] if " " in p else "" for p in parts}
            elif k in ("山运", "龙运"):
                s[{"山运": "shanyun", "龙运": "longyun"}[k]] = parts
            else:
                s[{"基本": "basic", "正体": "zhengti", "六气": "liuqi", "天帝太阳": "tiandi_taiyang"}[k]] = parts
        assert "sha" in s and len(s["longyun"]) == 6, title
        out["shan"].append(s)
    elif title.startswith("六十甲子年"):
        for l in lines:
            m = re.match(r"年 (\S\S)\|(.*)", l)
            if m:
                out["years"][m.group(1)] = {c.split(":")[0]: c.split(":")[1].split() for c in m.group(2).split("|")}
            elif l.startswith("#"):
                out["notes"].append(l.lstrip("# "))
    else:
        out["notes"].append({"title": title, "pages": " | ".join(pages), "lines": lines})
assert [s["shan"] for s in out["shan"]] == list(SH)
# 第二遍全栏补录（KZ_24shan_more.txt）与龙运吉凶断（KZ_longyun.txt）
if len(sys.argv) > 3:
    by = {s["shan"]: s for s in out["shan"]}
    cur = None
    for l in open(sys.argv[3], encoding="utf-8").read().splitlines():
        if l.startswith("## "):
            cur = by[l[3]]; cur["more"] = {}; continue
        if cur is None or not l.strip():
            continue
        if l.startswith("#"):
            cur["notes"].append(l.lstrip("# ")); continue
        k, _, v = l.partition(" ")
        if k == "杀注":
            for p in v.split("|"):
                n, _, note = p.partition(" ")
                assert n in cur["sha"] or n in ("穿山罗睺", "日"), (cur["shan"], n)
                if n in cur["sha"]:
                    cur["sha"][n] += f"（{note}）"
        else:
            assert k in ("时宪", "透地", "三元", "开禧", "山运注", "刺穴注", "七政", "化合", "剋择"), (cur["shan"], k)
            cur["more"][k] = v.split("|")
    assert all("more" in s and len(s["more"]) == 9 for s in out["shan"]), [s["shan"] for s in out["shan"] if len(s.get("more", {})) != 9]
if len(sys.argv) > 4:
    out["longyun"] = []
    for l in open(sys.argv[4], encoding="utf-8"):
        if l.startswith("龙 "):
            head, yi, zhu, qi, xue = [x.strip() for x in l.split(" | ")]
            _, n, name, g, sh = head.split()
            out["longyun"].append({"no": int(n), "name": name, "ji": g == "●", "shan": sh, "shi": yi, "zhu": zhu, "qi": qi, "xue": xue})
    assert len(out["longyun"]) == 24
assert len(out["years"]) == 60 and all(sorted(v) == sorted(SH) for v in out["years"].values())
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(out["shan"]), len(out["years"]))
