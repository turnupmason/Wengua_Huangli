r"""B083 页码核对：把每页底部（页码所在）裁成窄条，按 PDF 页号标注，每 25 页（只取左右两角）拼一张图，供逐页对页脚。
用法：python -X utf8 -P -E footer.py <render.py 输出目录> <输出目录>
看图结果录在 footer-read.tsv（PDF 页 \t 印的书页，空=无页码），再由 check.py 核「书页 = PDF − 23」。"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
files = sorted(f for f in os.listdir(src) if f.endswith('.png'))
font = ImageFont.truetype(sys.argv[3] if len(sys.argv) > 3 else '/System/Library/Fonts/Supplemental/Arial.ttf', 28)  # 第三参数可另指字体（Windows：C:/Windows/Fonts/arial.ttf）
for k in range(0, len(files), 25):
    strips = []
    for f in files[k:k + 25]:
        im = Image.open(os.path.join(src, f)); w, h = im.size
        y0 = int(h * 0.88); L = im.crop((0, y0, w // 4, h)); R = im.crop((w - w // 4, y0, w, h))
        s = Image.new('RGB', (L.width * 2 + 20, L.height), 'white'); s.paste(L, (0, 0)); s.paste(R, (L.width + 20, 0))
        lab = Image.new('RGB', (130, s.height), 'white'); ImageDraw.Draw(lab).text((5, 10), f[1:4], fill='red', font=font)
        row = Image.new('RGB', (130 + s.width, s.height), 'white'); row.paste(lab, (0, 0)); row.paste(s, (130, 0)); strips.append(row)
    W = max(r.width for r in strips); H = sum(r.height for r in strips)
    m = Image.new('RGB', (W, H), 'white'); y = 0
    for r in strips: m.paste(r, (0, y)); y += r.height
    m.save(f'{out}/foot{k + 1:03d}.png')
