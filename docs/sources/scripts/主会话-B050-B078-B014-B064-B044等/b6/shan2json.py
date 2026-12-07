"""YJ_shan.txt -> B078-24shan.json, with completeness checks."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
shan, gua, zhonggong, cur = [], [], {}, None
for line in open(src, encoding="utf-8"):
    line = line.rstrip("\n")
    if line.startswith("## "):
        title, *rest = [s.strip() for s in line[3:].split("|")]
        m = re.match(r"(.)山(.)向", title)
        if m:
            cur = {"shan": m.group(1), "xiang": m.group(2), "title": title, "pages": " | ".join(rest),
                   "notes": [], "text": [], "years": {}, "shuzao": {}, "anzang": {}, "ke": []}
            shan.append(cur)
        elif "中宫" in title:
            cur = None
        else:
            cur = {"title": title, "pages": " | ".join(rest), "cols": [], "notes": [], "rows": {}}
            gua.append(cur)
        continue
    if not line.strip() or line.startswith("# B078") or line.startswith("# 格式"):
        continue
    if line.startswith("中宫 "):
        name, *cells = line.split(" ", 2)[1:]
        zhonggong[name] = cells[0]
        continue
    if cur is None:
        continue
    if line.startswith("#"):
        t = line.lstrip("# ").strip()
        if t.startswith("列："):
            cur["cols"].append(t[2:])
        else:
            cur["notes"].append(t)
        continue
    if "shan" in cur:
        if line.startswith("年 "):
            _, gz, rest = line.split(" ", 2)
            grade, sha = rest.split("|", 1)
            assert gz in JZ and gz not in cur["years"], (cur["title"], gz)
            cur["years"][gz] = {"grade": None if grade == "-" else grade, "sha": sha.split()}
        elif m := re.match(r"(竖造|安葬)(?:（(.+?)）)?\s*(\d+)\s*(.*)", line):
            kind = "shuzao" if m.group(1) == "竖造" else "anzang"
            jian = m.group(2) or cur.get("defjian", "")
            jian = jian[jian.find("兼"):] if "兼" in jian else jian  # 「艮坤兼丑未」→「兼丑未」
            cur["defjian"] = jian  # unlabeled lines inherit the last label (the book labels only each table's first line)
            cur[kind].setdefault(jian, {})[int(m.group(3))] = m.group(4).strip()
        elif line.startswith("造命吉课"):
            cur["ke"].append(line.split(":", 1)[1].strip())
        else:
            cur["text"].append(line)
    else:
        m = re.match(r"(月家支续|月家支|月家续|月家) (\S+) (.*)", line)
        if m:
            cur["rows"].setdefault(m.group(1), {})[m.group(2)] = m.group(3).split("|")
        else:
            cur["notes"].append(line)

# checks: 60 years, 12 months per table
for s in shan:
    assert len(s["years"]) == 60, (s["title"], len(s["years"]))
    for kind in ("shuzao", "anzang"):
        for jian, months in s[kind].items():
            missing = sorted(set(range(1, 13)) - set(months))
            assert set(months) <= set(range(1, 13)), (s["title"], kind, jian)
            if missing:
                s["notes"].append(f"{kind}{jian} 缺月 {missing}（原书无）")
                print("missing", s["title"], kind, jian, missing)
    s.pop("defjian", None)
    s["years"] = {gz: s["years"][gz] for gz in JZ}
for g in gua:
    for k, rows in g["rows"].items():
        widths = {len(v) for v in rows.values()}
        assert len(widths) == 1, (g["title"], k, widths)
        assert len(rows) in (10, 12), (g["title"], k, len(rows))
assert len(shan) == 24, len(shan)
json.dump({"source": "B078《永吉通书》卷八 二十四山（逐页看图照录；AI 录入，未经人工校对）",
           "shan": shan, "gua": gua, "zhonggong": zhonggong},
          open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(shan), "shan;", len(gua), "gua tables;", len(zhonggong), "zhonggong rows")
