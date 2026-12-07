"""B087《滴天髓》两个交付本对勘：docx（刘基注本一系，原文＋注）与 pdf（《滴天髓阐微》：原文 → 原注 → 任氏曰）。

用法：python -I duikan.py <txt目录> <输出tsv>
  <txt目录> 是 extract.py 的输出目录（B087-docx.txt 每段一行；B087-pdf.txt 每页以「=== p001 ===」分隔）。
输出：<输出tsv>（含原书短句，不进 Git），并在控制台打印统计、篇目对照、对不上的单元。

做法：
1. docx 按段分类：篇名／小目、原文（行首无全角空格）、注（行首全角空格），个别段按段号硬分类（见 DOCX_*）。
   一条原文连同其后的注为一个单元。
2. pdf 以每个「原注」行为锚：原注前一行是原文（若前一非空行是篇名、页码线或干支排盘，记「pdf 缺原文」）；
   原注从「原注：」起到「任氏曰」／下一原文／下一篇名止，去掉干支排盘行。
3. docx 每个原文单元按去标点后的 difflib 相似度找 pdf 最相近的原文单元（≥0.5 算对上）；
   对不上的再在 pdf 全文逐行找（≥0.6，记「pdf 有原文无原注标记」）。
   pdf 原文在 docx 找不到原文单元的，再到 docx 注段里找（docx 把它排成注文）。
   两本整句措辞不同的 5 条按篇人工对齐（MANUAL）；docx 排作注的原文（DOCX_AS_TEXT）、分段（DOCX_JOIN）、
   原文连注同段（DOCX_SPLIT），pdf 拆两句或一句下分多条原注（PDF_JOIN）都在下方常量里逐条写明。
4. 对上的单元逐字比较原文（opcodes），并比较注与原注（ratio）：≥0.85 同，0.5–0.85 小异，<0.5 不同。
"""
import difflib, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # -I 下 PYTHONIOENCODING 不生效，本机控制台是 cp1252
src, out = Path(sys.argv[1]), Path(sys.argv[2])
docx = (src / "B087-docx.txt").read_text(encoding="utf-8").split("\n")
if docx and docx[-1] == "":
    docx.pop()
assert len(docx) == 383, len(docx)

HAN = re.compile(r"[㐀-鿿]")
def norm(s):
    return "".join(HAN.findall(s))

GZ = re.compile(r"^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$")
GAN_HEAD = {"甲木", "乙木", "丙火", "丁火", "戊土", "己土", "庚金", "辛金", "壬水", "癸水"}

# ---------- docx ----------
DOCX_NOTE = {85, 86}                       # 行首无缩进但属注（始终章注）
DOCX_TABLE = set(range(194, 202)) | set(range(203, 211))  # 源流论两个四柱排盘
DOCX_OTHER = {268: "脚注标记[1]", 383: "整理者按语（原本缺两页，据别本补）"}
DOCX_AS_TEXT = {96, 241, 307, 323}         # docx 缩进排作注，pdf 是原文（形全、反局、羊刃局、金水伤官）
DOCX_SPLIT = {307: "凡此"}                  # docx 一段内原文连注：从此处起算注
DOCX_JOIN = {54: 52}                       # docx 分两段的原文，pdf 是一句（阳支／阴支）
kind = {}
for i, s in enumerate(docx, 1):
    t = s.strip()
    if i in DOCX_OTHER:
        kind[i] = "other"
    elif i in DOCX_TABLE:
        kind[i] = "note"
    elif i in DOCX_AS_TEXT:
        kind[i] = "text"
    elif s.startswith("　") or i in DOCX_NOTE:
        kind[i] = "note"
    elif (t.endswith("论") and len(t) <= 12) or t.startswith("从化论") or t in GAN_HEAD or re.fullmatch(r"何谓[战冲和好]", t):
        kind[i] = "head" if not (t in GAN_HEAD or t.startswith("何谓")) else "sub"
    else:
        kind[i] = "text"

