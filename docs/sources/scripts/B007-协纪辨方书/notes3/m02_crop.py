import fitz
V="C:/Users/wtmas/Desktop/Huangli/Recorded/《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"
d=fitz.open(V); out="C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/zoom/m02_"
for n in range(423,443):
    pg=d[n-1]; r=pg.rect; x0,x1=(0.04,0.82) if n%2 else (0.17,0.97)
    for i,(a,b) in enumerate([(0.08,0.40),(0.37,0.69),(0.66,0.97)]):
        pg.get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(r.width*x0,r.height*a,r.width*x1,r.height*b)).save(f"{out}{n}_{i}.png")
