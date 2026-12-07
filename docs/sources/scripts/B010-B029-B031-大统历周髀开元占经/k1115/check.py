import re,sys,io
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
src=open('../out/full/k11-15.txt',encoding='utf-8').read().split('\n')
def line(n): return src[n-494]
md=''.join(open(p,encoding='utf-8').read() for p in ['p11.md','p12.md','p13a.md','p13b.md','p14.md','p15a.md','p15b.md'])
secs=re.split(r'\n(?=### )',md)
tot_r=tot_y=tot_q=0
for s in secs:
    m=re.match(r'### (.+?)（全文行 (\d+)–(\d+)）',s)
    if not m: continue
    a,b=int(m.group(2)),int(m.group(3))
    rows=0
    for r in s.split('\n'):
        mm=re.match(r'\| (\d+)(?:–(\d+))? \| (\d{3})',r)
        if mm: rows+= (int(mm.group(2))-int(mm.group(1))+1) if mm.group(2) else 1
    y=sum(line(n).count('曰') for n in range(a,b+1))
    q=s.count('存疑')
    tot_r+=rows;tot_y+=y;tot_q+=q
    print(f'{m.group(1)}|{a}-{b}|rows={rows}|yue={y}|cunyi={q}')
print('TOTAL',tot_r,tot_y,tot_q)
