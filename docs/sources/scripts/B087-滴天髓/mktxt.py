"""B087 各机读 JSON 生成同名 .txt 人读版（S4）。用法（仓库根）：python3 -X utf8 docs/sources/scripts/B087-滴天髓/mktxt.py
覆盖 docs/sources/data/B087-*.json 全部；新加 JSON 要在 R 里登记渲染函数，未登记的报错退出（防漏）。"""
import json, glob, os, sys

D = 'docs/sources/data'
HEAD = '# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {j}；生成脚本 docs/sources/scripts/B087-滴天髓/mktxt.py\n'
sp = lambda xs: ' '.join(x or '缺' for x in (xs or [])) or '（无）'

def fix(e):
    f = e.get('fix') or []
    return ('；改读：' + '；'.join(f if isinstance(f, list) else [str(f)])) if f else ''

def r_p001(d):
    L = [f"# {d['source']['title']}：p001–p040 命例与衰旺颠倒表", '# ' + d['note'], '', '## 命例（id 页 篇｜题名｜出处｜四柱｜大运印本｜大运改读｜顺逆 推性别）']
    for e in d['examples']:
        L.append(f"{e['id']} {e['page']} {e['section']}｜{e['name']}｜{e['source']}｜四柱 {sp(e['pillars'])}｜印本 {sp(e['dayun_printed'])}｜改读 {sp(e.get('dayun'))}"
                 f"{'（跳排处 ' + ','.join(map(str, e['dayun_gaps'])) + '）' if e.get('dayun_gaps') else ''}｜{e.get('direction', '')} {e.get('gender_inferred', '')}{fix(e)}")
    L += ['', '## 原注举例']
    for e in d['yuanzhu_examples']:
        L.append(f"{e['id']} {e['page']} {e['section']}｜四柱 {sp(e['pillars'])}")
    L += ['', '## 衰旺颠倒表（日主五行 × 档：si＝似（表象）、yi＝宜（取用）五行与十神）']
    for wx, v in d['diandao'].items():
        L.append(wx + '：' + '；'.join(f"{k} 似{x['si']} 宜{x['yi']}（{x['yi_shishen']}）" for k, x in v.items()))
    return L

def r_renshi(d, title):
    L = [f"# {d['source']['title']}：{title}", '# ' + d['note'], '']
    for e in d['charts']:
        extra = ''.join(f"｜{k} {e[k]}" for k in ('juzhong', 'yongshen', 'result', 'yong_wx', 'wangshuai', 'summary', 'doubt') if e.get(k))
        L.append(f"{e['id']} {e['page']} {e['section']}{(' ' + e['sub']) if e.get('sub') else ''}｜四柱 {sp(e['pillars'])}｜大运 {sp(e['luck'])}｜{e.get('direction', '')} {e.get('sex_by_luck', '')}{extra}{fix(e)}")
    return L

def r_biaozhu(d):
    L = [f"# {d['source']['title']}", '# ' + d['note'], '# 统计：' + json.dumps(d['stat'], ensure_ascii=False), '',
         '# id 页 篇｜四柱｜大运｜顺逆｜用神五行｜旺衰｜方法｜所据'
         + ('｜复核' if any('review' in e for e in d['items']) else '')]
    for e in d['items']:
        rv = e.get('review')
        rvs = f"｜复核 {rv['verdict']}{('：' + rv['note']) if rv.get('note') else ''}{('；格局 ' + rv['geju']) if rv.get('geju') else ''}" if rv else ''
        sc = f"｜阐微本 {e['chanwei']}" if e.get('chanwei') else ''
        L.append(f"{e['id']} {e['page']} {e['section']}｜{sp(e['pillars'])}｜{sp(e['luck'])}｜{e['direction']}｜{e['yong_wx'] or '—'}｜{e['wangshuai'] or '—'}｜{e['method']}｜{e['src']}{rvs}{sc}")
    return L

