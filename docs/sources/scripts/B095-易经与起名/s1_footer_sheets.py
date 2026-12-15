"""B095 S1 登记复核：重算 sha256、字节数、页数、PDF 元数据，并把每页页脚（与页眉）裁出拼成接触图，供逐页核「页脚书页↔PDF 页」。

用法：python -X utf8 -P -E s1_footer_sheets.py <PDF 路径> <输出目录>
- 打印 sha256／字节数／页数／元数据，断言与台账 68537c83…9108、332 页一致。
- 输出 <输出目录>/foot_NNN.png：每张 40 页（4 列 10 行），每格取页面横向 35%–65%、纵向 89%–100%（页脚书页所在），左侧标 PDF 页号。
  图含原书图像，放草稿区，不进 Git。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

SHA = '68537c8354f02aea1c76286b98aa3ab314b088959198de61b221a38d320f9108'
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
data = src.read_bytes()
sha = hashlib.sha256(data).hexdigest()
doc = fitz.open(src)
print('文件', src.name, '字节', len(data), 'sha256', sha, '页数', doc.page_count)
print('元数据', {k: v for k, v in doc.metadata.items() if v})
print('文字层字符数', sum(len(p.get_text()) for p in doc))
assert sha == SHA and doc.page_count == 332

COLS, ROWS = 4, 10  # 每张 40 页；每格＝页面横向 35%–65%、纵向 89%–100%（页码居中在此）
PER = COLS * ROWS
r0 = doc[0].rect
cw, ch = r0.width * 0.30, r0.height * 0.11
S = 2.0  # 格放大倍数（在新页上按 2 倍面积摆放）
for start in range(0, doc.page_count, PER):
    pages = list(range(start, min(start + PER, doc.page_count)))
    sheet = fitz.open()
    W, H = COLS * (cw * S + 50), ROWS * (ch * S + 6)
    po = sheet.new_page(width=W, height=H)
    for k, i in enumerate(pages):
        rr = doc[i].rect
        x, y = (k % COLS) * (cw * S + 50), (k // COLS) * (ch * S + 6)
        po.show_pdf_page(fitz.Rect(x + 50, y, x + 50 + cw * S, y + ch * S), doc, i,
                         clip=fitz.Rect(rr.x0 + rr.width * 0.35, rr.y0 + rr.height * 0.89, rr.x0 + rr.width * 0.65, rr.y1))
        po.insert_text((x + 2, y + ch * S / 2), f'p{i + 1:03d}', fontsize=13, color=(1, 0, 0))
        po.draw_rect(fitz.Rect(x + 50, y, x + 50 + cw * S, y + ch * S), color=(0.6, 0.6, 0.6))
    po.get_pixmap(matrix=fitz.Matrix(1.5, 1.5)).save(out / f'foot_{pages[0] + 1:03d}.png')
print('接触图', len(range(0, doc.page_count, PER)), '张 ->', out)
