# 玄空飞星：每山每运 向首/中宫/坐山 的 山星向星 与 卦（山星为下卦，向星为上卦）
import json,sys
T={1:'坎',2:'坤',3:'震',4:'巽',6:'乾',7:'兑',8:'艮',9:'离'}
# 64卦：key=(上,下)
G={}
names="""乾乾乾 坤坤坤 坎震屯 艮坎蒙 坎乾需 乾坎讼 坤坎师 坎坤比 巽乾小畜 乾兑履 坤乾泰 乾坤否 乾离同人 离乾大有 坤艮谦 震坤豫 兑震随 艮巽蛊 坤兑临 巽坤观 离震噬嗑 艮离贲 艮坤剥 坤震复 乾震无妄 艮乾大畜 艮震颐 兑巽大过 坎坎坎 离离离 兑艮咸 震巽恒 乾艮遯 震乾大壮 离坤晋 坤离明夷 巽离家人 离兑睽 坎艮蹇 震坎解 艮兑损 巽震益 兑乾夬 乾巽姤 兑坤萃 坤巽升 兑坎困 坎巽井 兑离革 离巽鼎 震震震 艮艮艮 巽艮渐 震兑归妹 震离丰 离艮旅 巽巽巽 兑兑兑 巽坎涣 坎兑节 巽兑中孚 震艮小过 坎离既济 离坎未济"""
for w in names.split(): G[(w[0],w[1])]=w[2:]
pal={'坎':1,'坤':2,'震':3,'巽':4,'中':5,'乾':6,'兑':7,'艮':8,'离':9}
mts={1:['壬','子','癸'],8:['丑','艮','寅'],3:['甲','卯','乙'],4:['辰','巽','巳'],9:['丙','午','丁'],2:['未','坤','申'],7:['庚','酉','辛'],6:['戌','乾','亥']}
yang=set('壬寅甲巽巳丙坤申庚乾亥艮'); # 阳山
where={m:(p,i) for p,l in mts.items() for i,m in enumerate(l)}
path=[5,6,7,8,9,1,2,3,4]
def fly(c,fwd):
    s={}
    for k,p in enumerate(path): s[p]=((c-1+(k if fwd else -k))%9)+1
    return s
opp={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4}
def chart(zuo,yun,ji5=None):
    p,i=where[zuo]; xp=opp[p]; xiang=mts[xp][i]
    yp=fly(yun,True)
    def star(pp):
        n=yp[pp]
        q=n if n!=5 else (ji5 if ji5 else yun)
        m=mts[q][i] if q!=5 else None
        return fly(n, m in yang)
    s=star(p); x=star(xp)
    return p,xp,s,x,xiang
def gua(a,b,j):
    # a 山星(下) b 向星(上)；5 用寄宫
    A=T[a] if a!=5 else T[j]; B=T[b] if b!=5 else T[j]
    return G[(B,A)]

def gua5(a,b,yun,zp,xp):
    A=T[a] if a!=5 else T[yun if yun!=5 else zp]
    B=T[b] if b!=5 else T[yun if yun!=5 else xp]
    return G[(B,A)]
if __name__=='__main__':
    for zuo in sys.argv[1:]:
        print('==',zuo)
        for yun in range(1,10):
            p,xp,s,x,xi=chart(zuo,yun)
            print(yun,' '.join(f'{s[pp]}{x[pp]}{gua5(s[pp],x[pp],yun,p,xp)}' for pp in (xp,5,p)), (T[yun] if yun!=5 else T[xp]+T[p]))
