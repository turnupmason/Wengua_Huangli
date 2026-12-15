"""B031《开元占经》总自检（S2、S4、S5、S6）。
用法：python -X utf8 -P -E b031_check.py <开元占经.docx> [--run]
  --run：先重跑全部构建脚本（docx_lines → tables_build、tables_build2、ncl_juan_pages、ncl_G01…G11_tables），逐个要求退出码 0
核：①docx 字节数、sha256、1 444 行；②卷一至三十覆盖清单全文行连续覆盖 1–1444；③NCL 本 11 段逐页覆盖表合起来恰好覆盖 PDF 1–648，
每页落在本段范围内（段外只许「右」「附」半页）；④疑误：yiwu.md 的 Y001–Y477、N01–N15 各一行，NCL 各段「存疑与核定」编号连续，
结论栏不许出现「照录」「待核」「待人工」；⑤全部 B031-*.json 能读、有同名 .txt、rows 非空、check 非空。"""
import glob, hashlib, json, os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "..", ".."))
KB = os.path.join(ROOT, "docs", "knowledge", "tianwen")
DATA = os.path.join(ROOT, "docs", "sources", "data")
docx = sys.argv[1]
PY = [sys.executable, "-X", "utf8", "-P", "-E"]
ok = fail = 0
def chk(cond, msg):
    global ok, fail
    if cond:
        ok += 1
    else:
        fail += 1
        print("不通过：", msg)

# ① docx
b = open(docx, "rb").read()
chk(len(b) == 231223, f"docx 字节数 {len(b)}")
chk(hashlib.sha256(b).hexdigest() == "2e760bd4dbda91450a097f537d7b6edb4324c87216f36fc194c7866253dcd63c", "docx sha256")
tmp = tempfile.mkdtemp()
lines = os.path.join(tmp, "lines.txt")
r = subprocess.run(PY + [os.path.join(HERE, "docx_lines.py"), docx, lines], capture_output=True, text=True)
chk(r.returncode == 0, "docx_lines.py 1444 行断言")

if "--run" in sys.argv:
    zb = os.path.join(os.path.dirname(docx), "周髀算经.docx")
    runs = [[os.path.join(HERE, "tables_build.py"), lines] + ([zb] if os.path.exists(zb) else []),
            [os.path.join(HERE, "tables_build2.py"), lines], [os.path.join(HERE, "ncl_juan_pages.py")]] + \
           [[p] for p in sorted(glob.glob(os.path.join(HERE, "ncl_G[0-9][0-9]_tables.py")))]
    for a in runs:
        r = subprocess.run(PY + a, capture_output=True, text=True, cwd=HERE)
        chk(r.returncode == 0, f"{os.path.basename(a[0])} 退出码 {r.returncode}：{r.stderr[-300:]}")
    print(f"重跑构建脚本 {len(runs)} 个")

# ② 卷一至三十覆盖
main = open(os.path.join(KB, "B031-开元占经.md"), encoding="utf-8").read()
seg = main.split("## 覆盖情况", 1)[1].split("\n## ", 1)[0]
cov = set()
for m in re.finditer(r"^\| [一二三四五六七八九十]+ \|[^|]*\| (\d+)–(\d+) \|", seg, re.M):
    cov |= set(range(int(m[1]), int(m[2]) + 1))
chk(cov == set(range(1, 1445)), f"卷一至三十覆盖缺行 {sorted(set(range(1,1445))-cov)[:20]}")

# ③ NCL 逐页覆盖
GROUPS = [("卷70-75.md", 1, 65), ("卷76-81.md", 66, 124), ("卷82-84.md", 125, 182), ("卷85-88.md", 183, 233),
          ("卷89-91.md", 234, 303), ("卷92-96.md", 304, 361), ("卷97-102.md", 362, 422), ("卷103-105.md", 423, 479),
          ("卷106-113.md", 480, 551), ("卷114-117.md", 552, 603), ("卷118-120.md", 604, 648)]
allp, n_items, n_cy, n_rows = {}, 0, 0, 0
for fn, a, z in GROUPS:
    t = open(os.path.join(KB, "B031-开元占经", fn), encoding="utf-8").read()
    sec = t.split("## 逐页覆盖表", 1)[1].split("\n## ", 1)[0]
    mine = set()
    for m in re.finditer(r"^\| (\d+)(\S*)[^|]*\|", sec, re.M):
        p, suf = int(m[1]), m[2]
        if a <= p <= z and not suf:
            mine.add(p); allp[p] = allp.get(p, 0) + 1
        else:
            chk(suf.startswith("右") or "附" in m[0], f"{fn} 段外页 {m[0]}")
    chk(mine == set(range(a, z + 1)), f"{fn} 缺页 {sorted(set(range(a, z + 1)) - mine)}")
    n_items += sum(int(x) for x in re.findall(r"^本卷(?:录至 \S+，共)? ?(\d+) 条", t, re.M))
    cy = t.split("## 存疑与核定", 1)[1].split("\n## ", 1)[0]
    rows = re.findall(r"^\| (G\d\d)-(\d+) \|(.*)$", cy, re.M)
    nums = [int(r[1]) for r in rows]
    chk(nums == list(range(1, len(nums) + 1)), f"{fn} 存疑编号不连续")
    bad = [f"{r[0]}-{r[1]}" for r in rows if re.search(r"照录|待核|待人工", r[2].split("|")[-3] if r[2].count("|") >= 3 else r[2])]
    chk(not bad, f"{fn} 存疑结论空白 {bad}")
    n_cy += len(rows)
chk(sorted(allp) == list(range(1, 649)) and all(v == 1 for v in allp.values()), "NCL 648 页恰好各登记一次")

# ④ yiwu.md
y = open(os.path.join(ROOT, "docs", "sources", "books", "B031", "yiwu.md"), encoding="utf-8").read()
ids = re.findall(r"^\| ([YN]\d+) \|", y, re.M)
want = [f"Y{i:03d}" for i in range(1, 478)] + [f"N{i:02d}" for i in range(1, 16)]
chk(ids == want, "yiwu.md 编号不全或乱序")
bad = [l[:12] for l in y.splitlines() if re.match(r"^\| [YN]\d", l) and re.search(r"照录|待核|待人工", l)]
chk(not bad, f"yiwu.md 结论空白 {bad}")

# ⑤ 机读表
js = sorted(glob.glob(os.path.join(DATA, "B031-*.json")))
for p in js:
    d = json.load(open(p, encoding="utf-8"))
    nm = os.path.basename(p)
    chk(os.path.exists(p[:-5] + ".txt"), f"{nm} 缺 .txt")
    if nm == "B031-ncl-juan-pages.json":
        chk(len(d["juan"]) == 51, "页表 51 卷"); continue
    chk(bool(d.get("rows")), f"{nm} rows 空")
    chk(bool(d.get("check")), f"{nm} check 空")
    n_rows += len(d.get("rows", []))
print(f"机读表 {len(js)} 份（含页表）、数据行 {n_rows}；NCL 本条目 {n_items}、存疑 {n_cy}；交付本存疑核定 {len(ids)}")
print(f"自检 {ok} 项通过，{fail} 项不通过")
sys.exit(1 if fail else 0)
