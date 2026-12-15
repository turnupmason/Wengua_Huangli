# B069 渲染：①每 PDF 页左右半页 PNG（看图核知识点）；②页脚／页眉条拼图（核页码）
# 用法：python -X utf8 -P -E render.py <pdf> <输出目录> [half|sheets]
import sys, os, pymupdf as f
pdf, out = sys.argv[1], sys.argv[2]; mode = sys.argv[3] if len(sys.argv) > 3 else 'half'
os.makedirs(out, exist_ok=True); d = f.open(pdf)
if mode == 'half':
    for i in range(len(d)):
        p = d[i]; r = p.rect; w = r.width / 2
        for tag, (x0, x1) in (('R', (w, r.width)), ('L', (0, w))):
            p.get_pixmap(matrix=f.Matrix(2, 2), clip=f.Rect(x0, 0, x1, r.height), colorspace=f.csGRAY).save(f'{out}/p{i:03d}{tag}.png')
else:  # sheets：四页一张（2×2，原大），每页标 PDF 页号，用于逐页核页码与覆盖
    from PIL import Image, ImageDraw
    for s in range(0, len(d), 4):
        sheet = Image.new('L', (1540, 1200), 255)
        for k, i in enumerate(range(s, min(s + 4, len(d)))):
            pm = d[i].get_pixmap(matrix=f.Matrix(1, 1), colorspace=f.csGRAY)
            im = Image.frombytes('L', (pm.width, pm.height), pm.samples)
            ImageDraw.Draw(im).rectangle((370, 0, 400, 14), fill=255); ImageDraw.Draw(im).text((372, 2), f'P{i}', fill=0)
            sheet.paste(im, ((k % 2) * 772, (k // 2) * 602))
        sheet.save(f'{out}/sheet{s:03d}.png')
