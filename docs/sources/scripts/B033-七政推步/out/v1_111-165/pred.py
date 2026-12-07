import json,sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chk import sec
def f(x,unit):
    x=round(x)%1296000
    s,d,m,ss=x//108000,x%108000//3600,x%3600//60,x%60
    if unit=='s': return f"{s}宮{d}度{m}分{ss}秒"
    if unit=='m': x=round(x/60)*60; return f"{x//108000}宮{x%108000//3600}度{x%3600//60}分"
    if unit=='dms': return f"{d+30*s}度{m}分{ss}秒"
# usage: pred.py page title n  -> uses rows in that fragment to get mean increment, predicts n more rows
t=[json.loads(l) for l in open('tables.jsonl',encoding='utf8')]
t=[x for x in t if x['page']==int(sys.argv[1]) and sys.argv[2] in x['title']][0]
units=sys.argv[4].split(',')
n=int(sys.argv[3]); rows=t['rows']
for c,u in enumerate(units):
    vals=[sec(r[c+2]) for r in rows]
    pr=[(b-a)%1296000 for a,b in zip(vals,vals[1:]) if a is not None and b is not None]; inc=sum(pr)/len(pr)
    print(t['columns'][c+2], ' '.join(f(vals[-1]+inc*k,u) for k in range(1,n+1)))
