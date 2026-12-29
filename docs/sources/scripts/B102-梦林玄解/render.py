"""《梦林玄解》（B102）逐页渲染：每页 300dpi 灰度，按墨迹裁出版框（四周留 10px），供逐页看图录入。

用法：python3 render.py <原书 PDF 所在目录> <输出目录> [册号…]
输出：<输出目录>/vNN/pNNN.png（NN 为文件名前两位册号，NNN 为 PDF 页序，从 1 起）。
原书文件不进 Git：创始人本机 ~/Desktop/Mac数据/NN_梦林玄解…_何栋如辑.pdf（31 个）。
"""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageOps

src, out = sys.argv[1], sys.argv[2]
want = set(sys.argv[3:])
for pdf in sorted(glob.glob(os.path.join(src, '*_梦林玄解*_何栋如辑.pdf'))):
    v = os.path.basename(pdf)[:2]
    if want and v not in want:
        continue
    d = os.path.join(out, f'v{v}')
    os.makedirs(d, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['pdftoppm', '-r', '300', '-gray', '-png', pdf, os.path.join(t, 'p')], check=True)
        for f in sorted(glob.glob(os.path.join(t, 'p-*.png'))):
            n = int(f.rsplit('-', 1)[1][:-4])
            im = Image.open(f)
            # 版框外的水印、污点不多，按较深的墨迹取外框
            b = ImageOps.invert(im).point(lambda x: 255 if x > 100 else 0).getbbox() or (0, 0) + im.size
            b = (max(b[0] - 10, 0), max(b[1] - 10, 0), min(b[2] + 10, im.width), min(b[3] + 10, im.height))
            im.crop(b).save(os.path.join(d, f'p{n:03d}.png'))
    print(v, len(glob.glob(os.path.join(d, 'p*.png'))), flush=True)
