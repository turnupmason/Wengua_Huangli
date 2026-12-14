# S7 影响面：诹吉便览一票在现行综合评级里何时起作用（协纪未提、诹吉有宜或诸事不宜），并与 B066-cunyi 的改正逐格对照。
# python -X utf8 impact.py   只读 apps/huangli/server/duizhao.ts（ALIASES、判票规则）与 server/data/duizhao-720.json，不改代码。
import json, os, re, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..")
ts = open(os.path.join(R, "apps/huangli/server/duizhao.ts"), encoding="utf-8").read()
body = ts[ts.index("export const ALIASES"):ts.index("};", ts.index("export const ALIASES"))]
AL = {k: re.findall(r"'([^']+)'", v) for k, v in re.findall(r"(\w+): \[([^\]]*)\]", body)}
DZ = json.load(open(os.path.join(R, "apps/huangli/server/data/duizhao-720.json"), encoding="utf-8"))
ALLJI = re.compile("诸事不宜|诸事不吉|百事不吉|百事不宜|凡事不宜|凡事不吉")
hit = lambda xs, al: [x for x in (xs or []) if any(a in x for a in al)]


def verdict(b, al):
    if hit(b.get("ji"), al): return "忌"
    if hit(b.get("yi"), al): return "宜"
    if b.get("buyi") or any(ALLJI.search(t) for t in (b.get("ji") or []) + (b.get("yi") or [])): return "忌"
    return "未提"


only = collections.Counter(); cells = collections.defaultdict(list)
for m, row in DZ["months"].items():
    for gz, c in row.items():
        for ev, al in AL.items():
            vx, vz = verdict(c["xieji"], al), verdict(c["zhuji"], al)
            if vx == "未提" and vz != "未提":
                only[(ev, vz)] += 1; cells[(int(m), gz)].append(f"{ev}:{vz}")
print("诹吉一票单独起作用（协纪未提）的 格×事：", sum(only.values()))
for (ev, v), n in only.most_common(40): print(f"  {ev} {v} ×{n}")
cy = json.load(open(os.path.join(R, "docs/sources/data/B066-cunyi.json"), encoding="utf-8"))["items"]
MN = {"正": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10, "十一": 11, "十二": 12}
print("\n这些格里，B066-cunyi 定为原书误（据他书改作／漏刻补作）的：")
for x in cy:
    if x["部分"] != "逐日页" or x["结论类"] not in ("据他书改作", "漏刻补作"): continue
    for mm in re.findall(r"(十二|十一|十|正|二|三|四|五|六|七|八|九)月", x["原记"]):
        k = (MN[mm], x["日"])
        if k in cells: print(f"  {x['编号']} {mm}月{x['日']}：{cells[k]} ← {x['结论'][-80:]}")

# 逐格明细：诹吉一票单独起作用的格，列出本书与协纪的宜事差异（写 buqi 候选用）
print("\n逐格明细（月 干支：本书宜｜协纪宜／忌｜诹吉单独起作用之事）：")
ZJD = {d["day"]: d for d in json.load(open(os.path.join(R, "docs/sources/data/B066-zhuji.json"), encoding="utf-8"))["days"]}
for (m, gz), evs in sorted(cells.items()):
    c = DZ["months"][str(m)][gz]
    print(f"  {m}月{gz}（PDF {ZJD[gz]['pdf']}）：本书「{ZJD[gz]['months'][m - 1]['yi_raw']}」｜协纪宜{'、'.join(c['xieji'].get('yi') or []) or ('诸事不宜' if c['xieji'].get('buyi') else '—')}｜→ {' '.join(evs)}")
