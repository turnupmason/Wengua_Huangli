# B064《地母经》共用读取函数（docx 年歌、pdf 宝卷、B011《象吉通书》地母经占）。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法：被 b064_build.py、b064_check.py 导入；运行：python -X utf8 -P -E <脚本>（pymupdf 在用户目录，不能用 -I）。
import json, os, re, unicodedata, zipfile
import xml.etree.ElementTree as ET

# 书文件不进 Git；默认 Mac 路径，可用环境变量 B064_REC、B011_DOCX 改（Windows 原路径 C:\Users\wtmas\Desktop\Huangli\Recorded、C:\Users\wtmas\Downloads）
REC = os.environ.get("B064_REC", "/Users/masonliu/Desktop/Mac数据/Huangli/Recorded")
DOCX = os.path.join(REC, "万年历地母经.docx")
PDF = os.path.join(REC, "地母经.pdf")
# B011《象吉通书》下册（陈明注，中医古籍 2010），卷十六「地母经占」；台账 B011，只作互校
B011 = os.environ.get("B011_DOCX", "/Users/masonliu/Desktop/Mac数据/Downloads里的书/《象吉通书》下 最新注释 白话全译 (清)魏明远著 陈明注 中医古籍出版社2010.docx")
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
DATA = os.path.join(REPO, "docs", "sources", "data")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]


def docx_paras(path=DOCX):
    """docx 全部 w:p（含嵌套表格内），每段按 w:br 切行。返回 [[行, ...], ...]，段号从 1 起。"""
    root = ET.fromstring(zipfile.ZipFile(path).read("word/document.xml"))
    out = []
    for p in root.iter(W + "p"):
        buf = []
        for el in p.iter():
            if el.tag == W + "t": buf.append(el.text or "")
            elif el.tag == W + "br": buf.append("\n")
        out.append("".join(buf).split("\n"))
    return out


HEAD = re.compile(r"^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])年\u3000(\d{4})．(\d{4})．$")


def docx_years(paras=None):
    """按「某某年　1924．1984．」行切出六十年；返回 (说明, [ {gz, years, shi, bu, para, lines:(起,止)} ])。"""
    paras = paras or docx_paras()
    note, years, cur = [], [], None
    for pi, lines in enumerate(paras, 1):
        for li, ln in enumerate(lines, 1):
            m = HEAD.match(ln)
            if m:
                cur = {"gz": m[1], "years": [int(m[2]), int(m[3])], "shi": "", "bu": "", "para": pi, "lines": [li, li], "_k": None}
                years.append(cur); continue
            if cur is None:
                if ln.strip(): note.append(ln)
                continue
            if not ln.strip():
                continue
            cur["lines"][1] = li
            if ln.startswith("詩曰︰"): cur["_k"] = "shi"; ln = ln[3:]
            elif ln.startswith("卜曰︰"): cur["_k"] = "bu"; ln = ln[3:]
            cur[cur["_k"]] += ln
    for y in years: y.pop("_k")
    return "".join(note), years


def pdf_pages(path=PDF):
    """宝卷 pdf 文字层，逐页逐行；NFKC 归一（文字层用了 CJK 兼容表意字 U+F900 区）。返回 [(页, [行])]。"""
    import pymupdf as fitz
    d = fitz.open(path)
    return [(i + 1, [unicodedata.normalize("NFKC", l) for l in pg.get_text().splitlines()]) for i, pg in enumerate(d)]


def pdf_sections(pages=None):
    """把三页切成：真经、宝诰（批注框里的赞文）、妙经、题记；正文按「。」后换行合成一句一组（原书一行四句）。"""
    pages = pages or pdf_pages()
    secs, cur, note = [], None, None
    for pno, lines in pages:
        for ln in lines:
            s = ln.strip()
            if not s: continue
            if s.startswith("註解 [U1]:"):          # Word 批注框：《地母寶誥》赞文
                note = {"title": "《地母寶誥》", "page": pno, "kind": "批注框", "stanzas": [], "_buf": ""}
                continue
            if note is not None and pno == 1:
                note["_buf"] += s; continue
            if s in ("《地母真經》", "《地母妙經》"):
                cur = {"title": s, "page": pno, "kind": "正文", "stanzas": [], "_buf": ""}
                secs.append(cur); continue
            if s.startswith("九天"):
                secs.append({"title": "題記", "page": pno, "kind": "題記", "stanzas": [{"page": pno, "text": re.sub(r"\s+", " ", s)}], "_buf": ""})
                continue
            cur["_buf"] += s
            if ln.endswith(" "):                    # 原书每组四句末尾带空格＝一组结束；折行处无空格
                cur["stanzas"].append({"page": pno, "text": cur["_buf"]}); cur["_buf"] = ""
    note["stanzas"] = [{"page": 1, "text": note.pop("_buf")}]
    for s in secs:
        if s["_buf"]: s["stanzas"].append({"page": pages[-1][0], "text": s["_buf"]})
        s.pop("_buf")
    secs.insert(1, note)
    return secs


