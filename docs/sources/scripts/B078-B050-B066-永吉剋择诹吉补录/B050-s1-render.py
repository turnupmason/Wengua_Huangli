# B050 上册 s1 段（PDF 1–150）渲染：整页 + 上下半页放大，供看图录文。
# usage: python B050-s1-render.py PDF OUTDIR [FIRST=1] [LAST=150] [ZOOM=2.2] [HALFZOOM=3.2]
#   PDF: 天星居士《克择讲义注解（上册）》.pdf（sha256 717c55a4…c9eb5，310 页）
#   输出: OUTDIR/pNNN.png（整页）、pNNN_t.png / pNNN_b.png（上／下半页，小字表格用）
#   需要更细时：python B050-s1-render.py PDF OUTDIR N N 4 crop=x0,y0,x1,y1（0..1 比例）→ pNNN_c….png
import sys, os, hashlib, pymupdf
a = sys.argv[1:]
pdf, out = a[0], a[1]
first = int(a[2]) if len(a) > 2 else 1
last = int(a[3]) if len(a) > 3 else 150
z = float(a[4]) if len(a) > 4 else 2.2
hz = float(a[5]) if len(a) > 5 and not a[5].startswith("crop=") else 3.2
crop = [x for x in a if x.startswith("crop=")]
assert hashlib.sha256(open(pdf, "rb").read()).hexdigest().startswith("717c55a4"), "不是台账登记的上册 PDF"
os.makedirs(out, exist_ok=True)
d = pymupdf.open(pdf)
for p in range(first, last + 1):
    pg = d[p - 1]; r = pg.rect
    if crop:
        f = [float(v) for v in crop[0][5:].split(",")]
        clip = pymupdf.Rect(r.x0 + f[0] * r.width, r.y0 + f[1] * r.height, r.x0 + f[2] * r.width, r.y0 + f[3] * r.height)
        pg.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip).save(os.path.join(out, f"p{p:03d}_c{crop[0][5:].replace(',', '-')}.png"))
        continue
    pg.get_pixmap(matrix=pymupdf.Matrix(z, z)).save(os.path.join(out, f"p{p:03d}.png"))
    for tag, clip in (("t", pymupdf.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.55)),
                      ("b", pymupdf.Rect(r.x0, r.y0 + r.height * 0.45, r.x1, r.y1))):
        pg.get_pixmap(matrix=pymupdf.Matrix(hz, hz), clip=clip).save(os.path.join(out, f"p{p:03d}_{tag}.png"))
print("rendered", first, "-", last, "->", out)
