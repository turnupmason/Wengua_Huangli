# B066 各 JSON 生成同名人读版 .txt：python -X utf8 txt.py
# B066-zhuji.json → B066-zhuji.txt；B066-erdun.json → B066-erdun.txt；B066-baojing.json → B066-baojing.txt
# （B066-cunyi.txt 由 adjudicate.py 生成）。只读 JSON，不改 JSON。
import json, os

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data")
L = lambda f: json.load(open(os.path.join(D, f), encoding="utf-8"))
MN = ["", "正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]
HEAD = "AI 录入整理；创始人 2026-12-06 授权默认审定。由 scripts/B066-诹吉便览/txt.py 自 {} 生成；存疑结论见 B066-cunyi.txt。\n\n"

z = L("B066-zhuji.json")
with open(os.path.join(D, "B066-zhuji.txt"), "w", encoding="utf-8") as f:
    f.write("B066《诹吉便览》六十甲子逐日页（PDF 7L–128R）人读版\n" + HEAD.format("B066-zhuji.json"))
    for d in z["days"]:
        zb = "；".join(f"{k}后 上元{v[0]} 中元{v[1]} 下元{v[2]}" for k, v in d["zibai"].items())
        f.write(f"━━ {d['day']}日（PDF {d['pdf']}）纳音{d['nayin']}　{d['riti']}日　{zb}\n")
        for m in d["months"]:
            f.write(f"  {MN[m['m']]}{m['jc'] or '（空）'}｜吉神：{'、'.join(m['ji']) or '—'}｜凶神：{'、'.join(m['xiong']) or '—'}\n      {m['yi_raw']}\n")
        f.write("  时辰：" + "　".join(f"{h['gz']}［{' '.join(h['shen'])}］" for h in d["hours"]) + "\n")
        f.write(f"  喜神{d['xishen']}　贵神{d['guishen']}\n")
        for l in d.get("lines", []): f.write(f"  · {l}\n")
        for l in d.get("mingyi", []): f.write(f"  ◇ {l}\n")
        f.write("\n")

e = L("B066-erdun.json")
ORDER = ["巽", "离", "坤", "震", "中", "兑", "艮", "坎", "乾"]
with open(os.path.join(D, "B066-erdun.txt"), "w", encoding="utf-8") as f:
    f.write("B066《八门九星阴阳二遁》逐日图（PDF 172L–232R）人读版；九宫按上南下北、左东右西三行排\n" + HEAD.format("B066-erdun.json"))
    for p in e["parts"]:
        if p.get("intro"): f.write(f"【{p['part']}】\n{json.dumps(p['intro'], ensure_ascii=False, indent=1)}\n\n")
    for c in e["charts"]:
        f.write(f"━━ {c['dun']}遁 {c['day']}（PDF {c['pdf']}）标题：{c['title']}\n")
        for r in range(3):
            cells = []
            for k in ORDER[r * 3:r * 3 + 3]:
                p = c["palaces"].get(k, {})
                cells.append(f"{k}:{p.get('men', '') or '—'}{p.get('xing', '') or '（空）'}{p.get('xj', '')}")
            f.write("   " + "　｜　".join(cells) + "\n")
        f.write("  时辰：" + "　".join(f"{h['gz']}［{' '.join(h['shen'])}］" for h in c["hours"]) + "\n")
        f.write(f"  说明：{c['text']}\n\n")

b = L("B066-baojing.json")


def dump(v, ind="  "):
    if isinstance(v, dict):
        return "".join(f"{ind}{k}：{dump(x, ind + '  ').strip() if not isinstance(x, (dict, list)) or not x else chr(10) + dump(x, ind + '  ').rstrip()}\n" for k, x in v.items())
    if isinstance(v, list):
        if all(isinstance(x, str) for x in v): return ind + "　".join(v) + "\n"
        if all(isinstance(x, list) for x in v): return "".join(ind + "　".join(str(y) or "·" for y in r) + "\n" for r in v)
        return "".join(ind + "；".join(f"{k}：{x}" for k, x in r.items()) + "\n" if isinstance(r, dict) else dump(r, ind) for r in v)
    return f"{ind}{v}\n"


with open(os.path.join(D, "B066-baojing.txt"), "w", encoding="utf-8") as f:
    f.write("B066《诹吉便览宝镜图》（PDF 129L–168R）人读版\n" + HEAD.format("B066-baojing.json") + b["folio"] + "\n\n")
    for s in b["sections"]:
        f.write(f"━━ {s['title']}（PDF {s['pdf']}）\n")
        for k in ("text", "rule", "note", "center", "inner", "footer", "tail"):
            if s.get(k): f.write(dump(s[k]) if isinstance(s[k], list) else f"  {s[k]}\n")
        for k in ("rows", "palaces", "boards", "yan", "naxu", "jiaqu", "num", "order"):
            if s.get(k): f.write(f"  〔{k}〕\n" + dump(s[k], "    "))
        for t in s.get("doubt", []): f.write(f"  ※ {t}\n")
        f.write("\n")
print("txt ok")
