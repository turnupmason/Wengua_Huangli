import zipfile,re,pymupdf
x=zipfile.ZipFile(r'C:\Users\wtmas\Desktop\Huangli\Recorded\禽星易见.docx').read('word/document.xml').decode('utf8')
paras=re.findall(r'<w:p[ >].*?</w:p>',x,re.S)
txt='\n'.join(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>',p)) for p in paras)
segs=re.split(r'[\u3000]{2,}',txt)
with open('b043.txt','w',encoding='utf8') as f:
    for i,s in enumerate(segs): f.write(f'【{i}】{s.strip()}\n')
print(len(txt),len(segs))
d=pymupdf.open(r'C:\Users\wtmas\Desktop\Huangli\Recorded\宿曜经.pdf')
with open('b056.txt','w',encoding='utf8') as f:
    for i,p in enumerate(d): f.write(f'\n=====P{i+1}=====\n'+p.get_text())
print(len(d))
