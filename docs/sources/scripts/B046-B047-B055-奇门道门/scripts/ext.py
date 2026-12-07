import sys, zipfile, re
x = zipfile.ZipFile(sys.argv[1]).read('word/document.xml').decode('utf-8')
x = re.sub(r'</w:p>', '\n', x); x = re.sub(r'<w:tab/>', '\t', x); x = re.sub(r'</w:tc>', ' | ', x)
t = re.sub(r'<[^>]+>', '', x)
import html; t = html.unescape(t)
lines=[l.strip() for l in t.split('\n') if l.strip()]
open(sys.argv[2],'w',encoding='utf-8').write("\n".join(lines))
print(sum(len(l) for l in lines), len(lines))
