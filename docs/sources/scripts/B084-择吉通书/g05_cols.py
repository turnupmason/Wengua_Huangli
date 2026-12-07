import sys
for y in sys.argv[1:]:
    cur=None; rows=[]
    def dump():
        if not cur: return
        c=list(zip(*[r.split('|') for r in rows]))
        print(cur, rows[0].split('|')[0],'..',rows[-1].split('|')[0], len(rows))
        for i,name in [(1,'wk'),(3,'gz'),(4,'wx'),(5,'jc'),(6,'xiu'),(7,'zi')]:
            print(' ',name,' '.join(c[i]) if i in(3,7) else ''.join(c[i]))
        for r in rows:
            f=r.split('|')
            if f[8]: print('  JQ',f[0],f[8])
    for line in open(f'expected/{y}.txt',encoding='utf-8'):
        line=line.strip()
        if line.startswith('## '): dump(); cur=line[3:]; rows=[]
        elif line[:2] in('19','20') and '|' in line: rows.append(line)
    dump()
