# B072《簠簋内传》上册 渲染脚本（AI 录入整理；创始人 2026-12-06 授权默认审定）
# 用法：python -X utf8 -P -E render.py <PDF> <输出目录> half <缩放> <页,页,...>   每页切右叶 R、左叶 L
#       python -X utf8 -P -E render.py <PDF> <输出目录> crop <页> <x0> <y0> <x1> <y1> <缩放> <名>   坐标为页宽高的分数
#       python -X utf8 -P -E render.py <PDF> <输出目录> info                               打印页数、页面尺寸、sha256
import sys, os, hashlib
sys.path.append(os.path.expanduser("~/AppData/Roaming/Python/Python312/site-packages"))
import pymupdf

pdf, out, mode = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
d = pymupdf.open(pdf)
if mode == "info":
    h = hashlib.sha256(open(pdf, "rb").read()).hexdigest()
    print("bytes", os.path.getsize(pdf), "sha256", h, "pages", len(d))
    for i, p in enumerate(d):
        print(i + 1, round(p.rect.width), round(p.rect.height), "text", len(p.get_text().strip()), "imgs", len(p.get_images()))
elif mode == "half":
    s = float(sys.argv[4])
    for n in [int(x) for x in sys.argv[5].split(",")]:
        p = d[n - 1]; W, H = p.rect.width, p.rect.height
        for tag, r in (("R", pymupdf.Rect(W / 2, 0, W, H)), ("L", pymupdf.Rect(0, 0, W / 2, H))):
            p.get_pixmap(matrix=pymupdf.Matrix(s, s), clip=r).save(os.path.join(out, f"p{n:02d}{tag}.png"))
elif mode == "crop":
    n = int(sys.argv[4]); f = [float(x) for x in sys.argv[5:9]]; s = float(sys.argv[9]); name = sys.argv[10]
    p = d[n - 1]; W, H = p.rect.width, p.rect.height
    p.get_pixmap(matrix=pymupdf.Matrix(s, s), clip=pymupdf.Rect(f[0] * W, f[1] * H, f[2] * W, f[3] * H)).save(os.path.join(out, name + ".png"))
