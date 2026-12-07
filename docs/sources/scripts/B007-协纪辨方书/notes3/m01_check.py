# check m01.json: 60-jiazi order, fields, zibai, rule cross-check vs B007-yueshen.py, diff vs OCR draft
import json, importlib.util
from pathlib import Path
D = Path(__file__).parent
R = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
N = 1
m = json.loads((D / "m01.json").read_text(encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []
# 1. order and fields
if list(m["days"]) != JZ: bad.append("days not in 60-jiazi order")
pages = [d["page"] for d in m["days"].values()]
if pages != sorted(pages): bad.append("pages not monotone")
for gz, d in m["days"].items():
    for k in ("page", "header", "ji", "xiong"):
        if not d.get(k): bad.append(f"{gz} missing {k}")
    if not d["header"].startswith(gz): bad.append(f"{gz} header {d['header']}")
    if d["zhushi_buyi"]:
        if d["yi"] or d["ji_shi"]: bad.append(f"{gz} 诸事不宜 but yi/ji")
    elif not (d["yi"] and d["ji_shi"]): bad.append(f"{gz} empty yi or ji_shi")
    # 建除 from header vs computed (寅月: 寅=建)
    jc = "建除满平定执破危成收开闭"[(ZHI.index(gz[1]) - ZHI.index("寅") - (N - 1)) % 12]
    if d["header"][-2] != jc: bad.append(f"{gz} 建除 printed {d['header'][-2]} computed {jc}")
# zibai: book grid = luoshu rotated (book[r][c] = std[c][2-r]); centre 孟2 仲8 季5
NM = "白黑碧绿黄白赤白紫"
LS = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
for k, c in (("孟年", 2), ("仲年", 8), ("季年", 5)):
    std = [[NM[(v - 5 + c - 1) % 9] for v in row] for row in LS]
    exp = [[std[cc][2 - r] for cc in range(3)] for r in range(3)]
    if m["head"]["zibai"][k] != exp: bad.append(f"zibai {k} {m['head']['zibai'][k]} != {exp}")
print("STRUCTURE:", "OK" if not bad else "\n  " + "\n  ".join(bad))

# 2. rule cross-check
spec = importlib.util.spec_from_file_location("ys", R / "B007-yueshen.py")
ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
print("RULE MISMATCHES (book vs shensha()):")
nm = 0
for gz, d in m["days"].items():
    calc = {x for x in ys.shensha(N, gz) if not x.endswith("日") or x in KEEP}
    book = set(d["ji"]) | set(d["xiong"])
    a, b = book - calc, calc - book
    if a or b:
        nm += 1; print(f"  {gz}: 书有算无 {sorted(a)}  算有书无 {sorted(b)}")
print("  total days with mismatch:", nm)

# 3. diff vs OCR draft
dr = json.loads((R / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"][str(N)]["日"]
KEY = (("吉神", "ji"), ("凶神", "xiong"), ("宜", "yi"), ("忌", "ji_shi"))
print("DIFF vs OCR draft (+ added in image, - dropped):")
tot = [0, 0]
for gz, d in m["days"].items():
    o = dr.get(gz)
    if o is None: print(f"  {gz}: not in draft"); continue
    parts = []
    for ok, nk in KEY:
        a = [x for x in d[nk] if x not in (o[ok] or [])]
        r = [x for x in (o[ok] or []) if x not in d[nk]]
        if a or r:
            tot[0] += len(a); tot[1] += len(r)
            parts.append(f"{ok} +{a} -{r}")
        elif (o[ok] or []) != d[nk]:
            parts.append(f"{ok} order/dup differs")
    if o["诸事不宜"] != d["zhushi_buyi"]: parts.append(f"诸事不宜 {o['诸事不宜']}->{d['zhushi_buyi']}")
    if parts: print(f"  {gz}: " + "; ".join(parts))
print(f"  names added {tot[0]}, removed {tot[1]}")

# 4. header (纳音/日体/建除) vs draft computed fields
print("HEADER vs draft computed 纳音/日体/建除:")
for gz, d in m["days"].items():
    o = dr[gz]; h = d["header"]
    exp = gz + o["纳音"] + o["日体"] + o["建除"] + "日"
    if h != exp: print(f"  {gz}: printed {h}  computed {exp}")
