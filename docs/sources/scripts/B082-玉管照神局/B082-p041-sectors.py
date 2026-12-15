"""B082 p041〈九州氣色圖〉逐扇区旋转放大（S6 存疑核定用）。
用法：python -X utf8 -P -E B082-p041-sectors.py <pdf> <outdir>
把八角图按 0/45/…/315 度旋转，使每个扇区转到正下方，裁下方扇区放大 2 倍存 p041-sec-<角度>.png；
另裁十二神煞面图 p041-shensha.png（下框左半）。
"""
import sys, io
import fitz
from PIL import Image
doc = fitz.open(sys.argv[1]); out = sys.argv[2]
x = doc[40].get_images()[0][0]
im = Image.open(io.BytesIO(doc.extract_image(x)['image'])).convert('L')
W, H = im.size
d = im.crop((int(0.155 * W), int(0.12 * H), int(0.445 * W), int(0.465 * H)))
d = d.resize((d.width * 2, d.height * 2), Image.LANCZOS)
for a in range(0, 360, 45):
    r = d.rotate(a, expand=True, fillcolor=0)
    cx, cy = r.width // 2, r.height // 2
    # 八角心约在裁图中心；外缘文字到中心约 2100 像素（2 倍放大后）
    r.crop((cx - 1000, cy + 300, cx + 1000, cy + 2200)).save(f'{out}/p041-sec-{a:03d}.png')
im.crop((int(0.18 * W), int(0.68 * H), int(0.42 * W), int(0.88 * H))).resize((1800, 1500), Image.LANCZOS).save(f'{out}/p041-shensha.png')
print('ok', d.size)
