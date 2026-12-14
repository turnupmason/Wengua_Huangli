"""逐页：OCR 与电子本按字对齐，列出「两侧各≥2字上下文吻合、中间 1–2 字不同」的替换处（候选讹字），附 OCR 字框坐标。"""
import json,os,re,sys,difflib,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ocrtext import load,columns
from t2s import t2s
S=os.path.dirname(os.path.abspath(__file__))
A=json.load(open(os.path.join(S,'align.json'),encoding='utf8'))
raw=open(os.path.join(S,'txt','B087-pdf.txt'),encoding='utf8').read()
E=[];EP=[];cur=''
for line in raw.splitlines():
    m=re.match(r'=== (p\d{3}) ===',line)
    if m: cur=m[1]; continue
    for ch in t2s(line):
        if '一'<=ch<='鿿': E.append(ch); EP.append(cur)
E=''.join(E)
def cols_items(path):
    it=load(path)
    if not it: return []
    it.sort(key=lambda a:a[0])
    import statistics
    ws=statistics.median(a[2] for a in it); cols=[];c=[it[0]]
    for a in it[1:]:
        if a[0]-c[-1][0]>ws*0.45: cols.append(c); c=[a]
        else: c.append(a)
    cols.append(c); seq=[]
    for c in reversed(cols): seq+=sorted(c,key=lambda a:a[1])
    return seq
out=[]
for r in A['pages']:
    if 'e_start' not in r: continue
    n=r['page']; seq=cols_items(os.path.join(S,'ocr',f'p{n:03d}.txt'))
    O=''.join(t2s(a[4]) for a in seq)
    s0=max(0,r['e_start']-60); seg=E[s0:r['e_end']+60]
    sm=difflib.SequenceMatcher(None,O,seg,autojunk=False)
    ops=sm.get_opcodes()
    for k,(tag,i1,i2,j1,j2) in enumerate(ops):
        if tag=='replace' and 1<=i2-i1<=2 and i2-i1==j2-j1 and 0<k<len(ops)-1 and ops[k-1][0]=='equal' and ops[k+1][0]=='equal' and ops[k-1][2]-ops[k-1][1]>=2 and ops[k+1][2]-ops[k+1][1]>=2:
            box=seq[i1]
            out.append({'scan':n,'e_page':EP[s0+j1],'e_pos':s0+j1,'ocr':O[i1:i2],'etext':seg[j1:j2],'ctx':seg[max(0,j1-6):j1]+'【'+seg[j1:j2]+'】'+seg[j2:j2+6],'box':[round(box[0]),round(box[1]),round(box[2]),round(box[3])]})
json.dump(out,open(os.path.join(S,'subst.json'),'w',encoding='utf8'),ensure_ascii=False,indent=0)
c=collections.Counter((x['etext'],x['ocr']) for x in out)
print(len(out)); print(c.most_common(80))
