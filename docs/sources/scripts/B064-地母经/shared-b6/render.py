"""render.py <key> <pages like 1-5,9> [zoom] -> png/<key>_p####.png"""
import sys, os
import pymupdf as fitz
D = os.environ.get("HUANGLI_REC", "/Users/masonliu/Desktop/Mac数据/Huangli/Recorded")  # Windows 原为 C:\\Users\\wtmas\\Desktop\\Huangli\\Recorded
FILES = {
    "YJ": "《崇正辟谬永吉通书》校正标点珍本 (清)李泰来著 曾茂倚标点 武陵出版社.pdf",
    "WT": "天元乌兔经.pdf",
    "KS": "天星居士《克择讲义注解（上册）》.pdf",
    "KX": "天星居士《克择讲义注解（下册）》.pdf",
    "QZ": "胡晖《精订选择求真》武陵版481页.pdf",
    "ZJ": "诹吉便览、宝镜图、八门九星阴阳二遁.pdf",
    "DM": "地母经.pdf",
    "ZH1": "臞仙肘後神樞1.pdf",
    "ZH2": "臞仙肘後神樞2.pdf",
    "ZH3": "臞仙肘後神樞3.pdf",
    "FG": "簠簋内传.pdf",
    "DMZ": "道门定制.pdf",
}
if __name__ == "__main__":
    key, spec = sys.argv[1], sys.argv[2]
    zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png")
    os.makedirs(out, exist_ok=True)
    doc = fitz.open(os.path.join(D, FILES[key]))
    pages = []
    for part in spec.split(","):
        a, _, b = part.partition("-")
        pages += list(range(int(a), int(b or a) + 1))
    for p in pages:
        if p > len(doc): break
        pix = doc[p - 1].get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY)
        fn = os.path.join(out, f"{key}_p{p:04d}.png")
        pix.save(fn)
        print(fn, pix.width, pix.height)
