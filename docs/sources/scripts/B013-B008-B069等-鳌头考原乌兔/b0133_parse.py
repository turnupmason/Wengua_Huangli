import re,json,sys
P=r"C:\Users\wtmas\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_7ec3f18c-fe18-42b1-922c-90de8b7b7005\bulu-zashu\B013\part3.md"
txt=open(P,encoding='utf-8').read()
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
GZ=re.compile('['+G+']['+Z+']')
MON=['正','二','三','四','五','六','七','八','九','十','十一','十二']
mre='(?:十一|十二|正|二|三|四|五|六|七|八|九|十)'
pages=[(m.start(),int(m.group(1))) for m in re.finditer(r'^### 书页 (\d+)',txt,re.M)]
def page_at(pos):
    p=None
    for s,n in pages:
        if s<=pos:p=n
    return p
# ---- monthly tables
monthly={}
hdr=re.compile(r'^\s*-\s*(?:\*\*(?:○)?([^*\n]+)\*\*((?:（[^）]*）|[^\n：])*)|(逐月[^\n：]*))：',re.M)
for m in hdr.finditer(txt):
    if m.group(3): name=m.group(3)
    else:
        b,rest=m.group(1),m.group(2) or ''
        if '逐月' in b: name=b
        elif '逐月' in rest: name=b+'·'+re.sub(r'（[^）]*）','',rest).replace('*','').strip()
        else: continue
    start=m.end()
    nxt=re.search(r'\n### |\n- \*\*|\n- [^ ]',txt[start:])
    end=start+(nxt.start() if nxt else len(txt)-start)
    body=txt[start:end]
    # follow continuation "（…续）" blocks on later pages: handled manually later
    ent={}
    for mm in re.finditer(r'(?:^|[；;：\n]|-\s)\s*('+mre+r')\s+(.*?)(?=[；;]\s*'+mre+r'\s|\n|$)',body):
        mon=mm.group(1); s=mm.group(2)
        if '※' in s: s=s.split('※')[0]
        s=re.sub(r'（[^）]*）','',s)
        main,_,ext=s.partition('外')
        ent[mon]={'主':GZ.findall(main),'外':GZ.findall(ext)}
        if '无吉日' in s or s.strip().startswith('无'): ent[mon]['无吉日']=True
    if ent: monthly.setdefault(name,[]).append({'页':page_at(m.start()),'月':ent})
# continuation lines: "（逐月XXX续）..." 
for m in re.finditer(r'（逐月([^）]*?)续[^）]*）(.*)',txt):
    name='逐月'+m.group(1); body=m.group(2)
    ent={}
    for mm in re.finditer(r'(?:^|[；;])\s*('+mre+r')\s+(.*?)(?=[；;]\s*'+mre+r'\s|$)',body):
        s=re.sub(r'（[^）]*）','',mm.group(2).split('※')[0]); main,_,ext=s.partition('外')
        ent[mm.group(1)]={'主':GZ.findall(main),'外':GZ.findall(ext)}
        if '无吉日' in s or s.strip()=='无': ent[mm.group(1)]['无吉日']=True
    if ent: monthly.setdefault(name,[]).append({'页':page_at(m.start()),'月':ent,'续':True})
# ---- 12-month shensha rows
sh={}
cell='[子丑寅卯辰巳午未申酉戌亥甲乙丙丁戊己庚辛壬癸乾坤艮巽]'
for m in re.finditer(r'(?:^\s*-\s*|；\s*)([^\s；：:（(]{1,8})(（[^）]*）)?\s+('+cell+r'{12})(?![\u4e00-\u9fff])',txt,re.M):
    sh.setdefault(m.group(1),[]).append({'页':page_at(m.start()),'值':m.group(3),**({'注':m.group(2).strip('（）')} if m.group(2) else {})})
json.dump({'monthly':monthly,'shensha':sh},open(sys.argv[1],'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(monthly),'monthly tables;',len(sh),'shensha names')
for k,v in monthly.items(): print(k,[ (x['页'],len(x['月'])) for x in v])
