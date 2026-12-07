import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src)
w, h = im.size
for name, box in [("a", (0, 60, w, 540)), ("b", (0, 480, w, h-30))]:
    c = im.crop(box)
    c = c.resize((c.width*2, c.height*2), Image.LANCZOS)
    c.save(f"{dst}_{name}.png")
