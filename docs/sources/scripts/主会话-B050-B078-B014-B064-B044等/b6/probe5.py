import os, hashlib, sys, json
import pymupdf as fitz
D = r"C:\Users\wtmas\Desktop\Huangli"
out = {}
for fn in sorted(os.listdir(D)):
    p = os.path.join(D, fn)
    if not os.path.isfile(p): continue
    h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    info = {"bytes": os.path.getsize(p), "sha256": h}
    if fn.lower().endswith('.pdf'):
        d = fitz.open(p); info["pages"] = len(d)
        info["text"] = [len(d[i].get_text()) for i in range(min(5, len(d)))]
        info["rect"] = str(d[0].rect)
    elif fn.lower().endswith('.docx'):
        import zipfile, re
        z = zipfile.ZipFile(p); x = z.read('word/document.xml').decode('utf8')
        t = re.sub(r'<[^>]+>', '', x); info["chars"] = len(t)
        info["imgs"] = len([n for n in z.namelist() if n.startswith('word/media/')])
    out[fn] = info
json.dump(out, open('files5.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, v in out.items(): print(k, v)
