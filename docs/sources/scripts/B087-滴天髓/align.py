"""阐微扫描本 OCR 逐页对齐到 B087 电子本（PDF 文字层）。输出 align.json：每页 OCR 汉字数、对上字数、电子本区间（字位与 PDF 页）。"""
import re,sys,os,json,difflib,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ocrtext import page
from t2s import t2s
S=os.path.dirname(os.path.abspath(__file__))
raw=open(os.path.join(S,'txt','B087-pdf.txt'),encoding='utf8').read()
E=[];EP=[]
cur='p000'
for line in raw.splitlines():
    m=re.match(r'=== (p\d{3}) ===',line)
    if m: cur=m[1]; continue
    for ch in t2s(line):
        if '一'<=ch<='鿿': E.append(ch); EP.append(cur)
E=''.join(E)
idx=collections.defaultdict(list)
for j in range(len(E)-1): idx[E[j:j+2]].append(j)
res=[];ptr=0
for n in range(1,517):
    f=os.path.join(S,'ocr',f'p{n:03d}.txt')
    cols=page(f) if os.path.exists(f) else []
    O=''.join(cols)
    rec={'page':n,'ocr_len':len(O),'cols':cols}
    if len(O)>=20:
        lo,hi=max(0,ptr-3000),ptr+9000
        votes=collections.Counter()
        for i in range(len(O)-1):
            for j in idx.get(O[i:i+2],()):
                if lo<=j<hi: votes[(j-i)//40]+=1
        if votes:
            b,_=votes.most_common(1)[0]
            s0=max(0,b*40-150); seg=E[s0:s0+int(len(O)*1.6)+400]
            sm=difflib.SequenceMatcher(None,O,seg,autojunk=False)
            bl=[x for x in sm.get_matching_blocks() if x.size>=3]
            m=sum(x.size for x in bl)
            if bl and m/len(O)>0.3:
                a=s0+bl[0].b; z=s0+bl[-1].b+bl[-1].size
                rec.update(matched=m,ratio=round(m/len(O),2),e_start=a,e_end=z,e_pages=sorted(set(EP[a:z])))
                # 扫描本有、电子本没对上的连续段（≥6 字）
                gaps=[];pi=0
                for x in bl:
                    if x.a-pi>=6: gaps.append(O[pi:x.a])
                    pi=x.a+x.size
                if len(O)-pi>=6: gaps.append(O[pi:])
                rec['ocr_unmatched']=gaps
                # 电子本有、扫描本没对上的连续段（≥20 字）
                eg=[];pj=bl[0].b
                for x in bl:
                    if x.b-pj>=20: eg.append([s0+pj,E[s0+pj:s0+x.b]])
                    pj=x.b+x.size
                rec['e_unmatched']=eg
                ptr=z
    res.append(rec)
json.dump({'E_len':len(E),'pages':res},open(os.path.join(S,'align.json'),'w',encoding='utf8'),ensure_ascii=False,indent=0)
cov=[False]*len(E)
for r in res:
    if 'e_start' in r:
        for k in range(r['e_start'],r['e_end']): cov[k]=True
print('E',len(E),'covered',sum(cov))
for r in res: print(r['page'],r['ocr_len'],r.get('ratio'),r.get('e_pages'),len(r.get('e_unmatched',[])),sum(len(g) for g in r.get('ocr_unmatched',[])))
