# usage: python docx_dump.py <docx> <out.jsonl>
# Emits body blocks in document order: {"i":n,"p":"text"} or {"i":n,"t":[[cell,...],...]} (cells: paragraphs joined by "\n")
import json, sys, zipfile
import xml.etree.ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
root = ET.fromstring(zipfile.ZipFile(sys.argv[1]).read("word/document.xml"))
body = root.find(W + "body")


def ptext(p):
    return "".join(t.text or "" for t in p.iter(W + "t"))


def cells(tbl):
    rows = []
    for tr in tbl.findall(W + "tr"):
        row = []
        for tc in tr.findall(W + "tc"):
            span = tc.find(f"{W}tcPr/{W}gridSpan")
            txt = "\n".join(ptext(p) for p in tc.iter(W + "p")).strip()
            row.append(txt)
            for _ in range(int(span.get(W + "val")) - 1 if span is not None else 0):
                row.append("")  # keep grid alignment for merged cells
        rows.append(row)
    return rows


with open(sys.argv[2], "w", encoding="utf-8") as f:
    for i, el in enumerate(body):
        if el.tag == W + "p":
            t = ptext(el)
            imgs = len(list(el.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}blip")))
            if t.strip() or imgs:
                f.write(json.dumps({"i": i, "p": t, **({"img": imgs} if imgs else {})}, ensure_ascii=False) + "\n")
        elif el.tag == W + "tbl":
            f.write(json.dumps({"i": i, "t": cells(el)}, ensure_ascii=False) + "\n")
