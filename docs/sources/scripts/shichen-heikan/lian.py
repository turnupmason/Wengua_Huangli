from books import *
import re
def zs(s): return set(c for c in s.replace('己','巳') if c in ZHI)
xj=json.load(open(D+'B007-j35.json',encoding='utf-8'))['tables'][29]['rows']
yj={r[0][:2]:r[1] for r in json.load(open(D+'B078-j12b-13.json',encoding='utf-8'))['tables'][31]['rows']}
yj['丁丑']=yj.pop('丁巳',None) or yj.get('丁丑')
c=json.load(open(D+'B081-jiaqu-anzang.json',encoding='utf-8'))['dalian_hours']
print(str(c)[:300])
at=json.load(open(D+'B013-v7-shijia.json',encoding='utf-8'))['sixty_day_hour_table']['days']
atl={}
for d in at:
    m=re.search(r'殮棺利(.+?)時',d['day_notes']); 
    if m: atl[d['day']]=m.group(1)
print('鳌头殓棺 有',len(atl))
def comp(A,B,na,nb):
    Sa={(d,z) for d,v in A.items() for z in zs(v)}; Sb={(d,z) for d,v in B.items() for z in zs(v)}
    print(na,nb,'Jaccard %.2f'%(len(Sa&Sb)/len(Sa|Sb)), 'days same',sum(1 for d in A if d in B and zs(A[d])==zs(B[d])),'/',len(set(A)&set(B)))
comp(xj,yj,'协纪入殓','永吉大殓'); comp(xj,atl,'协纪入殓','鳌头殓棺'); comp(yj,atl,'永吉大殓','鳌头殓棺')
