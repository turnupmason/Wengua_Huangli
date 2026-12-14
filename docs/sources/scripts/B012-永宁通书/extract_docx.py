"""B012 团结版 docx 抽图：按 word/document.xml 中 r:embed 出现顺序去重，写成 d001…d145。
用法：python3 -X utf8 -P -E extract_docx.py <永宁通书.docx> <输出目录>
输出 list.tsv：序号、原文件名、宽、高。"""
import re, sys, zipfile, os
import fitz  # pymupdf，只用来读图尺寸

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
z = zipfile.ZipFile(src)
doc = z.read('word/document.xml').decode('utf8')
rel = z.read('word/_rels/document.xml.rels').decode('utf8')
m = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', rel))
seen = []
for rid in re.findall(r'r:embed="(rId\d+)"', doc):
    if m[rid] not in seen:
        seen.append(m[rid])
rows = []
for n, t in enumerate(seen, 1):
    data = z.read('word/' + t)
    ext = os.path.splitext(t)[1]
    fn = f'd{n:03d}{ext}'
    open(os.path.join(out, fn), 'wb').write(data)
    pix = fitz.Pixmap(data)
    rows.append(f'{n}\t{t}\t{pix.width}\t{pix.height}')
open(os.path.join(out, 'list.tsv'), 'w', encoding='utf8').write('\n'.join(rows) + '\n')
print(len(seen), 'images')
