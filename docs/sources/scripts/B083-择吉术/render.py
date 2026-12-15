r"""B083《择吉术》渲染：全书逐页 PNG（默认 2.0 倍），供看图录入、核页码。
用法：python -X utf8 -P -E render.py <择吉术.pdf> <输出目录> [倍率] [起页 止页]
书文件：Desktop\Huangli\Recorded\择吉术.pdf（sha256 a1fc4134…bbb2），不进 Git；图放草稿区，不进 Git。"""
import sys, os, hashlib, pymupdf
src, out = sys.argv[1], sys.argv[2]
z = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
d = pymupdf.open(src)
a, b = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1, d.page_count)
os.makedirs(out, exist_ok=True)
print('pages', d.page_count, 'bytes', os.path.getsize(src), 'sha256', hashlib.sha256(open(src, 'rb').read()).hexdigest())
for i in range(a - 1, b):
    d[i].get_pixmap(matrix=pymupdf.Matrix(z, z)).save(f'{out}/p{i+1:03d}.png')
