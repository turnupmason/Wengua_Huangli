"""B082 版心与框下页码拼图（S1 页码对应逐框核对用）。
用法：python -X utf8 -P -E B082-banxin.py <pdf> <outdir>
每 PDF 页取上框、下框的版心（书名、卷次、叶号）各一条，加框下影印页码（810-xxx），
每 9 页拼成一张 banxin-NN.png：每页一列组＝[上框版心｜下框版心｜页码]，列顶标 PDF 页号。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, io
import fitz
from PIL import Image, ImageDraw

doc = fitz.open(sys.argv[1]); out = sys.argv[2]


def page(i):
    x = doc[i].get_images()[0][0]
    return Image.open(io.BytesIO(doc.extract_image(x)['image'])).convert('L')


cols = []
for i in range(doc.page_count):
    im = page(i); W, H = im.size
    # 版心在每框横向正中（约 0.49–0.555）；只取下半段（书名、卷次、叶号）：上框约 0.17–0.45，下框约 0.66–0.93；页码在下框之下约 0.94–0.985
    a = im.crop((int(.485 * W), int(.17 * H), int(.56 * W), int(.45 * H)))
    b = im.crop((int(.485 * W), int(.66 * H), int(.56 * W), int(.93 * H)))
    f = im.crop((int(.45 * W), int(.94 * H), int(.60 * W), int(.985 * H))).rotate(90, expand=True)
    s = 0.40
    parts = [p.resize((int(p.width * s), int(p.height * s))) for p in (a, b, f)]
    h = max(p.height for p in parts) + 40
    w = sum(p.width for p in parts) + 20
    c = Image.new('L', (w, h), 255)
    ImageDraw.Draw(c).text((4, 4), f'p{i+1:03d}', fill=0)
    x = 0
    for p in parts:
        c.paste(p, (x, 40)); x += p.width + 10
    cols.append(c)

for k in range(0, len(cols), 9):
    g = cols[k:k + 9]
    sheet = Image.new('L', (sum(c.width for c in g) + 30 * len(g), max(c.height for c in g)), 128)
    x = 0
    for c in g:
        sheet.paste(c, (x, 0)); x += c.width + 30
    sheet.save(f'{out}/banxin-{k // 9 + 1:02d}.png')
print('ok', len(cols))
