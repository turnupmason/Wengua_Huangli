"""《梦林玄解》（B102）逐页录文 → 典籍频道的分卷原文稿 docs/knowledge/minsu/B102-NN-卷X-部名.md（NN 是卷号，供排序；App 上不显示）。

按卷端题（`卷｜夢林玄解卷之X`）分篇；卷首之前的序、凡例、传略另成一篇；卷二开头的全书总目归在卷首一篇。
卷尾题有的不刻「終」，与本篇卷端题相同的当卷尾题，不另起一篇。
原文照录繁体；版心、核记、页码不进稿（逐页对照见 docs/sources/books/B102/tr/ 与 data/B102-pages.json）。
用法：python3 render_md.py（会先删掉旧的 B102-NN-*.md 再写）。
"""
import glob, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
TR = os.path.join(ROOT, 'docs/sources/books/B102/tr')
OUT = os.path.join(ROOT, 'docs/knowledge/minsu')
NOTE = ('> AI 录入整理；创始人 2026-12-06 授权默认审定。逐页看图录文，繁体照录；标点按原书圈点与文义所加；'
        '〔X?〕为字迹漫漶、按字形推读的字，□为认不出的字。')


CN = [''] + '一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 二十一 二十二 二十三 二十四 二十五 二十六 二十七 二十八 二十九 三十 三十一 三十二 三十三 三十四'.split()
# 各卷篇名照卷二总目（简体，供文件名与篇名）
PART = ['占繇与总目', '天象部一', '天象部二', '地理部', '人物部一', '人物部二', '人物部三', '形貌部一', '形貌部二', '形貌部三',
        '政事部一', '政事部二', '什物部一', '什物部二', '什物部三', '栋宇部', '服饰部', '饮食部', '卉槁部', '飞走部一', '飞走部二',
        '珍玩部', '文翰部', '名数部', '长柳五神发梦图说', '甘德图一', '甘德图二', '梦禳一-以易占梦', '梦禳二-咒符与禁忌', '梦原',
        '梦徵-天象地理', '梦徵-人物', '梦徵-形貌政事', '梦徵-什物栋宇冠裳饮食蕃槁', '梦徵-飞走珍玩文翰名数']


def cn2int(t):
    return CN.index(t)


DUP = {'v29p061'}  # 与 v29p059 逐字相同的重拍半叶，不重复进稿（同 build.py）


def segs():
    for f in sorted(glob.glob(os.path.join(TR, 'v[0-9][0-9].txt'))):
        page = ''
        for line in open(f, encoding='utf-8').read().splitlines():
            if line.startswith('# p'):
                page = os.path.basename(f)[:3] + line[2:].strip()
                continue
            m = re.match(r'^(\S+?)(＋?)｜(.*)$', line)
            if m and page not in DUP:
                yield m.group(1), bool(m.group(2)), m.group(3).strip()


def main():
    for f in glob.glob(os.path.join(OUT, 'B102-[0-9][0-9]*.md')):
        os.remove(f)
    docs, cur = [], {'n': -1, 'title': '序、凡例与传略', 'lines': []}
    docs.append(cur)
    last = None
    for tag, cont, text in segs():
        if tag in ('版心', '核', '空白', '封面'):
            continue
        if tag == '卷' and text.startswith('夢林玄解') and not re.search(r'[終终]$', text):
            juan = re.sub(r'^夢林玄解卷之?', '卷', text).replace('　', '')
            n = 0 if juan == '卷首' else cn2int(juan[1:])
            if n != cur['n']:
                cur = {'n': n, 'title': juan, 'lines': []}
                docs.append(cur)
                last = None
                continue
        L = cur['lines']
        if cont and last is not None and L:
            # 接上页：接在上一段后面
            L[-1] = L[-1] + text
            continue
        if tag == '卷':
            L.append(f'**{text}**')
        elif tag == '集':
            cur['ji'] = text
            L.append(f'## {text}')
        elif tag == '部':
            L.append(f'### {text.lstrip("○ 　")}')
        elif tag == '題':
            L.append(f'**{text}**')
        elif tag == '等':
            if L and L[-1].startswith('**'):
                L[-1] += f'　{text}'
            else:
                L.append(text)
        elif tag == '占':
            L.append(f'占曰：{text}')
        elif tag == '咒':
            L.append(f'咒曰：{text}')
        elif tag == '例':
            L.append(f'> {text}')
        elif tag == '注':
            L.append(f'（{text}）')
        elif tag in ('符', '圖'):
            # 符图是录文时对图形的描述（不是原书文字）；「上框」一类说法改成读者看得懂的「上方框内」
            L.append('〔' + re.sub(r'([上下])框', r'\1方的框', text) + '〕')
        elif tag == '目':
            L.append(f'- {text}')
        else:  # 解、文、法、署
            L.append(text)
        last = tag
    k = 0
    for d in docs:
        if not d['lines']:
            continue
        n = d['n']
        name = '00a-序与凡例' if n < 0 else f"{'00b' if n == 0 else f'{n:02d}'}-{'卷首' if n == 0 else '卷' + CN[n]}-{PART[n]}"
        head = f"# 《梦林玄解》{'序、凡例与传略' if n < 0 else d['title'] + '　' + PART[n].replace('-', '　')}"
        body = '\n\n'.join(d['lines'])
        with open(os.path.join(OUT, f'B102-{name}.md'), 'w', encoding='utf-8') as f:
            f.write(f'{head}\n\n{NOTE}\n\n{body}\n')
        k += 1
    assert len({d['n'] for d in docs if d['lines']}) == k, '有卷重复分篇'
    print(f'{k} 篇')


if __name__ == '__main__':
    main()
