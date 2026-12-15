import sys
P={}
for l in open('/private/tmp/claude-501/s/346655218260/scratchpad/B051/paras.tsv',encoding='utf8'):
    n,t=l.rstrip('\n').split('\t',1); P[int(n)]=t
n=int(sys.argv[1]); a=int(sys.argv[2]); b=int(sys.argv[3]) if len(sys.argv)>3 else a+700
t=P[n]
print(f'[{n}] len={len(t)} {a}-{b}')
print(t[a:b])
