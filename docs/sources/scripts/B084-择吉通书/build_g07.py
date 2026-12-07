import json,sys,re,os
S=os.path.dirname(os.path.abspath(__file__))
VAR={'觜':'咀','翼':'翌'}  # book convention seen on every page of this range
def blocks(y):
    out=[];cur=None
    for ln in open(f'{S}/expected/{y}.txt',encoding='utf-8'):
        ln=ln.rstrip('\n')
        if ln.startswith('## '): cur={'name':ln[3:],'rows':[]};out.append(cur)
        elif cur and re.match(r'\d{4}-',ln): cur['rows'].append(ln.split('|'))
    return out
def run(y):
    d=json.load(open(f'{S}/data_g07/{y}.json',encoding='utf-8'))
    bl=blocks(y); assert len(bl)==len(d['months']),(len(bl),len(d['months']))
    months=[];probs=[]
    for b,m in zip(bl,d['months']):
        rows={r[0][5:]:r for r in b['rows']}
        def full(md):
            assert md in rows,(y,b['name'],md); return rows[md][0]
        diffs=[{'d':full(x[0]),'col':x[1],'book':x[2],'expected':x[3],'kind':x[4],**({'note':x[5]} if len(x)>5 else {})} for x in m['diffs']]
        have={(x['d'],x['col']) for x in diffs}
        for r in b['rows']:
            if r[6] in VAR and r[0][5:] not in m.get('novar',[]) and (r[0],'天星') not in have:
                diffs.append({'d':r[0],'col':'天星','book':VAR[r[6]],'expected':r[6],'kind':'glyph','note':'book convention'})
        diffs.sort(key=lambda x:x['d'])
        jq=[{'d':full(a),'book':t} for a,t in m['jieqi']]
        ej={r[0]:r[8] for r in b['rows'] if r[8]}
        bj={x['d']:x['book'] for x in jq}
        for k,v in ej.items():
            if k not in bj: probs.append(f'{b["name"]} expected jieqi {k} {v} missing in book list')
            elif bj[k][:2]!=v[:2] or bj[k][2:3]!=v[2:3]: probs.append(f'{b["name"]} jieqi {k} book {bj[k]} vs {v}')
        for k in bj:
            if k not in ej: probs.append(f'{b["name"]} book jieqi {k} {bj[k]} not expected')
        months.append({'pdf_page':m['pdf_page'],'side':m['side'],'book_page':m['pdf_page']-12,'title':m['title'],'note':m['note'],'text':m['text'],
            'first_row':m.get('first_row',b['rows'][0][0]),'last_row':m.get('last_row',b['rows'][-1][0]),
            'marks':[{'d':full(a),'ji':j,'yi':yy} for a,j,yy in m['marks']],'jieqi':jq,'diffs':diffs})
    o={'year':y,'year_header':d['year_header'],'months':months,'page_notes':d['page_notes'],'uncertain':d['uncertain']}
    os.makedirs(f'{S}/out',exist_ok=True)
    json.dump(o,open(f'{S}/out/{y}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    nm=sum(len(m['marks']) for m in months); nd=sum(len(m['diffs']) for m in months)
    nc=sum(1 for m in months for x in m['diffs'] if x['kind']=='content')
    print(y,'marks',nm,'diffs',nd,'content',nc); [print('  CHECK',p) for p in probs]
for y in sys.argv[1:]: run(int(y))
