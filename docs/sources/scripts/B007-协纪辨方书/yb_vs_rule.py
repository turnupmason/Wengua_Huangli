import json, sys, importlib.util
from collections import Counter
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
spec = importlib.util.spec_from_file_location("ys", f"{R}/B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
P = json.load(open(f"{S}/yb_parsed.json", encoding="utf-8"))
tp, fp, fn = Counter(), Counter(), Counter()
cells = []
for k, x in P.items():
    m, gz = k.split("|")
    if gz == "_head" or x.get("missing"):
        continue
    book = set(x["ji"]) | set(x["xiong"])
    book = {"元武" if b == "玄武" else b for b in book}
    calc = {c for c in ys.shensha(int(m), gz) if not c.endswith("日") or c in ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")}
    for n in book & calc:
        tp[n] += 1
    for n in book - calc:
        fp[n] += 1
    for n in calc - book:
        fn[n] += 1
    if book != calc:
        cells.append((k, sorted(book - calc), sorted(calc - book)))
names = sorted(set(tp) | set(fp) | set(fn), key=lambda n: -(fp[n] + fn[n]))
print("name  both  book-only  calc-only")
for n in names:
    if fp[n] + fn[n]:
        print(n, tp[n], fp[n], fn[n])
print("cells exact", 705 - len(cells), "of 705")
json.dump(cells, open(f"{S}/yb_vs_rule.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
