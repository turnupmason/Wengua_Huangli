import json,sys
# compact notes -> out/<year>.json ; see brief
src=sys.argv[1]; outdir=sys.argv[2]
Y=None; res=None; cur=None; novar=set(); expdir=sys.argv[3]
def full(md):
    if len(md)==10: return md
    f,l=cur['first_row'],cur['last_row']
    return (f[:4] if md>=f[5:] else l[:4])+'-'+md
for raw in open(src,encoding='utf-8'):
    line=raw.rstrip('\n')
    if not line.strip() or line.startswith('#'): continue
    t,_,rest=line.partition(' ')
    if t=='YEAR':
        Y=int(rest); res={'year':Y,'year_header':None,'months':[],'page_notes':[],'uncertain':[]}
    elif t=='HEADER':
        a,title,text=[x.strip() for x in rest.split('|')]
        pp,bp=a.split(); res['year_header']={'pdf_page':int(pp),'book_page':int(bp),'title':title,'text':text}
    elif t=='MONTH':
        a,title,note,text,rows=[x.strip() for x in rest.split('|')]
        pp,side,bp=a.split(); f,l=rows.split()
        cur={'pdf_page':int(pp),'side':side,'book_page':int(bp),'title':title,'note':note,'text':text,'first_row':f,'last_row':l,'marks':[],'jieqi':[],'diffs':[]}
        res['months'].append(cur)
    elif t=='M':
        d,ji,yi=rest.split(' ')
        cur['marks'].append({'d':full(d),'ji':'' if ji=='-' else ji,'yi':'' if yi=='-' else yi})
    elif t=='J':
        d,b=rest.split(' '); cur['jieqi'].append({'d':full(d),'book':b})
    elif t=='D':
        p=rest.split(' ',5); d,col,book,exp,kind=p[:5]
        e={'d':full(d),'col':col,'book':'' if book=='-' else book,'expected':'' if exp=='-' else exp,'kind':kind}
        if len(p)>5: e['note']=p[5]
        cur['diffs'].append(e)
    elif t=='PN':
        pp,n=rest.split(' ',1); res['page_notes'].append({'pdf_page':int(pp),'note':n})
    elif t=='NOVAR':
        novar.add(full(rest.strip()) if cur else rest.strip())
    elif t=='U':
        res['uncertain'].append(rest)
    else: raise SystemExit('bad line: '+line)
# book prints 咀 for 觜 and 翌 for 翼 throughout: add these per row (checked visually; NOVAR lines list exceptions)
exp={}
for f in (Y,Y+1):
    try:
        for l in open(f'{expdir}/{f}.txt',encoding='utf-8'):
            c=l.strip().split('|')
            if len(c)>=9 and c[0][:2]=='20': exp[c[0]]=c
    except FileNotFoundError: pass
VAR={'觜':'咀','翼':'翌'}
for m in res['months']:
    have={(d['d'],d['col']) for d in m['diffs']}
    for d,c in sorted(exp.items()):
        if m['first_row']<=d<=m['last_row'] and c[6] in VAR and (d,'天星') not in have and d not in novar:
            m['diffs'].append({'d':d,'col':'天星','book':VAR[c[6]],'expected':c[6],'kind':'glyph','note':'book variant form, used throughout'})
    m['diffs'].sort(key=lambda e:e['d'])
json.dump(res,open(f'{outdir}/{Y}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(Y,'months',len(res['months']),'marks',sum(len(m['marks']) for m in res['months']),'diffs',sum(len(m['diffs']) for m in res['months']),'jieqi',sum(len(m['jieqi']) for m in res['months']))
