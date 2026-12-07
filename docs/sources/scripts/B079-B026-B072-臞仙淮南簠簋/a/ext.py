import zipfile,re,sys
z=zipfile.ZipFile(sys.argv[1]);x=z.read('word/document.xml').decode('utf8')
out=[]
for p in re.findall(r'<w:p[ >].*?</w:p>',x,re.S):
    t=''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>',p))
    if t.strip(): out.append(t)
open(sys.argv[2],'w',encoding='utf8').write('\n'.join(out))
print(len(out),sum(len(s) for s in out))
