# zoom: python z2.py zhong|xia <page> <x0> <y0> <x1> <y1> [scale=5]   (fractions of the page) -> prints PNG path
import fitz, sys
V = {"zhong": "《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf",
     "xia": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
v = sys.argv[1]; d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/" + V[v])
n = int(sys.argv[2]); x0, y0, x1, y1 = map(float, sys.argv[3:7]); s = float(sys.argv[7]) if len(sys.argv) > 7 else 5
pg = d[n - 1]; r = pg.rect
clip = fitz.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)
f = f"C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/zoom/{v}{n:03d}_{x0:.2f}_{y0:.2f}.png"
pg.get_pixmap(matrix=fitz.Matrix(s, s), clip=clip).save(f); print(f)
