# Generate B050 吉凶神定局 (书页59-65) from the book's own rules, for cell-by-cell check against the scan.
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
gi={c:i for i,c in enumerate(G)};zi={c:i for i,c in enumerate(Z)}
NY={'金':'金'}
gn=dict(zip(G,[9,8,7,6,5,9,8,7,6,5]));zn=dict(zip(Z,[9,8,7,6,5,4,9,8,7,6,5,4]))
E={1:'水',6:'水',2:'火',7:'火',3:'木',8:'木',4:'金',9:'金',5:'土',0:'土'};M={'金':'金','木':'木','水':'火','火':'土','土':'水'}
def nayin(i):
    j=i-i%2;a=(G[j%10],Z[j%12]);b=(G[(j+1)%10],Z[(j+1)%12])
    return M[E[(gn[a[0]]+zn[a[1]]+gn[b[0]]+zn[b[1]])%10]]
SH=['申子辰','寅午戌','巳酉丑','亥卯未']
def grp(z): return next(s for s in SH if z in s)
LIU={a:b for a,b in ['子丑','丑子','寅亥','亥寅','卯戌','戌卯','辰酉','酉辰','巳申','申巳','午未','未午']}
GUI=dict(zip(G,['丑未','子申','亥酉','亥酉','丑未','子申','丑未','午寅','巳卯','巳卯']))
SHENG=dict(zip(G,'亥午寅酉寅酉巳子申卯'));WANG=dict(zip(G,'卯寅午巳午巳酉申子亥'));LU=dict(zip(G,'寅卯巳午巳午申酉亥子'))
MA={'申子辰':'寅','寅午戌':'申','巳酉丑':'亥','亥卯未':'巳'}
SHA={'申子辰':'未','寅午戌':'丑','巳酉丑':'辰','亥卯未':'戌'}
XING={}
for a,b in ['子卯','丑戌','戌未','寅巳','巳申']: XING.setdefault(a,'');XING[a]+=b;XING.setdefault(b,'');XING[b]+=a
for s in '辰午酉亥': XING[s]=s
REN={'甲':'卯酉','庚':'卯酉','乙':'辰戌','辛':'辰戌','丙':'子午','戊':'子午','壬':'子午','丁':'丑未','己':'丑未','癸':'丑未'}
HT={'未':'申子辰全','丑':'寅午戌全','辰':'巳酉丑全','戌':'亥卯未全'}
rows=[]
for i in range(60):
    g,z=G[i%10],Z[i%12]
    sg=grp(z)
    r=[g+z+nayin(i), sg.replace(z,''), LIU[z], GUI[g],
       ''.join(x for x in G if z in GUI[x]), ''.join(x for x in G if SHENG[x]==z), SHENG[g],
       ''.join(x for x in G if WANG[x]==z), WANG[g], ''.join(x for x in G if LU[x]==z), LU[g],
       next((s for s,m in MA.items() if m==z),''), MA[sg], Z[(zi[z]+6)%12], SHA[sg], HT.get(z,''), XING[z], REN[g]]
    rows.append(r)
H=['本命','三合','六合','堆贵','进贵','进长生','堆长生','进旺','堆旺','进禄','堆禄','进马','堆马','相冲','三杀','回头贡杀','三刑','箭刃']
import sys
if __name__=='__main__':
    print('| '+' | '.join(H)+' |');print('|'+'---|'*len(H))
    for r in rows: print('| '+' | '.join(x if x else '—' for x in r)+' |')
