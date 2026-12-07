import re,sys
sys.stdout.reconfigure(encoding='utf-8')
src=open(sys.argv[1],encoding='utf-8-sig').read().split('\n')
y={i+1298:l.count('曰') for i,l in enumerate(src)}
md=open(sys.argv[2],encoding='utf-8').read().split('\n')
secs=[];cur=None
for l in md:
  if l.startswith('### '):
    m=re.search(r'全文行 (\d+)[–-](\d+)',l); cur=[l[4:],int(m[1]),int(m[2]),0,0]; secs.append(cur)
  elif cur and re.match(r'^\| \d+[a-f]? \| \d{4}',l):
    cur[3]+=1
  if cur and l.startswith('|') and '存疑' in l: cur[4]+=l.count('存疑')
tot=[0,0,0]
for s in secs:
  u=sum(y.get(i,0) for i in range(s[1],s[2]+1)); print(s[3],u,s[4],s[0][:40]); tot[0]+=s[3];tot[1]+=u;tot[2]+=s[4]
print('TOTAL',tot)
