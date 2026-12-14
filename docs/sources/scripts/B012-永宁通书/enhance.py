"""原图极限放大增强（补扫前试读用）。
用法：python3 -X utf8 -P -E enhance.py <图> <输出.png> <x0> <y0> <x1> <y1> <倍数> <方式>
  坐标用 0–1 比例（同 zoom.py）；倍数如 8。
  方式用「+」串起来，按先后施加：
    lanczos / nearest    放大插值（必须有一个；缺省 lanczos）
    stretch              灰度后对比度拉伸（autocontrast，截 2%）
    sharp                锐化（UnsharpMask 半径 2、强度 200）
    bin<阈值>            二值化，如 bin120
    inv                  灰度反相
    rot<度>              逆时针旋转（圆图上倒排、侧排的字用），如 rot180
  方式写 sheet 时：一次出一张对照图，自上而下为
    lanczos、nearest、stretch+lanczos、stretch+lanczos+sharp、
    stretch+nearest+bin100/130/160、stretch+lanczos+inv。
圆图展开：python3 -X utf8 -P -E enhance.py polar <图> <输出.png> <cx> <cy> <r0> <r1> <倍数> <方式> [起角 止角]
  cx、cy 为圆心（0–1 比例），r0、r1 为环带内外半径（像素，原图尺度）；
  展开成横条：横向＝角度（0 在圆心正下方，逆时针增大，默认 0–360），纵向＝半径（上内下外），
  这样「字头朝圆心」的圆图字一律变正。方式同上（插值按 lanczos→三次、nearest→最近邻，取样时已放大）。
原图就是 docx 抽出的 JPEG（extract_docx.py），不能取到更高分辨率；本脚本只做放大与增强。"""
import sys
from PIL import Image, ImageOps, ImageFilter


def apply(c, k, mode):
    steps = mode.split('+')
    resample = Image.NEAREST if 'nearest' in steps else Image.LANCZOS
    g = c.convert('L')
    if 'stretch' in steps:
        g = ImageOps.autocontrast(g, cutoff=2)
    g = g.resize((max(1, int(g.width * k)), max(1, int(g.height * k))), resample)
    for s in steps:
        if s == 'sharp':
            g = g.filter(ImageFilter.UnsharpMask(radius=2, percent=200, threshold=0))
        elif s.startswith('bin'):
            t = int(s[3:])
            g = g.point(lambda v: 255 if v > t else 0)
        elif s == 'inv':
            g = ImageOps.invert(g)
        elif s.startswith('rot'):
            g = g.rotate(float(s[3:]), resample=Image.BICUBIC, expand=True, fillcolor=255)
    return g


SHEET = ['lanczos', 'nearest', 'stretch+lanczos', 'stretch+lanczos+sharp',
         'stretch+nearest+bin100', 'stretch+nearest+bin130', 'stretch+nearest+bin160',
         'stretch+lanczos+inv']


def polar(f, out, cx, cy, r0, r1, k, mode, a0=0.0, a1=360.0):
    import numpy as np
    from scipy.ndimage import map_coordinates
    g = np.asarray(Image.open(f).convert('L'), dtype=float)
    H, W = g.shape
    cx, cy = cx * W, cy * H
    rm = (r0 + r1) / 2
    nw = int(np.radians(a1 - a0) * rm * k)
    nh = int((r1 - r0) * k)
    a = np.radians(np.linspace(a0, a1, nw))[None, :]
    r = np.linspace(r0, r1, nh)[:, None]
    xs = cx + r * np.sin(a)
    ys = cy + r * np.cos(a)
    order = 0 if 'nearest' in mode.split('+') else 3
    v = map_coordinates(g, [ys, xs], order=order, cval=255)
    im = Image.fromarray(np.clip(v, 0, 255).astype('uint8'))
    rest = '+'.join(s for s in mode.split('+') if s not in ('lanczos', 'nearest')) or 'lanczos'
    apply(im, 1, rest).save(out)


def main():
    if sys.argv[1] == 'polar':
        a = sys.argv[2:]
        extra = list(map(float, a[8:10])) if len(a) > 8 else []
        polar(a[0], a[1], *map(float, a[2:6]), float(a[6]), a[7], *extra)
        return
    f, out = sys.argv[1], sys.argv[2]
    x0, y0, x1, y1 = map(float, sys.argv[3:7])
    k = float(sys.argv[7])
    mode = sys.argv[8] if len(sys.argv) > 8 else 'lanczos'
    im = Image.open(f).convert('RGB')
    W, H = im.size
    c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    if mode != 'sheet':
        apply(c, k, mode).save(out)
        return
    tiles = [apply(c, k, m) for m in SHEET]
    w, h = tiles[0].width, tiles[0].height
    pad = 6
    if w > h * 1.3:  # 横长小块上下排，否则左右排
        sheet = Image.new('L', (w, (h + pad) * len(tiles)), 128)
        for i, t in enumerate(tiles):
            sheet.paste(t, (0, i * (h + pad)))
    else:
        sheet = Image.new('L', ((w + pad) * len(tiles), h), 128)
        for i, t in enumerate(tiles):
            sheet.paste(t, (i * (w + pad), 0))
    sheet.save(out)


if __name__ == '__main__':
    assert apply(Image.new('L', (2, 2), 50), 3, 'stretch+nearest+bin100+inv').size == (6, 6)
    main()
