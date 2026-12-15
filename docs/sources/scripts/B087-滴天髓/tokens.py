"""候选讹字清单：形近字族全部出现处＋低频字（全书≤2次）中 OCR 未印证者；定位到扫描页。"""
import json,os,re,sys,difflib,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ocrtext import page
from t2s import t2s
S=os.path.dirname(os.path.abspath(__file__))
A=json.load(open(os.path.join(S,'align.json'),encoding='utf8'))
raw=open(os.path.join(S,'txt','B087-pdf.txt'),encoding='utf8').read()
E=[];EP=[];ER=[];cur=''
off=0
for line in raw.splitlines(keepends=True):
    m=re.match(r'=== (p\d{3}) ===',line)
    if m: cur=m[1]; off+=len(line); continue
    for k,ch in enumerate(line):
        c2=t2s(ch)
        if '一'<=c2<='鿿': E.append(c2); EP.append(cur); ER.append(off+k)
    off+=len(line)
E=''.join(E)
# OCR 印证：每个扫描页的 equal 块覆盖到的 E 位置
conf={}; scanof={}
for r in A['pages']:
    if 'e_start' not in r: continue
    O=''.join(r['cols']); s0=max(0,r['e_start']-60); seg=E[s0:r['e_end']+60]
    for k in range(r['e_start'],r['e_end']): scanof.setdefault(k,r['page'])
    for b in difflib.SequenceMatcher(None,O,seg,autojunk=False).get_matching_blocks():
        for t in range(b.size): conf[s0+b.b+t]=r['page']
FAM='仁这了宫瞹蛙已末'
body_start=next(i for i,p in enumerate(EP) if p=='p002')
cnt=collections.Counter(E[body_start:])
toks=[]
for i in range(body_start,len(E)):
    ch=E[i]; fam=ch in FAM; rare=cnt[ch]<=2
    if not (fam or rare): continue
    if rare and not fam and i in conf: continue
    a=ER[i]; ctx=raw[max(0,a-12):a].replace('\n','')+'【'+raw[a]+'】'+raw[a+1:a+12].replace('\n','')
    toks.append({'pos':i,'e_page':EP[i],'ch':raw[a],'kind':'fam' if fam else 'rare','ocr_ok':i in conf,'scan':scanof.get(i),'ctx':ctx})
json.dump(toks,open(os.path.join(S,'tokens.json'),'w',encoding='utf8'),ensure_ascii=False,indent=0)
json.dump({'EP':EP,'ER':ER},open(os.path.join(S,'emap.json'),'w'))
print(len(toks),collections.Counter(t['kind'] for t in toks),sum(1 for t in toks if t['scan'] is None))
