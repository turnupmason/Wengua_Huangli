"""核 NLC 本第2冊（国图中华古籍资源库下载，NLC892-411999010186-120519）与交付本 臞仙肘後神樞2.pdf 是否同一扫描。
python -X utf8 -P -E nlc_compare.py <NLC.pdf> <臞仙肘後神樞2.pdf>
逐页比：NLC 第 n+1 页的主图 与 交付本第 n 页的图，像素尺寸、原始流 sha256、解码后像素 sha256。"""
import sys, hashlib, fitz
a, b = fitz.open(sys.argv[1]), fitz.open(sys.argv[2])
print('NLC 页数', a.page_count, '交付本页数', b.page_count)
same_raw = same_px = 0
for n in range(1, b.page_count + 1):
    xa = max(a[n].get_images(full=True), key=lambda x: x[2] * x[3]); xb = max(b[n - 1].get_images(full=True), key=lambda x: x[2] * x[3])
    ra, rb = a.xref_stream_raw(xa[0]), b.xref_stream_raw(xb[0])
    pa, pb = fitz.Pixmap(a, xa[0]), fitz.Pixmap(b, xb[0])
    r = hashlib.sha256(ra).digest() == hashlib.sha256(rb).digest(); p = hashlib.sha256(pa.samples).digest() == hashlib.sha256(pb.samples).digest()
    same_raw += r; same_px += p
    if not p: print('不同', n, (xa[2], xa[3]), (xb[2], xb[3]))
print(f'主图原始流相同 {same_raw}/{b.page_count}，像素相同 {same_px}/{b.page_count}')
extra = [i + 1 for i in (0, a.page_count - 1)]
for i in extra: print('NLC 多出页', i, [(x[2], x[3]) for x in a[i - 1].get_images(full=True)])
