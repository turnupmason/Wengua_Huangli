/** iPhone 第二版看图·日课单（2026-12-27）：同一句话、同一天、同一张单子，页面上各处说法一致。资料均为虚构。 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { eventMonth } from '../server/almanac';
import { KE_TYPES, defaultReasons, finalize, loadCommissions, newCommission, saidOf, saveCommission, type Commission } from '../src/domain/pro';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { SAMPLES } from '../src/domain/sampleSheet';
import { sampleKey } from '../src/ui/samplePics';
import { Feel } from '../src/ui/Feel';
import { ProView } from '../src/ui/ProView';

const flat = (e: Element | null) => (e?.textContent ?? '').replace(/[\u200b\u2060\s]/g, '');
const open = (c: Commission, ent: 'free' | 'member' = 'free') => { saveCommission(c); return render(<ProView query={`c=${c.id}`} entitlement={ent} onRetryEntitlement={() => {}} />).container; };
const HELP = '我不想活了';
const wed = (more: Partial<Commission> = {}): Commission => ({ ...newCommission('marriage', '2027-01'), office: '某某堂', master: '某师傅', couple: { bride: '子', groom: '戌' }, items: ['nacai', 'anchuang', 'jiaqu'], choices: { jiaqu: { date: '2027-01-23' }, nacai: { date: '2026-12-30', hour: '巳时' }, anchuang: { date: '2027-01-14', hour: '戌时' } }, ...more });
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('格子底下说「不印」的那句，别处一处也不列', () => {
  const c = wed(); c.choices.jiaqu = { date: '2027-01-23', hour: HELP, hourFrom: 'hand', note: HELP, reasons: [HELP, '两家都说好'] };
  it('清单、「已定」那句、定稿都照没填的算；格子里和本机存的还是原话', () => {
    const el = open(c);
    expect(flat(el.querySelector('#pro-review'))).not.toContain(HELP);
    expect(flat(el.querySelector('#pro-hour-jiaqu'))).not.toContain(HELP);
    expect((el.querySelector('#pro-item-jiaqu [aria-label="时辰（选填）"]') as HTMLTextAreaElement).value).toBe(HELP);
    expect(loadCommissions()[0].choices.jiaqu.hour).toBe(HELP);
    const v = finalize(saidOf(c), () => null, new Date('2026-12-24T02:00:00Z')).finals[0];
    expect(JSON.stringify(v)).not.toContain(HELP);
    expect(v.items.find((x) => x.itemId === 'jiaqu')).toMatchObject({ hour: '', hourSource: '未选', note: '', clientReasons: ['两家都说好'] });
  });
  it('只占一行：电话按得到，点开才是整张', () => {
    const p = within(open(c).querySelector<HTMLElement>('#pro-item-jiaqu')!);
    const row = p.getAllByRole('button', { name: /这\s*句不印/ })[0].closest<HTMLElement>('[role="status"]')!;
    expect(row.querySelector('a[href^="tel:"]')).toBeTruthy();
    expect(flat(row)).toContain('先打当地的报警'); // 认不出在哪儿的，也说清先打哪里
    expect(row.querySelector('[role="alert"]')).toBeNull();
    fireEvent.click(within(row).getByRole('button', { name: /这\s*句不印/ }));
    expect(row.querySelector('[role="alert"]')).toBeTruthy();
  });
  it('平常填的一个字不动；App 自己写的理由也不会被当成求助删掉', () => {
    const ok = wed(); expect(saidOf(ok).choices).toEqual(ok.choices);
    for (const [type, id, ev] of [['ruzhai', 'banjia', 'banjia'], ['marriage', 'jiaqu', 'jiaqu'], ['sangshi', 'anzang', 'anzang'], ['kaidian', 'kaiye', 'kaiye']] as const)
      for (const d of eventMonth('2027-01', ev, ev === 'jiaqu' ? { bride: '子', groom: '戌' } : undefined).days) for (const r of defaultReasons(newCommission(type, '2027-01'), id, { date: d.date }, d)) expect(fieldHelp(r), r).toBeNull();
  });
});

it('光是口气像、没说出事的（认错了的平常话）：照存照印，底下留电话；明确出事的才不印（第 258 条）', async () => {
  await loadScore();
  const T = '迎亲车队不要走回头路，走大路，你看着他过去'; expect(tone(T)).toBe('ask'); // 口气表看走眼的一句；哪天不误认了，换一句口气像的
  const c = wed(); c.choices.jiaqu = { date: '2027-01-23', hour: '巳时', note: T };
  expect(saidOf(c).choices.jiaqu.note).toBe(T);
  const el = open(wed()).querySelector<HTMLElement>('#pro-item-jiaqu')!, box = [...el.querySelectorAll('textarea')].at(-1)!;
  fireEvent.change(box, { target: { value: T } });
  expect(loadCommissions()[0].choices.jiaqu.note).toBe(T);
  expect(flat(el)).not.toContain('这句不印'); expect(el.querySelector('a[href^="tel:"]')).toBeTruthy();
  fireEvent.change(box, { target: { value: HELP } });
  expect(JSON.stringify(saidOf(loadCommissions()[0]))).not.toContain(HELP); expect(flat(el)).toContain('这句不印');
});

describe('付费卡', () => {
  it('每种单子配自己的样子，婚嫁那张不给别的用；图和样单都有', () => {
    for (const type of Object.keys(KE_TYPES) as (keyof typeof KE_TYPES)[]) {
      const k = sampleKey({ type, items: KE_TYPES[type].items.map((x) => x.id) });
      if (type === 'kaiye') { expect(SAMPLES[k]).toBeUndefined(); continue; }
      expect(SAMPLES[k].type).toBe(type); expect(existsSync(resolve('src/ui/samples', `${k}.webp`)), k).toBe(true);
    }
    const bury = { type: 'zaozang' as const, items: ['anzang'] };
    expect(SAMPLES[sampleKey(bury)].finals[0].items.map((x) => x.itemId)).toEqual(['anzang']);
    expect(SAMPLES.zaozang.finals[0].items.map((x) => x.itemId)).toEqual(['shuzao']); // 盖房的人不看到安葬
  });
  it.each([[['shuzao'], '定稿、打印这张单子'], [['shuzao', 'anzang'], '定稿、打印建房安葬的日课单'], [['anzang'], '定稿、打印丧葬的日课单']])('建房安葬勾 %s：%s', (items, title) => {
    expect(flat(open({ ...newCommission('zaozang', '2027-01'), items, choices: {} }).querySelector('.alm-lock-title'))).toContain(title);
  });
  it('点过去是开通卡的，按钮先说要会员', () => {
    const t = flat(open(wed())); expect(t).toContain('定稿要会员›'); expect(t).not.toContain('去定稿');
    expect(t.split('定稿要会员›')).toHaveLength(2); // 几件都定了，只在最后一张卡说一遍
  });
});

it('定稿前的清单按日期排', () => {
  expect([...open(wed()).querySelectorAll('#pro-review .pro-summary b')].map(flat)).toEqual(['纳采', '安床', '嫁娶']);
});

it('家用单没带「我家」：写明白，点一下带上；带上以后不再说', () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1986-03-09', shan: '午' }] }));
  const c: Commission = { ...newCommission('ruzhai', '2027-01'), home: true, items: ['banjia'], zhuBirth: '1990-05-01' };
  const el = open(c);
  expect(flat(el)).toContain('没按「我家」的生日、朝向算');
  fireEvent.click(screen.getByRole('button', { name: '带入「我家」' }));
  fireEvent.click(screen.getByRole('button', { name: '换成「我家」的' })); // 手填过的先问
  expect(loadCommissions()[0]).toMatchObject({ zhuBirth: '1986-03-09', shan: { shan: '午' } });
  expect(flat(el)).not.toContain('没按「我家」');
  cleanup(); localStorage.removeItem('huangli.pro.v1');
  expect(flat(open({ ...c, home: undefined }))).not.toContain('没按「我家」'); // 替客户出的不提
});

it('日课单页不出「回到刚才」', () => {
  vi.useFakeTimers();
  try {
    render(<><Feel /><div className="pro-page"><button>去定稿</button></div></>);
    fireEvent.click(screen.getByText('去定稿')); Object.defineProperty(window, 'scrollY', { value: 5000, configurable: true }); vi.advanceTimersByTime(3000);
    expect(screen.queryByText(/回到刚才/)).toBeNull();
  } finally { Object.defineProperty(window, 'scrollY', { value: 0, configurable: true }); vi.useRealTimers(); }
});

it('写法：没有半句话；竖排先给整张；两日比较手机上上下排', () => {
  const pv = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8'), css = readFileSync(resolve('src/ui/pro.css'), 'utf8');
  expect(pv).not.toContain('；确定要用这'); expect(pv).toContain('const [zoom, setZoom] = useState(false)');
  expect(css).toContain('.pro-cmp tr { display: grid; gap: 8px; }');
});
