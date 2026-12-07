import json
from pathlib import Path
D = Path(__file__).parent
R = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
m = json.loads((D / "m01.json").read_text(encoding="utf-8"))
dr = json.loads((R / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]["1"]["日"]
F = "docs/sources/data/B007-yuebiao.json"
rows = []
for gz, d in m["days"].items():
    o = dr[gz]
    for ok, nk in (("吉神", "ji"), ("凶神", "xiong"), ("宜", "yi"), ("忌", "ji_shi")):
        old, new = o[ok] or [], d[nk]
        if old == new: continue
        a = [x for x in new if x not in old]; r = [x for x in old if x not in new]
        if not a and not r: continue
        # 只列实质差异；平治道途→涂、元武→玄武 单独在汇总里说
        trivial = {("平治道途", "平治道涂"), ("元武", "玄武")}
        if set(zip(r, a)) <= trivial and len(a) == len(r) == 1: continue
        rows.append(f"| {F} | months.1.日.{gz}.{ok} | 删 {'、'.join(r) or '—'}；缺 {'、'.join(a) or '—'} | 图：{'、'.join(new)} | p{d['page']} |")
    extra = o.get("OCR残字")
    if extra: rows.append(f"| {F} | months.1.日.{gz}.OCR残字 | {json.dumps(extra, ensure_ascii=False)} | 残字已据图释读，可删此键 | p{d['page']} |")
print("\n".join(rows))
