import sys,subprocess
# g6.py NNN xl0 xm xr1 : 3 bands x 2 halves -> hi/pNNN_{R,L}{1,2,3}.png
n=sys.argv[1]; xl0,xm,xr1=map(float,sys.argv[2:5])
ys=[(0.05,0.38),(0.35,0.68),(0.65,0.975)]
for i,(a,b) in enumerate(ys):
    subprocess.run(['python','z.py',n,str(xm-0.03),str(a),str(xr1),str(b),f'hi/p{n}_R{i+1}.png'])
    subprocess.run(['python','z.py',n,str(xl0),str(a),str(xm+0.03),str(b),f'hi/p{n}_L{i+1}.png'])