docx_units, pian = [], None
for i, s in enumerate(docx, 1):
    k = kind[i]
    if k == "head":
        pian = s.strip()
    elif k in ("text", "sub"):
        t, n = s.strip(), []
        if i in DOCX_SPLIT:
            t, n = t.split(DOCX_SPLIT[i], 1)[0].strip(), [DOCX_SPLIT[i] + t.split(DOCX_SPLIT[i], 1)[1]]
        docx_units.append({"pian": pian, "para": i, "text": t, "notes": n, "note_paras": []})
    elif k == "note" and docx_units and docx_units[-1]["pian"] == pian:
        docx_units[-1]["notes"].append(s.strip())
        docx_units[-1]["note_paras"].append(i)
docx_pians = [docx[i - 1].strip() for i in range(1, 384) if kind[i] == "head"]
# 天干小目单独成单元但没有原文：并入下一行原文
docx_units = [u for u in docx_units if u["text"] not in GAN_HEAD]
for a, b in DOCX_JOIN.items():
    ua, ub = next(u for u in docx_units if u["para"] == a), next(u for u in docx_units if u["para"] == b)
    ub["text"] += ua["text"]; ub["notes"] += ua["notes"]; ub["note_paras"] += [a] + ua["note_paras"]
    docx_units.remove(ua)
covered = {u["para"] for u in docx_units} | {p for u in docx_units for p in u["note_paras"]}
covered |= {i for i in kind if kind[i] in ("head", "other")} | {i for i in kind if docx[i - 1].strip() in GAN_HEAD}
assert covered == set(range(1, 384)), sorted(set(range(1, 384)) - covered)

# ---------- pdf ----------
raw, page = [], 0
for s in (src / "B087-pdf.txt").read_text(encoding="utf-8").split("\n"):
    m = re.match(r"=== p(\d+) ===", s)
    if m:
        page = int(m.group(1))
        raw.append((page, "PAGE"))
    else:
        raw.append((page, s.strip()))
body0 = [i for i, (_, s) in enumerate(raw) if s == "通神论"][1]   # 第二个「通神论」起是正文（之前是目录）
# 反局四条原注共用一句原文，其前一行是任氏例文的末行（已逐条看过），不算原文
EXAMPLE_TAIL = ("之水足以制火之烈", "清介，人品端方", "运转南方，父母并亡")
HEAD = re.compile(r"^([一二三四五六七八九十]+)[、\s]+(\S{2,4})$")
pdf_pians, pdf_units, cur = [], [], None
lines = raw[body0:]
for j, (pg, s) in enumerate(lines):
    if s in ("通神论", "六亲论"):
        cur_part = s
        continue
    m = HEAD.match(s)
    if m:
        cur = f"{cur_part}·{m.group(1)}、{m.group(2)}"
        pdf_pians.append((cur, pg))
        continue
    if not re.match(r"原注[：:；，;,]", s):   # 任氏文中「原注云」「原注体用…」不算
        continue
    # 原文：向前跳过空行、页码线、干支排盘，取第一行
    k = j - 1
    while k >= 0 and (lines[k][1] in ("", "PAGE") or GZ.match(lines[k][1])):
        k -= 1
    prev = lines[k][1]
    if HEAD.match(prev) or prev in ("通神论", "六亲论") or prev.startswith(EXAMPLE_TAIL):
        text, tpage = "", None
    else:
        text, tpage = prev, lines[k][0]
        # 原文折行：上一行是满行（≥38 字）且不以句末标点收尾，或本行是「（一本作…）」
        while k - 1 >= 0 and (text.startswith("（") or (len(lines[k - 1][1]) >= 38 and lines[k - 1][1][-1] not in "。？！；：）")):
            k -= 1
            text, tpage = lines[k][1] + text, lines[k][0]
    note, n = [s[3:] if re.match(r"原注[：:；，;,]", s) else s[2:]], j + 1
    while n < len(lines):
        t = lines[n][1]
        if t.startswith("任氏") or t.startswith("原注") or HEAD.match(t) or t in ("通神论", "六亲论"):
            break
        if t and t != "PAGE" and not GZ.match(t):
            note.append(t)
        n += 1
    pdf_units.append({"pian": cur, "page": tpage or pg, "text": text, "note": "".join(note), "note_page": pg})
