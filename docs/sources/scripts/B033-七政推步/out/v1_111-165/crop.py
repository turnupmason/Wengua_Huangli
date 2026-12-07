import sys
from PIL import Image
src, dst, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert('L')
w, h = im.size
# shortcut: fixed bands over the printed frame; adjust if a page layout differs
top, bot, left, right = 85, 950, 80, 680
step = (bot - top) / n
for i in range(n):
    c = im.crop((left, int(top + i*step) - 10, right, int(top + (i+1)*step) + 10))
    c = c.resize((c.width*3, c.height*3), Image.LANCZOS)
    c.save(f"{dst}_{i}.png")
