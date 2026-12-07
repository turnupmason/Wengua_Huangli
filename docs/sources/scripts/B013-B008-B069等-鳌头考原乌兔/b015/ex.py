import zipfile,re,sys
src,dst=sys.argv[1],sys.argv[2]
x=zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
paras=re.findall(r'<w:p[ >].*?</w:p>',x,flags=re.S)
out=[]
for p in paras:
    t=''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>',p))
    if t.strip(): out.append(t)
open(dst,'w',encoding='utf8').write('\n'.join(f'{i+1}\t{t}' for i,t in enumerate(out)))
print(len(out), sum(len(t) for t in out))
