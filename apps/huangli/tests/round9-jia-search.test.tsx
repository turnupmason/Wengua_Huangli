/** 第六轮 Q 区（搜索与事项入口）、D-0023 第 23 点搜索口径、J 区典籍几处（我家组分支一）。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { searchEvents } from '../src/domain/eventSearch';
import { suggestLead } from '../src/domain/dianji';
import { EVENT_GROUPS } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { EventPicker } from '../src/ui/common';
import { Markdown, isMonthGzTable } from '../src/ui/dianji/Markdown';
import { listSummary } from '../src/ui/PickView';
import { suggestCandidates } from '../server/knowledge';

const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);
const note = (q: string) => searchEvents(q).hits.map((h) => h.note).filter(Boolean).join('；');

describe('D-0023 第 23 点：约会表白一类给今日与出行两个出口', () => {
  it('Q-01：约会、表白、相亲、见网友、520、七夕、纪念日不硬对古书条目（第十一轮 r04-10：出行改成链接）', () => {
    for (const q of ['约会', '表白', '相亲', '见网友', '520', '七夕', '纪念日', '情人节']) {
      const r = searchEvents(q);
      expect(ids(q), q).toEqual([]);
      expect(r.more?.some((l) => l.href === '#/pick?e=chuxing'), q).toBe(true);
      // fix16 E-04g：520、七夕、情人节链到那一天
      if (['520', '七夕', '情人节'].includes(q)) expect(r.link, q).toEqual({ href: expect.stringMatching(/^#\/today\?d=\d{4}-\d\d-\d\d$/), label: expect.stringMatching(/宜不宜出门见人.*冲不冲你/) });
      else expect(r.link, q).toEqual({ href: '#/today', label: expect.stringMatching(/今天宜不宜出门见人.*冲不冲你/) });
      expect(r.none, q).toBeTruthy();
    }
  });
  it('Q-01：见家长对宴客开席与出行', () => {
    expect(ids('见家长')).toEqual(['yanke', 'chuxing']);
    expect(note('见家长')).toMatch(/宴客开席.*出行远行/);
  });
  it('Q-08：纹眉、纹绣对理发剃头；健身、纹身不对', () => {
    for (const q of ['纹眉', '纹绣']) expect(ids(q), q).toEqual(['titou']);
    for (const q of ['健身', '纹身', '分手']) {
      expect(ids(q), q).toEqual([]);
      expect(searchEvents(q).none, q).toMatch(q === '分手' ? /黄历不管，照自己的心意来/ /* 第三十三批 C2：感情的事不劝、不替人定 */ : /老黄历里没有写/);
    }
  });
  it('Q-31：结婚纪念日不带去挑婚期', () => {
    expect(ids('结婚纪念日')).toEqual([]);
    expect(searchEvents('结婚纪念日').none).toMatch(/^纪念日就是那一天，不用另挑/);
    expect(searchEvents('结婚纪念日').link?.href).toBe('#/wode'); // 第三十三批：纪念日能记在「我的」里、每年提醒，直接带过去
  });
  it('界面：搜「约会」先给今日出口，再给出行远行', async () => {
    render(<EventPicker value={null} onPick={() => {}} search />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '约会' } });
    await screen.findByLabelText('搜「约会」找到的事');
    expect(screen.getByRole('link', { name: (n) => n.replace(/\s/g, '').includes('今天宜不宜出门见人') }).getAttribute('href')).toBe('#/today');
    expect(screen.queryByRole('button', { name: '出行远行' })).toBeNull();
    expect(screen.getByRole('link', { name: (n) => n.replace(/\s/g, '').includes('「出行远行」') }).getAttribute('href')).toBe('#/pick?e=chuxing');
  });
});

