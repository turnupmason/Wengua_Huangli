import fitz as pymupdf,sys,hashlib
for p in sys.argv[1:]:
    d=pymupdf.open(p); print(p,d.page_count,d.metadata)
    print('toc',d.get_toc()[:80])
    print('text p1-10',[len(d[i].get_text()) for i in range(10)])
    r=d[0].rect; print('rect',r)
    print(hashlib.sha256(open(p,'rb').read()).hexdigest())
