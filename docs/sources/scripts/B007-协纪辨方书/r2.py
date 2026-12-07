# usage: python r2.py zhong|xia <first> <last> [scale]   renders 1-based pages to p2/<vol>/pNNN.png
import fitz, sys, os
V = {"zhong": "《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf",
     "xia": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
v = sys.argv[1]; d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/" + V[v])
s = float(sys.argv[4]) if len(sys.argv) > 4 else 2.6
out = f"C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/p2/{v}"
os.makedirs(out, exist_ok=True)
for n in range(int(sys.argv[2]), int(sys.argv[3]) + 1):
    f = f"{out}/p{n:03d}.png"
    if not os.path.exists(f):
        d[n - 1].get_pixmap(matrix=fitz.Matrix(s, s)).save(f)
