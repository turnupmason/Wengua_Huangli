# usage: python render.py BOOK FIRST LAST [ZOOM=2.6] [split]
#   BOOK: B078 | B050 (上册) | B050X (下册) | B066 ; pages are 1-based PDF pages
#   split: also cut each spread into halves  pNNN_R.png (right half, read first) and pNNN_L.png (left half)
#   crop=X0,Y0,X1,Y1 : render only that part of the page (fractions 0..1 of width/height, x from LEFT edge), saved as pNNN_c<X0>-<Y0>-<X1>-<Y1>_z<ZOOM>.png — use with zoom 4–5 for small print
#   output: <this script dir>/render/<BOOK>/
import sys, os, pymupdf
R = r"C:\Users\wtmas\Desktop\Huangli\Recorded"
F = {"B078": "《崇正辟谬永吉通书》校正标点珍本 (清)李泰来著 曾茂倚标点 武陵出版社.pdf",
     "B050": "天星居士《克择讲义注解（上册）》.pdf",
     "B050X": "天星居士《克择讲义注解（下册）》.pdf",
     "B066": "诹吉便览、宝镜图、八门九星阴阳二遁.pdf"}
a = sys.argv[1:]; b, s, e = a[0], int(a[1]), int(a[2])
z = float(a[3]) if len(a) > 3 else 2.6; split = "split" in a
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "render", b); os.makedirs(out, exist_ok=True)
d = pymupdf.open(os.path.join(R, F[b]))
for p in range(s, e + 1):
    pg = d[p - 1]; r = pg.rect; m = pymupdf.Matrix(z, z)
    cr = [x for x in a if x.startswith("crop=")]
    if cr:
        f = [float(v) for v in cr[0][5:].split(",")]
        clip = pymupdf.Rect(r.x0 + f[0] * r.width, r.y0 + f[1] * r.height, r.x0 + f[2] * r.width, r.y0 + f[3] * r.height)
        fn = os.path.join(out, f"p{p:03d}_c{cr[0][5:].replace(',', '-')}_z{z}.png")
        pg.get_pixmap(matrix=m, clip=clip).save(fn); print(fn); continue
    if split:
        for tag, clip in (("R", pymupdf.Rect(r.x0 + r.width / 2 - 10, r.y0, r.x1, r.y1)), ("L", pymupdf.Rect(r.x0, r.y0, r.x0 + r.width / 2 + 10, r.y1))):
            fn = os.path.join(out, f"p{p:03d}_{tag}.png")
            if not os.path.exists(fn): pg.get_pixmap(matrix=m, clip=clip).save(fn)
            print(fn)
    else:
        fn = os.path.join(out, f"p{p:03d}.png")
        if not os.path.exists(fn): pg.get_pixmap(matrix=m).save(fn)
        print(fn)
