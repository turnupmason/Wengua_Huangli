import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('L')
w,h = im.size
# top / bottom halves with overlap, 2x
for name,(y0,y1) in {'a':(60,560),'b':(500,1000)}.items():
    c = im.crop((60,y0,w-60,y1)).resize(((w-120)*2,(y1-y0)*2), Image.LANCZOS)
    c.save(f"{dst}_{name}.png")
