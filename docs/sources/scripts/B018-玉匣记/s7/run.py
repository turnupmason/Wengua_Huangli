"""B018 S7 影响天数：每条候选先原样算、再打补丁算，逐日比玉匣记专项等级与综合等级。
用法（仓库根）：python3 -X utf8 -P -E docs/sources/scripts/B018-玉匣记/s7/run.py [编号…]
写：docs/sources/data/B018-s7-impact.json / .txt。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, os, re, subprocess, sys
root = os.getcwd()
d = 'docs/sources/scripts/B018-玉匣记/s7'
keys = sys.argv[1:] or re.findall(r"'(C-B018-\d+)'", open(os.path.join(d, 'patches.ts'), encoding='utf-8').read())
def dump(key, patch):
    env = dict(os.environ, B018_KEY=key)
    if patch: env['B018_PATCH'] = key
    r = subprocess.run(['apps/huangli/node_modules/.bin/vite-node', '--root', '.', '--config', f'{d}/vite.config.ts', f'{d}/dump.ts'],
                       capture_output=True, text=True, env=env)
    m = re.search(r'@@(\{.*\})', r.stdout)
    if not m: sys.exit(f'{key} 失败：{r.stderr[-2000:]}')
    return json.loads(m[1])
res = json.load(open('docs/sources/data/B018-s7-impact.json', encoding='utf-8')) if os.path.exists('docs/sources/data/B018-s7-impact.json') and sys.argv[1:] else {}
for k in keys:
    a, b = dump(k, False), dump(k, True)
    ch = {x: [a[x], b[x]] for x in a if a[x] != b[x]}
    lv = sum(1 for x in ch.values() if x[0].split('/')[0] != x[1].split('/')[0])
    tr = sum(1 for x in ch.values() if x[0].split('/')[1] != x[1].split('/')[1])
    res[k] = {'算过的事×日': len(a), '专项等级变': lv, '综合等级变': tr, '变化': ch}
    print(k, len(a), '专项变', lv, '综合变', tr)
json.dump(res, open('docs/sources/data/B018-s7-impact.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open('docs/sources/data/B018-s7-impact.txt', 'w', encoding='utf-8') as f:
    f.write('B018 S7 影响天数（2025-01-01～2028-12-31；「专项」＝玉匣记专项等级 忌/吉/上吉，「综合」＝诸书合看等级）\n')
    for k in sorted(res):
        v = res[k]
        f.write(f"\n{k}｜算过 {v['算过的事×日']} 个事×日｜专项等级变 {v['专项等级变']}｜综合等级变 {v['综合等级变']}\n")
        for x, (p0, p1) in sorted(v['变化'].items()):
            f.write(f'  {x}：{p0} → {p1}\n')
