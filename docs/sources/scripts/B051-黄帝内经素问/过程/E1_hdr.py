import json,re,glob,os
K='docs/knowledge/yunqi/B051'
rng={}
for f in sorted(glob.glob(K+'/*.md')):
    t=open(f,encoding='utf-8').read()
    first=t.split('\n')[0]
    m=re.findall(r'段 (\d+)[–-](\d+)',first)
    nums=[int(x) for x in re.findall(r'### 段 (\d+)',t)]
    lines=t.split('\n')
    hdr='\n'.join(l for l in lines[:15] if l.startswith('>') or l.startswith('本文件机读表') or '机读表' in l)
    rng[f]=(min(nums),max(nums),hdr,t)
for j in sorted(glob.glob('docs/sources/data/B051-*.json')):
    d=json.load(open(j));name=os.path.basename(j)[:-5]
    if name=='B051-pianmu': continue
    segs=set()
    for r in d.get('rows',[]):
        v=r.get('段')
        if isinstance(v,int): segs.add(v)
        elif isinstance(v,list): segs.update(x for x in v if isinstance(x,int))
    if not segs:
        segs=set(int(x) for x in re.findall(r'段 (\d+)',d.get('_source','')))
    files=[f for f,(a,b,h,t) in rng.items() if any(a<=s<=b for s in segs)]
    for f in files:
        a,b,h,t=rng[f]
        short=name.replace('B051-','')
        if short not in h:
            print('MISSING-HDR',os.path.basename(f),name,sorted(s for s in segs if a<=s<=b)[:8], 'inbody' if short in t else '')
