# 年表（卷十四至十九）六十年解析 → docs/sources/data/B007-nianbiao.json
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
Z = [json.loads(l) for l in open(f"{S}/docx/zhong.jsonl", encoding="utf-8")]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MON = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
FIX = str.maketrans({"T": "丁", "良": "艮", "兌": "兑", "占": "申", "成": "戌"})
JUNK = re.compile(r"[<钦饮].{0,2}[定疋走B].{0,3}库全书[^¶]{0,6}|协纪.{0,2}方书|子[部都]")
blocks = Z[1637:3763]  # 卷十四至卷十九
yrs, cur = {}, None
HD = re.compile(r"太岁\s*([甲乙丙丁戊己庚辛壬癸])\s*([子丑寅卯辰巳午未申酉戌亥])\s*干")
for x in blocks:
    t = JUNK.sub("", x["p"] if "p" in x else " ".join(c for r in x["t"] for c in r)).strip()
    # 年头：段落或表格单元格以「太岁某某干」起；平铺的长段取其中首个新年头
    cands = [x["p"]] if "p" in x else [c for r in x["t"] for c in r]
    hs = [mm.group(1) + mm.group(2) for c in cands for mm in [HD.match(JUNK.sub("", c).strip())] if mm]
    if not hs and "p" in x and len(t) > 150:
        hs = [m.group(1) + m.group(2) for m in HD.finditer(t)][:1]
    if hs and hs[0] not in yrs:
        cur = hs[0]
        yrs[cur] = {"text": [], "tables": [], "flat": False}
    if not cur:
        continue
    if "p" in x:
        if t:
            yrs[cur]["text"].append(t)
            if len(t) > 150:
                yrs[cur]["flat"] = True
    else:
        yrs[cur]["tables"].append(x["t"])


def cell(c):
    return re.sub(r"[\s　.•,，。'\"、^]", "", c).translate(FIX)


def month_rows(tbl):
    """表头行（以「月」开头）定列位；其后每行按列位取 12 格。三行一组者（上/宫/下）合并。"""
    out, pos, sanqi = {}, None, None
    last = None
    for row in tbl:
        r = [cell(c) for c in row]
        if r and r[0] == "月":
            idx = [i for i, c in enumerate(r) if c in MON or c in ("^L-", "A")]
            labs = [c for c in r if c in MON]
            if len(idx) == 12:
                pos = idx
            elif len(idx) == 11:  # 一个月名 OCR 丢失：按相邻间隔补
                full = list(range(len(r)))
                gaps = [i for i in range(1, len(idx)) if idx[i] - idx[i - 1] > (idx[1] - idx[0])]
                pos = sorted(idx + [idx[gaps[0]] - 1]) if gaps else idx + [idx[-1] + 1]
            continue
        if any(c in ("立春", "冬至", "春分") for c in r):
            sanqi = [i for i, c in enumerate(r) if c in ("立春", "春分", "立夏", "夏至", "立秋", "秋分", "立冬", "冬至")]
            continue
        if pos is None:
            continue
        name = r[0] or last
        if name == "三奇" or (sanqi and len(r) > 1 and r[1] in ("乙", "丙", "丁")):
            out.setdefault("三奇", {})[r[1]] = [r[i] if i < len(r) else "" for i in sanqi]
            last = "三奇"
            continue
        sub = r[1] if len(r) > 1 and r[1] in ("一白", "六白", "八白", "九紫") else None
        vals = [r[i] if i < len(r) else "" for i in pos]
        key = f"{name}_{sub}" if sub else name
        if r[0] == "" and last and not sub and key in out:  # 三行一组：上/宫/下
            out[key] = [a + ("/" if a and b else "") + b for a, b in zip(out[key], vals)]
        else:
            out[key] = vals
        last = name
    return out


years = {}
for gz in JIAZI:
    if gz not in yrs:
        years[gz] = {"missing": True}
        continue
    y = yrs[gz]
    mt, items = {}, []
    for t in y["tables"]:
        if any(cell(r[0]) == "月" for r in t if r):
            mt.update(month_rows(t))
        else:
            items += [cell(c) for r in t for c in r if cell(c)]
    years[gz] = {"文字": [cell(t) for t in y["text"]] + items, "月表": mt}
    if y["flat"] or len(mt) < 20:
        years[gz]["OCR"] = "本年部分页面在 docx 中为平铺文字或图片，月表未能逐格取全（缺：" + "、".join(k for k in ("天道", "阳贵人", "飞天禄", "月紫白_一白", "三奇", "月建", "阴府太岁", "天官符", "小月建", "丙丁独火", "月游火", "劫煞") if k not in mt) + "）"

out = {"source": "B007《钦定协纪辨方书》卷十四至卷十九 年表一至六（六十年）。底本：创始人交付《协纪辨方书》中册 docx（中医古籍出版社 2012 孙正治注译本，OCR）；脚本按表头列位取格，三行一组（上/宫/下）以「/」连。AI 录入整理；创始人 2026-12-06 授权默认审定。",
       "conventions": ["「文字」为每年开山立向修方吉凶各项（照 OCR 行，已去页眉）；「月表」为各神 12 个月（正月起），空格为 ''。",
                       "OCR 校正只做：T→丁、良→艮、兌→兑、占→申、成→戌（仅表格内）。其余照录，校验见 B007-check.py。"],
       "years": years}
json.dump(out, open(f"{R}/B007-nianbiao.json", "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
miss = [g for g, v in years.items() if v.get("missing")]
print("years", len(years) - len(miss), "missing", miss)
from collections import Counter
print(Counter(k for v in years.values() for k in v.get("月表", {})).most_common(40))
