"""B044《大六壬指南》S2／S3／S5 核对：段覆盖表、知识库全收、知识库原句对原文、selfcheck 的 B044 部分计数。

用法：python3 -X utf8 -P -E b044_coverage.py <b044_extract.py 输出目录> <仓库根>
① docs/sources/books/B044.md「段覆盖表」：各行段区间并起来恰为 1–301，无重叠；空段只标「空白」，非空段不标「空白」。
② docs/knowledge/liuren/B044-大六壬指南.md 第七节：各行段区间覆盖全部非空段；原句列每个「…」都确在所注段（区间合读）原文里。
③ 跑 selfcheck.py（只读），取「═══ B016」之前的通过／不合数，即 B044 部分。
任何不合打印 ✗，末行给合计；有不合退出码 1。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, io, runpy, contextlib, builtins

SRC, ROOT = sys.argv[1], sys.argv[2]
TXT = {}
for line in open(os.path.join(SRC, "B044.txt"), encoding="utf-8"):
    n, _, t = line.rstrip("\n").partition("\t")
    TXT[int(n)] = t
N = len(TXT)
EMPTY = {n for n, t in TXT.items() if not t}
OK = BAD = 0


def check(cond, msg):
    global OK, BAD
    OK, BAD = OK + bool(cond), BAD + (not cond)
    if not cond:
        print("  ✗", msg)


def rng(cell):
    m = re.fullmatch(r"\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*", cell)
    return (int(m[1]), int(m[2] or m[1])) if m else None


def rows_in(path, start_pat, stop_pat=r"^## "):
    lines = open(path, encoding="utf-8").read().split("\n")
    i = next(k for k, l in enumerate(lines) if re.match(start_pat, l))
    out = []
    for l in lines[i + 1:]:
        if re.match(stop_pat, l):
            break
        if l.startswith("|"):
            cells = [c.strip() for c in l.strip().strip("|").split("|")]
            r = rng(cells[0])
            if r:
                out.append((r, cells))
    return out


print(f"B044.txt：{N} 段，空段 {sorted(EMPTY)}")
check(N == 301 and EMPTY == {301}, "段数 301、只有段 301 空")

print("① 段覆盖表")
cov = rows_in(os.path.join(ROOT, "docs/sources/books/B044.md"), r"^## 二、")
seen = {}
for (a, b), cells in cov:
    for n in range(a, b + 1):
        check(n not in seen, f"段 {n} 重复（{seen.get(n)} 与 {a}–{b}）")
        seen[n] = f"{a}–{b}"
    blank = "空白" in cells[2]
    check(blank == all(n in EMPTY for n in range(a, b + 1)), f"{a}–{b} 状态「{cells[2]}」与原文空否不符")
check(set(seen) == set(TXT), f"漏段 {sorted(set(TXT) - set(seen))}，多段 {sorted(set(seen) - set(TXT))}")
print(f"  覆盖表 {len(cov)} 行，合 {len(seen)} 段（应 {N}）")

print("② 知识库第七节全收与原句对原文")
kb = rows_in(os.path.join(ROOT, "docs/knowledge/liuren/B044-大六壬指南.md"), r"^## 七、", r"^## (?!七)")
got, nq = set(), 0
for (a, b), cells in kb:
    got |= set(range(a, b + 1))
    text = "".join(TXT[n] for n in range(a, b + 1))
    qs = re.findall(r"「([^」]+)」", cells[1])
    check(qs, f"{a}–{b} 原句列没有引文")
    for q in qs:
        nq += 1
        check(q in text, f"{a}–{b} 原句「{q}」不在原文")
miss = sorted(set(TXT) - EMPTY - got)
check(not miss, f"知识库第七节漏段 {miss}")
print(f"  第七节 {len(kb)} 行，涉段 {len(got)}（非空段 {N - len(EMPTY)}），原句 {nq} 处")

print("③ selfcheck.py 的 B044 部分")
snap = {}
_print = builtins.print


def spy(*a, **k):
    if a and str(a[0]).startswith("═══ B016"):
        g = sys._getframe(1).f_globals
        snap.update(ok=g["OK"], bad=g["BAD"])
    _print(*a, **k)


buf = io.StringIO()
builtins.print = spy
try:
    with contextlib.redirect_stdout(buf):
        sys.argv = ["selfcheck.py", ROOT]
        g = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "selfcheck.py"), run_name="__main__")
finally:
    builtins.print = _print
print(f"  B044 部分：通过 {snap.get('ok')}，不合 {snap.get('bad')}；全脚本（含 B016）：通过 {g['OK']}，不合 {g['BAD']}")
check(snap.get("bad") == 0 and snap.get("ok", 0) > 0, "selfcheck B044 部分无不合")
print(f"合计：通过 {OK}，不合 {BAD}")
sys.exit(1 if BAD else 0)
