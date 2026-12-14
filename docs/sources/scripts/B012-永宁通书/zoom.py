"""裁图放大：python3 -X utf8 -P -E zoom.py <图> <输出.png> <x0> <y0> <x1> <y1> [倍数=2.5]
坐标用 0–1 的比例（如 0 0 0.5 0.5 = 左上四分之一）。图来自 extract_docx.py 或 render_pdf.py。"""
import sys
from PIL import Image
f, out = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(float, sys.argv[3:7])
k = float(sys.argv[7]) if len(sys.argv) > 7 else 2.5
im = Image.open(f).convert('RGB')
W, H = im.size
c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS).save(out)
