# 第三轮（孙本扫描影像核对）合并：年表、各卷 JSON、知识库附录
import json, re, sys, shutil, os
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258"
DD, KK = f"{R}/docs/sources/data", f"{R}/docs/knowledge/zeri/B007"
LABEL = "AI 录入整理；创始人 2026-12-06 授权默认审定。"


def jl(p):
    return json.load(open(p, encoding="utf-8"))


def jd(obj, p):
    json.dump(obj, open(p, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)


# 1. 年表六十年（孙本影像）
THREE = ("天官符", "地官符", "小月建", "大月建", "飞大煞")
years, flags = [], 0
for v in range(14, 20):
    d = jl(f"{S}/y{v}.json")
    for y in d["years"]:
        for k in THREE:
            if k in y["month_tables"]:
                y["month_tables"][k] = [c.replace("/", "") for c in y["month_tables"][k]]
        y["卷"] = v
        flags += len(y.get("check_flags", []))
        years.append(y)
assert [y["year"] for y in years] == [("甲乙丙丁戊己庚辛壬癸"[i % 10] + "子丑寅卯辰巳午未申酉戌亥"[i % 12]) for i in range(60)], "六十年次序"
jd({"source": "B007《钦定协纪辨方书》卷十四至卷十九 年表一至六（六十年）。底本：孙正治注译本中册扫描影像（PDF p180–p384），逐格放大看图录入；docx OCR 稿只作对照。" + LABEL,
    "cell_conventions": jl(f"{DD}/B007-p399-415.json")["cell_conventions"] | {"三行一组": "天官符、地官符、小月建、大月建、飞大煞每格上中下三字连写（与卷十四刘本录法同）"},
    "notes": "每年 print_notes 记本版印误（照印录入、复原值只在说明）；check_flags 为自检提示，均经读者复看有解释。卷十四另有刘本 PDF 录本 B007-p399-415.json，两本逐格对照见知识库 15-19 篇附录。",
    "years": years}, f"{DD}/B007-nianbiao.json")
print("年表 60 年；check_flags", flags)

# 2. 卷十四刘本录本：月克山家「震己」→「震巳」（孙本十年皆作巳；二十四山无己）
p = f"{DD}/B007-p399-415.json"
d = jl(p); n = 0
for y in d["years"]:
    r = y["month_tables"].get("月克山家", [])
    for i, c in enumerate(r):
        if "震己" in c:
            r[i] = c.replace("震己", "震巳"); n += 1
    if n:
        y.setdefault("print_notes", [])
n and d.setdefault("revisions", []).append("2026-12-06：月克山家「震己」12 格改作「震巳」——刘本印面己/巳难辨，孙本卷十四至十九皆作「震巳」，二十四山无「己」。")
jd(d, p); print("震己→震巳", n)

# 3. 各卷 JSON：以影像核对版替换或并入
shutil.copy(f"{S}/j12-13v.json", f"{DD}/B007-j12-13.json")
shutil.copy(f"{S}/j32v.json", f"{DD}/B007-j32.json")
shutil.copy(f"{S}/j36v.json", f"{DD}/B007-j36.json")
j35 = jl(f"{DD}/B007-j35.json")
T = j35.get("tables", j35)
new = {}
for part in ("j35a", "j35b"):
    x = jl(f"{S}/{part}.json")
    for t in (x.get("tables", x) if isinstance(x.get("tables", x), list) else []):
        new[t.get("table")] = t
    if isinstance(x.get("tables"), dict):
        new.update(x["tables"])
if isinstance(T, list):
    T = [new.get(t.get("table"), t) for t in T]
    j35["tables"] = T
else:
    for k in list(T):
        if k in new:
            T[k] = new[k]
j35["source"] = "B007 卷三十五 附录。孙本中医古籍 2012 下册，先据 docx OCR 录，2026-12-06 以扫描影像逐表核对替换（j35a p326–375、j35b p376–426）。" + LABEL
jd(j35, f"{DD}/B007-j35.json")
print("j35 tables replaced", sum(1 for t in (T if isinstance(T, list) else T.values()) if (t.get("table") if isinstance(t, dict) else None) in new))
j34 = jl(f"{DD}/B007-j33-34.json")
if isinstance(j34, list):
    j34 = {"source": "B007 卷三十三、三十四 利用（docx OCR 录，15 表）", "tables": j34}
j34v = jl(f"{S}/j33-34v.json")
j34["影像核对"] = j34v
j34["source"] = (j34.get("source", "") + " 2026-12-06 以扫描影像核对：太阳到方时刻表（含夏至列）与葬日忌按影像重录，见「影像核对」。").strip()
jd(j34, f"{DD}/B007-j33-34.json")
jd({"source": "B007 卷十、卷十一，孙正治注译本中册扫描影像（PDF p5–p97）逐条录入，用以与刘道超本（B007-p350-384.json、B007-p385-399.json）对校。" + LABEL,
    "卷十前半": jl(f"{S}/j10a.json"), "卷十后半与卷十一": jl(f"{S}/j10b-11.json")}, f"{DD}/B007-sun-j10-11.json")

# 4. 知识库：各卷笔记加「影像核对」附录（读者原文，含更正表、补录知识点、逐页覆盖）
APP = {"10-卷十-宜忌.md": ["j10a", "j10b-11"], "11-卷十一-用事.md": [], "12-13-卷十二至十三-公规.md": ["j12-13v"],
       "15-19-卷十四至十九-年表.md": ["y14", "y15", "y16", "y17", "y18", "y19"],
       "20-31-卷二十至三十一-月表.md": [f"m{i:02d}" for i in range(1, 13)], "32-卷三十二-日表.md": ["j32v"],
       "33-34-卷三十三至三十四-利用.md": ["j33-34v"], "35-卷三十五-附录.md": ["j35a", "j35b"], "36-卷三十六-辨伪.md": ["j36v"]}
for f, labs in APP.items():
    path = f"{KK}/{f}"
    s = open(path, encoding="utf-8").read().split("\n\n## 附录：孙本扫描影像核对")[0].rstrip()
    if not labs:
        s += "\n\n## 附录：孙本扫描影像核对\n\n卷十一的孙本影像逐条录文与对校见 [10-卷十-宜忌.md](10-卷十-宜忌.md) 附录（j10b-11 一节）与 `docs/sources/data/B007-sun-j10-11.json`。\n"
    else:
        s += ("\n\n## 附录：孙本扫描影像核对（2026-12-06）\n\n> 创始人补交孙正治注译本中、下册扫描 PDF（中册 465 页 sha256 `c6a579ed5040d1f2…`，下册 482 页 `3d8229ab5278e7ab…`），"
              "逐页放大看图核对。以下为各读者的核对记录：更正表（旧 docx 录本 → 图）、补录知识点、逐页覆盖（PDF 页码，每页「已录」）、字小／存疑。"
              "凡此前记作「OCR 校正」而读者判为印本原字者，以本附录为准。" + LABEL + "\n")
        for lab in labs:
            body = open(f"{S}/{lab}.md", encoding="utf-8").read()
            body = re.sub(r"^#\s", "### ", body, flags=re.M)
            s += f"\n### 【{lab}】\n\n" + body.strip() + "\n"
    open(path, "w", encoding="utf-8", newline="\n").write(s + "\n")
print("knowledge appendices written")