describe('第六轮 Q 区：常见说法补上、说明对路', () => {
  it('Q-02 考试面试类', () => {
    for (const q of ['报名', '教练证', '考车牌', '国考', '省考', '事业编', '考研', '答辩']) expect(ids(q), q).toEqual(['kaoshi']);
    expect(ids('面签')).toEqual(['kaoshi']);
    expect(ids('签证')).toEqual(['kaoshi', 'chuxing']); // 第六轮回归 rL：办签证不是面谈，另给出行
    expect(ids('签offer')).toEqual(['shangren']);
  });
  it('Q-03 开店类：开业开张排第一，「健身房」不让整句判成没有，「开工作室」不再说「开工」', () => {
    for (const q of ['摆摊', '出摊', '开业大吉', '开健身房', '开工作室', '健身房开业', '工作室开业', '店铺开业']) expect(ids(q)[0], q).toBe('kaiye');
    expect(ids('开工作室')).toEqual(['kaiye']);
    expect(note('开工作室')).toBe('「开工作室」按「开业开张」看');
    expect(ids('租门面')).toEqual(['qiyue']);
    expect(searchEvents('开店').hits[0].note).toBeUndefined();
  });
  it('Q-04 看病类', () => {
    for (const q of ['做B超', '做胃镜', '拔智齿']) expect(ids(q), q).toEqual(['qiuyi']);
  });
  it('Q-06 胎神、孕妇、打孔指到今日胎神；婴儿床对安床；坐月子听医生', () => {
    // 第三十三批 J4（r25h-5）：单搜「胎神」先说是什么，带到典籍那一段，下面就是这几天的方位
    const ts = searchEvents('胎神');
    expect(ts).toMatchObject({ hits: [], taishen: true, none: expect.stringMatching(/家有孕妇.*胎神/), link: { href: expect.stringContaining('#/dianji/book?b=B050') } });
    expect(ts.more?.map((l) => l.href)).toContain('#/today');
    for (const q of ['孕妇', '打孔', '钉钉子']) {
      const r = searchEvents(q);
      expect(r.hits, q).toEqual([]);
      expect(r.none, q).toMatch(/家有孕妇.*胎神/);
      expect(r.link?.href, q).toBe('#/today');
    }
    expect(ids('婴儿床')).toEqual(['anchuang']);
    expect(searchEvents('坐月子').none).toMatch(/听医生/);
  });
  it('Q-07、Q-14、Q-26 买房租房', () => {
    expect(ids('网签')).toEqual(['qiyue', 'maifang']); // 官网盲审：签合同先给「签约交易」
    expect(ids('签购房合同')).toEqual(['qiyue', 'maifang']);
    expect(ids('退租')).toEqual(['qiyue', 'banjia']); // 第十二次盲测：退租是和房东了结，不是搬进去
    expect(ids('验房')).toEqual(['maifang', 'banjia']);
    expect(note('看房')).toMatch(/^看房不用挑日子/);
  });
  it('Q-09、Q-10、Q-11 进货、借钱方向、买三轮车', () => {
    expect(ids('进货')).toEqual(['qiyue', 'chuxing']);
    // 301 句新测第 20 条：借钱先问是哪头，不直接进「借出钱款」；还钱直说不用挑
    expect(searchEvents('借钱').none).toMatch(/借给别人，还是向别人借/);
    expect(searchEvents('还钱').none).toMatch(/不用挑日子/);
    expect(ids('买三轮车')).toEqual(['qiyue', 'chuxing']);
    expect(ids('买三轮车')).not.toContain('maifang');
  });
  it('Q-15、Q-16、Q-17、Q-18、Q-19、Q-20', () => {
    // 1.28.0：出殡（移柩）有入口，追悼会、奔丧一并给
    expect(ids('追悼会')).toEqual(['anzang', 'chubin']);
    expect(ids('奔丧')).toEqual(['anzang', 'chubin']);
    expect(searchEvents('开家长会').none).toMatch(/老黄历里没有写/);
    expect(searchEvents('拜年').link?.href).toBe('#/guonian'); // 先到「过年安排」（N05-3）
    expect(note('买车')).toMatch(/买车」看「签约交易」/);
    expect(searchEvents('备孕').none).toMatch(/「备孕」不用挑日子，身体上的事听医生的/); // 第三十三批 F2（N23h-1）：备孕、要孩子一类同一句
    expect(searchEvents('备孕').none).not.toMatch(/产期/);
    expect(ids('送孩子上幼儿园')).toEqual(['ruxue']);
    expect(ids('回重庆')).toEqual(['chuxing']);
    expect(note('回重庆')).toMatch(/归忌/);
  });
  it('Q-21、Q-23、Q-24、Q-25、Q-27', () => {
    expect(ids('防水')).toEqual(['zhuangxiu']);
    expect(ids('封阳台')).toEqual(['zhuangxiu']);
    expect(ids('开工')).toContain('zhuangxiu');
    expect(ids('求职')).toEqual(ids('面试'));
    expect(note('车子开光')).toMatch(/求平安的，看「祈福还愿」/);
    expect(note('开光')).toMatch(/求平安看「祈福还愿」/);
    expect(note('见客户')).toMatch(/同城见面不用挑日子/);
    expect(ids('付定金')).toEqual(['qiyue']);
  });
  it('Q-28、Q-29、Q-30、Q-32', () => {
    expect(searchEvents('周年').link?.href).toBe('#/tuisuan/zuoqi');
    expect(ids('周年')).toEqual([]);
    expect(searchEvents('三周年').link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('结婚周年').link?.href).toBe('#/wode'); // 同上面的结婚纪念日
    expect(ids('返乡')).toEqual(['chuxing']);
    expect(ids('交车')).toEqual(ids('提车'));
    expect(ids('进香')).toEqual(['qifu']);
    for (const q of ['安太岁', '安太歲']) { const r = searchEvents(q); expect(JSON.stringify(r), q).toMatch(/庙.*祈福还愿/); expect(r.link?.href, q).toBe('#/tuisuan/benming'); } // 第十一轮 r24-1；r24-4：年底改给带月份的祈福链接，不再是按钮加说明
    for (const q of ['装修', '裝修']) expect(note(q), q).toBe('楼房、旧房里面装修按「室内装修」看');
  });
  it('Q-12：「常用」组和今日快捷条一样，有理发、考试面试', () => {
    expect(EVENT_GROUPS[0].ids.slice(0, 3)).toEqual(['chuxing', 'titou', 'kaoshi']);
  });
  it('Q-22：考试面试写面试', () => {
    expect(EVENT_PLAIN.kaoshi).toContain('面试');
  });
});

