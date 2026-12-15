# B033 立成格裁图（S6 复读用）：自动找表格竖线／横线，裁出指定格（连同左右上下各一格）放大存 PNG。
# 用法：python -X utf8 -P -E cellcrop.py <册> <页> <竖栏序 1起,右→左> <输出.png> [页内竖栏数=9] [两侧邻栏数=0] [放大=4.5]
#       按外框等分竖栏，裁出整条竖栏（自上而下：行名、各格）；印本每一竖栏＝JSON 一行。
#       python -X utf8 -P -E cellcrop.py <册> <页> grid   打印外框位置（核对用）
# AI 录入整理；创始人 2026-12-06 授权默认审定。图放草稿区，不进 Git。
import os, sys, pymupdf as fitz, numpy as np
from PIL import Image

PDF = os.environ.get('B033_PDF', '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/七政推步%d.pdf')  # 环境变量可改书文件位置


def page_img(v, p, z=2.0):
    pg = fitz.open(PDF % v)[p - 1]
    pm = pg.get_pixmap(matrix=fitz.Matrix(z, z), colorspace=fitz.csGRAY)
    return np.frombuffer(pm.samples, np.uint8).reshape(pm.height, pm.width), pg


def rules(A, axis, frac):
    """axis=0 竖线（按列统计），1 横线。返回线中心位置（像素）。"""
    B = A < 128
    prof = B.mean(axis=axis)
    idx = np.where(prof > frac)[0]
    out = []
    for i in idx:
        if out and i - out[-1][-1] <= 3:
            out[-1].append(i)
        else:
            out.append([i])
    return [int(np.mean(g)) for g in out]


def grid(v, p, z=2.0):
    A, pg = page_img(v, p, z)
    h, w = A.shape
    xs = rules(A[int(h * .15):int(h * .85)], 0, .55)
    ys = rules(A[:, int(w * .2):int(w * .8)], 1, .55)
    return A, pg, xs, ys


def frame(v, p):
    """外框：竖向墨线占比 > .3 的最左、最右线；横向同理取最上、最下。"""
    A, pg = page_img(v, p)
    h, w = A.shape
    xs = rules(A[int(h * .2):int(h * .8)], 0, .3)
    ys = rules(A[:, int(w * .25):int(w * .75)], 1, .3)
    return A, pg, min(xs), max(xs), min(ys), max(ys)


if __name__ == '__main__':
    v, p = int(sys.argv[1]), int(sys.argv[2])
    if sys.argv[3] == 'grid':
        print(frame(v, p)[2:]); sys.exit()
    col, out = int(sys.argv[3]), sys.argv[4]
    ncol = int(sys.argv[5]) if len(sys.argv) > 5 else 9   # 页内竖栏数（不含右侧表头栏时照实数）
    nb = int(sys.argv[6]) if len(sys.argv) > 6 else 0
    z = float(sys.argv[7]) if len(sys.argv) > 7 else 4.5
    A, pg, x0, x1, y0, y1 = frame(v, p)
    cw = (x1 - x0) / ncol; s = 2.0
    xa = x1 - (col + nb) * cw; xb = x1 - (col - 1 - nb) * cw
    clip = fitz.Rect(max(0, xa / s - 3), y0 / s - 3, xb / s + 3, y1 / s + 3)
    pm = pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip, colorspace=fitz.csGRAY)
    pm.save(out); print(out, pm.width, pm.height)
