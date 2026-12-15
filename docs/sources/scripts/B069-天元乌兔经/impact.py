# B069 规则候选影响天数逐日实算（2025–2028）驱动：建两份临时镜像（apps/huangli 的 server、src 复制件，node_modules 用链接），
# base 原样、noyue 把月家三煞清空（YUE_SANSHA_EV = 空集），各用 vite-node 跑 impact.ts，再对比逐日等级。只读仓库，不改 apps/huangli。
# 用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B069-天元乌兔经/impact.py [临时目录]   约 20 分钟
import json, os, shutil, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(H, '..', '..', '..', '..', 'apps', 'huangli'))
TMP = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(prefix='b069-impact-')
CFG = "export default { plugins: [{ name: 'jsonl-text', transform: (code, id) => (id.endsWith('.jsonl') ? { code: `export default ${JSON.stringify(code)};`, map: null } : undefined) }] };\n"
OLD = "const YUE_SANSHA_EV = new Set<EventId>(['xiuzao', 'anzang']);"

def mirror(name, patch):
    m = os.path.join(TMP, name); shutil.rmtree(m, ignore_errors=True); os.makedirs(m)
    for d in ('server', 'src'): shutil.copytree(os.path.join(APP, d), os.path.join(m, d))
    shutil.copy(os.path.join(APP, 'package.json'), m)
    os.symlink(os.path.realpath(os.path.join(APP, 'node_modules')), os.path.join(m, 'node_modules'))
    open(os.path.join(m, 'vite.config.mjs'), 'w').write(CFG)
    shutil.copy(os.path.join(H, 'impact.ts'), m)
    if patch:
        p = os.path.join(m, 'server', 'xiangzhu.ts'); s = open(p, encoding='utf8').read()
        assert s.count(OLD) == 1, '月三煞那一行已变，impact.py 要跟着改'
        open(p, 'w', encoding='utf8').write(s.replace(OLD, 'const YUE_SANSHA_EV = new Set<EventId>([]);'))
    return m

def run(m, mode):
    out = subprocess.run(['./node_modules/.bin/vite-node', 'impact.ts'], cwd=m, env={**os.environ, 'MODE': mode}, capture_output=True, text=True)
    assert out.returncode == 0, out.stderr[-3000:]
    return json.loads(out.stdout.strip().splitlines()[-1])

base = run(mirror('base', False), 'base')
noy = run(mirror('noyue', True), 'noyue')
assert all(v == 0 for v in noy['yueVeto'].values()), '清空后仍有月三煞'
b03 = {}
for k, t in base['yue'].items():
    ch = [d for d in t if t[d] != noy['yue'][k][d]]
    good = lambda x: x in ('上吉', '次吉', '平')
    b03[k] = {'月三煞否决天数': base['yueVeto'][k], '去掉后等级变的天数': len(ch), '由不能选变能选': sum(1 for d in ch if good(noy['yue'][k][d]) and not good(t[d]))}
tot = lambda ev, f: sum(v[f] for k, v in b03.items() if k.startswith(ev))
summary = {'B01': base['B01'], 'B02': base['B02'], 'B03': {'逐山': b03, '竖造12山合计变能选（山×日）': tot('xiuzao', '由不能选变能选'), '安葬12山合计变能选（山×日）': tot('anzang', '由不能选变能选'),
           '竖造12山合计月三煞否决（山×日）': tot('xiuzao', '月三煞否决天数'), '安葬12山合计月三煞否决（山×日）': tot('anzang', '月三煞否决天数')},
           'B05': base['B05'], 'B07': base['B07'], 'B11': base['B11'], 'B12': base['B12']}
print(json.dumps(summary, ensure_ascii=False, indent=1))
