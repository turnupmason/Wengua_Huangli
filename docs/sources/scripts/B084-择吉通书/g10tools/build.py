import json,sys,re
# build.py <spec.py> : spec defines Y, HEADER, MONTHS(list of dict w/ pdf_page,side,title,note,text,exp_idx,marks,jieqi,diffs), PAGE_NOTES, UNCERTAIN
S=r'C:/Users/wtmas/AppData/Local/Temp/claude/72d59d3ba3714ff8/fb095ebc-0b73-4ba3-8dfa-631fefb32317/scratchpad'
ns={}; exec(open(sys.argv[1],encoding='utf-8').read(),ns)
Y=ns['Y']
blocks=[];cur=None;rows={}
for ln in open(f'{S}/expected/{Y}.txt',encoding='utf-8'):
    ln=ln.rstrip('\n')
    if ln.startswith('## '): cur={'name':ln[3:],'rows':[]}; blocks.append(cur)
    elif re.match(r'^\d{4}-',ln):
        f=ln.split('|'); cur['rows'].append(f[0]); rows[f[0]]=f
def D(s):  # 'MM-DD' or full; year inferred within month block
    return s
months=[]
for m in ns['MONTHS']:
    b=blocks[m.pop('exp_idx')]
    first,last=b['rows'][0],b['rows'][-1]
    m.setdefault('first_row',first); m.setdefault('last_row',last)
    def full(d):
        if len(d)==10: return d
        for r in b['rows']:
            if r[5:]==d: return r
        raise SystemExit(f'date {d} not in block {b["name"]}')
    m['marks']=[{'d':full(d),'ji':ji,'yi':yi} for d,ji,yi in m['marks']]
    m['jieqi']=[dict({'d':full(j[0]),'book':j[1]},**({'note':j[2]} if len(j)>2 else {})) for j in m['jieqi']]
    dd=[]
    for x in m['diffs']:
        x=dict(x); x['d']=full(x['d'])
        col=x['col']; idx={'星期':1,'农历':2,'干支':3,'五行':4,'建除':5,'天星':6,'时辰':7,'节气':8}.get(col)
        if 'expected' not in x and idx: x['expected']=rows[x['d']][idx]
        dd.append(x)
    m['diffs']=dd
    m['book_page']=m['pdf_page']-12
    months.append({k:m[k] for k in ['pdf_page','side','book_page','title','note','text','first_row','last_row','marks','jieqi','diffs']})
    # jieqi sanity: compare with expected
    exp=[(r,rows[r][8]) for r in b['rows'] if rows[r][8]]
    got=[x['d'] for x in m['jieqi']]
    for r,t in exp:
        if r not in got: print('WARN expected jieqi missing',r,t)
out={'year':Y,'year_header':ns['HEADER'],'months':months,'page_notes':ns['PAGE_NOTES'],'uncertain':ns['UNCERTAIN']}
json.dump(out,open(f'{S}/out/{Y}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(Y,'months',len(months),'marks',sum(len(m['marks']) for m in months),'diffs',sum(len(m['diffs']) for m in months),'blocks',len(blocks))
