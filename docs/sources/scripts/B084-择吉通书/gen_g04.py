import json,re,sys
S=r'C:\Users\wtmas\AppData\Local\Temp\claude\72d59d3ba3714ff8\fb095ebc-0b73-4ba3-8dfa-631fefb32317\scratchpad'
JQ=set('立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split())
def load(year):
    months=[];cur=None
    for ln in open(f'{S}\expected\{year}.txt',encoding='utf8'):
        ln=ln.strip()
        if ln.startswith('## '): cur={'h':ln[3:],'rows':[]}; months.append(cur)
        elif cur and re.match(r'\d{4}-',ln):
            f=ln.split('|'); cur['rows'].append(f)
    return months
def build(year,header,mdata,page_notes,uncertain,zui_override={}):
    """mdata: list aligned with expected months: dict(pdf_page,side,title,note,text,marks=[(d,ji,yi)],jieqi={d:book},diffs=[...])
    zui_override: {date: book_text or None}  (None = printed 觜 as expected)"""
    em=load(year); assert len(em)==len(mdata),(len(em),len(mdata))
    out={'year':year,'year_header':header,'months':[],'page_notes':page_notes,'uncertain':uncertain}
    for e,m in zip(em,mdata):
        rows=e['rows']; dates=[r[0] for r in rows]
        def full(d): # accept 'MM-DD' or full
            if len(d)==10: return d
            c=[x for x in dates if x[5:]==d]; assert len(c)==1,(d,e['h']); return c[0]
        marks=[{'d':full(d),'ji':ji,'yi':yi} for d,ji,yi in m.get('marks',[])]
        jq=[{'d':full(d),'book':b} for d,b in m.get('jieqi',{}).items()]
        diffs=[]
        for x in m.get('diffs',[]):
            x=dict(x); x['d']=full(x['d']); diffs.append(x)
        bj={j['d']:j['book'] for j in jq if j['book'][:2] in JQ or j['d'] in m.get('asjq',())}
        for r in rows:
            exp=r[8]
            if exp:
                name=exp[:3] if exp[2] in '子丑寅卯辰巳午未申酉戌亥' else exp[:2]
                name=exp.split('(')[0]
                if r[0] not in bj:
                    # look for same jieqi on another day
                    other=[d for d,b in bj.items() if b[:2]==name[:2]]
                    diffs.append({'d':r[0],'col':'节气','book':(f'on {other[0]}' if other else ''),'expected':name,'kind':'content','note':'节气 printed on a different day' if other else '节气 cell blank in book'})
                else:
                    b=bj[r[0]]
                    if b!=name:
                        diffs.append({'d':r[0],'col':'节气','book':b,'expected':name,'kind':'content' if not m.get('glyphjq',{}).get(r[0]) else 'glyph','note':m.get('jqnote',{}).get(r[0],'')})
            if r[6]=='觜':
                bk=zui_override.get(r[0],'咀')
                if bk: diffs.append({'d':r[0],'col':'天星','book':bk,'expected':'觜','kind':'glyph','note':'variant writing of 觜 used throughout the book'})
        for d,b in bj.items():
            if not [r for r in rows if r[0]==d and r[8]]:
                diffs.append({'d':d,'col':'节气','book':b,'expected':'','kind':'content','note':'book has 节气 on a day where expected has none'})
        diffs.sort(key=lambda x:x['d'])
        out['months'].append({'pdf_page':m['pdf_page'],'side':m['side'],'book_page':m['pdf_page']-12,'title':m['title'],'note':m.get('note',''),'text':m['text'],
            'first_row':m.get('first_row',dates[0]),'last_row':m.get('last_row',dates[-1]),'marks':sorted(marks,key=lambda x:x['d']),'jieqi':sorted(jq,key=lambda x:x['d']),'diffs':diffs})
    json.dump(out,open(f'{S}\out\{year}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(year,'months',len(out['months']),'marks',sum(len(m['marks']) for m in out['months']),'diffs',sum(len(m['diffs']) for m in out['months']))
    for m in out['months']:
        for x in m['diffs']:
            if x['col']!='天星' or x['book']!='咀': print('  ',x)
