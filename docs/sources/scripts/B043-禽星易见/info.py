import zipfile,re,hashlib,pymupdf,os
D=r'C:\Users\wtmas\Desktop\Huangli\Recorded\禽星易见.docx'
P=r'C:\Users\wtmas\Downloads\NTUT-9910016158_禽星易見.pdf'
for f in (D,P):
    b=open(f,'rb').read(); print(f,len(b),hashlib.sha256(b).hexdigest())
d=pymupdf.open(P); print('pages',len(d))
for i,p in enumerate(d):
    t=p.get_text()
    if i<5 or i==len(d)-1: print(i+1,p.rect,len(t),repr(t[:80]))
print(d.metadata)
x=zipfile.ZipFile(D).read('word/document.xml').decode('utf8')
paras=re.findall(r'<w:p[ >].*?</w:p>',x,re.S)
txt='\n'.join(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>',p)) for p in paras)
segs=re.split(r'[\u3000]{2,}',txt)
print(len(paras),len(txt),len(segs))
with open('b043.txt','w',encoding='utf8') as f:
    for i,s in enumerate(segs): f.write(f'【{i}】{s.strip()}\n')
