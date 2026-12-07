import json,sys
sys.stdout.reconfigure(encoding='utf-8')
d=json.load(open(sys.argv[1],encoding='utf-8'))
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥';JZ={G[i%10]+Z[i%12] for i in range(60)}
bad=[]
def walk(x,p):
  if isinstance(x,list):
    for v in x: walk(v,p)
  elif isinstance(x,dict):
    for k,v in x.items(): walk(v,p+'/'+k)
  elif isinstance(x,str) and len(x)==2 and x[0] in G and x[1] in Z and x not in JZ: bad.append((p,x))
walk(d,'')
print('bad',bad)
