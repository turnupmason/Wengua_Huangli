import json, glob, os, sys, collections
S=sys.argv[1]; OUT=sys.argv[2]
frags=[]
for f in sorted(glob.glob(S+'/out/*/tables.jsonl')):
    for l in open(f,encoding='utf8'):
        l=l.strip()
        if l: frags.append(json.loads(l))
frags.sort(key=lambda o:(o['pdf'],o['page']))
def norm(t):
    t=t.replace('〈推算交食用〉','')
    if t.startswith('卷六 星表'): return '黃道南北各像內外星經緯度立成'
    return t
G={
 'zhongxing':('卷二 日五星與太陰平行（中行）立成：總年、零年、月分、日躔交十二宮初日、日分',
   ['日五星中行總年立成','日五星中行零年立成','日五星中行月分立成','日躔交十二宮初日立成','日五星中行日分立成','太陰經度總年立成','太陰經度零年立成','太陰經度月分立成','太陰經度日躔交十二宮初日立成','太陰經度日分立成']),
 'jiajian-ri-yue':('卷二–三 太陽加減立成、太陰經度第一加減比敷立成、太陰經度第二加減遠近立成',
   ['太陽加減立成','太陰經度第一加減比敷立成','太陰經度第二加減遠近立成']),
 'jiajian-wuxing':('卷三–五 五星第一加減比敷立成、第二加減遠近立成',
   [f'{p}星第{n}' for p in '土木火金水' for n in ['一加減比敷立成','二加減遠近立成']]),
 'weidu':('卷五–六 太陰與五星黃道南北緯度立成',
   ['太陰黃道南北緯度立成']+[f'{p}星黃道南北緯度立成' for p in '土木火金水']),
 'fujian-liu':('卷六–七 太陰出入晨昏加減度、五星伏見、順留、退留、太陰凌犯時刻立成',
   ['太陰出入晨昏加減度立成','五星伏見立成','五星順留立成','五星退留立成','太陰凌犯時刻立成']),
 'stars':('卷六 黃道南北各像內外星經緯度立成（回回星表，黃道經緯、等第、中國星名對照）',
   ['黃道南北各像內外星經緯度立成']),
 'jiaoshi':('卷七 交食與晝夜用表：晝夜加減差、太陽太陰晝夜時行影徑分、經緯時加減差、西域晝夜時立成',
   ['晝夜加減差立成','太陽太陰晝夜時行影徑分立成','經緯時加減差立成','西域晝夜時立成']),
 'juan1-lists':('卷一 正文中的列表：宮分日數、月分大小、七曜數、當時測定最高行度',
   None),
}
def match(title,names):
    if names is None: return '(prose list)' in title
    for n in names:
        if title.startswith(n.replace('立成','')) or title==n: return n
    return None
used=set(); out={}
for key,(desc,names) in G.items():
    tabs=collections.OrderedDict()
    for i,o in enumerate(frags):
        t=norm(o['title'])
        m = t if names is None and '(prose list)' in t else (match(t,names) if names else None)
        if not m: continue
        if names is None: m=t.replace(' (prose list)','')
        used.add(i)
        tb=tabs.setdefault(m,{'title':m,'juan':o.get('juan'),'pages':[],'fragments':[]})
        tb['pages'].append(f"PDF{o['pdf']} p{o['page']}")
        fr={'pdf':o['pdf'],'page':o['page'],'columns':o.get('columns'),'rows':o['rows']}
        if o.get('notes'): fr['notes']=o['notes']
        tb['fragments'].append(fr)
    doc={'book':'B033《七政推步》七卷，明 貝琳 編（四庫全書本影印，PDF 四冊）',
         'content':desc,
         'status':'AI 录入整理；创始人 2026-12-06 授权默认审定。逐页读图逐格录入，未录之格无；读不清处以「?」标，疑似刊误照印本录、另见 docs/sources/books/B033.md 与 B033-pages.md 存疑栏',
         'cell_format':'阿拉伯数字加原单位字：「三宮十二度五分二十秒」→「3宮12度5分20秒」；初／○→0；印本只在度数变化处写度时，缺度之格照印本只录分秒（依上行补度）；「?」为读不清的位',
         'tables':list(tabs.values())}
    if names: 
        missing=[n for n in names if n not in tabs]
        if missing: doc['missing']=missing
    out[key]=doc
    json.dump(doc,open(f'{OUT}/B033-{key}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(key,[(t['title'],len(t['fragments']),sum(len(f['rows']) for f in t['fragments'])) for t in doc['tables']], doc.get('missing'))
left=[(frags[i]['title'],frags[i]['pdf'],frags[i]['page']) for i in range(len(frags)) if i not in used]
print('UNUSED',left)
