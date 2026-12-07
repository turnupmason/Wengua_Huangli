import json,sys
R='D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-j12-13.json'
d=json.load(open(R,encoding='utf-8'))
K=['昏刻','一更','二更','三更','四更','五更','攒点','旦刻']
gl=[l.strip() for l in open('j12-13v_gl.txt',encoding='utf-8') if l.strip() and not l.startswith('#')]
old={r['label']:r for r in d['genglou']['rows']}
print('genglou rows',len(gl),len(old))
for l in gl:
    body,pg=l.split('@'); f=body.split('|'); lab=f[0]
    o=old.get(lab)
    if not o: print('NOLABEL',lab); continue
    for k,c in zip(K,f[1:]):
        t,s=c.split('/')
        ot,os_=o[k]
        if t!=ot: print(f'T {lab} {k}: old={ot} img={t} p{pg}')
        if s!=os_: print(f'S {lab} {k}: old={os_} img={s} p{pg}')
rc=[l.strip() for l in open('j12-13v_rcr.txt',encoding='utf-8') if l.strip() and not l.startswith('#')]
oldr={r['label']:r for r in d['richuru']['rows']}
print('richuru rows',len(rc),len(oldr))
for l in rc:
    f=l.split('|'); lab=f[0]; o=oldr[lab]
    for k,v in zip(['日出','日入','昼','夜'],f[1:5]):
        if v!=o[k]: print(f'R {lab} {k}: old={o[k]} img={v} p{f[5]}')
