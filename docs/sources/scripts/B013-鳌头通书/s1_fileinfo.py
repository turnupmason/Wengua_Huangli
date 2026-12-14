"""B013 S1：两份文件的字节数、sha256、页数、文字层。用法：python -X utf8 -P -E s1_fileinfo.py <pdf>..."""
import hashlib, sys, os, pymupdf
for p in sys.argv[1:]:
    h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    d = pymupdf.open(p)
    txt = sum(1 for pg in d if pg.get_text().strip())
    w, hgt = d[0].rect.width, d[0].rect.height
    print(f'{os.path.basename(p)}\n  bytes={os.path.getsize(p)} sha256={h}\n  pages={d.page_count} text_pages={txt} page0={w:.0f}x{hgt:.0f}pt')
