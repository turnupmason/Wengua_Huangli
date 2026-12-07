# header-strip montage: python hdr.py vol first last  -> p2/hdr_vol_first.png (running head of each page)
import fitz, sys
V = {"zhong": "《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf",
     "xia": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
v = sys.argv[1]; d = fitz.open("C:/Users/wtmas/Desktop/Huangli/Recorded/" + V[v])
a, b = int(sys.argv[2]), int(sys.argv[3])
H, W = 26, 480
out = fitz.open(); pg = out.new_page(width=W * 2, height=H * ((b - a + 2) // 2))
for i, n in enumerate(range(a, b + 1)):
    r = d[n - 1].rect
    x, y = (i % 2) * W, (i // 2) * H
    pg.show_pdf_page(fitz.Rect(x + 30, y, x + W, y + H), d, n - 1, clip=fitz.Rect(r.width * 0.25, r.height * 0.045, r.width * 0.8, r.height * 0.08))
    pg.insert_text((x + 2, y + 16), str(n), fontsize=11, color=(1, 0, 0))
out[0].get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(f"p2/hdr_{v}_{a}.png")