# pdf 拆成两条、docx 是一句的（绊神两句）；反局一句原文下分四条原注：并入上一单元
PDF_JOIN = ("不管白雪与明月",)
merged = []
for p in pdf_units:
    if merged and merged[-1]["pian"] == p["pian"] and (p["text"].startswith(PDF_JOIN) or not p["text"]):
        merged[-1]["text"] += p["text"]; merged[-1]["note"] += "／" + p["note"]
    else:
        merged.append(p)
pdf_units = merged

# ---------- 对齐 ----------
def ratio(a, b):
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()

# 两本措辞整句不同、自动相似度不到 0.5 的，按篇与注文内容人工对齐：docx 段号 → (pdf 篇名含, pdf 原文开头；"" 表示 pdf 缺原文)
MANUAL = {64: ("干支总论", "阴阳顺逆之说"), 123: ("从象", ""), 213: ("通关", "关内有织女"),
          229: ("众寡", "强众而敌寡"), 307: ("性情", "羊刃局"), 381: ("贞元", "造化起于元")}  # 307 docx 一段内原文连注
used = set()
for u in docx_units:
    if u["para"] in MANUAL:
        pk, tp = MANUAL[u["para"]]
        hits = [j for j, p in enumerate(pdf_units) if pk in p["pian"] and (p["text"].startswith(tp) if tp else not p["text"])]
        assert len(hits) == 1, (u["para"], hits)
        u["match"], u["r"], u["manual"] = hits[0], ratio(norm(u["text"]), norm(pdf_units[hits[0]]["text"])), True
        used.add(hits[0])
for u in docx_units:
    if u.get("manual"):
        continue
    a = norm(u["text"])
    free = [j for j in range(len(pdf_units)) if j not in used]
    best = max(free, key=lambda j: ratio(a, norm(pdf_units[j]["text"])))
    r = ratio(a, norm(pdf_units[best]["text"]))
    u["match"], u["r"] = (best, r) if r >= 0.5 else (None, r)
    if u["match"] is not None:
        used.add(best)
    else:  # pdf 有此原文但没有「原注」标记（如己土）
        cand = [(ratio(a, norm(s)), pg, s) for pg, s in lines if 4 <= len(norm(s)) <= 60]
        r2, pg2, s2 = max(cand)
        u["loose"] = (r2, pg2, s2) if r2 >= 0.6 else None

pdf_only = [j for j in range(len(pdf_units)) if j not in used]
docx_notes = [(i, docx[i - 1].strip()) for i in kind if kind[i] == "note"]
for j in pdf_only:
    a = norm(pdf_units[j]["text"])
    if not a:
        pdf_units[j]["in_docx_note"] = None
        continue
    hit = max(docx_notes, key=lambda x: difflib.SequenceMatcher(None, a, norm(x[1])[: len(a) + 4], autojunk=False).ratio())
    rr = difflib.SequenceMatcher(None, a, norm(hit[1])[: len(a) + 4], autojunk=False).ratio()
    pdf_units[j]["in_docx_note"] = hit if rr >= 0.6 else None

# ---------- 输出 ----------
VARIANT = {("馀", "余"), ("郤", "却"), ("逄", "逢"), ("煞", "杀"), ("瞆", "聩"), ("庛", "疵"), ("像", "象"),
           ("覆", "履"), ("履", "覆"), ("貏", "脾"), ("縢", "藤"), ("煆", "煅"), ("囍", "喜")}
