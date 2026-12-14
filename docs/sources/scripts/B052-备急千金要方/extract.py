# B052《备急千金要方》docx → 逐段文本（行号 1 起，与 books/B052.md「行 N」同口径）。
# 用法：python -X utf8 -P -E extract.py <备急千金要方.docx> <输出 paras.tsv>
# 输出每行：行号\t段落样式\t文本。只解 zip 读 document.xml，不依赖 python-docx。
import zipfile, re, sys, hashlib
src, dst = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
print('bytes', len(raw), 'sha256', hashlib.sha256(raw).hexdigest())
x = zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
body = x.split('<w:body>', 1)[1]
paras = re.findall(r'<w:p[ >].*?</w:p>|<w:p/>', body, flags=re.S)
with open(dst, 'w', encoding='utf8') as f:
    for i, p in enumerate(paras, 1):
        st = re.search(r'<w:pStyle w:val="([^"]+)"', p)
        t = ''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>', p))
        t = t.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&').replace('&quot;', '"').replace('&apos;', "'")
        f.write(f'{i}\t{st.group(1) if st else ""}\t{t}\n')
print('paras', len(paras), 'tables', body.count('<w:tbl>'))
