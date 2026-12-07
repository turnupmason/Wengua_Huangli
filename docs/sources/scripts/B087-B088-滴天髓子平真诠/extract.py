"""B087《滴天髓》、B088《子平真诠》抽文本。

用法：python -E -P extract.py（-I 会屏蔽用户 site-packages 里的 pymupdf） <原书目录> <输出目录>
输出（不进 Git，含原书全文）：
  B087-pdf.txt   每页以「=== p001 ===」分隔
  B087-docx.txt  每段一行
  B088-pdf.txt   每页以「=== p001 ===」分隔
  meta.json      页数、字数、PDF 元数据、sha256
"""
import hashlib, json, re, sys, zipfile
from pathlib import Path
import pymupdf as fitz

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
FILES = {
    "B087-pdf": "滴天髓.pdf",
    "B087-docx": "滴天髓.docx",
    "B088-pdf": "子平真诠-沈孝瞻原著.pdf",
}
meta = {}
for key, name in FILES.items():
    p = src / name
    sha = hashlib.sha256(p.read_bytes()).hexdigest()
    if name.endswith(".pdf"):
        doc = fitz.open(p)
        parts = [f"=== p{i + 1:03d} ===\n{pg.get_text()}" for i, pg in enumerate(doc)]
        text = "\n".join(parts)
        info = {"pages": doc.page_count, "metadata": doc.metadata}
    else:
        xml = zipfile.ZipFile(p).read("word/document.xml").decode("utf8")
        paras = []
        for para in re.findall(r"<w:p[ >].*?</w:p>", xml, flags=re.S):
            paras.append("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", para)))
        text = "\n".join(paras)
        info = {"paragraphs": len(paras)}
    han = len(re.findall(r"[\u4e00-\u9fff]", text))
    (out / f"{key}.txt").write_text(text, encoding="utf8")
    meta[key] = {"file": name, "sha256": sha, "bytes": p.stat().st_size, "han_chars": han, **info}
(out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf8")
print(json.dumps(meta, ensure_ascii=False, indent=1))
