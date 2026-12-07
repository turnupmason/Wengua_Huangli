import re, json, sys
sys.stdout.reconfigure(encoding='utf-8')
SCR = r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad"
OUT = r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data"
MN = ['正','二','三','四','五','六','七','八','九','十','十一','十二']
SRC = "B013《鰲頭通書大全》（熊宗立原著，鍾義明校正點註，武陵出版社繁體豎排掃描本；創始人交付 PDF，sha256 ed828b34…bb113）"
NOTE_BASE = "AI 录入整理；创始人 2026-12-06 授权默认审定。逐格看圖錄入（無文字層），干支照印刷字形；「?」或 note 標明的為字小、墨污或原書自相矛盾處，見 B013-2 筆記不確定清單。鍾義明按語受版權保護，只記其要點，不錄全文。"
def L(s):
    return [t for t in re.split(r'[\s，、。]+', s.strip()) if t]
def m12(s):
    """12 個地支/天干字串 → {月:值}"""
    s = s.replace(' ', '')
    assert len(s) == 12, (s, len(s))
    return {MN[i]: s[i] for i in range(12)}
def mlist(items):
    assert len(items) == 12, items
    return {MN[i]: items[i] for i in range(12)}
def load_monthly(header_prefix):
    """從 b013_2_data.txt 取「main|外」逐月表。"""
    lines = open(SCR + r"\b013_2_data.txt", encoding='utf-8').read().splitlines()
    out = {}
    on = False
    for ln in lines:
        if ln.startswith('## '):
            on = ln[3:].startswith(header_prefix)
            continue
        if on:
            m = re.match(r'^(\d+)\s+(.*)$', ln)
            if not m:
                continue
            k = MN[int(m.group(1)) - 1]
            body = m.group(2)
            main, _, wai = body.partition('|')
            ent = {'主': L(main)}
            if L(wai):
                ent['外'] = L(wai)
            out[k] = ent
    return out
def dump(name, obj):
    p = OUT + '/' + name
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    print('wrote', p)
