"""B031 NCL 本（NCL-06463_2）卷↔PDF 页表：读人眼核读记录 ncl_read.txt，自检后写
docs/sources/data/B031-ncl-juan-pages.json 与同名 .txt。
自检：1–648 每页恰好登记一次；每卷葉号从起葉连续递增，「重拍」页葉号等于前页；卷号逐卷 +1。
用法：python -X utf8 -P -E ncl_juan_pages.py"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "..", ".."))
OUT = os.path.join(ROOT, "docs", "sources", "data", "B031-ncl-juan-pages")
CN = "〇一二三四五六七八九"
def cn(n):  # 葉号写法，只为人读
    return str(n)
pages = {}
for line in open(os.path.join(HERE, "ncl_read.txt"), encoding="utf-8"):
    line = line.strip()
    if not line or line.startswith("#"):
        continue
    m = re.match(r"(\d+)(?:-(\d+))?\s+(\S+)\s+(\S+)\s*(.*)", line)
    a, b, j, lf, note = int(m[1]), int(m[2] or m[1]), m[3], m[4], m[5]
    if j == "-":
        for p in range(a, b + 1):
            assert p not in pages, p
            pages[p] = {"pdf": p, "juan": None, "leaf": None, "note": note}
        continue
    if lf == "-":  # 只有前一葉的后半叶（右半页），左半页空白
        assert a == b
        pages[a] = {"pdf": a, "juan": int(j), "leaf": None, "note": note}
        continue
    l0, l1 = (int(x) for x in (lf.split("-") + [lf])[:2])
    assert l1 - l0 == b - a, line
    for i, p in enumerate(range(a, b + 1)):
        assert p not in pages, p
        pages[p] = {"pdf": p, "juan": int(j), "leaf": l0 + i,
                    "note": note if a == b or p == (b if "尾题" in note else a) else ""}
N = 648
err = [p for p in range(1, N + 1) if p not in pages]
assert not err, f"未登记页 {err}"
# 葉号连续
prev = None
juan = {}
for p in range(1, N + 1):
    r = pages[p]
    if r["juan"] is None:
        continue
    j, l = r["juan"], r["leaf"]
    if l is None:  # 后半叶页
        r["leaf"] = l = prev["leaf"]
        r["b_only"] = True
        juan[j]["last_pdf"] = p
        juan[j]["notes"].append(f"PDF {p}：{r['note']}")
        juan[j]["b_only_pdf"] = juan[j].get("b_only_pdf", []) + [p]
        prev = r
        continue
    dup = r["note"].startswith("重拍")
    if prev and prev["juan"] == j:
        want = prev["leaf"] if dup else prev["leaf"] + 1
        assert l == want, f"PDF {p} 卷{j} 葉{l}，应为 {want}"
    elif prev:
        assert j == prev["juan"] + 1 and l == 1, f"PDF {p} 换卷不连续"
    d = juan.setdefault(j, {"juan": j, "first_pdf": p, "last_pdf": p, "first_leaf": l, "last_leaf": l, "dup_pdf": [], "notes": []})
    d["last_pdf"], d["last_leaf"] = p, l
    if dup:
        d["dup_pdf"].append(p)
    if r["note"] and not dup:
        d["notes"].append(f"PDF {p}：{r['note']}")
    prev = r
js = sorted(juan.values(), key=lambda d: d["juan"])
# 2026-12-14 各段（G01–G11）逐页看图补记的卷尾位置：本页表以左半页版心定页属哪卷，各卷末葉 b 面（含尾题）常落在下一卷首页的右半页
TAIL = {75: "末葉8b 与尾题在 PDF 66 右半页", 81: "尾题在 PDF 125 右半页（葉9b）", 85: "PDF 183 右半页为衬页；尾题在 PDF 194 右半页（葉11b）",
        87: "尾题在 PDF 220 右半页（葉10b）", 89: "末行与尾题在 PDF 253 右半页（葉18b）", 91: "PDF 287 右半页为护叶（有馆章）；尾题在 PDF 303 左半页",
        94: "末节与尾题在 PDF 335 右半页（葉9b）", 95: "尾题在 PDF 346 左半页", 97: "末葉12b 正文与尾题在 PDF 375 右半页",
        98: "末葉7b 正文与尾题在 PDF 383 右半页", 100: "葉6b 空白乌丝栏在 PDF 403 右半页", 101: "末葉10b 正文与尾题在 PDF 414 右半页",
        102: "葉8b 空白乌丝栏在 PDF 423 右半页", 103: "尾题在 PDF 442 右半页", 104: "尾题在 PDF 459 左半页；葉17b 空白在 PDF 460 右半页",
        105: "葉19b（麟德气法、历法、尾题）在 PDF 480 右半页", 107: "尾题在 PDF 490 右半页", 112: "PDF 523 右半页为护叶；葉5b 正文与尾题在 PDF 528 右半页",
        113: "末葉23b 与尾题在 PDF 552 右半页", 114: "尾题在 PDF 569 右半页", 115: "尾题在 PDF 579 右半页", 116: "PDF 596 右半页为末葉背，空白"}
for d in js:
    if d["juan"] in TAIL:
        d["notes"].append(TAIL[d["juan"]] + "（2026-12-14 看图补记）")
for d in js:
    d["leaves"] = d["last_leaf"] - d["first_leaf"] + 1
    d["pdf_pages"] = d["last_pdf"] - d["first_pdf"] + 1
other = [pages[p] for p in range(1, N + 1) if pages[p]["juan"] is None]
# 三方核总数：卷内页 + 非正文页 = 648；卷内页 = 葉数 + 重拍数
inner = sum(d["pdf_pages"] for d in js)
assert inner + len(other) == N, (inner, len(other))
assert inner == sum(d["leaves"] + len(d["dup_pdf"]) + len(d.get("b_only_pdf", [])) for d in js)
doc = {
    "book": "B031 开元占经",
    "file": "NCL-06463_2_大唐開元占經.pdf",
    "sha256": "65143df45fb5c92a9efb203cdf47a4dcf2b4f0af6cecfb1a26a795fc6186f3e0",
    "bytes": 63947299,
    "pdf_pages": N,
    "image": "每 PDF 页一张对开书影（JPEG，宽 842 像素）；左半页版心题「開元占經　卷X　葉Y」",
    "edition": "清抄本，乌丝栏稿纸，栏外印「陸香圃三間草堂藏書」；各册卷端钤朱文方印（国家图书馆藏印）；NCL 编号 06463 第 2 个文件",
    "range": "卷七十（只葉十四、十五与尾题）至卷一百二十",
    "method": "逐页裁版心条（ncl_strips.py）人眼核读卷、葉；卷首、卷尾与存疑页用 ncl_page.py 看整幅；记录 ncl_read.txt；本脚本自检",
    "juan": js,
    "non_text_pages": other,
    "status": "AI 录入整理；创始人 2026-12-06 授权默认审定",
}
json.dump(doc, open(OUT + ".json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
with open(OUT + ".txt", "w", encoding="utf-8") as f:
    f.write("B031《开元占经》NCL 本（NCL-06463_2，648 页）卷↔PDF 页表\n")
    f.write(f"文件 {doc['file']}  sha256 {doc['sha256']}  {doc['bytes']} 字节\n版本：{doc['edition']}\n范围：{doc['range']}\n\n")
    f.write("卷　　PDF 起–止　葉起–止（葉数）　重拍页　备注\n")
    for d in js:
        f.write(f"卷{d['juan']:<4} {d['first_pdf']:>3}–{d['last_pdf']:<3}  葉{d['first_leaf']}–{d['last_leaf']}（{d['leaves']}）  "
                f"{','.join(map(str, d['dup_pdf'])) or '—'}  {'；'.join(d['notes']) or ''}\n")
    f.write("\n非正文页：\n")
    for r in other:
        f.write(f"PDF {r['pdf']}：{r['note']}\n")
    f.write(f"\n自检：648 页全登记；卷内页 {inner}（葉 {sum(d['leaves'] for d in js)} ＋ 重拍 {sum(len(d['dup_pdf']) for d in js)}）＋ 非正文页 {len(other)} ＝ {N}；各卷葉号连续，无缺葉。\n")
print(f"OK 卷 {len(js)}：{js[0]['juan']}–{js[-1]['juan']}；卷内页 {inner}；非正文 {len(other)}")
