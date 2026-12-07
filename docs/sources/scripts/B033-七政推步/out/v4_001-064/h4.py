import sys,subprocess
# h4.py NNN x0 x1 : 2x2 crops (top/bottom, right/left) -> hi/pNNN_q{RT,LT,RB,LB}.png
n=sys.argv[1]; x0,x1=float(sys.argv[2]),float(sys.argv[3]); xm=(x0+x1)/2
for yk,(a,b) in {'T':(0.05,0.53),'B':(0.49,0.975)}.items():
    subprocess.run(['python','z.py',n,str(xm-0.02),str(a),str(x1),str(b),f'hi/p{n}_R{yk}.png'])
    subprocess.run(['python','z.py',n,str(x0),str(a),str(xm+0.02),str(b),f'hi/p{n}_L{yk}.png'])
