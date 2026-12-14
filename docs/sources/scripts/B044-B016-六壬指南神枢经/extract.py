"""B044《大六壬指南》、B016《神枢经》docx → 逐段文本（S1 登记数字＋S2 段号来源）。
用法：python3 -X utf8 -P -E extract.py <输出目录> [书目录]
书目录默认创始人本机 Mac：/Users/masonliu/Desktop/Mac数据/Huangli/Recorded（原写死 Windows 路径，2026-12-14 改为参数）。
书文件只读，不进 Git；输出放草稿区。段号＝document.xml 中 w:body 下全部 w:p 的顺序号（B044、B016 从 1 起，空段标空白；B045 从 0 起，与 B045 盘点一致）。
"""
import sys, os, zipfile, hashlib, json
import xml.etree.ElementTree as ET
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
D = sys.argv[2] if len(sys.argv) > 2 else "/Users/masonliu/Desktop/Mac数据/Huangli/Recorded"
BOOKS = {"B044": "大六壬指南.docx", "B016": "神枢经.docx", "B045": "六壬大全.docx"}  # B045 只作 S5/S6 互核检索
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
info = {}
for code, name in BOOKS.items():
    p = os.path.join(D, name)
    raw = open(p, "rb").read()
    root = ET.fromstring(zipfile.ZipFile(p).read("word/document.xml"))
    body = root.find(W + "body")
    allp, paras, tbl = 0, [], 0
    for el in body:
        if el.tag == W + "p":
            allp += 1
            t = "".join(x.text or "" for x in el.iter(W + "t"))
            paras.append(t.strip())  # 空段也保留段号，覆盖表标「空白」
        elif el.tag == W + "tbl":
            tbl += 1
    with open(os.path.join(out, code + ".txt"), "w", encoding="utf-8") as f:
        base = 0 if code == "B045" else 1  # B045 沿用其盘点与知识库的 0 起段号；B044、B016 从 1 起
        for i, t in enumerate(paras, base):
            f.write(f"{i}\t{t}\n")
    info[code] = dict(file=name, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
                      w_p_all=allp, paras_nonempty=sum(1 for t in paras if t), empty_at=[i for i, t in enumerate(paras, 1) if not t], tables=tbl,
                      chars=sum(len(t) for t in paras))
print(json.dumps(info, ensure_ascii=False, indent=1))
json.dump(info, open(os.path.join(out, "fileinfo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
