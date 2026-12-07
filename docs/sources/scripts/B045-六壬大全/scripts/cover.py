import re,sys,glob,os
S=sys.argv[1]
nonempty={int(l.split('\t',1)[0]) for l in open(S+'/b045.txt',encoding='utf-8')}
ranges={'p01':(0,879),'p02':(880,1501),'p03':(1502,1788),'p04':(1789,2653),'p05':(2654,3299),'p06':(3300,3999),'p07':(4000,4699),'p08':(4700,5565),'p09':(5566,5892),'p10':(5892,6129)}
allcov=set()
for f in sorted(glob.glob(S+'/notes2/p*.md')):
    k=os.path.basename(f)[:3]; a,b=ranges[k]
    t=open(f,encoding='utf-8').read()
    cov=set(); rows=0; doubt=t.count('字缺')+t.count('存疑')
    for m in re.finditer(r'^\|\s*(\d{1,4})(?:\s*[–\-~～]\s*(\d{1,4}))?\s*\|',t,re.M):
        x=int(m[1]); y=int(m[2]) if m[2] else x
        if y>=x and y-x<400: cov|=set(range(x,y+1)); rows+=1
    need={n for n in nonempty if a<=n<=b}
    miss=sorted(need-cov); allcov|=cov
    def comp(s):
        out=[];
        for n in s:
            if out and n==out[-1][1]+1: out[-1][1]=n
            else: out.append([n,n])
        return ','.join(f'{x}' if x==y else f'{x}-{y}' for x,y in out)
    print(f'{k} {a}-{b} 行{rows} 段{len(need)} 缺{len(miss)} 存疑词{doubt} 字{len(t)}', comp(miss)[:300])
print('全书缺', len(nonempty-allcov))
