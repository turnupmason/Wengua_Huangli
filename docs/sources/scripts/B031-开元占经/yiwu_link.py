"""B031：给卷一至三十知识稿里每个存疑行（与 yiwu_extract.py 同一抽取口径、同一编号）末栏加「→ 核定见 yiwu Yxxx」，
指向 docs/sources/books/B031/yiwu.md 的逐条结论。可重复跑（已加过的不再加）；跑后再跑 yiwu_extract.py 编号不变。
用法：python -X utf8 -P -E yiwu_link.py"""
import os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
KB = os.path.normpath(os.path.join(HERE, "..", "..", "..", "knowledge", "tianwen", "B031-开元占经"))
tsv = os.path.join(tempfile.mkdtemp(), "y.tsv")
subprocess.run([sys.executable, "-X", "utf8", "-P", "-E", os.path.join(HERE, "yiwu_extract.py"), tsv], check=True)
rows = [l.rstrip("\n").split("\t") for l in open(tsv, encoding="utf-8")]
assert len(rows) == 477, len(rows)
by = {}
for r in rows:
    by.setdefault(r[1], []).append((int(r[2]), r[0]))
n = 0
for fn, lst in by.items():
    p = os.path.join(KB, fn)
    L = open(p, encoding="utf-8").read().split("\n")
    for i, yid in lst:
        s = L[i - 1]
        if "核定见 yiwu" in s:
            assert f"yiwu {yid}" in s, (fn, i, yid)
            continue
        s = s.rstrip()
        assert s.endswith("|"), (fn, i)
        L[i - 1] = s[:-1].rstrip() + f" → 核定见 yiwu {yid} |"
        n += 1
    open(p, "w", encoding="utf-8").write("\n".join(L))
print("加链接", n, "行；共", len(rows))
