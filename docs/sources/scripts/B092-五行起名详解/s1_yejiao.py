"""B092 S1：重算 sha256／字节数／页数，并把每页页脚（书页码在页脚左下或右下）裁成条拼成对照图，供逐页看图核对。

用法：python -X utf8 -P -E s1_yejiao.py <PDF 路径> <输出目录>
输出：yejiao_NNN-MMM.png（每张 24 页，每条左侧标 PDF 页号），放草稿区，不进 Git。
看图结果写在 docs/sources/books/B092.md 第一节「页码逐页核对」。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

SHA = 'a918e177cb11cb9ebc3a9e891fb691c08c053de4f2b7f83cf6f162e245dc5d2c'
PAGES, SIZE = 228, 61193817
PER = 24


def main():
    src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    b = src.read_bytes()
    sha = hashlib.sha256(b).hexdigest()
    doc = fitz.open(src)
    print('字节', len(b), 'sha256', sha, '页数', doc.page_count, '书签', len(doc.get_toc()))
    assert (len(b), sha, doc.page_count) == (SIZE, SHA, PAGES)
    out.mkdir(parents=True, exist_ok=True)
    W, H, Z = 453, 50, 1.2  # 页脚条：页面底部 50pt
    for s in range(0, PAGES, PER):
        idx = list(range(s, min(s + PER, PAGES)))
        sheet = fitz.open()
        pg = sheet.new_page(width=W + 40, height=H * len(idx))
        for k, i in enumerate(idx):
            r = doc[i].rect
            clip = fitz.Rect(0, r.y1 - H, r.x1, r.y1)
            y = k * H
            pg.show_pdf_page(fitz.Rect(40, y, 40 + W, y + H), doc, i, clip=clip)
            pg.insert_text((2, y + 30), f'p{i + 1:03d}', fontsize=11)
            pg.draw_line((0, y), (W + 40, y))
        name = out / f'yejiao_{idx[0] + 1:03d}-{idx[-1] + 1:03d}.png'
        pg.get_pixmap(matrix=fitz.Matrix(Z, Z), colorspace=fitz.csGRAY).save(name)
        print(name.name)


if __name__ == '__main__':
    main()
