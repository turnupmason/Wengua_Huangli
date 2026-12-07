import sys
p='src6/days6.mjs'; s=open(p,encoding='utf8').read().rstrip()
assert s.endswith('];')
add=open(sys.argv[1],encoding='utf8').read().rstrip()
open(p,'w',encoding='utf8').write(s[:-2]+add+'\n];\n')
