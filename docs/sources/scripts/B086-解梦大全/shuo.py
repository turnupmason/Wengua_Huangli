# B086《解梦大全》下篇象征：解梦工具显示的白话释义（docs/sources/data/B086-shuo.json）合并与自检。
# 2026-12-18：整理稿第九节是速记（名词串、分号堆、＝／→、断开的括注、同义句重复），逐条改成完整白话短句，
#   只改说法、不加原书没有的意思；整理稿太简读不懂的，看原书页面图（render.py）转述补全。
# 运行（仓库根目录）：
#   python -X utf8 -P -E docs/sources/scripts/B086-解梦大全/shuo.py            自检（默认）
#   python -X utf8 -P -E docs/sources/scripts/B086-解梦大全/shuo.py merge <目录>  把 <目录>/out*.json（{条目名: 释义}）并进数据文件，再自检
# 条目名与次序取自整理稿第九节（与 apps/huangli/server/knowledge.ts dreamIndex 同一规则：去「梦见」、跳过页码封底行、同名取第一条）。
# 版权：现代著作，释义全是转述，不录原书句子。AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
DOC = ROOT / 'docs/knowledge/minsu/B086-解梦大全.md'
OUT = ROOT / 'docs/sources/data/B086-shuo.json'
HEAD = {
    'source': 'James R. Lewis、Evelyn Dorothy Oliver《解梦大全》（The Dream Encyclopedia 2nd ed., Visible Ink 2009），刘勇军译，'
              '重庆出版社 2010 年 6 月第 1 版（ISBN 978-7-229-02423-9）；台账 B086；PDF 页＝书页＋16',
    'review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
    'note': '解梦工具每个象征显示的释义：据整理稿 docs/knowledge/minsu/B086-解梦大全.md 第九节逐条改成白话整句（2026-12-18），'
            '整理稿太简处看原书页面转述补全；全为转述。合并与自检 docs/sources/scripts/B086-解梦大全/shuo.py；'
            'apps/huangli/server/knowledge.ts dreamIndex 读取。',
}
LINE = re.compile(r'^- (?:\*\*)?([^*｜：、]{1,24}?)(?:\*\*)?(?:｜[^：]*|p\d[^：]*)?：(.+)$')
SKIP = re.compile(r'^[pP]\d|^\d|封底|封面|扉页|版权|目录|书脊|勒口|插页|附录')


def names():
    lines = DOC.read_text(encoding='utf-8').split('\n')
    start = next(i for i, l in enumerate(lines) if l.startswith('## 九、'))
    out = []
    for l in lines[start:]:
        m = LINE.match(l)
        if not m:
            continue
        n = re.sub(r'^(梦见|梦到|梦中)|（第.条）$', '', m.group(1)).strip()  # 同名重收的并进第一条
        if n and not SKIP.search(n) and n not in out:
            out.append(n)
    return out


FOLD = re.compile(r'死亡|衰落|大凶|弗洛伊德|荣格|基督|耶稣|生殖器|性交|阿尼[玛姆]')
BAD = [
    (re.compile(r'[=＝→/／]|——|…'), '速记符号、破折号或省略号'),
    (re.compile(r'[A-Za-z]'), '英文字母'),
    (re.compile(r'本书|书中|整理|译者|译文|注意：|对照|做梦者|梦者|积极面|消极面|[pP]\d'), '内部字样或速记标签'),
    (re.compile(r'[；，、]。|。[；，、]|；；|，，|（）'), '断句符号连用'),
    (re.compile(r'「[^」]*。[^」]*」'), '引号里有句号'),
]


def lint(name, t):
    errs = [why for re_, why in BAD if re_.search(t)]
    if not t.endswith('。'):
        errs.append('不以句号结尾')
    for a, b in ('（）', '「」', '《》'):
        if t.count(a) != t.count(b):
            errs.append(f'{a}{b}不成对')
    if t.startswith(f'梦见{name}') or t.startswith(f'{name}象征'):
        errs.append('开头重复条目名')
    sents = [s for s in re.split(r'(?<=[。])', t) if s]
    if len(sents) != len(set(sents)):
        errs.append('句子重复')
    if len(t) < 8:
        errs.append('太短')
    # 页面把学派、宗教、讲死亡的句子折起来（apps/huangli/src/ui/dianji/Tools.tsx westParts），剩下的要能单独读
    keep = [s for s in re.split(r'(?<=[；。])', t) if s and not FOLD.search(s)]
    if keep and len(keep) < len(sents) and re.match(r'[也还又]', keep[0]):
        errs.append('折起后剩下的第一句以「也」「还」「又」开头')
    return errs


def check():
    data = json.loads(OUT.read_text(encoding='utf-8'))['shuo']
    want = names()
    missing = [n for n in want if n not in data]
    extra = [n for n in data if n not in want]
    bad = {n: e for n, t in data.items() if (e := lint(n, t))}
    for n in missing[:20]:
        print('缺', n)
    for n in extra[:20]:
        print('多', n)
    for n, e in list(bad.items())[:40]:
        print('改', n, '：', '、'.join(e), '｜', data[n])
    print(f'{len(data)} 条；缺 {len(missing)}，多 {len(extra)}，要改 {len(bad)}')
    return not (missing or extra or bad)


def merge(src):
    got = {}
    for f in sorted(Path(src).glob('out*.json')):
        got.update(json.loads(f.read_text(encoding='utf-8')))
    old = json.loads(OUT.read_text(encoding='utf-8'))['shuo'] if OUT.exists() else {}
    old.update(got)
    order = names()
    shuo = {n: old[n].strip() for n in order if n in old}
    shuo.update({n: t for n, t in old.items() if n not in shuo})  # 多出的留着，让自检报出来
    OUT.write_text(json.dumps({**HEAD, 'count': len(shuo), 'shuo': shuo}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'merge':
        merge(sys.argv[2])
    sys.exit(0 if check() else 1)
