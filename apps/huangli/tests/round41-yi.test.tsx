// @vitest-environment jsdom
/** 核漏·乙：十位走查人剩下的几条，改过以后留个底。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onDay } from '../src/domain/digest';
import { homeSay } from '../src/domain/homeSay';
import { prepOf } from '../src/domain/nextThing';
import { coy } from '../src/domain/secret';
import { cutNote } from '../src/services/homePlan';
import { setPicked } from '../src/services/picked';
import { putTa, readTa } from '../src/services/ta';
import { NextOn } from '../src/ui/NextThing';
import { Together } from '../src/ui/Nexts';
import { tidy } from '../src/ui/tidy';

const at = (s: string) => vi.setSystemTime(new Date(`${s}+08:00`));
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.stubGlobal('fetch', () => Promise.reject(new Error('offline'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('核漏·乙', () => {
  it('不写是什么事的领证，锁屏上也不写丈夫、妻子（r15-N8）', () => {
    expect(coy('明天冲丈夫', ['领证'])).toBe('明天冲家里人');
    expect(coy('明天冲妻子', ['理发'])).toBe('明天冲妻子');
  });
  it('出成绩：前一天叫找账号，当天说刷不出来别急，不连说（L01-X）', () => {
    const h = { days: [{ name: '高数出成绩', date: '2027-01-14' }] };
    const day = homeSay(h, '2027-01-14', '今天')!.s, eve = homeSay(h, '2027-01-13', '今天')!.s;
    expect(eve).toMatch(/账号/);
    expect(day).not.toMatch(/账号/);
    expect(day).toMatch(/别急/);
    expect(onDay(day, '明天')).toBe('明天高数出成绩，查分要用的账号先找出来'); // 前一晚那句
    expect(onDay(eve, '明天')).toBe('后天高数出成绩');
    // 同类：当天才用得上的半句，前一晚不说
    const pay = homeSay({ days: [{ name: '付款', date: '2027-01-14' }] }, '2027-01-14', '今天')!.s;
    expect(pay).toBe('今天付款，交好了，点开勾一下');
    expect(onDay(pay, '明天')).toBe('明天付款，看一眼账号、金额和转账限额');
  });
  it('再婚的，离婚证写进领证清单（r15h）', () => expect(JSON.stringify(prepOf('领证', 'jiaqu'))).toContain('离婚证'));
  it('染过的，到日子不叫「该理发了」（r25f-3）', async () => {
    setPicked('titou', '2026-12-27', '染头发'); at('2027-01-04T09:00:00');
    expect((await cutNote('2027-01-04'))[0]?.title).toMatch(/^该打理头发了/);
    localStorage.clear(); setPicked('titou', '2026-12-27', '理发');
    expect((await cutNote('2027-01-04'))[0]?.title).toMatch(/^该理发了/);
  });
  it('「见面」「看清了」折行时不拆（r21h-P5、r31h-排7）', () => {
    const { container } = render(<>{tidy('手头的做完就好；见面顺，合同看清了再签')}</>);
    const kept = [...container.querySelectorAll('.alm-nw')].map((x) => x.textContent).join('｜');
    expect(kept).toMatch(/见面/);
    expect(kept).toMatch(/看清了/);
  });
  it('出成绩那张卡当场填哪天回家（L01h-2）', () => {
    at('2027-01-14T10:14:00');
    render(<NextOn />);
    expect(screen.getByText('哪天回家？')).toBeTruthy();
    expect(screen.getByText('开学哪天？')).toBeTruthy();
  });
  it('说了「成了」就关掉的，隔三天再问一回，不再问是不是对象（05h-2）', () => {
    putTa({ name: '学长', birth: '2006-10-05' });
    render(<Together name="学长" today="2026-12-27" since="2026-12-25" />); cleanup();
    expect(readTa()?.mate).toBe(true);
    const seen = (d: string) => { const { container } = render(<Together name="学长" today={d} once />); const t = container.textContent; cleanup(); return t; };
    expect(seen('2026-12-29')).toBe('');
    expect(seen('2027-01-01')).toMatch(/和学长哪天在一起的/);
    expect(seen('2027-01-06')).toBe(''); // 一共两次
  });
});
