# B064 看图用：把宝卷 pdf 渲染成整页与放大裁图，核文字层；另裁 B013《鳌头通书》地母经页（书页 135–145 下栏）作互校。
# AI 录入整理；创始人 2026-12-06 授权默认审定。图只放草稿目录，不进 Git。
# 用法：
#   python -X utf8 -P -E b064_render.py pages <输出目录>                 宝卷 3 页 150dpi 整页＋每页 3 段 2.6 倍裁图＋批注框 3 倍
#   python -X utf8 -P -E b064_render.py word <输出目录> <页> <词>         在宝卷某页找词，8 倍放大（如：word out 3 丑未 → 看「辰戍」）
#   python -X utf8 -P -E b064_render.py b013 <输出目录> <书页> [x0 y0 x1 y1 倍数]   B013 书页 N 在 PDF 0 起第 N//2 页；不给框则出整张 0.9 倍
import os, sys
import pymupdf as fitz
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import b064_common as c

B013 = os.environ.get("B013_PDF", "/Users/masonliu/Desktop/Mac数据/Downloads里的书/《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf")  # Windows 原在 C:\Users\wtmas\Downloads
mode, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
if mode == "pages":
    d = fitz.open(c.PDF)
    for i, pg in enumerate(d):
        pg.get_pixmap(dpi=150).save(os.path.join(out, f"p{i + 1}.png"))
        for k, (y0, y1) in enumerate([(60, 280), (270, 480), (470, 680)]):
            pg.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), clip=fitz.Rect(75, y0, 460, y1)).save(os.path.join(out, f"c{i + 1}{'abc'[k]}.png"))
    d[0].get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(470, 55, 590, 185)).save(os.path.join(out, "c1note.png"))
elif mode == "word":
    pg = fitz.open(c.PDF)[int(sys.argv[3]) - 1]
    r = pg.search_for(sys.argv[4])  # 文字层有兼容表意字，搜不到时换相邻的普通字
    print(r)
    if r: pg.get_pixmap(matrix=fitz.Matrix(10, 10), clip=fitz.Rect(r[0].x0 - 24, r[0].y0 - 2, r[0].x1 + 2, r[0].y1 + 2)).save(os.path.join(out, "word.png"))
elif mode == "b013":
    if not os.path.exists(B013):  # 创始人 2026-12-14：B013 武陵本 PDF 找不到，不再补；此模式只留作复刻依据
        sys.exit(f"B013 PDF 不在 {B013}（创始人 2026-12-14 决定不再补），b013 模式跳过")
    n = int(sys.argv[3]); pg = fitz.open(B013)[n // 2]
    if len(sys.argv) > 4:
        x0, y0, x1, y1, z = map(float, sys.argv[4:9])
        pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(x0, y0, x1, y1)).save(os.path.join(out, f"b013_{n}_crop.png"))
    else:
        pg.get_pixmap(matrix=fitz.Matrix(0.9, 0.9)).save(os.path.join(out, f"b013_{n}.png"))
# 本次用过的参数：pages；word 3 丑未；b013 137 220 300 400 520 3.2（丙寅）；b013 139 30 270 230 520 3.2（己巳）
