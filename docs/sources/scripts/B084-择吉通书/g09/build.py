import json,sys,re,os
S=r'C:\Users\wtmas\AppData\Local\Temp\claude\72d59d3ba3714ff8\fb095ebc-0b73-4ba3-8dfa-631fefb32317\scratchpad'
def months(year):
    secs=[];cur=None
    for ln in open(os.path.join(S,'expected',f'{year}.txt'),encoding='utf-8'):
        ln=ln.strip()
        if ln.startswith('## '): cur={'name':ln[3:],'rows':[]}; secs.append(cur)
        elif cur and re.match(r'\d{4}-',ln): cur['rows'].append(ln.split('|'))
    return secs
def build(year,header,mlist,page_notes,uncertain,yy=None):
    secs=months(year); out=[]
    for i,m in enumerate(mlist):
        sec=secs[m.pop('exp',i)]
        rows=sec['rows']
        # marks: compact "MM-DD:ji:yi"; jieqi "MM-DD:text"; diffs tuples (date,col,book,expected,kind[,note])
        def full(d): 
            if len(d)==10: return d
            for r in rows:
                if r[0].endswith(d): return r[0]
            raise SystemExit(f'{year} {m["title"]} no date {d}')
        exp={r[0]:r for r in rows}
        cols=dict(星期=1,农历=2,干支=3,五行=4,建除=5,天星=6,时辰=7,节气=8)
        marks=[]
        for s in m.pop('marks'):
            d,ji,yi=s.split(':'); marks.append({'d':full(d),'ji':ji,'yi':yi})
        jq=[]
        for s in m.pop('jieqi'):
            d,b=s.split(':'); jq.append({'d':full(d),'book':b})
        # auto-check jieqi vs expected (warn only)
        expjq={r[0]:r[8] for r in rows if len(r)>8 and r[8]}
        for j in jq:
            e=expjq.get(j['d'],'')
            if not e or not e.startswith(j['book'][:2]): print('WARN jieqi',j,e)
            elif j['book']!=e.split('(')[0]: print('NOTE jieqi shichen',j,e)
        for d,e in expjq.items():
            if d not in [j['d'] for j in jq]: print('WARN missing jieqi',d,e)
        diffs=[]
        for t in m.pop('diffs'):
            d=full(t[0]); c=t[1]
            ex=t[3] if len(t)>3 and t[3] is not None else exp[d][cols[c]]
            x={'d':d,'col':c,'book':t[2],'expected':ex,'kind':t[4] if len(t)>4 else 'content'}
            if len(t)>5: x['note']=t[5]
            diffs.append(x)
        o=dict(pdf_page=m['pdf_page'],side=m['side'],book_page=m['pdf_page']-12,title=m['title'],note=m.get('note',''),text=m['text'],
               first_row=rows[0][0],last_row=rows[-1][0],marks=marks,jieqi=jq,diffs=diffs)
        o['expected_month']=sec['name']
        if m['title'].split()[:2]!=sec['name'].split()[:2]: print('WARN title',m['title'],'| expected',sec['name'])
        out.append(o)
    res=dict(year=year,year_header=header,months=out,page_notes=page_notes,uncertain=uncertain)
    json.dump(res,open(os.path.join(S,'out',f'{year}.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
    print(year,'months',len(out),'marks',sum(len(m['marks']) for m in out),'diffs',sum(len(m['diffs']) for m in out))
