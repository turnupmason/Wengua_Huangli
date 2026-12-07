"""B090《罗经解定》逐页渲染（复刻用）。

用法：python -P render.py <罗经解定.pdf> <输出目录> [倍数=2.6]
- 核对 sha256、页数，打印 PDF 元数据；
- 每页渲染为灰度 PNG：pNNN.png；另出上下半页放大图 pNNNa.png / pNNNb.png（倍数 ×1.5），供字小处细读。
输出目录放草稿区，不进 Git。
"""
import hashlib, sys, pathlib
import pymupdf as fitz

SHA = "f66e81ed206a221052e684597e71260f8b102196a6b02b392ba50bf985b72f80"

def main():
    src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.6
    h = hashlib.sha256(src.read_bytes()).hexdigest()
    assert h == SHA, f"sha256 不符：{h}"
    out.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(src)
    assert doc.page_count == 240, doc.page_count
    print("metadata:", doc.metadata)
    for i, page in enumerate(doc, 1):
        r = page.rect
        page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY).save(out / f"p{i:03d}.png")
        z2 = fitz.Matrix(zoom * 1.5, zoom * 1.5)
        for tag, clip in (("a", fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.55)),
                          ("b", fitz.Rect(r.x0, r.y0 + r.height * 0.45, r.x1, r.y1))):
            page.get_pixmap(matrix=z2, clip=clip, colorspace=fitz.csGRAY).save(out / f"p{i:03d}{tag}.png")
    print("rendered", doc.page_count, "pages to", out)

if __name__ == "__main__":
    main()
