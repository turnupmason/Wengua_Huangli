# B066 逐页覆盖表：python -X utf8 covtable.py > 覆盖表.md（贴入 books/B066.md 二节）
# 每个 PDF 页分右半（R）、左半（L）两个半叶；阅读顺序为 N L → N+1 R。由三份 JSON 的 pdf 字段与已知空白、序跋页合成，
# 末尾自检：232 页 × 2 半叶 = 464 个半叶全部有归属（漏页 0）。
import json, os, re, collections

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data")
L = lambda f: json.load(open(os.path.join(D, f), encoding="utf-8"))
half = collections.defaultdict(list)


def put(tok, what):
    m = re.fullmatch(r"(\d+)([LR])", tok)
    half[(int(m.group(1)), m.group(2))].append(what)


FIX = {"1R": "空白（封里）", "1L": "序 叶一前（选择家言……）", "2R": "序 叶一后", "2L": "序 叶二前", "3R": "序末「费滔书于金阊节署」（叶二后）",
       "3L": "凡例 叶一前", "4R": "凡例 叶一后", "4L": "凡例 叶二前", "5R": "凡例 叶二后", "5L": "凡例 叶三前（卷末摘钞贵人登天门时、是编敬谨钞录两条）",
       "6R": "凡例 叶三后（空栏）", "7R": "凡例 叶三后（与 6R 同图，PDF 6、7 页重复扫描）", "6L": "甲子日 十二月格（与 7L 同图，重复扫描）",
       "67L": "空白（无叶码）", "129R": "空白（宝镜图前）", "140R": "空白（宝镜图叶十一后）", "68R": "空白（无叶码）", "128L": "空白", "171L": "空白", "172R": "空白", "232L": "空白"}
for k, v in FIX.items(): put(k, v)
for d in L("B066-zhuji.json")["days"]:
    for tok, what in zip(d["pdf"].split(), ["十二月格", "时辰表与生命宜忌", "正月至八月宜事", "九月至十二月宜事与喜神贵神各行"]):
        put(tok, f"{d['day']}日 {what}")
for p in range(168, 172):
    for s in "RL":
        if (p, s) not in [(168, "R"), (171, "L")]: put(f"{p}{s}", "贵登天门起法／时定局（erdun parts[0].intro）")
for c in L("B066-erdun.json")["charts"]:
    put(c["pdf"], f"{c['dun']}遁 {c['day']} 图")
for s in L("B066-baojing.json")["sections"]:
    toks = re.findall(r"\d+[LR]", s["pdf"])
    if "–" in s["pdf"]:  # 区间
        a, b = re.findall(r"(\d+)([LR])", s["pdf"])[:2]
        seq = [(p, x) for p in range(int(a[0]), int(b[0]) + 1) for x in "RL"]
        i0, i1 = seq.index((int(a[0]), a[1])), seq.index((int(b[0]), b[1]))
        toks = [f"{p}{x}" for p, x in seq[i0:i1 + 1]]
    for t in toks:
        if s["kind"] != "pointer": put(t, "宝镜图·" + s["title"])


def folio(p, s):
    """版心叶码（books/B066.md 一节逐页核过）：右半叶为前一页左半叶之背，叶码同前页左半"""
    q = p if s == "L" else p - 1
    if s == "R" and q < 1: return "—"
    if 7 <= q <= 66: return f"逐日 {q - 6}" if (p, s) != (7, "R") else "—"
    if 68 <= q <= 127 and (p, s) != (68, "R"): return f"逐日 {q - 7}"
    if 129 <= q <= 170: return f"宝镜图 {q - 128}"
    if 172 <= q <= 231 and (p, s) != (172, "R"): return f"二遁 {q - 171}"
    return "—"


rows, miss = [], []
print("| PDF 页 | 右半（R）| 叶码 | 左半（L）| 叶码 | 状态 |\n|---|---|---|---|---|---|")
for p in range(1, 233):
    r, l = "；".join(dict.fromkeys(half[(p, "R")])), "；".join(dict.fromkeys(half[(p, "L")]))
    for s, v in (("R", r), ("L", l)):
        if not v: miss.append(f"{p}{s}")
    st = "空白" if "空白" in r and "空白" in l else ("重复扫描" if p in (6, 7) else "已录")
    print(f"| {p} | {r or '？'} | {folio(p, 'R')} | {l or '？'} | {folio(p, 'L')} | {st} |")
print(f"\n自检：232 页、464 个半叶，未归属 {len(miss)} 个{('：' + ' '.join(miss)) if miss else '（漏页 0）'}。")
