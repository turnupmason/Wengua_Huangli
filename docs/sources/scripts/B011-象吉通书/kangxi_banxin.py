# 康熙本（SSID-13600106）版心条：每页裁左右两边窄条（版心半边在页边），拼成总图，读卷次与叶码用。
# 运行：python3 -X utf8 -P -E kangxi_banxin.py <pdf> <输出目录> <页列表，如 9,27,70-73> [边宽比例=0.07] [dpi=200]
# 输出 <输出目录>/banxin-<首页>-<末页>.png：每页两条（L＝左边、R＝右边），条上标 PDF 页码。只放草稿区，不进 Git。
import sys
import pymupdf as fitz
from pathlib import Path

pdf, out = fitz.open(sys.argv[1]), Path(sys.argv[2])
pages = []
for part in sys.argv[3].split(','):
    a, _, b = part.partition('-')
    pages += list(range(int(a), int(b or a) + 1))
w = float(sys.argv[4]) if len(sys.argv) > 4 else 0.07
dpi = int(sys.argv[5]) if len(sys.argv) > 5 else 200
out.mkdir(parents=True, exist_ok=True)
for k in range(0, len(pages), 10):
    grp = pages[k:k + 10]
    doc = fitz.open()
    pg = doc.new_page(width=110 * len(grp), height=920)
    for i, n in enumerate(grp):
        p = pdf[n - 1]
        r = p.rect
        for j, clip in enumerate((fitz.Rect(0, 0, r.width * w, r.height), fitz.Rect(r.width * (1 - w), 0, r.width, r.height))):
            pm = p.get_pixmap(dpi=dpi, clip=clip)
            s = 880 / pm.height
            x = i * 110 + j * 52
            pg.insert_image(fitz.Rect(x, 30, x + pm.width * s, 30 + pm.height * s), pixmap=pm)
        pg.insert_text((i * 110 + 2, 12), f'PDF {n}', fontsize=10)
        pg.insert_text((i * 110 + 2, 25), 'L     R', fontsize=9)
    pg.get_pixmap(dpi=110).save(str(out / f'banxin-{grp[0]}-{grp[-1]}.png'))
print('ok', len(pages))
