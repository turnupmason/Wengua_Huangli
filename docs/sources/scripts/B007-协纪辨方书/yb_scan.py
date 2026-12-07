import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
Z = [json.loads(l) for l in open(f"{S}/docx/zhong.jsonl", encoding="utf-8")]
X = [json.loads(l) for l in open(f"{S}/docx/xia.jsonl", encoding="utf-8")]
RANGES = {20: (Z, 3763, 4036), 21: (Z, 4036, 4119), 22: (Z, 4119, 4210), 23: (X, 0, 122), 24: (X, 122, 213), 25: (X, 213, 306),
          26: (X, 306, 390), 27: (X, 390, 489), 28: (X, 489, 596), 29: (X, 596, 700), 30: (X, 700, 796), 31: (X, 796, 884)}
GZ = re.compile(r"^\s*([甲乙丙丁戊己庚辛壬癸])\s*([子丑寅卯辰巳午未申酉戌亥])")
for k, (L, a, e) in RANGES.items():
    days, other = [], []
    for x in L[a:e]:
        if "t" in x:
            m = GZ.match(x["t"][0][0])
            if m and len(x["t"]) == 2:
                days.append(m.group(1) + m.group(2))
            else:
                other.append((x["i"], len(x["t"]), x["t"][0][:3]))
    print(k, len(days), "unique", len(set(days)), "other tables", len(other))
    for o in other:
        print("   ", o)
