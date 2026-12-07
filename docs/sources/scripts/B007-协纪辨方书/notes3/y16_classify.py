# classify y16 vs OCR draft differences into: shifted rows / block-format only / genuine cell corrections
import json, sys, os
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
mine = json.load(open(os.path.join(HERE, "y16.json"), encoding="utf-8"))
draft = json.load(open(REPO + "B007-nianbiao.json", encoding="utf-8"))["years"]
M = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
J = ["立春", "春分", "立夏", "夏至", "立秋", "秋分", "立冬", "冬至"]

def n(c): return c.replace("/", "")
def shift(row, k):
    if k > 0: return [""] * k + row[:-k]
    return row[-k:] + [""] * (-k)

rows_out = []
for y in mine["years"]:
    yr = y["year"]; dm = draft[yr]["月表"]; pg = y["pages"]
    if not dm:
        rows_out.append((yr, "全部月表", "（草稿该年月表为空，文字为目录页错配）", "全部据图新录", f"p{pg[1]}-{pg[2]}"))
        continue
    items = list(y["month_tables"].items()) + [("三奇" + s, y["sanqi"][s]) for s in "乙丙丁"]
    for k, r in items:
        a = [n(c) for c in r]
        b = [n(c) for c in ((dm.get("三奇") or {}).get(k[2], []) if k.startswith("三奇") else dm.get(k, []))]
        cols = J if k.startswith("三奇") else M
        page = pg[1] if (k.startswith("三奇") or k in mine["month_table_sections"]["开山立向修方吉"]) else pg[2]
        if not b:
            rows_out.append((yr, k, "（缺）", " ".join(c or "□" for c in a), f"p{page}")); continue
        b = b + [""] * (len(a) - len(b))
        if a == b: continue
        if k == "月克山家":  # draft groups two months per printed block
            blk_a = ["".join(sorted(a[i] + a[i + 1])) for i in range(0, 12, 2)]
            blk_b = ["".join(sorted(b[i] + b[i + 1])) for i in range(0, 12, 2)]
            if blk_a == blk_b:
                rows_out.append((yr, k, "两月一块合写（如「乾亥兑丁」）", "按列分月：" + " ".join(c or "□" for c in a), f"p{page}")); continue
        nd = sum(1 for x, y_ in zip(a, b) if x != y_)
        if nd >= 3:
            first = next(i for i in range(len(a)) if a[i] != b[i])
            rows_out.append((yr, f"{k}（整行，{nd} 格异；自{cols[first]}起）", " ".join(c or "□" for c in b), " ".join(c or "□" for c in a), f"p{page}"))
            continue
        for i, (x, y_) in enumerate(zip(a, b)):
            if x != y_:
                rows_out.append((yr, f"{k}/{cols[i]}", y_ or "□", x or "□", f"p{page}"))

json.dump(rows_out, open(os.path.join(HERE, "y16_corr.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
from collections import Counter
print(Counter(r[0] for r in rows_out))
for r in rows_out: print(r)
