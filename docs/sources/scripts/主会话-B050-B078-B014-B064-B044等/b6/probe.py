import sys, hashlib, os, zipfile, re, json
import pymupdf as fitz
sys.stdout.reconfigure(encoding="utf-8")
d = r"C:\Users\wtmas\Desktop\Huangli\Recorded"
out = []
for n in sorted(os.listdir(d)):
    p = os.path.join(d, n)
    if not os.path.isfile(p):
        continue
    b = open(p, "rb").read()
    h = hashlib.sha256(b).hexdigest()
    info = {}
    try:
        if n.lower().endswith(".pdf"):
            doc = fitz.open(p)
            info = dict(pages=len(doc), text10=sum(len(doc[i].get_text().strip()) for i in range(min(len(doc), 10))))
        elif n.lower().endswith(".docx"):
            z = zipfile.ZipFile(p)
            x = z.read("word/document.xml").decode("utf8")
            t = re.sub(r"<[^>]+>", "", x)
            info = dict(chars=len(t), media=len([m for m in z.namelist() if m.startswith("word/media/")]))
    except Exception as e:
        info = dict(err=str(e))
    out.append(dict(name=n, size=len(b), sha=h, **info))
json.dump(out, open(os.path.join(os.path.dirname(__file__), "files.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for o in out:
    print(json.dumps(o, ensure_ascii=False))
