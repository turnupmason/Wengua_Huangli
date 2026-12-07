import re,sys
sys.stdout.reconfigure(encoding='utf-8')
f,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); keys=sys.argv[4].split(',')
L=open(f,encoding='utf8').read().split('\n')
for n in range(a,b+1):
    t=L[n-1].split('\t',1)[1]
    for s in re.split('(?<=[。？！])',t):
        if any(k in s for k in keys): print(n,s)
