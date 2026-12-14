"""把 Windows OCR 的逐字坐标还原成竖排阅读顺序（右→左列，列内上→下；双行小注先右后左），转简体。"""
import re,statistics,sys,json,os
sys.path.insert(0,os.path.dirname(__file__))
from t2s import t2s
HAN=re.compile(r'[一-鿿]')
def load(path):
    it=[]
    for line in open(path,encoding='utf-8-sig'):
        for tok in line.split():
            m=re.match(r'(.+)@(-?\d+),(-?\d+),(\d+),(\d+)$',tok)
            if not m: continue
            t,x,y,w,h=m[1],*map(int,m.groups()[1:])
            for k,ch in enumerate(t):  # 多字词按高度均分
                if HAN.match(ch): it.append([x+w/2, y+h*(k+0.5)/len(t), w, h/len(t), ch])
    return it
def columns(it):
    if not it: return []
    it.sort(key=lambda a:a[0])
    ws=statistics.median(a[2] for a in it)
    cols=[];cur=[it[0]]
    for a in it[1:]:
        if a[0]-cur[-1][0] > ws*0.45: cols.append(cur); cur=[a]
        else: cur.append(a)
    cols.append(cur)
    out=[]
    for c in reversed(cols):
        c.sort(key=lambda a:a[1]); out.append(''.join(a[4] for a in c))
    return out
def page(path):
    return [t2s(c) for c in columns(load(path))]
if __name__=='__main__':
    for c in page(sys.argv[1]): print(c)
