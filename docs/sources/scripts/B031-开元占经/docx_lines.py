"""B031 docx → 全文行（与知识库「行 N」同一切法：两个以上空格切段、超 400 字在句号处再切）。
用法：python -X utf8 -P -E docx_lines.py <开元占经.docx> <输出 txt>；断言共 1 444 行（S2 行数核对）。"""
import re, sys, zipfile
x = zipfile.ZipFile(sys.argv[1]).read("word/document.xml").decode("utf-8")
paras = []
for p in re.findall(r"<w:p[ >].*?</w:p>", x, flags=re.S):
    paras.append("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p)))
t = "\n".join(paras)
t = re.sub(r"[\u3000 ]{2,}", "\n", t)
out = []
for l in (l.strip() for l in t.split("\n")):
    if not l:
        continue
    while len(l) > 400:
        i = l.rfind("。", 0, 400)
        if i < 50:
            i = 400
        out.append(l[:i + 1]); l = l[i + 1:]
    if l:
        out.append(l)
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(out))
print(len(paras), "段", len(out), "行", sum(map(len, out)), "字")
assert len(out) == 1444, len(out)
