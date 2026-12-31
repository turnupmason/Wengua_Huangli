// @vitest-environment jsdom
/** 盲审第六轮，主会话改的几条。资料全是虚构的。 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { asName, loadScore } from '../src/domain/fieldHelp';
import { toFanFor } from '../src/domain/fanti';
import { homeNow } from '../src/services/digest';
import { loadSoon } from '../src/services/homeLine';

afterEach(() => { vi.useRealTimers(); localStorage.clear(); });
const family = (from?: string) => localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'ji', name: '奶奶', m: 11, d: 22, ...(from ? { from } : {}) }]));

describe('盲审六', () => {
  it('周年忌日当天不算在办丧事；过世一百天以内才算（x31m-1）', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:00:00+08:00'));
    for (const from of [undefined, '2010-12-27']) {
      family(from); await loadSoon('2026-12-30');
      const h = homeNow('2026-12-30');
      expect(h.sad?.('2026-12-30')).toBe(true); // 首句照旧轻声说
      expect(h.qi?.('2026-12-30')).toBe(false); // 理发、约人、这一周照常
    }
    family('2026-12-01');
    expect(homeNow('2026-12-30').qi?.('2026-12-30')).toBe(true);
  });
  it('十来个字的店名认作名字，像求助的不认（x34m-1）', async () => {
    await loadScore();
    for (const x of ['小李家的手工面包咖啡店', '外婆家的味道私房菜馆']) expect(asName(x, '开业开市'), x).toBe(true);
    for (const x of ['把药留给女儿的那家药店', '想通了就去的那家店', '最后再去一次那家饭馆']) expect(asName(x, '开业开市'), x).toBe(false);
  });
  it('搜「出门」先说平常出门照常（x02m-1）', () => {
    const h = searchEvents('出门', new Date('2026-12-30T10:00:00+08:00')).hits[0];
    expect(h.id).toBe('chuxing'); expect(h.note).toMatch(/平常出门.*照常/);
  });
  it('繁体系统的手机，人在别处也照系统写「設定」（x40f）', () => {
    expect(toFanFor('', { ui: true })('「设置」里点「添加小组件」')).toBe('「設定」裡點「加入小工具」');
    expect(toFanFor('')('「设置」')).toBe('「設置」');
  });
});

describe('x47m 台湾、香港的用词', () => {
  it('屬相統一叫生肖，續費、身份證、譯名照當地說法；手續費不動', () => {
    const tw = toFanFor('tw'), hk = toFanFor('hk');
    expect(tw('今天冲我的属相，属相相同')).toBe('今天沖我的生肖，生肖相同');
    expect(tw('自动续费的当天扣款，手续费')).toBe('自動續訂的當天扣款，手續費');
    expect(tw('沙特、卡塔尔、意大利、新西兰')).toBe('沙烏地阿拉伯、卡達、義大利、紐西蘭');
    expect(tw('起名、身份证、隐私政策、用邮箱寄出')).toBe('取名、身分證、隱私權政策、用電子郵件寄出');
    expect(hk('隐私政策、起名、用邮箱寄出')).toBe('私隱政策、起名、用電郵寄出');
    // x24m：教人点手机按钮的，照繁体 iPhone 上的叫法写
    for (const f of [tw, hk]) expect(f('点「添加到主屏幕」，再点「添加」；选「存储到“文件”」；点「添加通知」')).toBe('點「加入主畫面」，再點「加入」；選「儲存到『檔案』」；點「新增通知」');
  });
});

it('给健在的老人备寿衣、寿材，不当成家里在办丧事；出殡照旧（x11m-H3）', () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2027-01-12T10:00:00+08:00'));
  const pick = (id: string) => localStorage.setItem('huangli.picked.v1', JSON.stringify({ [id]: '2027-01-09' }));
  for (const id of ['caishouyi', 'shoumu', 'shengji']) {
    pick(id);
    const h = homeNow('2027-01-12');
    expect([h.qi?.('2027-01-05'), h.sad?.('2027-01-09'), h.mourn?.('2027-01-12')], id).toEqual([false, false, false]);
  }
  pick('chubin');
  expect(homeNow('2027-01-12').qi?.('2027-01-05')).toBe(true);
});

it('改名字：「亲子活动」不当求助；已经是一件事的叫法不硬接「请客」「入学」（x26m）', async () => {
  const { asName } = await import('../src/domain/fieldHelp'), { nameWith } = await import('../src/domain/countdown');
  for (const n of ['亲子活动', '户外活动', '六一活动', '春季运动会', '转让店面']) expect(asName(n, '请客'), n).toBe(true);
  for (const n of ['最后一次活动', '不想活动了', '活不下去', '让我走']) expect(asName(n, '请客'), n).toBe(false);
  expect([nameWith('yanke', '请客', '教师聚餐'), nameWith('yanke', '请客', '运动会'), nameWith('yanke', '请客', '二姨'), nameWith('ruxue', '入学', '春季开学')]).toEqual(['教师聚餐', '运动会', '二姨请客', '春季开学']);
});

it('发给过人的日子换了一天，记得原来说的是哪天；没发过的不提（x58f-2）', async () => {
  const { addPicked, markSent, sentOld } = await import('../src/services/picked');
  localStorage.clear();
  addPicked('banjia', '2027-01-23'); addPicked('banjia', '2027-02-02', undefined, ['2027-01-23']);
  expect(sentOld('banjia', '2027-02-02')).toBeUndefined();
  markSent('banjia', '2027-02-02'); addPicked('banjia', '2027-04-17', undefined, ['2027-02-02']);
  expect(sentOld('banjia', '2027-04-17')).toBe('2027-02-02');
  addPicked('banjia', '2027-02-02', undefined, ['2027-04-17']); // 又改回发过的那天：不算改期
  expect(sentOld('banjia', '2027-02-02')).toBeUndefined();
});

it('输入框里粘一长串重复的称呼，不会越长越慢把 App 卡死（x29m-1）', async () => {
  const { fieldHelp, loadScore } = await import('../src/domain/fieldHelp'), { searchEvents, sure } = await import('../src/domain/eventSearch');
  await loadScore(); fieldHelp('搬家'); searchEvents('搬家'); sure('搬家'); // 头一回要备表，不算
  for (const u of ['爷', '奶', '妈', '老', '旧', '爸爸妈妈']) {
    const q = u.repeat(60 / u.length), t = performance.now();
    fieldHelp(q); searchEvents(q); sure(q);
    expect(performance.now() - t, u).toBeLessThan(5000); // 原来 37 个字就要二十秒
  }
}, 60000);
