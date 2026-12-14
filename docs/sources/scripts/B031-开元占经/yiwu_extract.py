"""B031 存疑抽取：扫知识库逐条录 7 个文件里所有带「存疑」的条目行（不含覆盖清单的统计行），
按文件行号编号 Y001…，写出 TSV（编号、文件、文件行号、卷、全文行、出处、存疑文字、整行），供逐条核定。
用法：python -X utf8 -P -E yiwu_extract.py <输出 tsv>"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
KB = os.path.normpath(os.path.join(HERE, "..", "..", "..", "knowledge", "tianwen", "B031-开元占经"))
FILES = ["卷01-05.md", "卷06-10.md", "卷11-15.md", "卷16-20.md", "卷21-25.md", "卷26-28.md", "卷29-30.md"]
out = []
for fn in FILES:
    juan = ""
    for i, line in enumerate(open(os.path.join(KB, fn), encoding="utf-8"), 1):
        m = re.match(r"^## (卷\S+)", line)
        if m:
            juan = m[1]
        if "存疑" not in line and "核定" not in line:
            continue
        if re.search(r"存疑 \d+ 处|存疑\d+处|存疑 \d+ 条", line) and not re.match(r"^\| \d+ \| \d", line):
            continue  # 覆盖清单统计行
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        hang = cells[1] if len(cells) > 1 else ""
        src = cells[2] if len(cells) > 2 else ""
        q = "；".join(re.findall(r"(?:存疑|核定)[^|]*", line))
        out.append((fn, i, juan, hang, src, q, line.rstrip("\n")))
with open(sys.argv[1], "w", encoding="utf-8") as f:
    for n, r in enumerate(out, 1):
        f.write(f"Y{n:03d}\t" + "\t".join(str(x) for x in r) + "\n")
print(len(out))
