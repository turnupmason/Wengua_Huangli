import fitz, hashlib, os, sys
sys.stdout.reconfigure(encoding="utf-8")
D = "C:/Users/wtmas/Desktop/Huangli/Recorded/"
for f in sorted(os.listdir(D)):
    if f.endswith(".pdf") and "协纪" in f:
        d = fitz.open(D + f)
        print(f[:8], d.page_count, hashlib.sha256(open(D + f, "rb").read()).hexdigest()[:16], len(d.get_toc()), d[0].rect, len(d[10].get_text()))
        print([ (l, t[:20], p) for l, t, p in d.get_toc()][:80])
