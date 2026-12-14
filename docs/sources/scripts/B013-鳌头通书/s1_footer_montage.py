"""B013 S1：把每个 PDF 页左右下角的页码裁出拼成总图，逐页对页脚（书页 N 在 0 起 PDF 页 N//2，奇左偶右）。
每格标 0 起 PDF 页号与按公式应有的两书页号（左=2i+1，右=2i），看图对页码即可。
用法：python -X utf8 -P -E s1_footer_montage.py <pdf> <outdir> [每张图页数=40]"""
import sys, pymupdf
pdf, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 40
src = pymupdf.open(pdf)
cw, ch, lab = 75, 125, 16      # 每角裁 75×125pt；标签高
cols = 8
for start in range(0, src.page_count, per):
    pages = list(range(start, min(start + per, src.page_count)))
    rows = (len(pages) + cols - 1) // cols
    cellw, cellh = 2 * cw + 10, ch + lab
    doc = pymupdf.open()
    pg = doc.new_page(width=cols * cellw, height=rows * cellh)
    for k, i in enumerate(pages):
        r, c = divmod(k, cols)
        x0, y0 = c * cellw, r * cellh
        pw, ph = src[i].rect.width, src[i].rect.height
        pg.insert_text((x0 + 4, y0 + 12), f'p{i} L{2*i+1} R{2*i}', fontsize=10)
        for j, clip in enumerate([pymupdf.Rect(0, ph - ch, cw, ph), pymupdf.Rect(pw - cw, ph - ch, pw, ph)]):
            pg.show_pdf_page(pymupdf.Rect(x0 + j * cw, y0 + lab, x0 + (j + 1) * cw, y0 + lab + ch), src, i, clip=clip)
        pg.draw_rect(pymupdf.Rect(x0, y0, x0 + cellw - 4, y0 + cellh), color=(0.6, 0.6, 0.6), width=0.5)
    pg.get_pixmap(matrix=pymupdf.Matrix(1.5, 1.5), colorspace=pymupdf.csGRAY).save(f'{out}/footer_{start:03d}.png')
    print(f'footer_{start:03d}.png: PDF0 {pages[0]}–{pages[-1]}')
