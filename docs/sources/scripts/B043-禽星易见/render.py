import pymupdf,sys
P=r'C:\Users\wtmas\Downloads\NTUT-9910016158_禽星易見.pdf'
d=pymupdf.open(P)
z=float(sys.argv[1]); a=int(sys.argv[2]); b=int(sys.argv[3])
for i in range(a-1,b):
    pg=d[i]; pix=pg.get_pixmap(matrix=pymupdf.Matrix(z,z)); pix.save(f'png/p{i+1:03d}.png')
    print(i+1,pix.width,pix.height)
