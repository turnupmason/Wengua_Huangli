import re, json, sys
S=sys.argv[1]
Z='子丑寅卯辰巳午未申酉戌亥'
L={}
for l in open(S+'/b045.txt',encoding='utf-8'):
    n,t=l.rstrip('\n').split('\t',1); L[int(n)]=t.translate(str.maketrans('徳竒鳯逰','德奇凤游'))
fix=str.maketrans({'己':'巳','已':'巳','夘':'卯','戍':'戌'})
# --- 逐月 table 段178-487
months=['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
table={m:{z:[] for z in Z} for m in months}
cur=None; zhi=None
for n in range(178,488):
    t=L.get(n,'')
    if t in months: cur=t; zhi=None; continue
    toks=t.replace('[','').split()
    if toks and len(toks[0])==1 and toks[0] in Z: zhi=toks[0]; toks=toks[1:]
    if cur and zhi: table[cur][zhi]+= [x for x in toks if x]
# --- formula rules 段79-176 (月神煞, 正月起)
def expand(spec):
    spec=spec.translate(fix)
    m=re.match(r'^([子丑寅卯辰巳午未申酉戌亥])([顺逆])十二',spec)
    if m:
        i=Z.index(m[1]); d=1 if m[2]=='顺' else -1
        return [Z[(i+d*k)%12] for k in range(12)]
    m=re.match(r'^([子丑寅卯辰巳午未申酉戌亥])顺六阳',spec)
    if m:
        i=Z.index(m[1]); return [Z[(i+2*k)%12] for k in range(12)]
    m=re.match(r'^春(.)夏(.)秋(.)冬(.)',spec.replace('、','').replace(' ',''))
    if m: return [m[1]]*3+[m[2]]*3+[m[3]]*3+[m[4]]*3
    m=re.match(r'^春(..)夏(..)秋(..)冬(..)',spec)
    if m: return [m[1]]*3+[m[2]]*3+[m[3]]*3+[m[4]]*3
    m=re.match(r'^([^\s三]{4})三轮',spec)
    if m: return list(m[1])*3
    m=re.match(r'^(正|二).*',spec)
    s=re.sub(r'[^子丑寅卯辰巳午未申酉戌亥甲乙丙丁戊庚辛壬癸坤乾艮巽]','',spec)
    if len(s)>=12: return list(s[:12])
    return None
rules={}
names_re=r'^([\u4e00-\u9fff、]+?)(?=(?:正月|春|[子丑寅卯辰巳己午未申酉戌亥甲乙丙丁戊庚辛壬癸坤]))'
for n in range(79,177):
    t=L[n]
    m=re.match(r'^((?:[\u4e00-\u9fff]{2}、)*[\u4e00-\u9fff]{2})(.*)$',t)
    if not m: continue
    names=m[1].split('、'); spec=m[2]
    if names[0]=='福星': continue
    if spec.startswith('正'):  # 月鬼 正午、二辰...
        v=re.findall(r'[子丑寅卯辰巳午未申酉戌亥]',spec.translate(fix))
        vals=v if len(v)==12 else None
    else: vals=expand(spec)
    for nm in names: rules[nm]={'段':n,'原式':spec,'正月起':vals}
# --- cross check
rep=[]
for nm,r in rules.items():
    v=r['正月起']
    if not v: rep.append(f'{nm}(段{r["段"]}) 未能展开: {r["原式"]}'); continue
    bad=[]
    for i,m in enumerate(months):
        hits=[z for z in Z if nm in table[m][z]]
        want=v[i] if v[i] in Z else None
        if want is None: continue
        if hits!=[want]: bad.append(f'{m}:式{want}/表{"".join(hits) or "无"}')
    found=any(nm in table[m][z] for m in months for z in Z)
    r['逐月表核对']='一致' if not bad else ('逐月表无此名' if not found else '；'.join(bad))
json.dump({'rules':rules,'table':table},open(S+'/shensha_raw.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
for nm,r in rules.items(): print(nm, r['段'], ''.join(r['正月起'] or ['?']), '|', r.get('逐月表核对',''))
print('\n'.join(rep))