rows = [["类型", "docx篇", "docx段", "pdf篇", "pdf页", "操作", "docx字", "pdf字", "相似度", "docx原文", "pdf原文"]]
n_var = 0
for u in docx_units:
    if u["match"] is None:
        lo = u.get("loose")
        rows.append(["docx原文pdf无原注单元" if lo else "docx原文pdf未见", u["pian"], u["para"], "", lo[1] if lo else "", "",
                     "", lo[2] if lo else "", f"{lo[0]:.2f}" if lo else f"{u['r']:.2f}", u["text"], lo[2] if lo else ""])
        continue
    p = pdf_units[u["match"]]
    a, b = norm(u["text"]), norm(p["text"])
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        n_var += 1
        typ = "异文(疑形讹/异体)" if (a[i1:i2], b[j1:j2]) in VARIANT else "异文"
        rows.append([typ, u["pian"], u["para"], p["pian"], p["page"], op, a[i1:i2], b[j1:j2], f"{u['r']:.2f}", u["text"], p["text"]])
    nr = ratio(norm("".join(u["notes"])), norm(p["note"]))
    cls = "同" if nr >= 0.85 else ("小异" if nr >= 0.5 else "不同")
    rows.append(["注文比对", u["pian"], f"{u['para']}" + (f"|注{u['note_paras'][0]}-{u['note_paras'][-1]}" if u["note_paras"] else ("|注同段" if u["notes"] else "|无注")),
                 p["pian"], p["note_page"], cls, len(norm("".join(u["notes"]))), len(norm(p["note"])), f"{nr:.2f}", u["text"], p["text"]])
for j in pdf_only:
    p = pdf_units[j]
    hit = p.get("in_docx_note")
    typ = "pdf缺原文(仅原注)" if not p["text"] else ("pdf原文docx排作注" if hit else "pdf原文docx未见")
    rows.append([typ, "", hit[0] if hit else "", p["pian"], p["page"], "", "", "", "", hit[1][:40] if hit else "", p["text"]])
out.write_text("\n".join("\t".join(str(c).replace("\t", " ") for c in r) for r in rows) + "\n", encoding="utf-8")

# ---------- 统计与自检 ----------
print(f"docx：{len(docx)} 段，篇 {len(docx_pians)}，原文单元 {len(docx_units)}")
print(f"pdf：篇 {len(pdf_pians)}，原注单元 {len(pdf_units)}（其中缺原文 {sum(1 for p in pdf_units if not p['text'])}）")
matched = [u for u in docx_units if u["match"] is not None]
print(f"对齐：docx 原文单元对上 pdf 原注单元 {len(matched)}；pdf 无原注标记但有原文 {sum(1 for u in docx_units if u['match'] is None and u.get('loose'))}；"
      f"pdf 未见 {sum(1 for u in docx_units if u['match'] is None and not u.get('loose'))}")
n_diff_units = sum(1 for u in matched if norm(u["text"]) != norm(pdf_units[u["match"]]["text"]))
print(f"原文异文（opcodes 非 equal）{n_var} 处，涉及 {n_diff_units} 条原文；全同 {len(matched) - n_diff_units} 条；写入 {out}")
from collections import Counter
print("注文比对：", dict(Counter(r[5] for r in rows if r[0] == "注文比对")))
pian_map = {}
for u in matched:
    pian_map.setdefault(u["pian"], []).append(pdf_units[u["match"]]["pian"])
print("篇对齐（docx 篇 → pdf 篇）：")
for d in docx_pians:
    ps = list(dict.fromkeys(pian_map.get(d, [])))
    print(f"  {d} → {'、'.join(ps) if ps else '（无对上）'}")
print("对不上的 docx 单元：", [(u["para"], u["text"][:14], f"{u['r']:.2f}") for u in docx_units if u["match"] is None])
print("pdf 独有单元：", [(pdf_units[j]["page"], pdf_units[j]["pian"], pdf_units[j]["text"][:14],
                        pdf_units[j]["in_docx_note"][0] if pdf_units[j].get("in_docx_note") else None) for j in pdf_only])
hit_pdf = {pdf_units[u["match"]]["pian"] for u in matched}
print(f"篇对齐：docx {len(docx_pians)} 篇中对上的 {sum(1 for d in docx_pians if pian_map.get(d))}；pdf {len(pdf_pians)} 篇中被对上的 {len(hit_pdf)}；"
      f"pdf 未对上的篇：{[p for p, _ in pdf_pians if p not in hit_pdf]}")
assert all(pian_map.get(d) for d in docx_pians)
assert len(hit_pdf) == len(pdf_pians) == 63
assert len(docx_pians) == 42, len(docx_pians)
assert len(pdf_pians) == 63, len(pdf_pians)  # 目录 34＋29 篇
assert len(matched) >= len(docx_units) - 5, len(matched)
