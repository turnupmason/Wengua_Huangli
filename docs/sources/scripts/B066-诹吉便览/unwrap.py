# 环形文字展开：python -X utf8 -P -E unwrap.py <in.png> <out.png> <cx> <cy> <r0> <r1> [width] [in]
# 以 (cx,cy) 为圆心，把半径 r0–r1 的圆环展成横条（自正上方起顺时针），字头朝外的环形字展开后即正立。只为看图，不进数据。
import sys, math
from PIL import Image
im = Image.open(sys.argv[1]).convert("L"); cx, cy, r0, r1 = map(float, sys.argv[3:7])
INWARD = len(sys.argv) > 8 and sys.argv[8] == "in"  # 字头朝圆心时传 in
W = int(sys.argv[7]) if len(sys.argv) > 7 else 3600; H = int(r1 - r0)
out = Image.new("L", (W, H), 255); px = im.load(); po = out.load()
for x in range(W):
    a = 2 * math.pi * x / W
    for y in range(H):
        r = r0 + y if INWARD else r1 - y; sx, sy = cx + r * math.sin(a), cy - r * math.cos(a)
        if 0 <= sx < im.width and 0 <= sy < im.height: po[x, y] = px[int(sx), int(sy)]
out.save(sys.argv[2])
