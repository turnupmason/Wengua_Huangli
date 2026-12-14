"""B090《罗经解定》S1 登记核对：文件 sha256、字节数、页数、文字层；逐页版心与页码公式互核。

用法（仓库根目录）：python3 -X utf8 -P -E s1_check.py <PDF> [<PDF> …]
- 每个 PDF 打印字节数、sha256、页数、有无文字层，断言与台账（f66e81ed…2f80，9 518 277 字节，240 页）一致；
- 读 docs/sources/books/B090.md 第四节逐页覆盖表（版心一栏是逐页看图记下的书口页码），
  按「卷一 PDF−6、卷二 PDF−66、卷三 PDF−126、卷四 PDF−184、附录问答 PDF−222、目録 PDF−2、图一二＝p221–p222」逐页核对，
  无版心页只许是封面、内封、徽记、版权页、封底。
"""
import hashlib, re, sys, pathlib
import pymupdf as fitz

SHA, SIZE = "f66e81ed206a221052e684597e71260f8b102196a6b02b392ba50bf985b72f80", 9518277
for p in map(pathlib.Path, sys.argv[1:]):
    b = p.read_bytes()
    doc = fitz.open(p)
    chars = sum(len(pg.get_text()) for pg in doc)
    print(p.name, len(b), hashlib.sha256(b).hexdigest(), doc.page_count, "页", "文字层字数", chars)
    assert hashlib.sha256(b).hexdigest() == SHA and len(b) == SIZE and doc.page_count == 240 and chars == 0

NUM = {c: i for i, c in enumerate("〇一二三四五六七八九")}


def cn(s):
    """一〇→10、五五→55、一五→15、三→3（书口用逐位数字写法）。"""
    s = s.strip()
    if len(s) == 2 and s[0] in NUM and s[1] in NUM:
        return NUM[s[0]] * 10 + NUM[s[1]]
    assert len(s) == 1, s
    return NUM[s]


OFF = {"卷一": 6, "卷二": 66, "卷三": 126, "卷四": 184, "附录问答": 222, "目録": 2, "图": 220}
md = (pathlib.Path(__file__).resolve().parents[2] / "books/B090.md").read_text(encoding="utf-8")
rows = re.findall(r"^\| p(\d{3}) \| ([^|]+?) \|", md, re.M)
assert len(rows) == 240 and [int(r[0]) for r in rows] == list(range(1, 241)), len(rows)
bad, none = [], []
for pg, bx in rows:
    pg = int(pg)
    if bx == "无版心":
        none.append(pg)
        continue
    m = re.match(r"(卷[一二三四]|附录问答|目録|图) ?(\S+)$", bx)
    if not m:
        bad.append((pg, bx))
        continue
    if cn(m.group(2)) != pg - OFF[m.group(1)]:
        bad.append((pg, bx))
print("逐页版心 240 页；无版心页", none)
assert none == [1, 2, 125, 126, 239, 240], none
assert not bad, bad
print("版心与页码公式逐页相合 234/234")
