import re,json,sys
sys.stdout.reconfigure(encoding='utf-8')
raw=json.load(open('tools/zeri_raw.json',encoding='utf-8'))
CN={'二':2,'三':3,'四':4,'五':5,'八':8}
def toks(s):
    s=re.sub(r'（[^）]*）','',s)
    s=re.sub(r'\*\*','',s)
    t=[x.strip() for x in re.split(r'[、，；。｜:：]',s)]
    res=[]
    for x in t:
        x=re.sub(r'^(宜|更宜|及|又忌|又|俱用|用)','',x).strip()
        if x: res.append(x)
    return res
def split(raw):
    m=re.search(r'(?:^|[。；，）\s])(忌)',raw)
    if not m: return raw,''
    return raw[:m.start(1)],raw[m.end(1):]
items=[]
for r in raw:
    name=r['yongshi']; t=r['raw']
    m=re.match(r'(前|以上)(.)条.*?俱?忌',name)
    if m:
        n=CN[m.group(2)]
        prev=[i for i in items if i['category']==r['category']][-n:]
        jl=toks(t)
        for p in prev: p['ji']+= jl; p['note']+=f'；另{name}（p{r["pdf"]}）'
        continue
    if name.startswith('凡祭祀俱忌'):
        for p in [i for i in items if i['category']=='祀典类']: p['ji']+=toks(t); p['note']+='；凡祭祀俱忌（p186）'
        continue
    if name.startswith('总则'):
        jl_y,jl_j=split(t)
        start=[i['yongshi'] for i in items].index('陆种')
        for p in items[start:]:
            p['yi']+=toks(jl_y); p['ji']+=toks(jl_j); p['note']+='；自陆种起二十六条总则（p198）'
        continue
    y,j=split(t)
    items.append(dict(category=r['category'],yongshi=name,yi=toks(y),ji=toks(j),note='',pdf=r['pdf'],src=t))
for i in items: print(i['pdf'],i['category'],i['yongshi'],'\n  Y:',' '.join(i['yi'])[:160],'\n  J:',' '.join(i['ji'])[:160])
json.dump(items,open('tools/zeri_items.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(items))
