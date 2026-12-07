# usage: m04_set.py 干支 FIELD value [FIELD value ...]  (FIELD in H J X Y N E Z)
import sys,re
f='C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3/m04_raw.txt'
L=open(f,encoding='utf-8').read().split('\n')
gz=sys.argv[1]; i=next(k for k,l in enumerate(L) if l.startswith('## '+gz+' '))
a=sys.argv[2:]
for j in range(0,len(a),2):
    k=next(k for k in range(i+1,i+8) if L[k].startswith(a[j]+': '))
    L[k]=a[j]+': '+a[j+1]
open(f,'w',encoding='utf-8').write('\n'.join(L))
