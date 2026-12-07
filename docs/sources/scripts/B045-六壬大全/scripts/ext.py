import sys, zipfile, re
import xml.etree.ElementTree as ET
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
z=zipfile.ZipFile(sys.argv[1])
root=ET.fromstring(z.read('word/document.xml'))
body=root.find(W+'body')
out=open(sys.argv[2],'w',encoding='utf-8')
n=0; tabs=0
for i,el in enumerate(body):
    if el.tag==W+'p':
        t=''.join(x.text or '' for x in el.iter(W+'t')).strip()
        if t: out.write(f"{i}\t{t}\n"); n+=1
    elif el.tag==W+'tbl':
        tabs+=1; out.write(f"{i}\t### TABLE\n")
        for tr in el.iter(W+'tr'):
            cells=[''.join(x.text or '' for x in tc.iter(W+'t')).strip() for tc in tr.iter(W+'tc')]
            out.write(f"{i}\t| "+' | '.join(cells)+' |\n')
print('elements',len(body),'paras',n,'tables',tabs)
