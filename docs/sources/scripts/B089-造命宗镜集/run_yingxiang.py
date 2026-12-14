"""运行 yingxiang.ts（影响天数统计）：用 apps/huangli 里装好的 esbuild 把脚本连同 server 判定函数打成一个临时 .mjs（系统临时目录），
再用 node 跑。vite-node 只肯加载 apps/huangli 目录内的模块，故不用它；不写仓库任何文件。

用法：python -X utf8 -P -E run_yingxiang.py [仓库根] > 输出.md
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import os, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
APP = ROOT / 'apps/huangli'
src = pathlib.Path(__file__).resolve().parent / 'yingxiang.ts'
out = pathlib.Path(tempfile.mkdtemp(prefix='b089yx')) / 'yingxiang.mjs'
esb = APP / 'node_modules/.bin' / ('esbuild.cmd' if os.name == 'nt' else 'esbuild')
b = subprocess.run([str(esb), str(src), '--bundle', '--platform=node', '--format=esm', '--loader:.jsonl=text', f'--outfile={out}', '--log-level=warning'],
                   cwd=APP, capture_output=True, text=True, encoding='utf-8')
if b.returncode:
    sys.stderr.write(b.stderr)
    sys.exit(b.returncode)
r = subprocess.run(['node', str(out)], cwd=APP, capture_output=True, text=True, encoding='utf-8')
sys.stdout.write(r.stdout)
sys.stderr.write(r.stderr if r.returncode else "")
sys.exit(r.returncode)
