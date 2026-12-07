import fitz
for t in fitz.open("C:/Users/wtmas/Desktop/Huangli/中华择吉.pdf").get_toc()[80:]: print(t)
