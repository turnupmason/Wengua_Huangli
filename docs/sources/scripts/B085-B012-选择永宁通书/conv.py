import json,sys
src='notes/C-p073-117.dsl'; out='notes/C-p073-117.jsonl'
recs=[]
for ln in open(src,encoding='utf-8'):
    ln=ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'): continue
    f=ln.split('|')
    t=f[0]
    if t=='H':
        _,pdf,month,lines,items=f[:5]
        r={"type":"month","pdf":int(pdf),"month":month,"lines":lines.split(';')}
        it={}
        if items=='PARTIAL':
            r["partial"]=True; r["note"]="header continues on p118 (other worker's range); only the lines on p117 are given here"; items=''
        for kv in items.split(';'):
            if not kv: continue
            k,v=kv.split(':',1); it[k]=v.split(',') if v else []
        if it: r["items"]=it
        for k,key in (("太空亡","taikongwang"),("小空亡","xiaokongwang")):
            if k in it: r[key]=it[k]
        if "长短星" in it: r["changduan"]={"days":it["长短星"]}
        recs.append(r)
    elif t in 'GD':
        if t=='G':
            _,pdf,month,group,ji,xiong,note=(f+['']*7)[:7]
            r={"type":"group","pdf":int(pdf),"month":month,"group":group}
        else:
            _,pdf,month,group,gz,ji,xiong,note=(f+['']*8)[:8]
            r={"type":"day","pdf":int(pdf),"month":month,"group":group,"gz":gz}
        if ji: r["ji"]=ji.split()
        if xiong: r["xiong"]=xiong.split()
        if note: r["note"]=note
        recs.append(r)
    else: raise SystemExit('bad line: '+ln)
with open(out,'w',encoding='utf-8') as fo:
    for r in recs: fo.write(json.dumps(r,ensure_ascii=False)+'\n')
print(len(recs))
