import json,collections,sys
R=[json.loads(l) for l in open('B085-tianyun-720.jsonl',encoding='utf-8')]
M=['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
B='子丑寅卯辰巳午未申酉戌亥';S='甲乙丙丁戊己庚辛壬癸'
# per month: available day gz (with lists), group branches with lists, note-only groups
avail={m:set() for m in M}; gl={m:set() for m in M}; gnote={m:{} for m in M}; dnote={m:{} for m in M}
occ=collections.defaultdict(lambda:{m:{'g':set(),'d':set(),'gk':set(),'dk':set()} for m in M})
for r in R:
    m=r['month']
    if r['type']=='group':
        br=r['group'][1]
        if 'ji' in r or 'xiong' in r: gl[m].add(br)
        if 'note' in r and not ('ji' in r or 'xiong' in r): gnote[m][r['group']]=r['note']
        for k in ('ji','xiong'):
            for n in r.get(k,[]): occ[n][m]['g'].add(br); occ[n][m]['gk'].add(k)
    elif r['type']=='day':
        if 'ji' in r or 'xiong' in r: avail[m].add(r['gz'])
        else: dnote[m][r['gz']]=r.get('note','')
        for k in ('ji','xiong'):
            for n in r.get(k,[]): occ[n][m]['d'].add(r['gz']); occ[n][m]['dk'].add(k)
def gzsort(s): return sorted(s,key=lambda g:(B.index(g[1]),S.index(g[0])))
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    names=sys.argv[1:]
    for n in names:
        print('==',n)
        for m in M:
            o=occ[n][m]
            if o['g'] or o['d']:
                print(f" {m}: G[{''.join(sorted(o['g'],key=B.index))}] D[{' '.join(gzsort(o['d']))}] {'/'.join(sorted(o['gk']|o['dk']))}")
