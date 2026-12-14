# B091 页码逐页核对用：把每张 PDF 页右半右下角、左半左下角的版心页码裁出来，拼成联排图（每张 20 页），再逐张看图核「右半＝2N−2、左半＝2N−1」。
# 用法：python -X utf8 -P -E footer_sheets.py <pdf> <输出目录>
# 输出：<输出目录>/footer_NN.png；每格上方标「pNNN 应 右x 左y」，下方左块＝右半页脚、右块＝左半页脚。图不进 Git。
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
import sys, os, hashlib
import pymupdf as fitz
from PIL import Image, ImageDraw, ImageFont

pdf, out = sys.argv[1], sys.argv[2]
EXPECT = '9e0f8adf54137091e6dc17d7fda4557443e72f3fc4d59d5afd172380611f410b'
assert hashlib.sha256(open(pdf, 'rb').read()).hexdigest() == EXPECT, 'sha256 不符'
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
assert doc.page_count == 232
Z = 1.6
W, H = 839, 594
CR = fitz.Rect(730, 360, 839, 594)   # 右半右下角（右半页码在外侧下角）
CL = fitz.Rect(0, 360, 160, 594)     # 左半左下角
FONTS = ['/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/STHeiti Medium.ttc', 'C:/Windows/Fonts/msyh.ttc']
font = ImageFont.truetype(next(f for f in FONTS if os.path.exists(f)), 22)  # Mac、Windows 都能跑


def crop(pg, r):
    pix = pg.get_pixmap(matrix=fitz.Matrix(Z, Z), colorspace=fitz.csGRAY, clip=r)
    return Image.frombytes('L', (pix.width, pix.height), pix.samples)


PER, COLS = 20, 5
for s in range(0, 232, PER):
    tiles = []
    for n in range(s + 1, min(s + PER, 232) + 1):
        pg = doc[n - 1]
        a, b = crop(pg, CR), crop(pg, CL)
        t = Image.new('L', (a.width + b.width + 12, max(a.height, b.height) + 30), 255)
        ImageDraw.Draw(t).text((4, 2), f'p{n:03d} 应 右{2 * n - 2} 左{2 * n - 1}', fill=0, font=font)
        t.paste(a, (0, 30)); t.paste(b, (a.width + 12, 30))
        tiles.append(t)
    tw, th = max(t.width for t in tiles), max(t.height for t in tiles)
    rows = (len(tiles) + COLS - 1) // COLS
    sheet = Image.new('L', (tw * COLS + 8 * COLS, th * rows + 8 * rows), 160)
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % COLS) * (tw + 8), (i // COLS) * (th + 8)))
    sheet.save(f'{out}/footer_{s // PER + 1:02d}.png')
print('ok', (231 // PER) + 1, 'sheets')
