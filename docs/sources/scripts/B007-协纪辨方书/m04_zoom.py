import fitz
p="C:/Users/wtmas/Desktop/Huangli/Recorded/《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"
d=fitz.open(p); print(d[5].rect)
for n in range(6,26):
    pg=d[n-1]; r=pg.rect
    x0,x1=(0.03,0.80) if n%2==0 else (0.16,0.94)
    for i,(y0,y1) in enumerate([(0.09,0.40),(0.37,0.68),(0.65,0.97)]):
        clip=fitz.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1)
        pg.get_pixmap(matrix=fitz.Matrix(3.2,3.2),clip=clip).save(f"zoom/m04_{n:03d}_{i}.png")
