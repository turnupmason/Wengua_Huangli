# usage: python fix06.py 甲子 P=50 [J="a b"] [X=..] [Y=..] [S=..] [E=..] [B=1|0]
import sys
F='m06_src.txt'; L=open(F,encoding='utf-8').read().split('\n')
gz=sys.argv[1]; kv=dict(a.split('=',1) for a in sys.argv[2:])
i=next(k for k,l in enumerate(L) if l.startswith('## '+gz+' '))
j=next((k for k in range(i+1,len(L)) if L[k].startswith('## ')),len(L))
h=L[i].split()
if 'P' in kv: h[2]='p'+kv['P']
if 'H' in kv: h[3]=kv['H']
if 'B' in kv:
    h=[x for x in h if x!='BUYI']+(['BUYI'] if kv['B']=='1' else [])
L[i]=' '.join(h)
blk={l[0]:l[2:] for l in L[i+1:j] if l}
for k in 'JXYSE':
    if k in kv: blk[k]=kv[k]
L[i+1:j]=[f'{k} {blk[k]}' for k in 'JXYSE' if k in blk]
open(F,'w',encoding='utf-8').write('\n'.join(L))
print('\n'.join(L[i:i+1+len([k for k in 'JXYSE' if k in blk])]))
