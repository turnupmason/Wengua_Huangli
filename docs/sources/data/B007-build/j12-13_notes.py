# Fills long tables into j12-13.md from j12-13_tpl.md + j12-13.json + check output.
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__))
J = json.load(open(os.path.join(H, "j12-13.json"), encoding="utf-8"))
t = open(os.path.join(H, "j12-13_tpl.md"), encoding="utf-8").read()
rc = ["| 宫度 | 日出 | 日入 | 昼 | 夜 |", "|---|---|---|---|---|"] + [f"| {r['label']} | {r['日出']} | {r['日入']} | {r['昼']} | {r['夜']} |" for r in J["richuru"]["rows"]]
G = J["genglou"]["cols"]
gl = ["| 宫度 | " + " | ".join(G) + " |", "|" + "---|" * 9] + ["| " + r["label"] + " | " + " | ".join(f"{r[g][0]}<br>{r[g][1]}" for g in G) + " |" for r in J["genglou"]["rows"]]
fl = ["| 宫度 | 项 | 原印 | 推得 |", "|---|---|---|---|"] + ["| " + " | ".join(x) + " |" for x in J["genglou_flags"]["rows"]]
co = ["| 位置 | OCR/原印 | 读作 |", "|---|---|---|"] + [f"| {c['where']} | {c['printed']} | {c['read']} |" for c in J["ocr_corrections"]]
env = dict(os.environ, PYTHONIOENCODING="utf-8")
out = subprocess.run([sys.executable, "-W", "ignore", os.path.join(H, "j12-13_check.py")], capture_output=True, text=True, encoding="utf-8", env=env).stdout
ck = "```\n" + out.strip() + "\n```"
for k, v in {"RICHURU": rc, "GENGLOU": gl, "FLAGS": fl, "CORR": co}.items(): t = t.replace("{{" + k + "}}", "\n".join(v))
t = t.replace("{{CHECK}}", ck)
open(os.path.join(H, "j12-13.md"), "w", encoding="utf-8").write(t)
print("ok")
