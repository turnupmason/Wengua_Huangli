/** 第六轮 B、C 区（我家组，D-0023）：称呼按角色取、我家表单、时辰说法与排列。都不改等级。 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { shichenOf } from '../server/shichen';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { bestHours, chongBan, hourWhy, orderHours } from '../src/domain/hourSay';
import { plainXz, xzOwners } from '../src/domain/plain';
import { hoursLine } from '../src/domain/share';
import { zhuFor, type Jia } from '../src/services/jia';
import { JiaCard, SetSwitch, jiaSummary } from '../src/ui/JiaCard';
import { noChongWho } from '../src/ui/common';
import { nightUse } from '../src/ui/PickView';
import { whole } from './whole';

const putStore = (sets: Jia[], cur = 0) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets }));
const H = (zhi: string, verdict: string, x: Partial<ZiliaoHour> = {}): ZiliaoHour =>
  ({ zhi, range: '', verdict, huang: true, dao: '青龙', good: [], bad: [], notes: [], ref: [], other: [], ...x }) as unknown as ZiliaoHour;

describe('B-01、B-02 改坏复测：生日栏按身份与称呼取名，不叫「第 N 位」', () => {
  beforeEach(() => localStorage.clear());
  it('新填：一个人是「你的…」，已婚「丈夫／妻子」，准备结婚「新郎／新娘」', () => {
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('button', { name: '一个人' }));
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && el.textContent === '你的生日建议填')).toBeTruthy();
    expect(screen.getByLabelText('你的出生时刻')).toBeTruthy(); // 标签经 hint() 拆成两段，按输入框的读屏名找
    expect(document.body.textContent).not.toContain('第 1 位');
    fireEvent.click(screen.getByRole('button', { name: '已婚' }));
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && el.textContent === '丈夫的生日建议填')).toBeTruthy();
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && /^妻子的生日建议填/.test(el.textContent ?? ''))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '准备结婚' }));
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && el.textContent === '新郎的生日建议填')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('新娘的称呼'), { target: { value: 'Amy' } });
    expect(screen.getByText(/^新娘（Amy）的生日/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('第 2 位');
  });
  it('再加一套选「爸妈」：直接写「丈夫（爸爸）」「妻子（妈妈）」', () => {
    putStore([{ name: '我', single: true, birth: '2000-08-15' }]);
    render(<JiaCard />);
    fireEvent.click(screen.getAllByRole('button', { name: /再加一套/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: '爸妈' }));
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && el.textContent === '丈夫（爸爸）的生日建议填')).toBeTruthy();
    expect(screen.getByText(/^妻子（妈妈）的生日/)).toBeTruthy();
    // B-13：给朋友看也能选
    fireEvent.click(screen.getByRole('button', { name: '不加了' }));
  });
  it('B-13：新加一套可以选「朋友」', () => {
    putStore([{ name: '我', single: true, birth: '2000-08-15' }]);
    render(<JiaCard />);
    fireEvent.click(screen.getAllByRole('button', { name: /再加一套/ })[0]);
    expect(screen.getByRole('button', { name: '朋友' })).toBeTruthy();
  });
});

describe('B-03：今日页「填生日」先只要生日', () => {
  beforeEach(() => localStorage.clear());
  it('先填生日；身份、家有孕妇在第一层，出生地、性别、房子朝向收在「更多」里（第十一轮 r09-9、r40-6）', () => {
    render(<JiaCard lite />);
    const more = [...document.querySelectorAll('summary')].find((s) => s.textContent?.startsWith('更多：'))!.closest('details')!;
    expect(more.open).toBe(false);
    const first = document.querySelector('input[name="birth"]')!;
    for (const el of [screen.getByRole('button', { name: '已婚' }), screen.getByRole('checkbox', { name: /^家有孕妇/ })]) {
      expect(more.contains(el)).toBe(false);
      expect(first.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(within(more).getByText(/你的出生地/)).toBeTruthy();
    expect(within(more).getByText(/房子大门朝哪个方向/)).toBeTruthy();
    expect(more.contains(document.querySelector('input[name="birth"]'))).toBe(false);
    expect(more.contains(screen.getByRole('group', { name: '性别' }))).toBe(true);
  });
});

describe('B 区小项', () => {
  beforeEach(() => localStorage.clear());
  it('B-04：满 5 套、长辈满 4 位说明上限', () => {
    putStore([1, 2, 3, 4, 5].map((i) => ({ name: `第${i}套`, single: true, birth: '2000-08-15', elders: i === 1 ? [1950, 1951, 1952, 1953].map((y) => ({ name: '长辈', year: y })) : undefined })));
    render(<SetSwitch onAdd={() => undefined} />);
    // 第七轮 x8（fix14 K16）：点了「再加一套」才说上限
    expect(screen.queryByText(whole('最多 5 套；要加新的，先删掉一套。'))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '＋ 再加一套' }));
    expect(screen.getByText(whole('最多 5 套；要加新的，先删掉一套。'))).toBeTruthy();
  });
  it('B-04：长辈满 4 位', () => {
    putStore([{ name: '我', single: true, birth: '2000-08-15', elders: [1950, 1951, 1952, 1953].map((y) => ({ name: '长辈', year: y })) }]);
    render(<JiaCard />);
    expect(screen.getByText(whole(/最多 4 位长辈；要加别人，先删掉一位/))).toBeTruthy();
  });
  it('B-10、B-28：孩子日期示例不用 1968；男的性别说明', () => {
    putStore([{ name: '我', single: true, sex: '男', nanName: '冠宇', birth: '2000-08-15', kids: [{ name: '宝宝', birth: '' }] }]);
    render(<JiaCard />);
    const kid = screen.getByLabelText('宝宝的生日') as HTMLInputElement;
    expect(kid.placeholder).not.toContain('1968');
    expect(document.body.textContent).toContain('性别选填，挑安床、安灶的日子才用'); // 第十轮 p01-11
  });
  it('B-21：什么都没存时点「已婚」不说「已保存」', () => {
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('button', { name: '已婚' }));
    expect(screen.queryByText('已保存')).toBeNull();
  });
  it('B-19、B-22：没填时摘要不写「这件事不看房子朝向」；店铺不带坐山老说法', () => {
    expect(jiaSummary({}, '', true)).toBe('');
    const s = jiaSummary({ single: true, nanName: '小美', birth: '2001-05-20', noHouse: true, places: [{ name: '美甲店', shan: '子', shop: true }] }, '美甲店');
    expect(s).toContain('美甲店（店铺）大门朝南');
    expect(s).not.toContain('老说法');
  });
  it('B-09：一个人「我自己」写「你（属马）」，不写「『我自己』的人」', () => {
    expect(noChongWho({ name: '我自己', single: true, birth: '1990-06-15' })).toBe('你（属马）');
    expect(noChongWho({ name: '我', single: true, nanName: '苏苏', birth: '2000-08-15' })).toBe('苏苏（属龙）');
  });
});

describe('B-15、C-05、C-03、I-15：六十女、埋儿杀按新娘本人称呼，写清按谁的出生年', () => {
  const tang: Jia = { engaged: true, nanName: '阿杰', nvName: '小唐', birth: '1990-08-20', nvBirth: '2001-03-15', lead: '妻子' };
  it('以新娘为主时，女主人仍是新娘，不是新郎', () => {
    const z = zhuFor(tang, 'kaiye')!;
    expect(z.who).toEqual(['小唐', '阿杰']);
    expect(xzOwners(z).女主人).toBe('小唐');
    expect(xzOwners(zhuFor({ ...tang, lead: '丈夫' }, 'kaiye')).女主人).toBe('小唐');
  });
  it('白话主语清楚', () => {
    const ow = xzOwners(zhuFor(tang, 'jiaqu'));
    expect(plainXz('女命辛巳年生，申时犯埋儿杀', false, false, ow)).toBe('申时：旧说按小唐的出生年不利子嗣（《剋择讲义》），只作提醒，信的避开即可');
    expect(plainXz('女命辛巳年生，戌时：六十女「反目」年月日已有寅，差戌字就凑全，时辰勿取戌时（《剋择讲义》）', false, false, ow)).toBe('戌时：古书按小唐的出生年说，这个时辰不宜（《剋择讲义》），避开即可');
  });
});

describe('C-02、B-16、C-04、C-18：时辰理由写人名、不重复', () => {
  it('一个人：「属龙的家人」写成「苏苏（属龙）」，只说一次', () => {
    const h = H('卯', '大吉', { notes: ['刑破害注意：卯时与属龙的家人相害（只提醒，不改等级）', '刑破害注意：卯时与属龙的家人相害（只提醒，不改等级）'] });
    const s = hourWhy(h, undefined, [['苏苏', '辰'], ['苏苏', '辰']]);
    expect(s).toContain('只是和苏苏（属龙）相害，介意的可避开');
    expect(s.split('相害').length - 1).toBe(1);
    expect(hourWhy(h, undefined, [['你', '辰']])).toContain('和你（属龙）相害');
  });
  it('服务器：一个人（女）gz、nv 同一人，刑破害只注一次', () => {
    const sc = shichenOf('2026-12-17', 'chuxing', { gz: '庚辰', nv: '庚辰' });
    for (const h of sc.hours) {
      const n = h.notes.filter((x) => x.startsWith('刑破害注意'));
      expect(new Set(n).size).toBe(n.length);
      expect(n.filter((x) => x.includes('属龙')).length).toBeLessThanOrEqual(1);
    }
  });
  it('同一时辰又相害又相刑（寅巳）：说了「有些不和」就不再补「稍有相犯」', () => {
    const h = H('巳', '吉', { bad: ['时害（与日支相害；协纪：破、刑、害则凶）', '时刑（与日支相刑；协纪：破、刑、害则凶）'], notes: ['时刑注意：这个时辰与当天相刑，只作提醒，不改等级'] });
    expect(hourWhy(h)).not.toContain('稍有相犯');
  });
  it('同一个人这个时辰相合，就不再同一句说相刑', () => {
    const h = H('巳', '大吉', { good: ['你家：巳时与本命申六合'], notes: ['刑破害注意：巳时与属猴的家人相刑（只提醒，不改等级）'] });
    expect(hourWhy(h, undefined, [['亡者或主祭', '申']])).not.toContain('相刑');
  });
  it('C-09、B-20：按店铺排时辰，「房子坐向」写成店', () => {
    const h = H('未', '大吉', { notes: ['刑破害注意：未时与房子坐向（子山）相害（只提醒，不改等级）'] });
    expect(hourWhy(h, undefined, undefined, '美甲店')).toContain('和「美甲店」的坐向（子山）相害');
  });
});

describe('C-10、u5、C-21、C-01、C-08：推荐时辰的排列与说法', () => {
  it('C-10：下拉选的新人生肖冲到的时辰不进推荐、不进分享', () => {
    expect([...chongBan(['卯', undefined])]).toEqual(['酉']);
    const hours = [H('午', '吉'), H('酉', '大吉')];
    expect(bestHours(hours, chongBan(['卯']), '辰巳午未申酉').hours.map((h) => h.zhi)).toEqual(['午']);
    expect(hoursLine(hours, chongBan(['卯']), '辰巳午未申酉')).not.toContain('酉时');
  });
  it('C-21：出行时段里卯时大吉排在戌时吉前面', () => {
    const win = '卯辰巳午未申酉戌';
    expect(bestHours([H('戌', '吉'), H('卯', '大吉')], new Set(), win).hours.map((h) => h.zhi)).toEqual(['卯', '戌']);
    expect(orderHours([H('戌', '吉'), H('卯', '大吉')]).map((h) => h.zhi)).toEqual(['戌', '卯']); // 不给时段时照旧（今日页）
  });
  it('C-01：时段外那一句按事说，「出发」只给出行', () => {
    expect(nightUse('chuxing', true)).toContain('赶车赶飞机');
    for (const ev of ['kaiye', 'qiyue', 'zhuangxiu', 'dongtu', 'titou', 'titai']) expect(nightUse(ev, true)).not.toMatch(/出发|赶车/);
    expect(nightUse('titou', true)).toContain('理发店多半没开门'); // fix16 B3-05
    expect(nightUse('titai', true)).toContain('只作参考');
  });
  it('C-08：时段里没有好时辰时，写明能用的只在时段外', () => {
    const s = hoursLine([H('辰', '凶'), H('午', '凶'), H('卯', '大吉', { range: '05–07点' }), H('亥', '吉', { range: '21–23点' })], new Set(), '辰巳午未申酉戌');
    expect(s).toMatch(/没有好时辰；能用的只在时段外：卯时.*亥时/);
  });
});