def r_tiaohou(d):
    L = [f"# {d['source']['title']}：调候归纳（整理者归纳，非原书表）", '# ' + d['note'], '# 页：' + d['pages'], '']
    it = lambda x: f"  {x['text']}｜取{x['take'] or '—'}｜{x['by']} {x['page']}{('｜' + x['note']) if x.get('note') else ''}"
    L.append('## 十干 × 季节')
    for g, ss in d['shigan'].items():
        for s, xs in ss.items():
            L.append(f'{g}・{s}'); L += [it(x) for x in xs]
    for k, name in (('hannuan', '寒暖'), ('zaoshi', '燥湿'), ('jiahua', '假化')):
        L += ['', f'## {name}'] + [it(x) for x in d[k]]
    t = d['tuxing']; L += ['', f"## 土性（{t['by']}；{','.join(t['pages'])}）"] + [f'  {k}：{v}' for k, v in t['zhi'].items()]
    z = d['zhendui']; L += ['', f"## 震兑（{z['by']} {z['page']}；{z['note']}）"] + [f"  {k}：{v['shi']}，法「{v['fa']}」，取{v['take']}" for k, v in z['shiling'].items()] + [it(x) for x in z['yuanzhu']]
    k = d['kanli']; L += ['', f"## 坎离（{k['by']} {k['page']}）"] + [f"  {n}：{v['qing']}，取{v['take'] or '—'}，{v['how']}" for n, v in k['wuli'].items()] + [it(x) for x in k['yuanzhu']]
    return L

def r_generic(d):
    """阐微校勘、命例复核等本书新增表：顶层 source/note 后，每个列表逐行「键 值｜…」。"""
    L = [f"# {(d.get('source') or {}).get('title') or d.get('title')}", '# ' + d['note'], '']
    for k, v in d.items():
        if k in ('source', 'note', 'title'):
            continue
        if isinstance(v, list):
            L += ['', f'## {k}（{len(v)} 条）']
            for e in v:
                L.append(e if isinstance(e, str) else '｜'.join(f"{a} {' '.join(b) if isinstance(b, list) else b}" for a, b in e.items() if b not in ('', None, [])))
        elif isinstance(v, dict):
            L += ['', f'## {k}']
            for a, b in v.items():
                if isinstance(b, dict):  # 表：逐键一行，rows 逐行
                    L.append(f'### {a}')
                    for c, x in b.items():
                        if isinstance(x, dict):
                            L += [f'  {r}：{json.dumps(y, ensure_ascii=False) if not isinstance(y, str) else y}' for r, y in x.items()]
                        else:
                            L.append(f"  {c}：{' '.join(map(str, x)) if isinstance(x, list) else x}")
                else:
                    L.append(f'  {a}：{json.dumps(b, ensure_ascii=False) if not isinstance(b, str) else b}')
        else:
            L.append(f'{k}：{v}')
    return L

R = {
    'B087-p001-p040-mingli.json': r_p001,
    'B087-renshi-p041-p080.json': lambda d: r_renshi(d, 'p041–p080 任氏命例 193 造'),
    'B087-renshi-p081-p121.json': lambda d: r_renshi(d, 'p081–p121 任氏命例 172 造'),
    'B087-mingli-biaozhu.json': r_biaozhu,
    'B087-tiaohou-guina.json': r_tiaohou,
}
miss = []
for j in sorted(glob.glob(f'{D}/B087-*.json')):
    b = os.path.basename(j)
    d = json.load(open(j, encoding='utf8'))
    f = R.get(b) or (r_generic if b.startswith(('B087-chanwei', 'B087-mingli-fuhe')) else None)
    if not f:
        miss.append(b); continue
    L = f(d)
    open(j[:-5] + '.txt', 'w', encoding='utf8').write(HEAD.format(j=b) + '\n'.join(L) + '\n')
    print(b, len(L))
if miss:
    sys.exit('未登记渲染：' + ', '.join(miss))
