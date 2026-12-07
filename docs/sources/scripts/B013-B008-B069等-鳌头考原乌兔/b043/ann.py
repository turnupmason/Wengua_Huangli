import json,collections
g=json.load(open('shiqin_raw.json',encoding='utf8'))
FD=dict(zip('子丑寅卯辰巳午未申酉戌亥','虚斗室女箕房角张鬼觜胃壁'))
c=collections.Counter(); miss=[]
for y,grid in g.items():
    for br,cells in grid.items():
        for x,n in cells:
            c[n]+=1
            isfd = FD[br]==x; isaj = x in '亢牛娄鬼'
            if isfd and not n.startswith('伏'): miss.append(('伏断未注',y,br,x,n))
            if not isfd and n.startswith('伏'): miss.append(('注伏非伏断',y,br,x,n))
            if isaj and not (n.startswith('暗')) : miss.append(('暗金未注',y,br,x,n))
            if not isaj and n.startswith('暗'): miss.append(('注暗非金',y,br,x,n))
print(c.most_common())
for m in miss: print(m)
# per branch: notes by xiu across yuan
by=collections.defaultdict(set)
for y,grid in g.items():
    for br,cells in grid.items():
        for x,n in cells: by[(br,x)].add(n)
for k,v in sorted(by.items()):
    if len(v)>1: print(k,v)
