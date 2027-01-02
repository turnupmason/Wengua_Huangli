import { beforeEach, describe, expect, it } from 'vitest';
import { digestOf } from '../server/digest';
import { mineDays, type DigestDay } from '../src/domain/digest';
import { homeSay, shopDay, type Home } from '../src/domain/homeSay';
import { homeNow } from '../src/services/digest';
import { setPicked } from '../src/services/picked';

/** 30 天验收 T 组（D-0042 第三条）：每天一句说他的事，今日页首句、「明天」那行、提醒、小组件同一份。 */
const xs = digestOf('2026-12-23', 40);
const none = () => undefined;
const on = (home: Home, d: string) => mineDays(xs, none, home).find((x) => x.d === d) as DigestDay;
const all = (x: DigestDay) => `${x.t}｜${x.s}`;

describe('每天一句不说的话（r03-1、L03-1、L02-6、L05-9、r03-11、r10-9）', () => {
  it('不说上坟、祭祀、看病改天、洗澡改天、属相、下个吉利的日子、酿酒种菜', () => {
    for (const x of xs) {
      const own = all(x).replace(x.e ?? '', '');
      expect(own, x.d).not.toMatch(/扫墓|祭祀|洗头沐浴|属.的|下个吉利|酿|种菜|缝|钓鱼|上香/);
      expect(x.ji.join(), x.d).not.toMatch(/看病|求医|考试|洗头|理发|扫墓|祭/);
      expect(x.p.s, x.d).toBeTruthy(); // 宜那行空的用它，不给空的
    }
  });
});

describe('家里的情况先说（D-0042 第三条）', () => {
  it('忌日当天和前一天头一句是忌日（L04-3）；定好的日子当天、前一天也是（r16-4）', () => {
    const h: Home = { days: [{ name: '爷爷的忌日', date: '2027-01-06', sang: true }, { name: '签约', date: '2026-12-31', event: 'qiyue' }, { name: '理发', date: '2027-01-10', event: 'titou' }] };
    expect(on(h, '2027-01-06').s).toBe('今天是爷爷的忌日，上炷香，或者和家里人说说话。');
    expect(on(h, '2027-01-05').s).toBe('明天是爷爷的忌日，要备的先备好。');
    expect(homeSay(h, '2027-01-05', '今天')!.s).toBe('明天是爷爷的忌日，要备的先备好');
    expect(homeSay(h, '2026-12-30', '今天')!.s).toBe('明天签约，证件、合同放一起，今晚再看一遍' /* 第 14 组：每件事说自己那几样 */);
    expect(homeSay(h, '2026-12-31', '今天')!.s).toMatch(/^今天是签约的日子，(金额、日子看清了再签|签好的合同收好)$/); // 白天、傍晚各一句
    expect(homeSay(h, '2027-01-09', '今天')).toBeNull(); // 理发前一天不用说
    expect(homeSay(h, '2027-01-10', '今天')!.s).toBe('今天定好了理发，照约的点去，别晚了');
  });
  it('丧事不说顺利', () => { expect(homeSay({ days: [{ name: '安葬', date: '2027-01-06', sang: true, event: 'anzang' }] }, '2027-01-06', '今天')!.s).not.toMatch(/顺利/); });
  it('怀着的不叫人修补钉墙挪柜子，不说搬家装修、订婚（L05-4、L05-5）', () => {
    for (const x of mineDays(xs, none, { days: [], preg: () => true, wed: true })) expect(`${x.t}${x.p.s}${x.yi.join()}`, x.d).not.toMatch(/修|补|钉|螺丝|墙|搬|柜|装修|动土|安床|订婚|结婚/);
  });
  it('没满月按月子说，不接大事另挑；相邻两天不同句（L05-6）', () => {
    const ys = mineDays(xs, none, { days: [], yue: () => true });
    ys.forEach((x, i) => { expect(all(x), x.d).not.toMatch(/理发|新衣|走动|出行|大事/); expect(x.yi).toEqual([]); if (i) expect(x.s).not.toBe(ys[i - 1].s); });
  });
  it('定了开业的，隔天一件小事往店里靠，开业那天起照平常（L06-7、L06-C）', () => {
    const h: Home = { days: [], open: '2027-01-20' };
    for (const x of mineDays(xs, none, h)) if (x.d < '2027-01-20' && shopDay(h, x.d)) expect(x.p.s, x.d).toMatch(/开业|店|进货|执照|价目表|招牌|街坊|同行|生意|客人|人流|活动/); else if (x.d >= '2027-01-20') expect(x.p.s, x.d).not.toMatch(/开业单子|进货/);
  });
  it('刚办完的不再说（r02-1、r10-5）', () => {
    const h: Home = { days: [], done: (l) => l === '理发' || l === '看病' };
    for (const x of mineDays(xs, none, h)) expect(`${x.t}${x.yi.join()}`, x.d).not.toMatch(/理发|剪头发|看病|看看医生/);
  });
});

describe('homeNow：从这台手机存的东西里凑', () => {
  beforeEach(() => localStorage.clear());
  it('定的开业、刚剪的头、没满月的孩子、忌日都认得', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ birth: '1995-03-03', nvBirth: '1996-04-04', kids: [{ name: '小满', birth: '2027-01-05' }] }] }));
    setPicked('kaiye', '2027-02-20');
    setPicked('titou', '2027-01-20');
    const h = homeNow('2027-01-21', [{ name: '爷爷的忌日', date: '2027-01-25', sang: true }, { name: '奶奶的农历生日', date: '2027-01-26' }]);
    expect([h.open, h.wed]).toEqual(['2027-02-20', true]);
    expect(h.days.map((x) => x.name)).toEqual(['爷爷的忌日', '开业']);
    expect([h.done!('理发', '2027-01-21'), h.done!('理发', '2027-02-12'), h.done!('签约交易', '2027-01-21')]).toEqual([true, false, false]);
    expect([h.yue!('2027-01-21'), h.yue!('2027-02-15'), h.yue!('2027-02-20')]).toEqual([true, true, false]); // 坐月子算 42 天（D-0044，L05-G）
  });
});
