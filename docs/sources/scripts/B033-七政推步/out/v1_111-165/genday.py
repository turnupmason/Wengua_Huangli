# prints 日分立成 rows in the printed convention (度分秒 for sun, 度分 for planets, 水星 宮 from 1宮 on) for given days; used only after visual verification
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rates import tot,D
CN='零一二三四五六七八九十'
def cn(n):
    if n<=10: return CN[n]+'日'
    if n<20: return '十'+(CN[n-10] if n>10 else '')+'日'
    t,u=divmod(n,10); return CN[t]+'十'+(CN[u] if u else '')+'日'
WD=['七土','一日','二月','三火','四水','五木','六金']
def main():
  for n in map(int,sys.argv[1:]):
    r=[cn(n),WD[n%7]]
    s=round(tot['sun']/D*n*3600); r.append(f"{s//3600}度{s%3600//60}分{s%60}秒")
    for k in ('sat','jup','mar','ven','mer'):
        m=round(tot[k]/D*n*60); d,mm=divmod(m,60)
        r.append(f"{d//30}宮{d%30}度{mm}分" if d>=30 else f"{d}度{mm}分")
    w=round(tot['apo']/D*n*3600*60); r.append(f"0分{w//60}秒{w%60}微")
    print(' '.join(r))
if __name__=='__main__': main()
