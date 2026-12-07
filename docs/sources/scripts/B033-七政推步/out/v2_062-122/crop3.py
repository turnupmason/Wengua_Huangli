import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
x0,y0,x1,y1 = map(int, sys.argv[3:7]); s=float(sys.argv[7]) if len(sys.argv)>7 else 3
im = Image.open(src).convert('L')
im.crop((x0,y0,x1,y1)).resize((int((x1-x0)*s),int((y1-y0)*s)), Image.LANCZOS).save(dst)
