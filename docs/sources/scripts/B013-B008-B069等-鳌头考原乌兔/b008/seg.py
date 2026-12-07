import re,sys
t=open(sys.argv[1],encoding='utf8').read()
t='\n'.join(l.split('\t',1)[1] for l in t.split('\n'))
segs=[s for s in re.split(r'　{2,}|\n',t) if s.strip()]
open(sys.argv[2],'w',encoding='utf8').write('\n'.join(f'[{i}] {s}' for i,s in enumerate(segs)))
print(len(segs))
