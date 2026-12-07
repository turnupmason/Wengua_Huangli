# prints 太陰經度日分立成 rows (printed convention: 羅計 as 分 only when <1度) for given days; used only after visual verification
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from moon import tot,D,f
from genday import cn, WD
for n in map(int,sys.argv[1:]):
    v=[f(tot[k]/D*n) for k in ('mean','elong2','anom','node')]
    nd=v[3]
    if n>1 and nd.startswith('0宮0度'): nd=nd[len('0宮0度'):]
    elif n>1 and nd.startswith('0宮'): nd=nd[2:]
    print(cn(n),WD[n%7][::-1],*v[:3],nd)
