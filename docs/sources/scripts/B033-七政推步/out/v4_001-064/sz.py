import sys,subprocess
n=sys.argv[1]
subprocess.run(['python','z.py',n,'0.13','0.08','0.88','0.42',f'hi/p{n}_s1.png'])
subprocess.run(['python','z.py',n,'0.13','0.3','0.88','0.72',f'hi/p{n}_s2.png'])
