# 把卷首下「未來流年」（PDF p085–p099，每页 4 年）每年表头（值年禽、管事宿、值月、暗金伏断）裁成窄条拼图，供逐年对图。
# 用法: python -X utf8 -P -E wnl_headers.py <pdf> <outdir>
# 版面：每页右半上下两年、左半上下两年；表头在各年块右侧三行。AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, os, fitz
from PIL import Image, ImageOps
pdf, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
X = {'R': (0.76, 0.97), 'L': (0.27, 0.48)}
Y = {'上': (0.08, 0.53), '下': (0.50, 0.97)}
strips = []
for pg in range(85, 100):
    r = d[pg - 1].rect
    for half in 'RL':
        for pos in '上下':
            (x0, x1), (y0, y1) = X[half], Y[pos]
            clip = fitz.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)
            pm = d[pg - 1].get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=clip)
            im = ImageOps.autocontrast(Image.frombytes('RGB', (pm.width, pm.height), pm.samples).convert('L'), cutoff=2)
            strips.append(im)
for k in range(0, len(strips), 12):
    grp = strips[k:k + 12]
    w = sum(i.width for i in grp) + 6 * len(grp); h = max(i.height for i in grp)
    c = Image.new('L', (w, h), 0); x = w
    for i in grp:  # 竖排右起：第一年放最右
        x -= i.width + 6; c.paste(i, (x, 0))
    c.save(os.path.join(out, f'wnl_head_{k // 12 + 1}.png'))
print(len(strips), 'strips')
