"""互核用：把他书 docx 抽成纯文本（每段一行，行首段号），供 grep 对照。用法：docx2txt.py <docx> <out.txt>"""
import sys, zipfile, re, html
x = zipfile.ZipFile(sys.argv[1]).read('word/document.xml').decode('utf-8')
paras = []
for p in re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S):
    t = ''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, flags=re.S))
    if t.strip(): paras.append(html.unescape(t))
with open(sys.argv[2], 'w', encoding='utf-8') as f:
    for i, t in enumerate(paras, 1): f.write(f'{i}\t{t}\n')
print(sys.argv[2], len(paras))
