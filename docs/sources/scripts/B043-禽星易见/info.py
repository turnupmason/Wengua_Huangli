# S1 登记：两份书文件的字节数、sha256、PDF 页数与文字层、docx 段数。python3 -X utf8 -P -E info.py
import hashlib, pymupdf
import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -P 不加脚本目录
from _paths import DOCX, PDF, segs
for f in (DOCX, PDF):
    b = open(f, 'rb').read(); print(f, len(b), hashlib.sha256(b).hexdigest())
d = pymupdf.open(PDF)
print('PDF 页数', len(d), '有文字层的页', sum(1 for p in d if p.get_text().strip()), '页面尺寸', d[0].rect)
print('PDF metadata', d.metadata)
s = segs(); print('docx 段数', len(s), '字数', sum(len(t) for t in s), '空段', [i for i, t in enumerate(s) if not t])
