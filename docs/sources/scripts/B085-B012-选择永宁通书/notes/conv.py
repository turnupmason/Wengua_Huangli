import json,sys
out=[]
for ln in open('D-raw.txt',encoding='utf-8'):
    ln=ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'): continue
    f=ln.split('|')
    t=f[0]
    if t=='M':
        r={"type":"month","pdf":int(f[1]),"month":f[2],"lines":[x for x in f[3].split(';') if x]}
        if len(f)>4 and f[4]: r["note"]=f[4]
        unclear={("七月","小空亡"),("十二月","小空亡")}  # garbled/odd printed dates: keep only in lines
        for ln2 in r["lines"]:
            k,*v=ln2.split()
            if (r["month"],k) in unclear: continue
            if k=="大空亡": r["taikongwang"]=v
            elif k=="小空亡": r["xiaokongwang"]=v
            elif k=="长短星": r["changduan"]={"dates":v}
    elif t=='G':
        r={"type":"group","pdf":int(f[1]),"month":f[2],"group":f[3]}
        ji,xi,no=f[4],f[5],f[6] if len(f)>6 else ''
        if ji: r["ji"]=ji.split()
        if xi: r["xiong"]=xi.split()
        if no: r["note"]=no
    elif t=='D':
        r={"type":"day","pdf":int(f[1]),"month":f[2],"group":f[3],"gz":f[4]}
        ji,xi,no=f[5],f[6],f[7] if len(f)>7 else ''
        if ji: r["ji"]=ji.split()
        if xi: r["xiong"]=xi.split()
        if no: r["note"]=no
    else: raise SystemExit('bad '+ln)
    out.append(r)
with open('D-p118-160.jsonl','w',encoding='utf-8') as fo:
    for r in out: fo.write(json.dumps(r,ensure_ascii=False)+'\n')
print(len(out))
