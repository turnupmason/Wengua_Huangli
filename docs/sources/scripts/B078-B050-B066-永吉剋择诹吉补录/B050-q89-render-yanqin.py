# B050 下册书页 629、631（PDF 366、368）演禽圆图高分辨率渲染与分块裁剪（组 q89）。
# 用法（需用户目录里的 PyMuPDF，不加 -I）：python B050-q89-render-yanqin.py <下册PDF路径> <输出目录> [dpi=600]
# 输出：pNNN_full.png（整页）、pNNN_disk.png（圆图区）、pNNN_disk_rR_cC.png（圆图 3×3 分块，各块重叠 10%）
import sys, os, pymupdf
pdf, out = sys.argv[1], sys.argv[2]
dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 600
os.makedirs(out, exist_ok=True)
d = pymupdf.open(pdf)
# 圆图在页面上的位置（页宽高比例，看 1.6 倍整页图定）：629 页左中、631 页右上
DISK = {366: (0.14, 0.20, 0.43, 0.40), 368: (0.50, 0.24, 0.80, 0.44)}
m = pymupdf.Matrix(dpi / 72, dpi / 72)
for p, (x0, y0, x1, y1) in DISK.items():
    pg = d[p - 1]; r = pg.rect
    pg.get_pixmap(matrix=pymupdf.Matrix(200 / 72, 200 / 72)).save(os.path.join(out, f'p{p}_full.png'))
    R = lambda a, b, c, e: pymupdf.Rect(r.x0 + a * r.width, r.y0 + b * r.height, r.x0 + c * r.width, r.y0 + e * r.height)
    pg.get_pixmap(matrix=m, clip=R(x0, y0, x1, y1)).save(os.path.join(out, f'p{p}_disk.png'))
    w, h = (x1 - x0) / 3, (y1 - y0) / 3
    for i in range(3):
        for j in range(3):
            a, b = x0 + j * w - 0.1 * w, y0 + i * h - 0.1 * h
            pg.get_pixmap(matrix=m, clip=R(max(a, x0), max(b, y0), min(a + 1.2 * w, x1), min(b + 1.2 * h, y1))).save(os.path.join(out, f'p{p}_disk_r{i}_c{j}.png'))
print('ok', dpi)
