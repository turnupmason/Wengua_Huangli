import re,sys
sys.stdout.reconfigure(encoding='utf-8')
src=open(sys.argv[1],encoding='utf-8-sig').read().split('\n')
for L in map(int,sys.argv[2:]):
  l=src[L-1298]
  print(L,' | '.join(l[max(0,m.start()-6):m.start()+1] for m in re.finditer('曰',l)))
