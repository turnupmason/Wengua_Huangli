# gen.py <spec.py> -> writes out/<year>.json ; spec defines YEAR, HEADER, MONTHS(list of dict), PAGE_NOTES, UNCERTAIN
import json,sys,re,os
sys.stdout.reconfigure(encoding="utf-8")
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ns={}; exec(open(sys.argv[1],encoding='utf-8').read(),ns)
Y=ns['YEAR']
# parse expected
secs=[];cur=None
for ln in open(f'{S}/expected/{Y}.txt',encoding='utf-8'):
    ln=ln.rstrip('\n')
    if ln.startswith('## '): cur={'t':ln[3:],'rows':[]}; secs.append(cur)
    elif cur and re.match(r'\d{4}-',ln): cur['rows'].append(ln.split('|'))
assert len(secs)==len(ns['MONTHS']),(len(secs),len(ns['MONTHS']))
def fd(s,rows):
    # 'MM-DD' -> full date using rows of the month
    for r in rows:
        if r[0][5:]==s: return r[0]
    raise Exception('date not in month: '+s)
months=[]
for sec,m in zip(secs,ns['MONTHS']):
    rows=sec['rows']; ex={r[0]:r for r in rows}
    marks=[]
    for s in m.get('marks','').split():
        d,ji,yi=(s.split(':')+['',''])[:3]; marks.append({'d':fd(d,rows),'ji':ji,'yi':yi})
    jq=[]
    for s in m.get('jieqi','').split():
        d,b=s.split(':'); jq.append({'d':fd(d,rows),'book':b})
    diffs=[]
    for t in m.get('diffs',[]):
        d,col,book,exp,kind=t[:5]; e={'d':fd(d,rows),'col':col,'book':book,'expected':exp,'kind':kind}
        if len(t)>5: e['note']=t[5]
        diffs.append(e)
    # systematic variants: 觜 printed 咀, 翼 printed 翌 (verified visually per month unless listed in m['novar'])
    nov=set(m.get('novar','').split())
    for r in rows:
        if r[0][5:] in nov: continue
        if r[6]=='觜': diffs.append({'d':r[0],'col':'天星','book':'咀','expected':'觜','kind':'glyph','note':'variant form used throughout the book'})
        if r[6]=='翼': diffs.append({'d':r[0],'col':'天星','book':'翌','expected':'翼','kind':'glyph','note':'variant form used throughout the book'})
    # sanity: jieqi vs expected
    expj={r[0]:r[8] for r in rows if r[8]}
    for j in jq:
        e=expj.get(j['d'],'')
        if not e: print('NOTE jieqi on non-expected day',j)
        elif not e.startswith(j['book'][:2]) : print('NOTE jieqi name differs',j,e)
        elif len(j['book'])>2 and j['book'][2]!=e[2]: print('NOTE jieqi shichen differs',j,e)
    for d,e in expj.items():
        if d not in [j['d'] for j in jq]: print('NOTE expected jieqi missing in book',d,e)
    months.append({'pdf_page':m['pg'],'side':m['side'],'book_page':m['pg']-12,'title':m['title'],'note':m.get('note',''),'text':m['text'],
        'first_row':m.get('first',rows[0][0]),'last_row':m.get('last',rows[-1][0]),'marks':marks,'jieqi':jq,'diffs':sorted(diffs,key=lambda x:x['d'])})
out={'year':Y,'year_header':ns['HEADER'],'months':months,'page_notes':ns.get('PAGE_NOTES',[]),'uncertain':ns.get('UNCERTAIN',[])}
os.makedirs(f'{S}/out',exist_ok=True)
json.dump(out,open(f'{S}/out/{Y}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(Y,'months',len(months),'marks',sum(len(m['marks']) for m in months),'diffs',sum(len(m['diffs']) for m in months),'nonvariant diffs',sum(1 for m in months for d in m['diffs'] if d.get('note','').startswith('variant')==False))
