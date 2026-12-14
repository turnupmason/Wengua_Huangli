# 对勘本 PDF 联页缩略图（定页码对应用）：每张 4×2 页。
# 用法：python3 -X utf8 -P -E contact_sheet.py <pdf> <起页> <止页> <输出目录> [每页宽像素，默认 372]
import os, sys
import pymupdf as fitz
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
W = int(sys.argv[5]) if len(sys.argv) > 5 else 372
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf); H = int(W * d[0].rect.height / d[0].rect.width)
for s in range(a, b + 1, 8):
    pages = list(range(s, min(s + 8, b + 1)))
    sh = fitz.open(); pg = sh.new_page(width=W * 4, height=H * 2)
    for i, n in enumerate(pages):
        pg.show_pdf_page(fitz.Rect((3 - i % 4) * W, (i // 4) * H, (4 - i % 4) * W, (i // 4 + 1) * H), d, n - 1)  # 右起，与竖排翻页同向
    pg.get_pixmap().save(os.path.join(out, f'sheet_{pages[0]:03d}-{pages[-1]:03d}.png'))
print('sheets', a, b)
