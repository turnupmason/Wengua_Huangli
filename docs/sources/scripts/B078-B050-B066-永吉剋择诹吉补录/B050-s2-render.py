# B050《剋择讲义注解》s2 组（上册 PDF 151–310，下册 PDF 1–127）渲染脚本：整页、上下半页放大、缩略拼图（核页脚／覆盖用）。
# 用法：python -I B050-s2-render.py 上|下 首页 末页 [page|half|sheet] [zoom] [out_dir]
#   page  ：整页 PNG（默认 zoom 2.2）              → <out>/<册>/pNNN.png
#   half  ：上、下两半页（默认 zoom 3.2，字小放大）→ <out>/<册>/pNNN_t.png、pNNN_b.png
#   crop=x0,y0,x1,y1（0–1 比例）配 zoom 4–5 看小字 → <out>/<册>/pNNN_c….png
#   sheet ：每 6 页拼一张缩略图（2×3），只用于核页脚与版式，不据以录文 → <out>/<册>/sheet_NNN-MMM.png
# 书文件不进 Git；默认读 C:\Users\wtmas\Downloads（sha256 见 BOOKS.md / B050.md）。
import os, sys, pymupdf

SRC = os.environ.get("B050_DIR", r"C:\Users\wtmas\Downloads")
F = {"上": "天星居士《克择讲义注解（上册）》.pdf", "下": "天星居士《克择讲义注解（下册）》.pdf"}
a = sys.argv[1:]
book, s, e = a[0], int(a[1]), int(a[2])
mode = a[3] if len(a) > 3 and not a[3].startswith("crop=") else "page"
crop = next((x for x in a if x.startswith("crop=")), None)
nums = [x for x in a[3:] if x.replace(".", "").isdigit()]
z = float(nums[0]) if nums else {"page": 2.2, "half": 3.2, "sheet": 0.9}.get(mode, 4.5)
out = next((x for x in a[3:] if os.sep in x or "/" in x), os.path.join(os.path.dirname(os.path.abspath(__file__)), "render-s2"))
out = os.path.join(out, book)
os.makedirs(out, exist_ok=True)
d = pymupdf.open(os.path.join(SRC, F[book]))
M = pymupdf.Matrix(z, z)

if mode == "sheet":
    pages = list(range(s, e + 1))
    for i in range(0, len(pages), 6):
        grp = pages[i:i + 6]
        pms = [d[p - 1].get_pixmap(matrix=M) for p in grp]
        w, h = max(p.width for p in pms), max(p.height for p in pms)
        sheet = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 3 * w, 2 * h), False)
        sheet.clear_with(255)
        for k, pm in enumerate(pms):
            if pm.n != 3 or pm.alpha:
                pm = pymupdf.Pixmap(pymupdf.csRGB, pm)
            pm.set_origin((k % 3) * w, (k // 3) * h)
            sheet.copy(pm, pm.irect)
        fn = os.path.join(out, f"sheet_{grp[0]:03d}-{grp[-1]:03d}.png")
        sheet.save(fn)
        print(fn)
    sys.exit()

for p in range(s, e + 1):
    pg = d[p - 1]
    r = pg.rect
    if crop:
        f = [float(v) for v in crop[5:].split(",")]
        clip = pymupdf.Rect(r.x0 + f[0] * r.width, r.y0 + f[1] * r.height, r.x0 + f[2] * r.width, r.y0 + f[3] * r.height)
        fn = os.path.join(out, f"p{p:03d}_c{crop[5:].replace(',', '-')}.png")
        pg.get_pixmap(matrix=M, clip=clip).save(fn)
        print(fn)
    elif mode == "half":
        for tag, clip in (("t", pymupdf.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.54)),
                          ("b", pymupdf.Rect(r.x0, r.y0 + r.height * 0.46, r.x1, r.y1))):
            fn = os.path.join(out, f"p{p:03d}_{tag}.png")
            pg.get_pixmap(matrix=M, clip=clip).save(fn)
            print(fn)
    else:
        fn = os.path.join(out, f"p{p:03d}.png")
        pg.get_pixmap(matrix=M).save(fn)
        print(fn)
