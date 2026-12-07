# montage of page header/footer strips to read printed page numbers: python strip.py vol p1 p2 ...
import fitz, sys
V = {"zhong": "《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf",
     "xia": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
v = sys.argv[1]; d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/" + V[v])
pages = [int(x) for x in sys.argv[2:]]
W, H = 900, 60
out = fitz.open()
pg = out.new_page(width=W, height=H * 2 * len(pages))
for i, n in enumerate(pages):
    r = d[n - 1].rect
    for j, (y0, y1) in enumerate(((0, 0.09), (0.91, 1))):
        clip = fitz.Rect(0, r.height * y0, r.width, r.height * y1)
        pg.show_pdf_page(fitz.Rect(0, (2 * i + j) * H, W, (2 * i + j + 1) * H), d, n - 1, clip=clip)
        pg.insert_text((2, (2 * i + j) * H + 12), f"{n}", fontsize=11, color=(1, 0, 0))
out[0].get_pixmap(matrix=fitz.Matrix(1, 1)).save(f"C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/p2/strip_{v}.png")
