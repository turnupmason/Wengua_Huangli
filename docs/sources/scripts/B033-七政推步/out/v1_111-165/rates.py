import sys
D=10631
tot={'sun':29*360+38+25/60+0.5/3600,'sat':28*360+42+16.3/60,'jup':26*360+234+39.5/60,'mar':13*360+227+1.3/60,'ven':18*360+74+15.5/60,'mer':91*360+267+43.8/60,'apo':(29*60+6.9)/3600}
def f(deg,unit='s'):
    deg%=360; t=round(deg*3600*(60 if unit=='w' else 1))
    if unit=='w':
        s,r=divmod(t,60*3600*30);d,r=divmod(r,216000);m,r=divmod(r,3600);sec,w=divmod(r,60); return f"{d}度{m}分{sec}秒{w}微"
    s,r=divmod(t,108000);d,r=divmod(r,3600);m,sec=divmod(r,60)
    return f"{s}宮{d}度{m}分{sec}秒"
if __name__=='__main__':
    for days in map(int,sys.argv[1:]):
        print(days,' '.join(f(tot[k]/D*days,'w' if k=='apo' else 's') for k in tot))
