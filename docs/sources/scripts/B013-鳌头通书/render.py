"""B013 看图：按书页渲染半页或半页里的一块。
书页 N 在 0 起 PDF 页 N//2；奇数书页在左半、偶数在右半（S1 已逐页对页脚核过）。
用法：python -X utf8 -P -E render.py <书页> [倍=2.6] [y0 y1 x0 x1（半页内 0–1 比例，默认整半页）] [--out 目录] [--pdf 文件]
例：render.py 431 4 0 0.5 0 1   → 书页 431 上半截放大 4 倍
刻本（上海广益书局石印第 1 册，卷首与卷一）：render.py k<PDF页0起> [倍] ...  每个 PDF 页即一面。"""
import sys, os, pymupdf
args = sys.argv[1:]
out = os.environ.get('B013_IMG', r'C:\Users\wtmas\AppData\Local\Temp\claude\8eab4ba5548131c9\7bc532db-a459-4ddf-9ab6-dbc9a8515c96\scratchpad\B013\img')
dl = os.path.join(os.path.expanduser('~'), 'Downloads')
pdf = os.path.join(dl, '《鳌头通书大全》繁体竖版 熊宗立著 钟义明校 武陵出版社.pdf')
kpdf = os.path.join(dl, 'ZJLib-62b555353157d263ee6a4489-1_新鐫曆法總覽合節鰲頭通書大全十卷_第1冊.pdf')
if '--out' in args: i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
if '--pdf' in args: i = args.index('--pdf'); pdf = args[i + 1]; del args[i:i + 2]
pg_s = args[0]; z = float(args[1]) if len(args) > 1 else 2.6
y0, y1, x0, x1 = (map(float, args[2:6]) if len(args) >= 6 else (0, 1, 0, 1))
if pg_s.startswith('k'):
    d = pymupdf.open(kpdf); page = d[int(pg_s[1:])]; r = page.rect
    half = r
else:
    n = int(pg_s); d = pymupdf.open(pdf); page = d[n // 2]; r = page.rect
    half = pymupdf.Rect(r.x0, r.y0, r.x0 + r.width / 2, r.y1) if n % 2 else pymupdf.Rect(r.x0 + r.width / 2, r.y0, r.x1, r.y1)
clip = pymupdf.Rect(half.x0 + half.width * x0, half.y0 + half.height * y0, half.x0 + half.width * x1, half.y0 + half.height * y1)
os.makedirs(out, exist_ok=True)
fn = os.path.join(out, f'{pg_s}_{z:g}_{y0:g}-{y1:g}_{x0:g}-{x1:g}.png')
page.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip, colorspace=pymupdf.csGRAY).save(fn)
print(fn)
