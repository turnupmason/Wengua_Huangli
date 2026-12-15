import os, hashlib, json, zipfile, re
import pymupdf as fitz
D = os.environ.get("HUANGLI_REC", "/Users/masonliu/Desktop/Mac数据/Huangli/Recorded")  # Windows 原为 C:\\Users\\wtmas\\Desktop\\Huangli\\Recorded
WANT = ['六壬大全.docx', '大六壬指南.docx', '奇门遁甲统宗.docx', '御定奇门宝鉴.docx', '淮南子·天文训.docx', '道门定制.pdf', '簠簋内传.pdf', '万年历地母经.docx', '臞仙肘後神樞1.pdf', '臞仙肘後神樞2.pdf', '臞仙肘後神樞3.pdf']
out = {}
for fn in WANT:
    p = os.path.join(D, fn)
    info = {"bytes": os.path.getsize(p), "sha256": hashlib.sha256(open(p, 'rb').read()).hexdigest()}
    if fn.endswith('.pdf'):
        d = fitz.open(p)
        info["pages"] = len(d)
        info["text"] = [len(d[i].get_text()) for i in range(min(6, len(d)))]
        info["rect"] = str(d[0].rect)
    else:
        z = zipfile.ZipFile(p)
        x = z.read('word/document.xml').decode('utf8')
        info["chars"] = len(re.sub(r'<[^>]+>', '', x))
        info["imgs"] = len([n for n in z.namelist() if n.startswith('word/media/')])
        txt = re.sub(r'</w:p>', '\n', x)
        txt = re.sub(r'<[^>]+>', '', txt)
        open(os.path.join(os.path.dirname(__file__), fn.replace('.docx', '.txt')), 'w', encoding='utf-8').write(txt)
    out[fn] = info
    print(fn, info)
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'files6.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
