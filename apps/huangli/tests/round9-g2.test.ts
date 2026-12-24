/**
 * 第九轮修2（选日子页与排序）：只改说法与同级先后，不改任何一天的等级。
 * X1 室内装修不借《玉匣记》动土篇；X2 规则变化说明；X4 钟点一种写法；X5 退一步时辰；X7 同级排后合在一起数；X9、X11 若干说法。
 */
import { describe, expect, it } from 'vitest';
import { pickSource } from './pickSource';
import { basisOf, eventMonth } from '../server/almanac';
import { ruleChangeOf } from '../server/ruleChange';
import { PERIOD, hourLead, xphSay } from '../src/domain/hourSay';
import { fewTag, kidOrder, rankMonth } from '../src/domain/rank';
import { dueNear, taishenPrefer } from '../src/domain/taishen';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const pick = pickSource;

describe('X4 钟点只有一种写法', () => {
  it('PERIOD 是「午时（11–13 点，中午）」，不再 12 小时制', () => {
    expect(PERIOD.午).toBe('午时（11–13 点，中午）');
    expect(PERIOD.酉).toBe('酉时（17–19 点，傍晚）');
    expect(PERIOD.子).toBe('子时（23–1 点，半夜）');
    expect(Object.values(PERIOD).join()).not.toMatch(/中午 11 点到 1 点|清早 5–7 点|傍晚 5–7 点/);
  });
  it('逐时一句结论「中午 11–13 点」', () => {
    expect(hourLead({ zhi: '午', range: '11–13 点', verdict: '凶', notes: [] } as never)).toBe('中午 11–13 点不宜，避开');
  });
  it('卡上「白天能用的时辰只有」', () => {
    expect(fewTag({ few: '巳时（9–11 点，上午）' })).toBe('白天能用的时辰只有巳时（9–11 点，上午）');
  });
});

describe('X1 室内装修不借《玉匣记》动土篇（D-0035 F03 D）', () => {
  const b = basisOf('2027-03-06', 'zhuangxiu');
  it('详情不出动土篇的理由、忌、原文名单；等级不变', () => {
    const j = b.judged!;
    expect(j.reasons).toEqual([]);
    expect(j.ji).toEqual([]);
    expect('listQuote' in b).toBe(false);
    expect(j.zonghe!.yes).not.toContain('玉匣记');
    expect(j.zonghe!.no).not.toContain('玉匣记');
  });
  it('破土动工照旧引动土篇', () => {
    expect(basisOf('2027-03-06', 'dongtu').judged!.reasons.join()).toMatch(/动土开基吉日/);
  });
  it('页顶不再说「借动土修造……和破土动工很像」；每部书怎么说不列玉匣记那一格', () => {
    expect(pick).not.toMatch(/和「破土动工」很像/);
    expect(pick).toMatch(/这里不借破土动工的吉日表，挑出的日子和「破土动工」常常不一样/);
    expect(pick).toMatch(/const noY = NO_YXJ\.has\(ev\)/);
  });
});

describe('X2 规则变化说明', () => {
  it('不讲「排在同样等级的后面」，填了我家说「不按你家算时」', () => {
    const all: string[] = [];
    for (const ev of ['anchuang', 'banjia', 'chuxing', 'rulian', 'zhuangxiu'] as const)
      for (const m of ['2027-01', '2027-03', '2027-05'])
        for (const d of eventMonth(m, ev).days) { const c = ruleChangeOf(ev, d.date); if (c) all.push(c.say); }
    expect(all.length).toBeGreaterThan(0);
    expect(all.join('\n')).not.toMatch(/排在同样等级的后面|排在后面|只给家里有孕妇|不看家里的情况时/);
    const g = ruleChangeOf('zhuangxiu', '2027-03-06', undefined, { gz: '甲子' });
    if (g) expect(g.say).toMatch(/^(2026 年 12 月黄历更新后，这天不按你家算时从|这天不按你家算时在 12 月)/); // D-0037 Q6：几次更新的合成一句
  });
  it('详情里收进「这天和以前不一样？」折叠', () => {
    expect(pick).toMatch(/<Shut t="这天和以前不一样？" \/>/);
  });
});

