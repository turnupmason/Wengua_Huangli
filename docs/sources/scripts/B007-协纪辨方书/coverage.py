# B007 逐页覆盖核对（STANDARD S2）：从知识库各篇的逐页覆盖表（「| p页 | … | 已录… |」行）收集每册已录页，
# 与三份扫描 PDF 的实际页数比，列出漏页。刘本 430 页、孙本中册 465 页、下册 482 页。
# 运行：python -X utf8 -W ignore docs/sources/scripts/B007-协纪辨方书/coverage.py [Recorded 目录]
#   给了 Recorded 目录且装有 pymupdf 时，页数用 PyMuPDF 实数；否则用台账页数。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
KB = Path(__file__).resolve().parents[4] / "docs/knowledge/zeri/B007"
PAGES = {"刘本": 430, "孙本中册": 465, "孙本下册": 482}
FILES = {"刘本": "协纪辨方书.pdf", "孙本中册": "《协纪辨方书》中 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf",
         "孙本下册": "《协纪辨方书》下 文白对照 足本全译 钦定四库全书 子部（清）允禄撰 孙正治注 中医古籍出版社2012.pdf"}
if len(sys.argv) > 1:
    try:
        import pymupdf
        PAGES = {k: pymupdf.open(str(Path(sys.argv[1]) / f)).page_count for k, f in FILES.items()}
        print("页数取自 PDF：", PAGES)
    except Exception as e:  # 没有 PDF 或 pymupdf 时用台账页数
        print("未读 PDF，用台账页数：", e)


def vol(fn, p):
    k = fn[:5]
    if k[:2] in ("00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "14", "99"):
        return "刘本"
    if k[:2] in ("10", "11"):
        return "刘本" if p >= 350 else "孙本中册"
    if k in ("12-13", "15-19"):
        return "孙本中册"
    if k == "20-31":
        return "孙本中册" if p >= 385 else "孙本下册"
    return "孙本下册"


ROW = re.compile(r"^(?:\|\s*p?|- p)(\d{1,3})(?:\s*[–-]\s*p?(\d{1,3}))?\s*(?:\||[：:])(.*?)\|?\s*$")  # 表格行或「- p350：已录」
got = {k: {} for k in PAGES}
for f in sorted(KB.glob("*.md")):
    for line in f.read_text(encoding="utf-8").split("\n"):
        m = ROW.match(line)
        st = next((c.strip() for c in (m.group(3).split("|") if m else []) if re.match(r"\s*(已录|空白|封面|封底|版权)", c)), None)
        if not st:
            continue
        a = int(m.group(1)); b = int(m.group(2) or a)
        for p in range(a, b + 1):
            got[vol(f.name, p)].setdefault(p, (f.name[:5], st))
# 页码对应：覆盖表第二栏若是书页号，核 PDF 页与书页之差（刘本 书页＝PDF−22，孙本中册＋408，下册＋871）
OFF = {"刘本": -22, "孙本中册": 408, "孙本下册": 871}
PB = re.compile(r"^\|\s*p?(\d{1,3})\s*\|\s*(\d{1,4})\s*\|")
pairs = {k: [] for k in PAGES}
for f in sorted(KB.glob("*.md")):
    for line in f.read_text(encoding="utf-8").split("\n"):
        m = PB.match(line)
        if m:
            a, b = int(m.group(1)), int(m.group(2))
            pairs[vol(f.name, a)].append((a, b))
bad = 0
for k, ps in pairs.items():
    odd = [x for x in ps if x[1] - x[0] != OFF[k]]
    bad += len(odd)
    print(f"{k} 页码对应：{len(ps)} 页记了书页，书页－PDF 页 恒为 {OFF[k]}" + (f"；不合 {odd}" if odd else "，全合"))
for k, n in PAGES.items():
    miss = [p for p in range(1, n + 1) if p not in got[k]]
    extra = [p for p in got[k] if p > n]
    white = sum("空白" in v[1] for v in got[k].values())
    bad += len(miss) + len(extra)
    print(f"{k}：{n} 页，覆盖表登记 {len([p for p in got[k] if p <= n])} 页（其中标空白 {white}），漏 {len(miss)}" + (f"：{miss}" if miss else "") + (f"；超出页数 {extra}" if extra else ""))
print("结论：" + ("三册逐页全覆盖，漏页 0" if not bad else f"有 {bad} 页待补登"))
sys.exit(1 if bad else 0)
