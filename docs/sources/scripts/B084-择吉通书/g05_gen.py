# builds out/<year>.json from g05data/<year>.py (compact notes) + expected/<year>.txt
import json,sys,runpy
VAR={'翼':'翌','觜':'咀'}  # book's consistent substitute glyphs
def load_exp(y):
    months=[];cur=None
    for line in open(f'expected/{y}.txt',encoding='utf-8'):
        line=line.rstrip('\n')
        if line.startswith('## '): cur={'name':line[3:],'rows':[]}; months.append(cur)
        elif line[:2] in('19','20') and '|' in line: cur['rows'].append(line.split('|'))
    return months
for y in sys.argv[1:]:
    D=runpy.run_path(f'g05data/{y}.py'); exp=load_exp(int(y))
    assert len(exp)==len(D['MONTHS']),(len(exp),len(D['MONTHS']))
    months=[]
    for e,m in zip(exp,D['MONTHS']):
        rows=e['rows']; dates={r[0] for r in rows}
        def full(s): return s if s.startswith(('19','20')) else None
        def d(x):  # 'MM-DD' -> full date inside this month
            c=[r[0] for r in rows if r[0][5:]==x]; assert len(c)==1,(y,m['title'],x); return c[0]
        marks=[{'d':d(a),'ji':b,'yi':c} for a,b,c in m.get('marks',[])]
        jq=[{'d':d(a),'book':b} for a,b in m.get('jieqi',[])]
        diffs=[{'d':d(a),'col':c,'book':b,'expected':ex,'kind':k} for a,c,b,ex,k in m.get('diffs',[])]
        skip=set(m.get('novar',[]))
        for r in rows:
            if r[6] in VAR and r[0][5:] not in skip and not any(x['d']==r[0] and x['col']=='天星' for x in diffs):
                diffs.append({'d':r[0],'col':'天星','book':VAR[r[6]],'expected':r[6],'kind':'glyph','note':'variant form used throughout the book'})
        diffs.sort(key=lambda x:x['d'])
        # sanity: every expected jieqi day has a book jieqi entry
        for r in rows:
            if r[8] and not any(j['d']==r[0] for j in jq): print('WARN no jieqi',y,r[0],r[8])
        months.append({'pdf_page':m['pdf'],'side':m['side'],'book_page':m['pdf']-12,'title':m['title'],'note':m.get('note',''),'text':m['text'],
            'first_row':rows[0][0],'last_row':rows[-1][0],'marks':marks,'jieqi':jq,'diffs':diffs})
        assert e['name'].split()[0] in m['title'].replace(' ',''),(e['name'],m['title'])
    H=D['HEADER']
    out={'year':int(y),'year_header':{'pdf_page':H['pdf'],'book_page':H['pdf']-12,'title':H['title'],'text':H['text']},
         'months':months,'page_notes':[{'pdf_page':p,'note':n} for p,n in D['PAGE_NOTES']],'uncertain':D['UNCERTAIN']}
    json.dump(out,open(f'out/{y}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    print(y,'months',len(months),'marks',sum(len(m['marks']) for m in months),'diffs',sum(len(m['diffs']) for m in months),
          'nonvariant',sum(1 for m in months for x in m['diffs'] if 'note' not in x))
