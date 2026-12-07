import json, sys
from collections import Counter
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
EV = set(json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))["lists"]["通书"]) | {"立券交易", "开仓库出货财", "补垣", "塞穴", "修造", "动土", "平治道涂", "平治道途", "安碓硙", "整容", "开渠", "穿井"}
SH = set(x for e in json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))["entries"] for x in e["shen"]) | {"天罡", "河魁", "大会", "小会", "阴阳交破", "阴阳击冲", "阳破阴冲", "阴道冲阳", "阳错", "阴错", "阴阳俱错", "孤辰", "单阴", "纯阴", "孤阳", "纯阳", "岁薄", "逐阵", "行狠", "了戾", "阴位", "三阴", "绝阴", "绝阳", "普护", "四废", "天赦", "触水龙", "玄武", "元武"}
maps = Counter(); bad = Counter()
for m in range(1, 13):
    d = json.load(open(f"{S}/notes3/m{m:02d}.json", encoding="utf-8"))
    for k in ("print_errata", "printed_variants"):
        if isinstance(d.get(k), dict):
            for a, b in d[k].items():
                maps[(a, str(b))] += 1
        elif isinstance(d.get(k), list):
            for x in d[k]:
                maps[(json.dumps(x, ensure_ascii=False)[:60], "")] += 1
    for gz, v in d["days"].items():
        for k in ("misprints", "misprint", "printed_errata", "errata"):
            x = v.get(k)
            if isinstance(x, dict):
                for a, b in x.items():
                    maps[(a, str(b))] += 1
            elif isinstance(x, list):
                for y in x:
                    maps[(json.dumps(y, ensure_ascii=False)[:70], "")] += 1
            elif x:
                maps[(str(x)[:70], "")] += 1
        for f, voc in (("ji", SH), ("xiong", SH), ("yi", EV), ("ji_shi", EV)):
            for t in v.get(f) or []:
                if t not in voc:
                    bad[(f in ("ji", "xiong"), t)] += 1
print("MAPS", len(maps))
for (a, b), c in sorted(maps.items(), key=lambda x: -x[1])[:150]:
    print(" ", a, "→", b, c)
print("UNKNOWN", len(bad))
for (s, t), c in bad.most_common(200):
    print(" ", "神" if s else "事", t, c)
