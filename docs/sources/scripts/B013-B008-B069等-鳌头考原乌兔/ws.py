G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
path=[5,6,7,8,9,1,2,3,4]
name={1:'坎',2:'坤',3:'震',4:'巽',5:'中',6:'乾',7:'兑',8:'艮',9:'离'}
def star(y): return ((9-(y-2000)-1)%9)+1
def where5(c):
    for k,p in enumerate(path):
        if ((c-1+k)%9)+1==5: return p
lishi={**{z:'巽' for z in '寅卯辰'},**{z:'坤' for z in '巳午未'},**{z:'乾' for z in '申酉戌'},**{z:'艮' for z in '亥子丑'}}
for yun in range(1,10):
    s=1864+20*(yun-1); hits=[]
    for y in range(s,s+20):
        gz=G[(y-4)%10]+Z[(y-4)%12]
        if name[where5(star(y))]==lishi[gz[1]]: hits.append(f'{gz}{y}')
    print(yun,hits)
