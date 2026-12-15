# B080《八字合婚》扫描页渲染（看图核对用）。
# 用法：python -X utf8 -P -E render.py <pdf> <outdir> <页,页-页,...> [zoom=2.5] [x0,y0,x1,y1 页内比例裁剪]
# 例：render.py 八字合婚.pdf scratch/B080 223 3 0,0.5,1,1   → p223 下半页 3 倍
import sys, os, pymupdf

pdf, out, pages = sys.argv[1], sys.argv[2], sys.argv[3]
zoom = float(sys.argv[4]) if len(sys.argv) > 4 else 2.5
crop = [float(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
nums = []
for part in pages.split(','):
    a, _, b = part.partition('-')
    nums += range(int(a), int(b or a) + 1)
for n in nums:
    pg = doc[n - 1]
    clip = None
    if crop:
        r = pg.rect
        clip = pymupdf.Rect(r.x0 + crop[0] * r.width, r.y0 + crop[1] * r.height, r.x0 + crop[2] * r.width, r.y0 + crop[3] * r.height)
    tag = '' if not crop else '_' + '-'.join(f'{c:g}' for c in crop)
    fn = os.path.join(out, f'p{n:03d}{tag}_z{zoom:g}.png')
    pg.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=clip).save(fn)
    print(fn)
