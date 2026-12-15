"""B094 S1：核文件（sha256、字节、页数、元数据），并把每页页脚两角裁下拼成核对图，供逐页看页脚。

用法：python -X utf8 -P -E s1_footer_sheets.py <PDF 路径> <输出目录>
- 每张核对图 20 页：每行左侧印「PDF 页号」，右侧是该页底部 10% 的左角＋右角（偶数书页码在左下、奇数在右下）。
- 输出放草稿区，不进 Git（含原书图像）。看图读出的页脚数字录在 s1_footer_check.py 里断言。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

SHA = 'aa7b42be4361ccd505303e0c146419c7490a75bdfbf86c3190f827f6d6606204'
pdf, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
raw = pdf.read_bytes()
sha = hashlib.sha256(raw).hexdigest()
src = fitz.open(pdf)
print('bytes', len(raw), 'sha256', sha, 'pages', src.page_count)
print('meta', src.metadata)
print('toc', len(src.get_toc()))
print('text-layer pages', [i + 1 for i, p in enumerate(src) if p.get_text().strip()])
assert sha == SHA and src.page_count == 223
out.mkdir(parents=True, exist_ok=True)
W, H = src[0].rect.width, src[0].rect.height
cw, ch = W * 0.3, H * 0.10
PER = 20
for s in range(0, src.page_count, PER):
    sheet = fitz.open()
    pg = sheet.new_page(width=60 + 2 * cw + 10, height=PER * (ch + 4))
    for k, i in enumerate(range(s, min(s + PER, src.page_count))):
        y = k * (ch + 4)
        pg.insert_text((4, y + ch / 2 + 6), f'p{i + 1:03d}', fontsize=14)
        for j, x0 in enumerate((0, W - cw)):
            pg.show_pdf_page(fitz.Rect(60 + j * (cw + 10), y, 60 + j * (cw + 10) + cw, y + ch), src, i,
                             clip=fitz.Rect(x0, H - ch, x0 + cw, H))
        pg.draw_line((0, y + ch + 2), (pg.rect.width, y + ch + 2), width=0.5)
    pg.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), colorspace=fitz.csGRAY).save(out / f'foot_{s + 1:03d}.png')
print('sheets ->', out)
