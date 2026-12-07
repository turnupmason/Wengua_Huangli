"""B090 逐页覆盖表：从六份分段稿的「## 覆盖清单」汇出 240 行 Markdown 表（贴进 docs/sources/books/B090.md）。

用法：python -I -X utf8 coverage_table.py [仓库根] > 表.md
- 每页只取「文件名页段」内的那一行（03 段清单里附带核看的 p121–p125 归 04 段）。
- 版心统一写成「卷X 页」：卷一 PDF−6、卷二 PDF−66、卷三 PDF−126、卷四 PDF−184；目录、图、附录问答照清单原样。
"""
import re, sys, pathlib

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DIR = ROOT / "docs/knowledge/fengshui/B090"
LINE = re.compile(r"^-\s*p(\d{3})｜([^｜]*)｜([^｜]*)(?:｜(.*))?$")
JUAN = [(67, 124, "卷二"), (127, 184, "卷三")]  # 03、04 段清单只写「版心 n」


def banxin(p, s):
    s = re.sub(r"（卷.）", "", s).strip()
    if s.startswith("版心 "):
        s = s[3:]
        juan = next((j for a, b, j in JUAN if a <= p <= b), "")
        s = f"{juan} {s}".strip()
    return s


rows = {}
for f in sorted(DIR.glob("0*.md")):
    a, b = map(int, re.findall(r"p(\d{3})", f.name))
    sec = False
    for ln in f.read_text(encoding="utf-8").splitlines():
        if ln.startswith("## "):
            sec = "覆盖" in ln
            continue
        m = LINE.match(ln) if sec else None
        if m and a <= int(m.group(1)) <= b:
            p = int(m.group(1))
            assert p not in rows, f"重页 p{p:03d}"
            content, status = m.group(3).strip(), (m.group(4) or "").strip()
            if not status:  # 只有三栏的行：第三栏即状态
                content, status = "", content
            rows[p] = (banxin(p, m.group(2)), content, status, f.name)

assert sorted(rows) == list(range(1, 241)), sorted(set(range(1, 241)) - set(rows))
print("| 页 | 版心 | 内容 | 状态与要点 | 分段稿 |")
print("|---|---|---|---|---|")
for p in range(1, 241):
    bx, c, s, fn = rows[p]
    print(f"| p{p:03d} | {bx} | {c} | {s} | [{fn[:2]}](../../knowledge/fengshui/B090/{fn}) |")
