import sys
sys.stdout.reconfigure(encoding='utf-8')
L=open('suwen.txt',encoding='utf8').read().split('\n')
for n in range(335,406):
    t=L[n-1].split('\t',1)[1]
    if len(t)<70: print(n,repr(t))
