# 康熙六十年二思堂刻本《新增象吉備要通書》卷1-7（SSID-13600106，278 页扫描，无文字层）→ 逐页 PNG／总览图。
# 运行：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/kangxi_render.py <pdf> <输出目录> [dpi=110] [起页-止页]
#   另生成 sheet-NN.png：每张 4×3 页缩略（逐页过目用）。半页细看：在输出图上再裁，或改 dpi=200 重渲单页。
import sys
import pymupdf as fitz
from pathlib import Path

SHA = '5eb1bf476a65537c5ca0567cef930e2e1329bf7fcf710af7ffb25434b523f909'
pdf, out = Path(sys.argv[1]), Path(sys.argv[2])
dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 110
d = fitz.open(pdf)
assert d.page_count == 278
a, b = (map(int, sys.argv[4].split('-')) if len(sys.argv) > 4 else (1, d.page_count))
out.mkdir(parents=True, exist_ok=True)
for i in range(a - 1, b):
    d[i].get_pixmap(dpi=dpi).save(str(out / f'p{i + 1:03d}.png'))
if len(sys.argv) <= 4:
    for k in range(0, d.page_count, 12):
        sheet = fitz.open()
        pg = sheet.new_page(width=1600, height=1500)
        for j in range(12):
            if k + j >= d.page_count:
                break
            x, y = (j % 4) * 400, (j // 4) * 500
            r = d[k + j].rect
            s = min(390 / r.width, 480 / r.height)
            pg.insert_image(fitz.Rect(x + 5, y + 15, x + 5 + r.width * s, y + 15 + r.height * s),
                            pixmap=d[k + j].get_pixmap(dpi=60))
            pg.insert_text((x + 5, y + 12), f'PDF {k + j + 1}', fontsize=12)
        pg.get_pixmap(dpi=72).save(str(out / f'sheet-{k // 12:02d}.png'))
print('ok', a, b)
