# 对勘本（商务印书馆 1955 重印《黄帝内经素问》下册扫描 PDF，无文字层）逐页渲染。
# 每页切右半、左半两张（竖排右起，先看 R 再看 L），原扫描分辨率，左右各留 4% 重叠。
# 用法：python -X utf8 -P -E render_pdf.py <pdf> <起页> <止页> <输出目录>   （页号 1 起，PDF 页）
import sys, os
import pymupdf as fitz
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
for n in range(a, b + 1):
    p = d[n - 1]; r = p.rect; w = r.width
    zoom = p.get_images()[0][2] / w  # 按原扫描像素
    m = fitz.Matrix(zoom, zoom)
    for tag, x0, x1 in (('R', w * 0.46, w), ('L', 0, w * 0.54)):
        p.get_pixmap(matrix=m, clip=fitz.Rect(x0, 0, x1, r.height)).save(os.path.join(out, f'p{n:03d}{tag}.png'))
print('rendered', a, b)
