import zipfile,re,sys
src,dst=sys.argv[1],sys.argv[2]
x=zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
paras=re.findall(r'<w:p[ >].*?</w:p>',x,flags=re.S)
with open(dst,'w',encoding='utf8') as f:
    for i,p in enumerate(paras):
        t=''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>',p))
        f.write(f'{i}\t{t}\n')
print(len(paras))
