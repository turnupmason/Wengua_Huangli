# B064《地母经》共用读取函数（docx 年歌、pdf 宝卷、B011《象吉通书》地母经占）。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法：被 b064_build.py、b064_check.py 导入；运行：python -X utf8 -P -E <脚本>（pymupdf 在用户目录，不能用 -I）。
import ctypes, os, re, unicodedata, zipfile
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


def jian(s):
    """繁→简（Windows LCMapStringEx，与 docs/sources/scripts/第七批-繁转简.ps1 同一张系统字表；只用来互校，不改底本）。"""
    if os.name != "nt":  # shortcut: 只有 Windows 系统字表；换 ICU/OpenCC 会让 jiaokan 的 405 条对齐变动，要换时整份重出并逐条复核
        raise RuntimeError("jian() 需 Windows LCMapStringEx（jiaokan 按该字表生成）")
    k = ctypes.windll.kernel32
    n = k.LCMapStringEx("zh-CN", 0x02000000, s, len(s), None, 0, None, None, 0)
    buf = ctypes.create_unicode_buffer(n)
    k.LCMapStringEx("zh-CN", 0x02000000, s, len(s), buf, n, None, None, 0)
    t = buf.value
    return "".join(a if b == "?" and a != "?" else b for a, b in zip(s, t)) if len(t) == len(s) else t


NOISE = ["新镌历法总览象吉备要通书卷之十六", "中国古代民俗文集", "象吉通书全集"]


def b011_years(path=B011):
    """B011 卷十六「地母经占」：去掉页眉、页码，按「某某年，太岁姓某名某，」切出六十年。返回 {gz: {name, shi, bu}}。"""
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
