import sys
D=10631
# 30-year steps from 太陰經度總年立成 (宮度分) + whole revolutions
tot={'mean':389*360+38+15.2/60,'elong2':(719*360+359+40.2/60),'anom':385*360+(9*30+23+46.8/60),'node':(1*360+202+58.4/60)}
def f(x):
    t=round((x%360)*60); return f"{t//1800}宮{t%1800//60}度{t%60}分"
if __name__=='__main__':
    for n in map(int,sys.argv[1:]): print(n,' '.join(f(tot[k]/D*n) for k in tot))
