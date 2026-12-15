import sys, os, zipfile, re
import xml.etree.ElementTree as ET
import pymupdf as fitz
sys.stdout.reconfigure(encoding="utf-8")
d = os.environ.get("HUANGLI_REC", "/Users/masonliu/Desktop/Mac数据/Huangli/Recorded")  # Windows 原为 C:\\Users\\wtmas\\Desktop\\Huangli\\Recorded
out = os.path.dirname(os.path.abspath(__file__))
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
tags = {"神枢经.docx": "B016", "七政推步.docx": "B033", "董公选择日要览.docx": "B015", "枕中记.docx": "B065", "造命千金歌.docx": "B068",
        "地母经.pdf": "B064", "宿曜经.pdf": "B056", "天元乌兔经.pdf": "B069", "玉匣记.pdf": "YXJpdf"}
for n, code in tags.items():
    p = os.path.join(d, n)
    lines = []
    if n.endswith(".docx"):
        root = ET.fromstring(zipfile.ZipFile(p).read("word/document.xml"))
        body = root.find(W + "body")
        for el in body:
            if el.tag == W + "p":
                t = "".join(x.text or "" for x in el.iter(W + "t"))
                if t.strip(): lines.append(t)
            elif el.tag == W + "tbl":
                for tr in el.iter(W + "tr"):
                    cells = ["".join(x.text or "" for x in tc.iter(W + "t")) for tc in tr.iter(W + "tc")]
                    lines.append("R| " + " | ".join(cells))
    else:
        doc = fitz.open(p)
        for i, pg in enumerate(doc):
            lines.append(f"=== p{i+1}")
            lines += [l for l in pg.get_text().splitlines() if l.strip()]
    with open(os.path.join(out, code + ".txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{i+1}\t{l}" for i, l in enumerate(lines)))
    print(code, n, len(lines), sum(len(l) for l in lines))
