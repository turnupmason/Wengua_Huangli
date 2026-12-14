# 用法: python -X utf8 -P -E info.py <pdf>...：S1 登记用——字节数、sha256 全值、页数、有文字层的页数、首页尺寸
import pymupdf, sys, os, hashlib
for p in sys.argv[1:]:
    h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    d = pymupdf.open(p)
    t = sum(1 for pg in d if len(pg.get_text().strip()) > 20)
    print(f'{os.path.basename(p)}\t{os.path.getsize(p)}\t{h}\t页 {d.page_count}\t有文字层页 {t}\t首页 {d[0].rect.width:.0f}×{d[0].rect.height:.0f}pt')