T2S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "b064_t2s.json"), encoding="utf-8"))


def jian(s):
    """繁→简，查 b064_t2s.json（逐字表，跨平台）。原用 Windows LCMapStringEx；2026-12-14 改为冻结字表，
    b064_check.py 断言用本表重做互校与原 405 条逐条相同。只用来互校，不改底本。"""
    return s.translate(str.maketrans(T2S))


NOISE = ["新镌历法总览象吉备要通书卷之十六", "中国古代民俗文集", "象吉通书全集"]


def b011_years(path=B011):
    """B011 卷十六「地母经占」：去掉页眉、页码，按「某某年，太岁姓某名某，」切出六十年。返回 {gz: {taisui, shi, bu}}。
    B011 下册 docx 本机没有（创始人 2026-12-14：找不到，不再补），这时改由 b011_from_jiaokan() 据已入库的互校记录反推。"""
    if not os.path.exists(path):
        return b011_from_jiaokan()
    x = zipfile.ZipFile(path).read("word/document.xml").decode("utf-8")
    t = re.sub(r"<[^>]+>", "", re.sub(r"</w:p>", "\n", x))
    i = t.find("地母经占\n(谓年岁")
    j = t.find("元 旦 烧 香", i)  # 下一节标题（字间有空格）
    s = re.sub(r"\s+", "", t[i:j])
    for n in NOISE: s = s.replace(n, "")
    s = re.sub(r"\d+", "", s)
    parts = re.split(r"([甲乙丙丁戊己已庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])年，?太岁姓([^名，。]{1,2})名([^，。]{1,3})[，。]", s)
    out = {}
    for k in range(1, len(parts) - 1, 4):
        gz, xing, ming, body = parts[k:k + 4]
        shi, _, bu = body.partition("地母曰：")
        gz = gz.replace("已", "己")  # 排印本「已酉」
        out[gz] = {"taisui": xing + ming, "shi": shi, "bu": bu}
    return out


def b011_from_jiaokan():
    """据 B064-jiaokan.json（2026-12-14 在 Windows 上对 B011 docx 逐字互校的记录）把 B011 地母经占反推出来（去标点、简体）。
    做法：B064 文字转简去标点后，按各条异文的上下文 ctx 依次定位，换上 B011 一侧的字。反推结果由 b064_check.py 再跑一遍
    互校，断言 405 条与记录逐条相同（op、两侧文字、ctx 全同），否则说明反推或字表有误。返回格式同 b011_years()。"""
    from b064_collate import strip
    JK = json.load(open(os.path.join(DATA, "B064-jiaokan.json"), encoding="utf-8"))
    _, ys = docx_years()
    out = {}
    for y in ys:
        gz = y["gz"]
        a_shi = strip(jian(y["shi"]).replace(f"太岁{gz}年，", "", 1)); a_bu = strip(jian(y["bu"]))
        its = [x for x in JK["items"] if x["gz"] == gz]
        merged = any(x["field"] == "shi+bu" for x in its)
        rec = {"taisui": JK["taisui_b011"][gz], "shi": "", "bu": ""}
        for field, A in ([("shi+bu", a_shi + a_bu)] if merged else [("shi", a_shi), ("bu", a_bu)]):
            B, cur = [], 0
            for x in (x for x in its if x["field"] == field):
                left, rest = x["ctx"].split("【", 1); mid, right = rest.split("】", 1)
                assert mid == x["b064"]
                pat, k = left + mid + right, max(0, cur - len(left))
                while True:
                    k = A.find(pat, k)
                    assert k >= 0, (gz, field, x["ctx"])
                    if k + len(left) >= cur: break
                    k += 1
                i1 = k + len(left); i2 = i1 + len(mid)
                B.append(A[cur:i1]); B.append(x["b011"]); cur = i2
            B.append(A[cur:])
            rec["shi" if field != "bu" else "bu"] = "".join(B)
        out[gz] = rec
    return out
