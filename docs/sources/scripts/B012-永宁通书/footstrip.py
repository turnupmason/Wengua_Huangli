"""把每张 docx 图的页眉条、页脚条裁下拼成长条，便于逐图核页码。
用法：python3 -X utf8 -P -E footstrip.py <图目录> <输出目录> [每张条数=20]"""
import sys, os, glob
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 20
os.makedirs(out, exist_ok=True)
files = sorted(glob.glob(os.path.join(src, 'd*.*')))
W, S = 760, 45  # 统一宽度；页眉、页脚各取 S 像素
for k in range(0, len(files), per):
    chunk = files[k:k + per]
    canvas = Image.new('RGB', (W + 50, len(chunk) * (2 * S + 6)), 'white')
    d = ImageDraw.Draw(canvas)
    for i, f in enumerate(chunk):
        im = Image.open(f).convert('RGB')
        im = im.resize((W, int(im.height * W / im.width)))
        y = i * (2 * S + 6)
        canvas.paste(im.crop((0, 0, W, S)), (50, y))
        canvas.paste(im.crop((0, im.height - S, W, im.height)), (50, y + S))
        d.text((2, y + S - 6), os.path.basename(f)[1:4], fill='red')
        d.line((0, y + 2 * S + 3, W + 50, y + 2 * S + 3), fill='red')
    canvas.save(os.path.join(out, f'strip{k // per + 1:02d}.png'))
print('ok')
