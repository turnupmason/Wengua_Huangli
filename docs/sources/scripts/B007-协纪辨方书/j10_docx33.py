# 复现盘点 11.2「卷十 docx 宜忌行与刘本 112 条逐条配对，报出 33 处不同」，并给每处标出孙本影像（B007-sun-j10-11.json）怎么印，
# 用来把 33 处逐条定案（docx OCR 误／孙本印误／两本真异文）。结论表见 docs/sources/books/B007/S6-异文与存疑核定.md 第一节。
# 运行：python -X utf8 -W ignore docs/sources/scripts/B007-协纪辨方书/j10_docx33.py "<《协纪辨方书》中.docx 路径>"
# 卷十 = 中册 docx 第 56–1083 段（段 = word/document.xml 中第 N 个 <w:p>，从 1 起，含表格内段；见 B007.md 第一节）。
# 配对算法与 docs/sources/data/B007-build/j1011_cmp.py 卷十部分相同（只改了读入路径）。AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, re, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).resolve().parents[2] / "data"
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
root = ET.fromstring(zipfile.ZipFile(sys.argv[1]).read("word/document.xml"))
paras = ["".join(t.text or "" for t in p.iter(W + "t")) for p in root.iter(W + "p")]
L10 = [s.strip() for s in paras[55:1083]]

Y = json.loads((D / "B007-p350-384.json").read_text(encoding="utf-8"))
U = json.loads((D / "B007-p385-399.json").read_text(encoding="utf-8"))
S = json.loads((D / "B007-sun-j10-11.json").read_text(encoding="utf-8"))
SUN = S["卷十前半"]["entries"] + S["卷十后半与卷十一"]["entries"]
SH = set(x for e in Y["entries"] for x in e["shen"]) | {"普护", "地火", "天后", "天狗", "招摇", "咸池", "生气", "土王用事后", "每月十二日",
                                                       "十五日", "每月一日", "六日", "十九日", "二十一日", "二十三日", "伏社日", "亥子日", "雨水后立夏前",
                                                       "霜降后立春前", "立冬后立春前"}
EVS = set(e for x in Y["entries"] for e in x["yi"] + x["ji"])
VOC = sorted(SH | EVS | {"无"}, key=len, reverse=True)
FIX = [("有德合", "月德合"), ("天史", "天吏"), ("月思", "月恩"), ("互墓", "五墓"), ("劫余", "劫煞"), ("纳釆", "纳采"), ("釆", "采"),
       ("茕", "惸"), ("±", "土")]


def toks(s):
    for a, b in FIX:
        s = s.replace(a, b)
    s = re.sub(r"[\s、，,。.．;；:：「」]", "", s)
    out, i, bad = [], 0, ""
    while i < len(s):
        for v in VOC:
            if s.startswith(v, i):
                out.append(v); i += len(v); break
        else:
            bad += s[i]; i += 1
    return out, bad


cand = []
for l in L10:
    l2 = re.sub(r"^宣", "宜", l)
    if l2[:1] in "宜忌" and "、" in l2:
        cand.append((l2[0], set(toks(l2[1:])[0])))
sun_txt = lambda i, k: "".join(SUN[i][k]) if i < len(SUN) else ""
n = 0
for i, e in enumerate(Y["entries"]):
    for f, key in (("宜", "yi"), ("忌", "ji")):
        a = set(e[key])
        if len(a) < 2:
            continue
        best = max((c for c in cand if c[0] == f), key=lambda c: len(a & c[1]) / len(a | c[1]))
        if best[1] != a:
            n += 1
            only_l, only_d = sorted(a - best[1]), sorted(best[1] - a)
            st = sun_txt(i, key)
            # 孙本影像是否含该项（按字面，去掉顿号）
            mark = lambda xs: "、".join(f"{x}[孙{'有' if x.replace('、', '') in st.replace('、', '') else '无'}]" for x in xs)
            print(f"{n:>2}. {'／'.join(e['shen'])}｜{f}｜刘 p{e['page']}｜刘有 docx 无：{mark(only_l) or '—'}｜docx 有刘无：{mark(only_d) or '—'}")
print(f"共 {n} 处")
