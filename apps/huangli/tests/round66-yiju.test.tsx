// @vitest-environment jsdom
/** 选日子整页分工（2026-12-27）：同一天的结论，上面那张卡给结论和为什么，月历下只留「哪天、几等、按钮」，候选列表里那天只留日期、等级、农历；几部书怎么说只在卡上写一次；换别的日子，每处跟着变。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';

beforeAll(async () => { await setup(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
const flat = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\s\u200b\u2060]/g, '');
const TALLY = /\d部书里|\d部书说可以，没有一部说不好|几部书都没提到/g;
const FAR = /可以办|可考虑|比上吉差|好在|差在|能用的时辰|冲/;
const CASES = [['titou', ''], ['banjia', '&m=2027-02'], ['anzang', ''], ['anzang', '&m=2027-01'], ['qiyue', ''], ['kaiye', '&m=2027-05'], ['dongtu', '&m=2027-05']] as const;
const open = (e: string, m: string, member: boolean, act?: (el: HTMLElement) => Promise<void>) => see(`#/pick?e=${e}${m}`, { member, tag: `yiju${e}${m}${act ? '点' : ''}`, act });

describe.each([true, false])('会员 %s', (member) => {
  it.each(CASES)('%s%s：荐的那天不说第二遍', async (e, m) => {
    const { el } = await open(e, m, member);
    const card = el.querySelector('.pick-sum')!;
    const up = [...card.querySelectorAll(':scope > .pick-sum-row')].map((r) => /(\d+)日（/.exec(flat(r))![1]);
    expect(el.querySelector('.pick-now-row small, .pick-now-row .alm-why-note')).toBeNull();
    for (const b of el.querySelectorAll('#candidates li button.is-up')) {
      expect(up).toContain(flat(b.querySelector('.d b')));
      expect(flat(b)).toMatch(/农历/); expect(flat(b)).toMatch(/上吉|次吉|平/); expect(flat(b).replace(flat(b.querySelector('.v')), '') /* 头一句「可以办」每行都写（盲审六 B），好在哪、差在哪才不说第二遍 */).not.toMatch(FAR);
    }
    // 几部说宜、几部说忌：卡上最多摊开一次、折着一次之内；卡外头一句都没有（折着的「为什么先推」不算）
    const rest = el.querySelector('main')!.cloneNode(true) as Element; rest.querySelectorAll('.pick-sum, .alm-rank, .alm-tierwhy').forEach((x) => x.remove());
    expect(flat(card).match(TALLY)?.length ?? 0).toBeLessThanOrEqual(1);
    if (flat(card).match(TALLY)) expect(flat(rest).match(TALLY)).toBeNull();
  });
  it('点别的日子：月历下、列表、下面大卡都换成那天，几部说宜几部说忌在依据里照说', async () => {
    const { el } = await open('titou', '', member, async (root) => { root.querySelector<HTMLElement>('[data-date="2026-12-30"]')!.click(); });
    expect(flat(el.querySelector('.pick-now-row p'))).toBe('12月30日（周三），理发：次吉');
    if (member) {
      expect(flat(el.querySelector('#candidates button.on .d b'))).toBe('30');
      const other = [...el.querySelectorAll('#candidates li button:not(.is-up)')]; expect(other.length).toBeGreaterThan(0);
      for (const b of other) expect(flat(b)).toMatch(FAR); // 卡上没说到的，列表里照写好在哪、差在哪
      expect(flat(el.querySelector('.alm-duizhao summary'))).toMatch(TALLY);
    }
    expect(flat(el)).toContain('周三，农历冬月廿二'); // 下面大卡
  });
});
