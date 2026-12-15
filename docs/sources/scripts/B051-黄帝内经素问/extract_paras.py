# B051《素问》docx → 逐段 TSV（段号 1 起，与旧稿「行 N」同号）。
# 用法：python -X utf8 -P -E extract_paras.py <黄帝内经·素问.docx> <输出 paras.tsv>
# 同时打印 sha256、字节数、段数，供盘点 S1 核对。
import hashlib, re, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
x = zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
paras = re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S)
with open(dst, 'w', encoding='utf8', newline='\n') as f:
    for i, p in enumerate(paras, 1):
        t = ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p))
        f.write(f'{i}\t{t}\n')
print('bytes', len(raw), 'sha256', hashlib.sha256(raw).hexdigest(), 'paras', len(paras))
