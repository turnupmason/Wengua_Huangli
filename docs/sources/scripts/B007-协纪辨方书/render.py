import fitz, sys, os
d = fitz.open('C:/Users/wtmas/Desktop/Huangli/Recorded/协纪辨方书.pdf')
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
a, b = int(sys.argv[2]), int(sys.argv[3])  # 1-based inclusive PDF page numbers
for n in range(a, b+1):
    f = f'{out}/p{n:03d}.png'
    if not os.path.exists(f):
        d[n-1].get_pixmap(matrix=fitz.Matrix(2.6, 2.6)).save(f)
