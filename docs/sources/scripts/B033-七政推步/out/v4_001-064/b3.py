import sys,subprocess
# b3.py NNN x0 x1 [bands]: horizontal bands of table region
n=sys.argv[1]; x0,x1=sys.argv[2],sys.argv[3]; k=int(sys.argv[4]) if len(sys.argv)>4 else 3
y0,y1=0.06,0.965; H=(y1-y0)/k
for i in range(k):
    a=max(0,y0+i*H-0.015); b=min(1,y0+(i+1)*H+0.015)
    subprocess.run(['python','z.py',n,x0,str(a),x1,str(b),f'hi/p{n}_z{i+1}.png'])
