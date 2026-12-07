from books import *
X=json.load(open(D+'B007-p269-305.json',encoding='utf-8'))
LIUHE=dict(zip(ZHI,'丑子亥戌酉申未午巳辰卯寅'))
SANHE=['申子辰','亥卯未','寅午戌','巳酉丑']
def chong(a,b): return (ZHI.index(a)+6)%12==ZHI.index(b)
LU=dict(zip(GAN,'寅卯巳午巳午申酉亥子'))
GUI={'甲':'丑未','戊':'丑未','庚':'丑未','乙':'子申','己':'子申','丙':'亥酉','丁':'亥酉','壬':'卯巳','癸':'卯巳','辛':'午寅'}
MA={**{z:'寅' for z in '申子辰'},**{z:'申' for z in '寅午戌'},**{z:'亥' for z in '巳酉丑'},**{z:'巳' for z in '亥卯未'}}
XING=dict(zip(ZHI,'卯戌巳子辰申午丑寅酉未亥'))
def hgan(dg,i): return GAN[(GAN.index('甲丙戊庚壬'[GAN.index(dg)%5])+i)%10]
KE={'木':'土','土':'水','水':'火','火':'金','金':'木'}
WX=dict(zip(GAN,'木木火火土土金金水水'))
def wubuyu_gan(dg,i):
    hg=hgan(dg,i); return KE[WX[hg]]==WX[dg] and GAN.index(hg)%2==GAN.index(dg)%2
def xunkong(gz):
    i=(ZHI.index(gz[1])-GAN.index(gz[0]))%12; return ZHI[(i+10)%12]+ZHI[(i+11)%12]
def jielu(dg,i): return hgan(dg,i) in '壬癸'
def zongjing(gz,i):
    """宗镜/协纪卷三十四 用时法（不含时冲月建太岁）：返回 good,bad 列表"""
    dg,dz=gz; h=ZHI[i]; good=[];bad=[]
    wby=wubuyu_gan(dg,i)
    if h==dz and not wby: good.append('建')
    if LIUHE[dz]==h: good.append('六合')
    if h!=dz and any(dz in s and h in s for s in SANHE): good.append('三合')
    if LU[dg]==h: good.append('禄')
    if h in GUI[dg]: good.append('贵')
    if MA[dz]==h: good.append('马')
    if chong(dz,h): bad.append('破(大凶)')
    if wby: bad.append('五不遇(次凶)')
    if XING[dz]==h: bad.append('刑(次凶)')
    if h in xunkong(gz): bad.append('旬空(次凶)')
    return good,bad
# 乌兔经 日上起时
WUTU_START={'甲':(1,1),'己':(1,1),'丁':(9,1),'壬':(9,1),'戊':(5,1),'癸':(5,1),'乙':(7,-1),'庚':(7,-1),'丙':(3,-1),'辛':(3,-1)}
def wutu(dg,i):
    s,dr=WUTU_START[dg]; p=(s-1+dr*i)%9+1
    return {8:'太阳',2:'太阴',1:'水',3:'木',7:'金',4:'计都',5:'土',6:'罗睺',9:'火'}[p]
