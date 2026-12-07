"""第八批（起名，B092–B096）扫描本逐页渲染（复刻用）。

用法：python -X utf8 -E -P render.py <书所在目录> <输出目录> [台账 ...]
- 核对 sha256 与页数；每页渲染灰度 PNG：<台账>/pNNN.png（2.2 倍），另出上下半页放大图 pNNNa.png / pNNNb.png（3.3 倍），供小字、字库表细读。
- 输出放草稿区，不进 Git（含原书整页图像）。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

BOOKS = {
    'B092': ('五行起名详解_13087363.pdf', 228, 'a918e177cb11cb9ebc3a9e891fb691c08c053de4f2b7f83cf6f162e245dc5d2c'),
    'B093': ('姓名判断术批判_11490900.pdf', 272, '517d6a859cf20e9f8e98d59790a9d276686424458a9a1b4d7f80cc99ab59fa99'),
    'B094': ('宝宝起名实用宝典_12191785.pdf', 223, 'aa7b42be4361ccd505303e0c146419c7490a75bdfbf86c3190f827f6d6606204'),
    'B095': ('易经与起名_12559544.pdf', 332, '68537c8354f02aea1c76286b98aa3ab314b088959198de61b221a38d320f9108'),
    'B096': ('起名指南_10162865.pdf', 159, '01717478f99da62983997822e28871a2f4f96f958042e7cdb0aad1a2560541c1'),
}


def main():
    src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    for key in sys.argv[3:] or BOOKS:
        name, pages, sha = BOOKS[key]
        p = src / name
        assert hashlib.sha256(p.read_bytes()).hexdigest() == sha, f'{key} sha256 不符'
        doc = fitz.open(p)
        assert doc.page_count == pages, (key, doc.page_count)
        d = out / key
        d.mkdir(parents=True, exist_ok=True)
        for i, pg in enumerate(doc, 1):
            r = pg.rect
            pg.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), colorspace=fitz.csGRAY).save(d / f'p{i:03d}.png')
            for tag, clip in (('a', fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.55)),
                              ('b', fitz.Rect(r.x0, r.y0 + r.height * 0.45, r.x1, r.y1))):
                pg.get_pixmap(matrix=fitz.Matrix(3.3, 3.3), clip=clip, colorspace=fitz.csGRAY).save(d / f'p{i:03d}{tag}.png')
        print(key, name, pages, 'pages ->', d)


if __name__ == '__main__':
    main()
