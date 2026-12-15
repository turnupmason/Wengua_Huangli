# 乌兔太阳起日/起时/到方 —— 按书推法实现并用书中例题自检
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
def idx(gz): 
    for i in range(60):
        if G[i%10]+Z[i%12]==gz: return i
YANG=set('甲己丁壬戊癸')
GUA={'子':1,'丑':8,'寅':8,'卯':3,'辰':4,'巳':4,'午':9,'未':2,'申':2,'酉':7,'戌':6,'亥':6}
STAR={1:'水星',2:'太阴',3:'木星',4:'计都',5:'土星',6:'罗睺',7:'金星',8:'太阳',9:'火星'}
def step(n,k): return ((n-1+k)%9)+1
def month_stars(shuo):
    i=idx(shuo)
    if shuo[1]=='卯':
        start=1   # 变格：朔日即卯日，坎一起数
    else:
        j=i
        while Z[j%12]!='卯': j-=1      # 朔前最近卯日
        d=i-j; s=1 if G[j%10] in YANG else -1
        start=GUA[Z[(0+s*d)%12]]        # 截法图：卯日在子，阳顺阴逆数到朔日
    s=1 if shuo[0] in YANG else -1
    return [(G[(i+k)%10]+Z[(i+k)%12], step(start,s*k)) for k in range(30)]
HOUR0={'甲':1,'己':1,'丁':9,'壬':9,'戊':5,'癸':5,'丙':3,'辛':3,'乙':7,'庚':7}
def hour_stars(gan):
    s=1 if gan in YANG else -1
    return {Z[h]:step(HOUR0[gan],s*h) for h in range(12)}
# 例题
m=month_stars('丁亥'); assert [g for g,n in m if n==8]==['癸巳','壬寅','辛亥'], m
m=month_stars('乙丑'); assert m[0][1]==8 and m[9]==('甲戌',8) and m[6]==('辛未',2)
m=month_stars('戊戌'); assert dict(m)['壬寅']==8 and dict(m)['辛亥']==8 and dict(m)['庚申']==8
assert [g for g,n in m if n==2]==['乙巳','甲寅','癸亥']
m=month_stars('辛未'); assert dict(m)['丙子']==8 and m[14]==('乙酉',8)
h=hour_stars('乙'); assert h['申']==8 and h['巳']==2
for gan,t in {'甲':'未','己':'未','丁':'申','壬':'申','乙':'申','庚':'申','丙':'辰','辛':'辰','戊':'卯','癸':'卯'}.items():
    assert [z for z,n in hour_stars(gan).items() if n==8]==[t], gan
for gan,t in {'甲':['丑','戌'],'己':['丑','戌'],'丙':['丑','戌'],'辛':['丑','戌'],'乙':['巳'],'庚':['巳'],'丁':['寅','亥'],'壬':['寅','亥'],'戊':['午'],'癸':['午']}.items():
    assert [z for z,n in hour_stars(gan).items() if n==2]==t, (gan,[z for z,n in hour_stars(gan).items() if n==2])
# 太阳到方
JIE={'冬至':(1,1),'立春':(8,1),'春分':(3,1),'立夏':(4,1),'夏至':(9,-1),'立秋':(2,-1),'秋分':(7,-1),'立冬':(6,-1)}
NINE=['土','金','炁','罗','孛','日','月','计','木']
def daofang(jie,gz):
    st,s=JIE[jie]; p=step(st,s*idx(gz))
    return {NINE[k]:step(p,s*k) for k in range(9)}
assert daofang('冬至','丁丑')=={'土':5,'金':6,'炁':7,'罗':8,'孛':9,'日':1,'月':2,'计':3,'木':4}
assert daofang('秋分','丁丑')['土']==3
print('all ok'); print(daofang('秋分','丁丑'))
