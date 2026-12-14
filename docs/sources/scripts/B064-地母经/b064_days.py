# B064 候选影响天数驱动：建临时镜像（apps/huangli 的 server、src 复制件，node_modules 用链接），用 vite-node 跑 b064_days.ts，打印结果。
# 只读仓库，不改 apps/huangli。AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B064-地母经/b064_days.py [临时目录]
import json, os, shutil, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(H, "..", "..", "..", "..", "apps", "huangli"))
m = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(prefix="b064-days-")
CFG = "export default { plugins: [{ name: 'jsonl-text', transform: (code, id) => (id.endsWith('.jsonl') ? { code: `export default ${JSON.stringify(code)};`, map: null } : undefined) }] };\n"
shutil.rmtree(m, ignore_errors=True); os.makedirs(m)
for d in ("server", "src"): shutil.copytree(os.path.join(APP, d), os.path.join(m, d))
shutil.copy(os.path.join(APP, "package.json"), m)
os.symlink(os.path.realpath(os.path.join(APP, "node_modules")), os.path.join(m, "node_modules"))
open(os.path.join(m, "vite.config.mjs"), "w").write(CFG)
shutil.copy(os.path.join(H, "b064_days.ts"), m)
out = subprocess.run(["./node_modules/.bin/vite-node", "b064_days.ts"], cwd=m, capture_output=True, text=True)
assert out.returncode == 0, out.stderr[-3000:]
r = json.loads(out.stdout.strip().splitlines()[-1])
assert r["days"] == 1461 and sum(r["byYear"].values()) == 1461
print(json.dumps(r, ensure_ascii=False))
