# generate y16.md from y16.json, y16_diff.json, y16_corr.json (+ fixed prose below)
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")
H = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(H, "y16.json"), encoding="utf-8"))
diff = {r["year"]: r for r in json.load(open(os.path.join(H, "y16_diff.json"), encoding="utf-8"))}
corr = json.load(open(os.path.join(H, "y16_corr.json"), encoding="utf-8"))
F = "B007-nianbiao.json"
L = []
A = L.append
A("# y16 · 卷十六 年表三（甲申—癸巳）据扫描页逐格核对")
A("")
A("底本：孙正治注译《协纪辨方书》中册（中医古籍出版社 2012）扫描页，PDF p258–288（书页 666–696）。每年三页：文字页、开山立向修方吉表页（含修方凶文字）、开山凶＋修方凶表页。")
A("数据：`y16.json`（结构同卷十四 `B007-p399-415.json`；三行一组格写「上/宫/下」，去「/」即卷十四写法；格值一律照印本，推定正字只写在 print_notes）。")
A("脚本：`y16_data.py`（逐格读数）→ `python -W ignore y16_build.py`（出 y16.json 与对草稿差异 y16_diff.json）→ `python -W ignore y16_check.py`（规则校验，旗标写入 y16.json 的 check_flags 与 y16_check_out.txt）→ `y16_classify.py`（差异归类 y16_corr.json）→ `y16_md.py`（本文件）。")
A("")
A("## 一、与现有录本（docx OCR 草稿 `B007-nianbiao.json`）的差异")
A("")
A("### 各年概况")
A("")
A("| 年 | 页 | 月表异格数（草稿/图，去「/」后逐格比） | 文字项异 | 说明 |")
A("|---|---|---|---|---|")
NOTE = {
    "甲申": "开山立向修方吉表草稿三月起整列插空右移；开山凶表月建、月破、月克山家、阴府太岁草稿缺",
    "乙酉": "草稿缺开山立向修方吉整表（天道至三奇）；月克山家两月合写",
    "丙戌": "草稿缺吉表各行与三奇；月游火七月缺「震」",
    "丁亥": "草稿吉表三月插空右移、六月丢格；月紫白四行与修方凶整表缺；「阴贵大酉」",
    "戊子": "草稿吉表、开山凶、修方凶多行实为己丑/丙戌等邻年数据错配，且列位错乱",
    "己丑": "草稿该年「文字」只是目录页碎片，月表为空：全年据图新录",
    "庚寅": "基本一致；月克山家两月合写，个别 OCR 杂字",
    "辛卯": "吉表三月插空右移、六月丢格；月建草稿缺",
    "壬辰": "基本一致；天德合七月「戌」→「戊」、月煞十月「或」→「戌」等 OCR 误字",
    "癸巳": "吉表三月插空右移、六月丢格；飞大煞「木坤申」→「未坤申」",
}
for y in d["years"]:
    yr = y["year"]; r = diff[yr]
    A(f"| {yr} | p{y['pages'][0]}–{y['pages'][-1]} | {len(r['cells'])} | {len(r['text'])} | {NOTE[yr]} |")
A("")
A("文字部分：草稿各年「巡山罗喉」，图为「巡山罗睺」（己丑外 9 年）；丁亥「阴贵大酉」→「阴贵人酉」；己丑全部文字项草稿无（目录碎片），据图新录；丙戌「附府太岁」草稿与图一致（印本误，见二节），JSON 键名用「阴府太岁」。其余文字项草稿与图一致。")
A("")
A("### 逐行改正表")
A("")
A("「整行」= 该行 3 格以上不同，列出草稿整行与图整行（□ = 空格）；否则逐格列出。月克山家草稿把两月一块合写（如「乾亥兑丁」），内容同者只记格式。")
A("")
A("| 文件 | 位置（表/行/格 或 段） | 旧（docx 本录） | 新（图） | PDF 页 |")
A("|---|---|---|---|---|")
for yr in [y["year"] for y in d["years"] if y["year"] != "己丑"]:
    A(f"| {F} | {yr} 文字 巡山罗睺 | 巡山罗喉 | 巡山罗睺 | p{[y for y in d['years'] if y['year']==yr][0]['pages'][1 if yr in ('甲申',) else 0]} |")
A(f"| {F} | 丁亥 文字 阴贵人 | 阴贵大酉 | 阴贵人酉 | p268 |")
A(f"| {F} | 己丑 文字（全部） | （目录碎片，无） | 全部据图新录（见 y16.json） | p274–275 |")
for yr, pos, old, new, pg in corr:
    A(f"| {F} | {yr} {pos} | {old} | {new} | {pg} |")
A("")
A(f"合计：文字改正 {9 + 1 + 1} 处（含己丑整年）；月表改正 {len(corr)} 条（整行或单格；己丑整年计 1 条）。")
A("")
A("## 二、印本本身的错误（格值照印，推定正字）")
A("")
for y in d["years"]:
    A(f"**{y['year']}**")
    for n in y["print_notes"]:
        A(f"- {n}")
    A("")
open(os.path.join(H, "y16_md_part1.md"), "w", encoding="utf-8").write("\n".join(L))
print("ok", len(L))
