import re,sys,io
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
src=open('../out/full/k11-15.txt',encoding='utf-8').read().split('\n')
for a,b in [(597,600),(635,637),(643,646),(647,649)]:
    print('==',a,b)
    out=[]
    for n in range(a,b+1):
        t=src[n-494]
        for m in re.finditer('曰',t):
            out.append(f'{n}:{t[max(0,m.start()-6):m.start()+5]}')
    print(' / '.join(out))