describe('第六轮 J 区', () => {
  it('J-03：「入宅 先后」的建议是拆开的词，说「分开搜」，不说「换成下面的说法」，也不建议原词换顺序', () => {
    expect(suggestLead(['入宅', '先后'], ['先后', '入宅'])).toBe('分开搜各有结果：');
    expect(suggestLead(['先后入宅'], ['先后', '入宅'])).toBe('连着写的没有，拆开搜各有结果：');
    expect(suggestLead(['哈哈哈'], ['哈哈'])).toBe('短一点的查得到：');
    expect(suggestLead(['结婚'], ['嫁娶'])).toBe('换成下面的说法查得到：');
    expect(suggestCandidates(['入宅', '先后']).map((x) => x.replace(/\s/g, ''))).not.toContain('先后入宅');
    expect(suggestCandidates(['先后入宅'])).not.toContain('先后入宅');
  });
  it('J-04：按月排的干支吉日表上先说怎么读', () => {
    const src = '| 月 | 吉日 | 次吉日 |\n|---|---|---|\n| 正月 | 乙卯 癸卯 | 丁卯 |\n| 二月 | 癸酉 辛未 | 乙巳 |';
    expect(isMonthGzTable([['正月', '乙卯 癸卯', '丁卯']])).toBe(true);
    expect(isMonthGzTable([['卷一', '嫁娶', '']])).toBe(false);
    render(<Markdown src={src} path="dianji/B011.md" links={{ resolve: () => null }} gz />);
    expect(document.body.textContent!.replace(/[\u200b\u2060]/g, '')).toMatch(/怎么读：找你办事那个月/);
  });
  it('J-07：满月酒的专门名单出自《鳌头通书》，折叠标题写明《玉匣记》没有专篇', () => {
    expect(listSummary('《玉匣记》', '铺筵设席（《鳌头通书》）', '办满月酒')).toBe('《玉匣记》没有专讲满月酒的名单，这里按《鳌头通书》《铺筵设席》看');
    expect(listSummary('《玉匣记》', '嫁娶吉日', '婚嫁')).toBe('《玉匣记》「嫁娶吉日」原文');
    expect(listSummary('《鳌头通书》', '铺筵设席（《鳌头通书》）', '宴客开席')).toBe('《鳌头通书》「铺筵设席」的原文');
  });
});
