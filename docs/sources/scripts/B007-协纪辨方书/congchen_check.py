import sys; sys.path.insert(0,'.')
from congchen_raw import R
Z='子丑寅卯辰巳午未申酉戌亥'; JC='建除满平定执破危成收开闭'
jian=lambda m:(m+1)%12   # month1->寅(2)
day=lambda zhi,m:(jian(m)+JC.index(zhi))%12
def seq(start,step): return lambda m:(Z.index(start)+step*(m-1))%12
def tri(t):  # by 三合 group of 月建
  g={0:'申子辰',4:'申子辰',8:'申子辰',2:'寅午戌',6:'寅午戌',10:'寅午戌',5:'巳酉丑',9:'巳酉丑',1:'巳酉丑',11:'亥卯未',3:'亥卯未',7:'亥卯未'}
  return lambda m: Z.index(t[g[jian(m)]])
def tbl(s): return lambda m: Z.index(s[m-1])
def season(s): return lambda m: Z.index(s[(m-1)//3])
F={
 '阳德':seq('戌',2),'阴德':seq('酉',-2),'六合':lambda m:(13-jian(m))%12,
 '驿马':tri({'寅午戌':'申','申子辰':'寅','巳酉丑':'亥','亥卯未':'巳'}),'天马':seq('午',2),
 '劫煞':tri({'寅午戌':'亥','申子辰':'巳','巳酉丑':'寅','亥卯未':'申'}),'灾煞':tri({'寅午戌':'子','申子辰':'午','巳酉丑':'卯','亥卯未':'酉'}),
 '月煞':tri({'寅午戌':'丑','申子辰':'未','巳酉丑':'辰','亥卯未':'戌'}),'月厌':seq('戌',-1),'厌对':seq('辰',-1),'六仪':seq('辰',-1),
 '月刑':lambda m:Z.index('巳子辰申午丑寅酉未亥卯戌'[m-1]),'月害':lambda m:Z.index('巳辰卯寅丑子亥戌酉申未午'[m-1]),
 '往亡':tbl('寅巳申亥卯午酉子辰未戌丑'),'临日':tbl('午亥申丑戌卯子巳寅未辰酉'),
 '王日':season('寅巳申亥'),'官日':season('卯午酉子'),'时德':season('午辰子寅'),
 '大时':tri({'寅午戌':'卯','亥卯未':'子','申子辰':'酉','巳酉丑':'午'}),
 '游祸':tbl('巳寅亥申'*3),'天吏':tbl('酉午卯子'*3),'九空':tbl('辰丑戌未'*3),'九坎':tbl('辰丑戌未卯子酉午寅亥申巳'),
 '四击':season('戌丑辰未'),'土符':tbl('丑巳酉寅午戌卯未亥辰申子'),'归忌':tbl('丑寅子'*4),'兵禁':tbl('寅子戌申午辰'*2),
 '天仓':seq('寅',-1),'五富':tbl('亥寅巳申'*3),'解神':tbl('申申戌戌子子寅寅辰辰午午'),'三合':None,
}
def five_xu(m): return {'春':'巳酉丑','夏':'申子辰','秋':'亥卯未','冬':'寅午戌'}['春夏秋冬'[(m-1)//3]]
bad=[];seen={}
for jc,mm in R.items():
  for m,s in mm.items():
    d=day(jc,m)
    for n in s.split():
      q=n.endswith('?');n=n.rstrip('?')
      seen.setdefault(n,{}).setdefault(m,set()).add(Z[d])
      if n=='三合': ok= (d-jian(m))%12 in (4,8)
      elif n=='五虚': ok= Z[d] in five_xu(m)
      elif n=='母仓': ok= Z[d] in ['亥子','寅卯','辰戌丑未','申酉'][(m-1)//3] or (m%3==0 and Z[d] in '巳午')
      elif n in F and F[n]: ok= F[n](m)==d
      else: continue
      if not ok: bad.append((jc,m,Z[d],n+('?' if q else '')))
print('mismatch vs assumed formula:',len(bad))
for b in bad: print(' ',b)
for n in ['守日','相日','民日','兵吉','天贼','大煞']:
  print(n,{m:''.join(sorted(v)) for m,v in sorted(seen.get(n,{}).items())})

def score(jc,cells):
  bad=0
  for m,s in cells.items():
    d=day(jc,m)
    for n in s.split():
      n=n.rstrip('?')
      if n=='三合': ok=(d-jian(m))%12 in (4,8)
      elif n=='五虚': ok=Z[d] in five_xu(m)
      elif n=='母仓': ok= Z[d] in ['亥子','寅卯','辰戌丑未','申酉'][(m-1)//3] or (m%3==0 and Z[d] in '巳午')
      elif n in F and F[n]: ok=F[n](m)==d
      else: continue
      bad+= not ok
  return bad
if __name__=='__main__':
  for jc in R:
    res=[(score(jc,{(m-1+s)%12+1:v for m,v in R[jc].items()}),s) for s in range(12)]
    rev=[(score(jc,{(s-m)%12+1:v for m,v in R[jc].items()}),'rev',s) for s in range(12)]
    print(jc,sorted(res)[:2],sorted(rev)[:1])