describe('X5 退一步的时辰', () => {
  it('说相刑不说相冲，退一步的时辰写明也和新人不合', () => {
    expect(xphSay({ h: { zhi: '卯', range: '5–7 点', verdict: '吉' }, kinds: '相刑' }, '卯辰巳午未申酉戌')).toBe('5–21 点的好时辰都和新人相刑，实在要用这天，可退一步用卯时（5–7 点，清早；也和新人相刑），介意的另挑一天');
  });
  it('婚嫁好时辰都和新人不合的那天，卡上也说（v11-T1）', () => {
    const j = basisOf('2027-01-23', 'jiaqu', { bride: '子', groom: '寅' }).judged!;
    // 补做2（x6-B3）：卡上和推荐时辰、核对单同一句（xphSay）
    expect(fewTag(j)).toMatch(/^\d+–\d+ 点的好时辰都和新人\S+?，实在要用这天，可退一步用卯时（5–7 点，清早；也和新人\S+?），介意的另挑一天$/);
  });
  it('「不推荐」一行不再列退一步给的那个时辰', () => {
    expect(pick).toMatch(/skip=\{best\.length \? undefined : xf\?\.h\.zhi\}/);
    expect(pick).toMatch(/h\.zhi !== xf\?\.h\.zhi\)\] as const/);
  });
});

describe('X7 同级排后合在一起数（F08 B、D-0024 第 7 条）', () => {
  // z7：以阿芳为主（gz 丈夫甲戌、nv 阿芳丙子），家有孕妇，安床 2027-01：1/1 正冲老公，原来因「没碰上胎神」排第一
  const days = eventMonth('2027-01', 'anchuang', undefined, { gz: '甲戌', nv: '丙子', shan: '乾' }).days as AlmanacJudgedData[];
  it('D-0037 Q2 B：日胎神那天跨档排后，冲夫妻（同级排后）的 1/1 当本月最好；卡上不说「要留意的事更少」', () => {
    const r = rankMonth(days, true, taishenPrefer('anchuang'), { owners: { 戌: '老公', 子: '阿芳' } });
    expect(r.best[0].date).toBe('2027-01-01'); // 原断言「不是 1/1」（F08 B 时日胎神同级排后）
    expect(r.lead ?? '').not.toMatch(/要留意的事更少/);
  });
  it('宝宝的事：除夕这类俗忌日有别的日子时不当第一张', () => {
    const mk = (date: string, c: string[] = []) => ({ date, cautions: c, zonghe: { tier: '上吉', key: [0], yes: [], no: [], why: [] }, level: '上吉' }) as unknown as AlmanacJudgedData;
    const xs = kidOrder([mk('2027-02-05', ['民间习俗：除夕在家团圆，一般不办喜事']), mk('2027-02-09')], '2027-02-01');
    expect(xs.map((d) => d.date)).toEqual(['2027-02-09', '2027-02-05']);
  });
  it('开店日课拜神入伙不说「搬家安排」', () => {
    expect(dueNear({ due: '2027-04-01', type: 'kaidian' }, 'banjia', '2027-03-29')).toMatch(/谁去店里拜神入伙/);
    expect(dueNear({ due: '2027-04-01', type: 'ruzhai' }, 'banjia', '2027-03-29')).toMatch(/搬家安排/);
  });
});

describe('X6、X8、X9、X11 说法', () => {
  it('大凶不写「最多只算凶」；折叠标题括号收进提示里', () => {
    expect(pick).toMatch(/const capSay = dx \? '单这一条就不宜' : '最多只算凶'/);
    expect(pick).not.toMatch(/（<Shut t=/);
  });
  it('婚凶年说明照 F01：只提醒、同级排后', () => {
    expect(pick).not.toMatch(/一般的日子就别用了/);
    expect(pick).toMatch(/有老讲究说新人宜缓的年份只提醒，同样好的日子里排后/);
  });
  it('上任、看病不提还没出生的孩子；圈的日子换事项也在；分享图那行字按事项记、复制文字不带', () => {
    expect(pick).toMatch(/const unbornSay = \(\(ks\) => \(\['titou', 'chuaner'\]\.includes\(event\)/);
    expect(pick).toMatch(/huangli\.restDays/); // 第十轮 p06-8：「只看我点选的日子」改成「我只有这几天能办」，圈的日子一律列出来
    expect(pick).toMatch(/shareText\(\{ \.\.\.opts\(\), judged: shown, note: undefined,/);
  });
  it('折叠标题「（按女方出生年）」过这一页的叫法', () => {
    expect(pick).toMatch(/<Shut t=\{sayPage\(`还有 \$\{nv60Rest\.length/);
  });
});

