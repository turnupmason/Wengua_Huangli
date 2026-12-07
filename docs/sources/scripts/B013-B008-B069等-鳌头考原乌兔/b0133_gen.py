import re,json,sys
P=r"C:\Users\wtmas\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_7ec3f18c-fe18-42b1-922c-90de8b7b7005\bulu-zashu\B013\part3.md"
txt=open(P,encoding='utf-8').read()
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
GZ=re.compile('['+G+']['+Z+']')
pages=[(m.start(),int(m.group(1))) for m in re.finditer(r'^### 书页 (\d+)',txt,re.M)]
def page_at(pos):
    p=None
    for s,n in pages:
        if s<=pos:p=n
    return p
tong={}
pat=re.compile(r'\*\*(?:○)?([^*\n]+?)\*\*((?:（[^）]*）|[^：\n*])*)：([^\n]*?)(?=\s*[※◎■]?\*\*|$)|^\s*-\s*([^*\n：]{2,14}?(?:吉日|日))：(.*)$',re.M)
for m in pat.finditer(txt):
    if m.group(4):
        class M: pass
        g=(m.group(4),'',m.group(5))
    else: g=(m.group(1),m.group(2),m.group(3))
    name=g[0].strip('○ '); body=g[2]
    if '逐月' in name or '逐月' in (g[1] or ''): continue
    first=re.sub(r'（[^）]*）','',re.split(r'[。]',re.sub(r'（[^）]*）','',body))[0])
    if re.match(r'\s*(正|二|三)\s',first): continue
    gz=GZ.findall(first)
    if len(gz)<3: continue
    yi=re.findall(r'(?:^|[。；])\s*(?:※)?(宜[^。※]*)',body); ji=re.findall(r'(?:^|[。；])\s*(?:※)?(忌[^。※]*)',body)
    e={'页':page_at(m.start()),'日':gz}
    if yi: e['宜']=[y for y in yi if len(GZ.findall(y))<3 or y is not yi[0]] or yi
    if ji: e['忌']=ji
    tong.setdefault(name,[]).append(e)
for k,v in tong.items(): print(k,[(x['页'],len(x['日'])) for x in v])
json.dump(tong,open('b0133_tong.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
