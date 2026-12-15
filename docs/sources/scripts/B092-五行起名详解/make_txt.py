"""B092 机读表 → 同名 .txt 人读版（S4）。

用法：python -X utf8 -I make_txt.py [仓库根]
对 docs/sources/data/B092-*.json 逐份生成同名 .txt：表头写书名、台账、机读版文件名、生成脚本；
正文按 JSON 结构展开——一层键作小标题，字典列成「键：值」，对象列表每项一行（「键=值；…」），标量列表用空格连写。
人读版只换排法，不增删内容；改数据请改生成 JSON 的脚本后重跑本脚本。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SCRIPT = 'docs/sources/scripts/B092-五行起名详解/make_txt.py'
GEN = {  # JSON → 生成或校验它的脚本
    'B092-zi-wuxing.json': 'build_p001_p040.py', 'B092-p001-p040-ganzhi.json': 'build_p001_p040.py',
    'B092-81shu.json': 'build_p041_p080.py', 'B092-shili.json': 'build_p041_p080.py（八字回验 check_p041_p080_bazi.cjs）',
    'B092-xingshi-duyin.json': 'build_xingshi_duyin.py', 'B092-p121-p160-mingzhu-wuge.json': '手录；check_p121_p160_wuge.py 校验',
    'B092-desheng.json': 'build_desheng.py', 'B092-wuge-lizi.json': 'merge_all.py', 'B092-zi-all.json': 'merge_all.py',
    'B092-xingshi-liebiao.json': 'build_xingshi_liebiao.py',
}
LABEL = {  # 常见键名的中文（其余照键名）
    'source': '出处', 'pages': '页码', 'stroke_basis': '笔画口径', 'note': '说明', 'page': '页', 'count': '计数', 'counts': '计数',
    'shu': '81 数', 'marks': '标记', 'wrap_rule': '81 以上', 'wuxing_by_last_digit': '尾数五行', 'zi': '字', 'examples': '例',
    'entries': '条目', 'formula': '五格公式', 'wuge_rules': '五格公式', 'label_errors': '标注印误', 'known_label_errors': '标注印误',
    'geshou': '歌星例', 'geshou_claims': '歌星例声称', 'shili': '第五章实例', 'bazi_examples': '八字例', 'wuge_lijie': '五格例解',
    'li_jiacheng': '李嘉诚例', 'fields': '字段说明', 'priority': '字五行先后', 'pang_rule': '偏旁阴阳五行', 'bushou_bihua': '部首笔画五行',
    'bushou_note': '部首表说明', 'bixing_gejue': '笔形歌诀', 'shengmu_wuxing': '声母五行', 'yunmu_tu': '属土韵母', 'yunmu_shui': '属水韵母',
    'yunmu_i': '韵母 i', 'yin_examples': '声韵例', 'yinyang_wanwu': '万物阴阳', 'season_ling': '四时当令', 'wang_xiang_xiu_qiu_si': '旺相休囚死',
    'dangling_shijian': '当令时间', 'wanwu_wuxing': '万物五行', 'gan': '天干', 'zhi': '地支', 'gan_he': '天干五合', 'gan_ke': '天干相克',
    'changsheng': '十二长生', 'zhi_liuhe': '地支六合', 'zhi_chong_book': '地支相冲（书印）', 'zhi_xing': '地支刑', 'zhi_sanhe': '三合',
    'zhi_sanhui': '三会', 'jiazi': '六十甲子', 'nayin': '纳音', 'nayin_wuxing': '纳音五行', 'gan_body': '天干配身体脏腑',
    'zhi_body_as_printed': '地支配身体脏腑（照印）', 'formulas': '干支公式', 'wuge_shu_yinyang': '五格数阴阳', 'tone_yinyang': '声调阴阳',
    'huangdi_12_xing': '黄帝十二姓', 'huangdi_sons': '黄帝得姓十四子', 'lineages': '得姓谱系', 'shijing_wude': '《世经》五德', 'rank_today': '今姓排位',
    'zuxi_xingshu': '族系姓数', 'zhurong_bazing_tuteng': '祝融八姓图腾', 'zhurong_bazing_diwang': '祝融八姓地望', 'xiyou_xing': '稀有姓',
    'yuan_sifenlei': '袁义达四分类', 'xiaowang_guxing': '已消亡古姓', 'zhengqiao_32': '郑樵《通志·氏族略》32 种',
    'laiyuan_juli': '姓氏来源举例', 'shaohao_niaoguan': '少昊鸟官',
}


def flat(v):
    """一个值写成一行。"""
    if isinstance(v, dict):
        return '；'.join(f'{k}={flat(x)}' for k, x in v.items() if x not in (None, '', [], {}))
    if isinstance(v, list):
        if all(not isinstance(x, (dict, list)) for x in v):
            return ' '.join('—' if x is None else str(x) for x in v)
        return ' ｜ '.join(flat(x) for x in v)
    return '—' if v is None else str(v)


def block(key, v, out, ind=''):
    name = LABEL.get(key, key)
    if isinstance(v, dict) and any(isinstance(x, (dict, list)) for x in v.values()):
        out.append(f'{ind}【{name}】')
        for k, x in v.items():
            if isinstance(x, list) and x and isinstance(x[0], dict):
                out.append(f'{ind}  {LABEL.get(k, k)}（{len(x)} 项）：')
                out += [f'{ind}    {flat(r)}' for r in x]
            elif isinstance(x, dict) and any(isinstance(y, (dict, list)) for y in x.values()):
                block(k, x, out, ind + '  ')
            else:
                out.append(f'{ind}  {LABEL.get(k, k)}：{flat(x)}')
    elif isinstance(v, list) and v and isinstance(v[0], dict):
        out.append(f'{ind}【{name}】（{len(v)} 项）')
        out += [f'{ind}  {flat(r)}' for r in v]
    else:
        out.append(f'{ind}【{name}】{flat(v)}')


def render(fn, d):
    src = d.get('source', {})
    title = src.get('title') or src.get('书名') or '五行起名详解'
    out = [f'# 《{title}》（毛上文、温芳编著；台账 B092）　{fn}',
           f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {fn}；生成脚本 docs/sources/scripts/B092-五行起名详解/{GEN.get(fn, "?")}；人读版由 {SCRIPT} 生成',
           '']
    for k, v in d.items():
        if k == 'source':
            continue
        block(k, v, out)
        out.append('')
    return '\n'.join(out).rstrip() + '\n'


def main():
    fs = sorted(DATA.glob('B092-*.json'))
    assert set(GEN) == {f.name for f in fs}, set(GEN) ^ {f.name for f in fs}
    for f in fs:
        d = json.loads(f.read_text(encoding='utf-8'))
        t = render(f.name, d)
        # 自检：JSON 里每个标量字符串值都出现在人读版里（只换排法，不丢内容）
        miss = []

        def walk(x):
            if isinstance(x, dict):
                for k, y in x.items():
                    walk(y)
            elif isinstance(x, list):
                for y in x:
                    walk(y)
            elif isinstance(x, str) and x and x not in t:
                miss.append(x)
        walk({k: v for k, v in d.items() if k != 'source'})
        assert not miss, (f.name, miss[:5])
        f.with_suffix('.txt').write_text(t, encoding='utf-8', newline='\n')
        print(f'{f.with_suffix(".txt").name}：{t.count(chr(10))} 行')
    print(f'共 {len(fs)} 份 .txt；每份 JSON 的全部字符串值都在人读版里')


if __name__ == '__main__':
    main()
