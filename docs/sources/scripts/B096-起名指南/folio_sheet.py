"""B096 S1 登记复核：重算字节数、sha256、页数，并把每页页脚条拼成对照图，逐页看页脚印码。

用法：python -X utf8 -P -E folio_sheet.py <PDF> <输出目录>
- 打印字节数、sha256、页数、各页有无文字层（>=50 字）；
- 每页裁下沿 20%（页码在左下或右下，高低不一），左侧标 PDF 页号，24 条一张拼成 folio_NN.png；
- 图放草稿区，不进 Git（含原书图像）。看图结果写在 books/B096.md 第一节（页脚印码逐页对照）。
"""
import hashlib, pathlib, sys
import pymupdf as fitz
from PIL import Image, ImageDraw, ImageFont

pdf, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
raw = pdf.read_bytes()
doc = fitz.open(pdf)
print('bytes', len(raw))
print('sha256', hashlib.sha256(raw).hexdigest())
print('pages', doc.page_count)
print('text-layer pages', [i + 1 for i, p in enumerate(doc) if len(p.get_text().strip()) >= 50])

for f in ('msyh.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc'):  # Windows／Mac
    try:
        font = ImageFont.truetype(f, 28)
        break
    except OSError:
        font = ImageFont.load_default()
strips = []
for i, pg in enumerate(doc, 1):
    r = pg.rect
    clip = fitz.Rect(r.x0, r.y0 + r.height * 0.80, r.x1, r.y1)
    pix = pg.get_pixmap(matrix=fitz.Matrix(1.4, 1.4), clip=clip, colorspace=fitz.csGRAY)
    im = Image.frombytes('L', (pix.width, pix.height), pix.samples)
    lab = Image.new('L', (im.width + 90, im.height), 255)
    lab.paste(im, (90, 0))
    d = ImageDraw.Draw(lab)
    d.text((4, im.height // 2 - 16), f'p{i:03d}', fill=0, font=font)
    d.line([(0, im.height - 1), (lab.width, im.height - 1)], fill=0, width=2)
    strips.append(lab)

# 2026-12-14 逐张看 folio_01–07 读到的页脚印码（每行＝一张图的 24 页；「-」无印码，序／目＝序言、目录页码）
OBSERVED = ' '.join([
    '- - 序1 序2 序3 目1 目2 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17',
    '18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41',
    '42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65',
    '66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 83 84 85 86 87 88 89 90',
    '91 92 93 94 95 96 97 98 99 100 101 102 103 104 105 106 107 108 109 110 111 112 113 114',
    '115 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 135 136 137 138',
    '139 140 141 142 143 144 145 146 147 148 149 150 151 - -',
]).split()
assert len(OBSERVED) == doc.page_count == 159
nums = [int(x) for x in OBSERVED if x.isdigit()]
assert nums == sorted(nums) and len(set(nums)) == len(nums), '页码不递增或重复'
assert set(range(1, 152)) - set(nums) == {82}, '缺页不止书页 82'
for i, x in enumerate(OBSERVED, 1):  # 换算式与页脚逐页一致
    if x.isdigit():
        assert int(x) == (i - 7 if i <= 88 else i - 6), (i, x)
print('folio OK: p008–p088＝书页 1–81，p089–p157＝书页 83–151，只缺书页 82；末页 151 与 p158 信息页「页数=151」一致')

per = 24
for s in range(0, len(strips), per):
    grp = strips[s:s + per]
    w, h = grp[0].width, max(g.height for g in grp)
    sheet = Image.new('L', (w * 2, h * ((len(grp) + 1) // 2)), 255)
    for k, g in enumerate(grp):
        sheet.paste(g, ((k // ((len(grp) + 1) // 2)) * w, (k % ((len(grp) + 1) // 2)) * h))
    sheet.save(out / f'folio_{s // per + 1:02d}.png')
print('sheets', (len(strips) + per - 1) // per, '->', out)
