"""把一葉的前後半葉（PDF 第 2n-1 頁＝前半葉，版心在其左緣；第 2n 頁＝後半葉，版心在其右緣）版心兩半拼回，讀葉碼與卷次。
適用一卷從奇數 PDF 頁起的段落；卷首在偶數頁的段落用 <偏移> 1。
用法：python -X utf8 -P -E stitch.py <pdf> <outdir> <起頁> <止頁> [偏移=0]
輸出 stitch-NNN.png：每葉一欄（左＝後半葉右緣，右＝前半葉左緣，無縫拼接），y 10%–90%，欄頂印前半葉 PDF 頁號。"""
import sys, pathlib, pymupdf
pdf, out, a, b = sys.argv[1], pathlib.Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
off = int(sys.argv[5]) if len(sys.argv) > 5 else 0
out.mkdir(parents=True, exist_ok=True)
d = pymupdf.open(pdf); Z = 2.0
def crop(n, x0, x1):
    p = d[n - 1]; r = p.rect
    return p.get_pixmap(matrix=pymupdf.Matrix(Z, Z), clip=pymupdf.Rect(r.width * x0, r.height * 0.10, r.width * x1, r.height * 0.90))
cols = []
for n in range(a + off, b + 1, 2):
    front = crop(n, 0, 0.06)
    back = crop(n + 1, 0.94, 1) if n + 1 <= b else None
    cols.append((n, back, front))
for k in range(0, len(cols), 12):
    grp = cols[k:k + 12]
    cw = grp[0][2].width * 2 + 24; h = grp[0][2].height + 40
    doc = pymupdf.open(); pg = doc.new_page(width=cw * len(grp), height=h)
    for j, (n, back, front) in enumerate(reversed(grp)):
        x = j * cw
        pg.insert_text((x + 2, 28), str(n), fontsize=20)
        if back: pg.insert_image(pymupdf.Rect(x, 40, x + back.width, 40 + back.height), pixmap=back)
        bw = back.width if back else front.width
        pg.insert_image(pymupdf.Rect(x + bw, 40, x + bw + front.width, 40 + front.height), pixmap=front)
    pg.get_pixmap().save(out / f"stitch-{grp[0][0]:03d}.png")
