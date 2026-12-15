"""B079 渲染：python -X utf8 -P -E render.py <册1-3> <页起> <页止> [倍数] [裁:full|r|l|top|bot]
输出到 %SCRATCH%/B079/img/v{册}p{页}{裁}.png。书文件在创始人本机 ~/Desktop/Mac数据/Huangli/Recorded/，不进 Git。"""
import sys, os, fitz
BOOK = os.path.expanduser(r'~/Desktop/Mac数据/Huangli/Recorded/臞仙肘後神樞{}.pdf')
OUT = os.environ.get('B079_IMG', os.path.join(os.environ.get('TEMP', '.'), 'B079img'))
v, a, b = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
z = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
cut = sys.argv[5] if len(sys.argv) > 5 else 'full'
os.makedirs(OUT, exist_ok=True)
d = fitz.open(BOOK.format(v))
for p in range(a, b + 1):
    pg = d[p - 1]; R = pg.rect; w, h = R.width, R.height
    clip = {'full': R, 'r': fitz.Rect(w/2, 0, w, h), 'l': fitz.Rect(0, 0, w/2, h),
            'top': fitz.Rect(0, 0, w, h/2), 'bot': fitz.Rect(0, h/2, w, h)}.get(cut)
    if clip is None:  # 自定义裁：x0,y0,x1,y1 以页宽高的比例
        x0, y0, x1, y1 = map(float, cut.split(',')); clip = fitz.Rect(x0*w, y0*h, x1*w, y1*h)
    pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip).save(os.path.join(OUT, f'v{v}p{p}{"" if cut=="full" else "_"+cut.replace(",","_")}.png'))
print('ok', OUT)
