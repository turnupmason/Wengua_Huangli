"""B044《大六壬指南》（并 B016、B045，供 build_data.py 互核）docx → 逐段文本，Mac 可复跑版。
用法：python3 -X utf8 -P -E b044_extract.py <书目录> <输出目录>
  书目录：放 大六壬指南.docx、神枢经.docx、六壬大全.docx 的目录（创始人本机 Mac：/Users/masonliu/Desktop/Mac数据/Huangli/Recorded）
做法与 extract.py 相同（extract.py 写死了 Windows 路径，B016 代理负责改它；本脚本只多一个书目录参数）。
另出 <输出目录>/B044-segs.json：B044 每段的段号、字数、首尾字，供 b044_coverage.py 核覆盖表。
"""
import sys, os, zipfile, hashlib, json
import xml.etree.ElementTree as ET
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
D, out = sys.argv[1], sys.argv[2]
BOOKS = {"B044": "大六壬指南.docx", "B016": "神枢经.docx", "B045": "六壬大全.docx"}
os.makedirs(out, exist_ok=True)
info = {}
for code, name in BOOKS.items():
    p = os.path.join(D, name)
    raw = open(p, "rb").read()
    z = zipfile.ZipFile(p)
    body = ET.fromstring(z.read("word/document.xml")).find(W + "body")
    allp, paras, tbl = 0, [], 0
    for el in body:
        if el.tag == W + "p":
            allp += 1
            paras.append("".join(x.text or "" for x in el.iter(W + "t")).strip())
        elif el.tag == W + "tbl":
            tbl += 1
    base = 0 if code == "B045" else 1  # 与 extract.py 同：B045 段号从 0 起
    with open(os.path.join(out, code + ".txt"), "w", encoding="utf-8") as f:
        for i, t in enumerate(paras, base):
            f.write(f"{i}\t{t}\n")
    info[code] = dict(file=name, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(), zip_members=z.namelist(),
                      w_p_all=allp, paras_nonempty=sum(1 for t in paras if t), empty_at=[i for i, t in enumerate(paras, base) if not t],
                      tables=tbl, chars=sum(len(t) for t in paras))
    if code == "B044":
        json.dump([dict(段=i, 字=len(t), 首=t[:8], 尾=t[-6:]) for i, t in enumerate(paras, 1)],
                  open(os.path.join(out, "B044-segs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(info, open(os.path.join(out, "fileinfo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: {x: v[x] for x in ("bytes", "sha256", "w_p_all", "paras_nonempty", "empty_at", "tables", "chars")} for k, v in info.items()}, ensure_ascii=False, indent=1))
