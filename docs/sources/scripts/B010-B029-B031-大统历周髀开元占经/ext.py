import sys
import zipfile,re,sys,hashlib,os
sys.stdout.reconfigure(encoding="utf-8")
src,dst=sys.argv[1],sys.argv[2]
b=open(src,'rb').read()
print(os.path.basename(src),len(b),hashlib.sha256(b).hexdigest())
x=zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
paras=re.findall(r'<w:p[ >].*?</w:p>',x,re.S)
out=[]
for p in paras:
    t=''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>',p,re.S))
    t=t.replace('&lt;','<').replace('&gt;','>').replace('&amp;','&').replace('&quot;','"')
    if t.strip(): out.append(t)
open(dst,'w',encoding='utf8').write('\n'.join(out))
print('paras',len(out),'chars',sum(len(o) for o in out))
