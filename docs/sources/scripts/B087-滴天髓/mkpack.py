import json,re,sys
S=sys.argv[1]
items=json.load(open('docs/sources/data/B087-mingli-biaozhu.json',encoding='utf8'))['items']
md=open('docs/knowledge/bazi/B087/01-p001-p040.md',encoding='utf8').read()
rows={}
for l in md.splitlines():
    m=re.match(r'\| (E\d{3}b?) \|(.*)',l)
    if m and m[1] not in rows: rows[m[1]]=l
r2={c['id']:c for c in json.load(open('docs/sources/data/B087-renshi-p041-p080.json',encoding='utf8'))['charts']}
txt=open(S+'/txt/B087-pdf.txt',encoding='utf8').read()
pages={m[1]:m[2] for m in re.finditer(r'=== (p\d{3}) ===\n(.*?)(?=\n=== p\d{3} ===|\Z)',txt,re.S)}
def pack(sel,name):
    out=[];pg=set()
    for it in sel:
        k=it['id'].split('-',1)[1] if it['seg']=='01' else it['id']
        summ=rows.get(k,'(无)') if it['seg']=='01' else json.dumps({x:r2[k][x] for x in ('juzhong','yongshen','result','fix')},ensure_ascii=False)
        out.append(f"### {it['id']} | {it['page']} | {it['section']}\n四柱 {' '.join(it['pillars'] or ['（缺）'])} | 大运 {' '.join(it['luck'])} | 现标 yong_wx={it['yong_wx'] or '空'} wangshuai={it['wangshuai'] or '空'} method={it['method']} src={it['src']}\n整理稿：{summ}\n")
        n=int(it['page'][1:]); pg.update({f'p{n:03d}',f'p{n+1:03d}',f'p{n-1:03d}'})
    out.append('\n\n# 附：所涉 PDF 页文字层（原文）\n')
    for p in sorted(pg):
        if p in pages: out.append(f'\n=== {p} ===\n'+pages[p])
    open(f'{S}/review/{name}.md','w',encoding='utf8').write('\n'.join(out))
    print(name,len(sel),len(pg))
a=[i for i in items if i['method']=='auto']
s1=[i for i in a if i['seg']=='01']; s2=[i for i in a if i['seg']=='02']
pack(s1[:65],'pack01a'); pack(s1[65:],'pack01b'); pack(s2[:97],'pack02a'); pack(s2[97:],'pack02b')
