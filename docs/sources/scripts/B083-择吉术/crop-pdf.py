r"""B083 高倍裁图：直接从 PDF 取某页一块、按原生分辨率放大渲染（嵌入扫描图 1474×2138，6–7 倍可逐笔看小字、圆图格）。
用法：python3 -X utf8 -P -E crop-pdf.py <择吉术.pdf> <PDF 页> <输出 PNG> <x0> <y0> <x1> <y1> [倍率，默认 6]
坐标为 0–1 比例。2026-12-14 S6 疑误核定（C、D 组圆图与小字）用。图放草稿区，不进 Git。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import sys, pymupdf
d = pymupdf.open(sys.argv[1]); p = d[int(sys.argv[2]) - 1]; r = p.rect
x0, y0, x1, y1 = map(float, sys.argv[4:8]); z = float(sys.argv[8]) if len(sys.argv) > 8 else 6
p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)).save(sys.argv[3])
