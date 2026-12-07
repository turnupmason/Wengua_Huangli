import sys
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
path=[5,6,7,8,9,1,2,3,4]
off={p:k for k,p in enumerate(path)}
def at(c,p): return ((c-1+off[p])%9)+1
def ystar(y): return ((9-(y-2000)-1)%9)+1
first={'子午卯酉':8,'辰戌丑未':5,'寅申巳亥':2}
def mstar(g,m): return ((first[g]-1-(m-1))%9)+1
lay=[[4,9,2],[3,5,7],[8,1,6]]
def board(Y,g):
    out=[]
    for row in lay:
        bigs=' '.join(f'  {at(Y,p)}      ' for p in row); out.append(bigs)
        for r in range(3):
            out.append(' | '.join(''.join(str(at(mstar(g,(3-c)*3+r+1),p)) for c in range(4)) for p in row))
    return '\n'.join(out)
def years(Y):
    res={}
    for yuan,s in (('上元',1864),('中元',1924),('下元',1984)):
        res[yuan]=[G[(y-4)%10]+Z[(y-4)%12]+str(y) for y in range(s,s+60) if ystar(y)==Y]
    return res
if __name__=='__main__':
    Y=int(sys.argv[1]); g=sys.argv[2]
    print(years(Y)); print(board(Y,g))
