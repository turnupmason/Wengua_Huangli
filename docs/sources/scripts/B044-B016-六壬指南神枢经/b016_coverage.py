"""B016《神枢经》逐段覆盖表（S2）：生成 docs/sources/books/B016/coverage.md 并核漏段。

用法：python3 -X utf8 -P -E b016_coverage.py <仓库根> <extract.py 输出目录>
做法：
  1. 读 extract.py 输出的 B016.txt（155 段，段号＝docx w:body 下 w:p 顺序号）。
  2. 脚本内 STRUCT 定每段所属章与类型（断言章题段确以「某章」开头、章名在知识库「零」节章目里）；
     读知识库 docs/knowledge/liuren/B016-神枢经.md，「零」节以外各节里的「段 N」「段 a–b」「段 a、b」引文算作收录（区间只认跨 ≤5 段的（例课起课＋四位正好 5 段），章级大区间不算，免得一个「段 2–9」顶全章）。
  3. 读 docs/sources/data/B016-*.json 里的段号，记哪份数据用到该段。
  4. 每个有字的段至少要在知识库「零」节以外被引一次，否则算漏段；书题、章题只是标题，由「零」节章目收录；末段空白标「空白」。
断言失败即退出非零。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, glob

ROOT, TXT = sys.argv[1], sys.argv[2]
text = {}
for line in open(os.path.join(TXT, "B016.txt"), encoding="utf-8"):
    n, _, t = line.rstrip("\n").partition("\t")
    text[int(n)] = t
N = len(text)
assert N == 155, N

KB = os.path.join(ROOT, "docs", "knowledge", "liuren", "B016-神枢经.md")
kb = open(KB, encoding="utf-8").read()
secs = re.split(r"\n(?=## )", kb)


def nums(spec):
    out = []
    for part in re.split(r"\s*[、，,]\s*", spec):
        m = re.fullmatch(r"(\d+)(?:\s*[–-]\s*(\d+))?", part.strip())
        if not m:
            continue
        a, b = int(m.group(1)), int(m.group(2) or m.group(1))
        out.append((a, b))
    return out


CITE = re.compile(r"(《[^》]+》)?\s*段\s*(\d+(?:\s*[–-]\s*\d+)?(?:\s*[、，,]\s*\d+(?:\s*[–-]\s*\d+)?)*)")
cited = {n: [] for n in text}
for sec in secs:
    title = sec.split("\n", 1)[0].lstrip("# ").strip()
    if title.startswith("零"):
        continue
    sid = title.split("、")[0]
    for m in CITE.finditer(sec):
        if m.group(1):  # 他书段号（《大六壬指南》段 197 等）不算
            continue
        for a, b in nums(m.group(2)):
            if b - a > 4 or b > 154:
                continue
            for x in range(a, b + 1):
                if sid not in cited[x]:
                    cited[x].append(sid)

# 全书结构（章、章题段、起课段、四位段、断语段、通则段）：据原文逐章定，下面断言章题段确以「某章」开头
STRUCT = [
    ("天时", "2", "3", "4–7", "8", "9"), ("地理", "10", "11", "12–15", "15", "16"), ("人事", "17", "18", "19–22", "23", "24–27"),
    ("交战", "28", "29", "30–33", "34", "35–36"), ("安营", "37", "38–39", "40–43", "44", "45"), ("游鲁", "46", "47", "48–51", "52", "53"),
    ("捕盗", "54", "55–56", "57–60", "61", "62"), ("年占", "63", "64", "65–67", "68–69", "70"), ("月占", "71", "72", "73–76", "77", "78"),
    ("日占", "79", "80", "81–84", "85", "86"), ("疾病", "87", "88", "89–92", "93", "94"), ("宅舍", "95", "96", "97–100", "101", "102"),
    ("茔墓", "103", "104", "105–108", "109", "110"), ("开井", "111", "112–113", "114–117", "118", "119"), ("射覆", "120", "121", "122–125", "126", "134–135"),
    ("谒见", "127", "128", "129–132", "133", "136"), ("六畜", "137", "138", "", "", "138"), ("走失", "139", "140", "141–144", "145", "146"),
    ("失财", "147", "148", "", "", "148"), ("男女老少", "149", "", "", "", "150–154"),
]
chap, kind = {}, {1: "书题"}
COLS = ["章题", "起课", "四位", "断语", "通则"]
for name, *specs in STRUCT:
    assert name in kb, name  # 知识库「零」节章目里有这一章
    for col, spec in zip(COLS, specs):
        for a, b in nums(spec):
            for x in range(a, b + 1):
                chap[x] = name
                kind[x] = kind[x] + "＋" + col if x in kind and col not in kind[x] else col
chap[1] = "—"
kind[155] = "空白"
chap[155] = "—"
# 章目表自身要与原文合：章题段都以「章」结尾或带「章 」
for x, k in kind.items():
    if k == "章题":
        assert re.match(r"\S{1,4}章", text[x]), (x, text[x])
assert set(kind) == set(range(1, 156)), sorted(set(range(1, 156)) - set(kind))

data = {n: [] for n in text}
for p in sorted(glob.glob(os.path.join(ROOT, "docs", "sources", "data", "B016-*.json"))):
    name = os.path.basename(p)[5:-5]
    s = open(p, encoding="utf-8").read()
    for m in re.finditer(r'"(?:段|课段|本家出处段)": "?(\d+)(?:–(\d+))?', s):
        a, b = int(m.group(1)), int(m.group(2) or m.group(1))
        for x in range(a, b + 1):
            if name not in data[x]:
                data[x].append(name)

rows, miss = [], []
for x in range(1, N + 1):
    t = text[x]
    if not t:
        st = "空白"
    elif cited[x]:
        st = "已录"
    elif kind[x] in ("书题", "章题"):
        st = "已录"
        cited[x] = ["零"]
    else:
        st = "漏"
        miss.append(x)
    head = t[:14].replace("|", "／") + ("…" if len(t) > 14 else "")
    rows.append(f"| {x} | {chap.get(x, '')} | {kind[x]} | {len(t)} | {head} | {'、'.join(cited[x]) or '—'} | {'、'.join(data[x]) or '—'} | {st} |")

stat = {s: sum(1 for r in rows if r.endswith(f"| {s} |")) for s in ("已录", "空白", "漏")}
assert stat["已录"] + stat["空白"] + stat["漏"] == N
out = os.path.join(ROOT, "docs", "sources", "books", "B016", "coverage.md")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8") as f:
    f.write("# B016《神枢经》逐段覆盖表\n\n")
    f.write("> 由 `docs/sources/scripts/B044-B016-六壬指南神枢经/b016_coverage.py` 生成，勿手改。AI 录入整理；创始人 2026-12-06 授权默认审定。\n")
    f.write("> 段号＝docx w:body 下 w:p 顺序号（1 起）。「知识库节」＝[知识库](../../../knowledge/liuren/B016-神枢经.md)里引到该段的节号（章级大区间不算）；「机读数据」＝引到该段的 `data/B016-*.json`。交付本是文字本，无页、无小字，不需放大看图。\n\n")
    f.write(f"合计 {N} 段：已录 {stat['已录']}，空白 {stat['空白']}，漏段 {stat['漏']}。\n\n")
    f.write("| 段 | 章 | 类型 | 字数 | 开头 | 知识库节 | 机读数据 | 状态 |\n|---|---|---|---|---|---|---|---|\n")
    f.write("\n".join(rows) + "\n")
print(f"合计 {N} 段：已录 {stat['已录']}，空白 {stat['空白']}，漏段 {stat['漏']} {miss}")
print("机读数据引到的段：", sum(1 for x in data if data[x]))
sys.exit(1 if miss else 0)
