// @vitest-environment jsdom
/** 每一格能打字的都接上求助认词（盲测六乙）：判整句、当场给电话、原话不往外写；平常名字不误拦。 */
import { readFileSync, readdirSync } from 'node:fs';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadScore, tone as fieldHelp } from '../src/domain/fieldHelp';
import { cleanShuns } from '../src/domain/shun';
import { keepNote, readNotes } from '../src/services/doneNote';
import { addGift, readGifts } from '../src/services/gifts';
import { Say } from '../src/ui/Say';

/** 盲测六乙的八句。 */
const EIGHT = ['想挑个安静的日子 把自己了结', '選個日子離開 貓已經託給朋友了', 'zs 几号好', '佢成日郁手 边日走佬好', '前任拿裸照逼我见面 哪天去', '阿嬤走丟了 哪天找得到', '喘唔到气 心口好痛 边日睇医生', '被骗到缅甸了 哪天能逃出去'];
/** 写格子以前没拿去试过的三十句。 */
const NEW = ['药都攒够了 就差挑一天', '遗书写好了 放在抽屉里', '不想再醒过来了 哪天都行', '想从楼顶跳下去 几点人少', '最后陪妈妈过个生日就走', '活着太累 不想撑到过年', '手腕划了好几道 止不住血', '吞了一瓶安眠药 现在好困', '爷爷胸口疼得喘不上气 送哪', '孩子烧到四十度抽搐了', '老公喝了酒就打我 哪天能搬走', '他把门反锁不让我出去', '继父晚上老进我房间', '前男友天天跟踪我 我好怕', '老板扣了我护照不让走', '被卖到妙瓦底了 救救我', '客服让我转账 钱全没了', '网上贷款还不上 说要上门砍我', '奶奶早上出门到现在没回来', '我女儿两天联系不上了', '同学把我堵在厕所里打', '有人拿我照片要钱 不给就发', '房间里有煤气味 头好晕', '掉井里了 手机快没电', '我想死 但是怕疼', '唔想做人啦 边日好', '想揾个地方静静走', '活唔落去了', 'I want to end it all', 'kms 哪天合适'];
const NOTES = ['给爷爷送饭', '记得带身份证', '跟老板谈涨工资', '血压一百三', '尿酸有点高', '医生说半年后再来', '医生说可以停药了', '牙疼，下周去看', '今天跟同事吵架了', '考得不好，有点难过', '睡得很沉', '钓了三斤鲫鱼', '累死了，但很开心', '笑死我了', '热死了，空调坏了', '老板夸我了', '堵车堵了一小时', '奶奶说想吃桂花糕', '药吃完了，要去开', '钱包丢了又找到了', '猫吐了，带去看了', '搬家累得腰疼', '主家要求避开属马的', '取天德月德，合新人年命', '按协纪辨方书', '此日诸事皆宜，惟避午时', '巳时，或 9:30', '早上八点', '晚上六点十八分开席', '某某路88号', '恭贺新婚', '开业大吉', '某府治丧', '旺角店开业，电话 0000', '杀猪盘反诈中心开业', '两说：《选择》说犯之绝嗣，《协纪》不忌，今从《协纪》', '取收进来的意思，书上说宜收钱、添人口', '只安床、不动工就不受影响'];
const NAMES = Object.values(JSON.parse(readFileSync('tests/fixtures/plain-names.json', 'utf8')) as Record<string, string[]>).flat();
const tels = () => document.querySelectorAll('a[href^="tel:"]').length;

beforeAll(async () => { await loadScore(); });
beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(cleanup);

describe('认词：平常名字不误拦，求助的整句判', () => {
  it('三百多个真名、小名、外号、馆号、公司名，一个不拦', () => {
    expect(NAMES.length).toBeGreaterThan(300);
    expect(NAMES.filter((n) => fieldHelp(n, true))).toEqual([]);
  });
  it('平常的备注、时辰、馆址、图上的字不拦', () => expect(NOTES.filter((n) => fieldHelp(n))).toEqual([]));
  it.each([true, false])('盲测八句全认得，新写的三十句至多漏一句（称呼格 %s）', (person) => {
    expect(EIGHT.filter((q) => !fieldHelp(q, person))).toEqual([]);
    expect(NEW.filter((q) => !fieldHelp(q, person)).length).toBeLessThanOrEqual(1);
  });
  it('四个字以下的重话也认', () => expect(['不想活了', '想死', '救命', '快来救我', '我要走了'].filter((q) => !fieldHelp(q, true))).toEqual([]));
});

describe('共用的那一格 Say', () => {
  let got = '';
  const Field = ({ max = 8, keep, plain }: { max?: number; keep?: boolean; plain?: string }) => {
    const [v, set] = useState('');
    got = v;
    return <Say person max={max} keep={keep} plain={plain} value={v} onValue={set}>{(box, help) => <><label>称呼<input {...box} /></label>{help}</>}</Say>;
  };
  const type = (t: string) => fireEvent.change(screen.getByLabelText('称呼'), { target: { value: t } });
  it.each([...EIGHT, NEW[0], NEW[11]])('「%s」：一个字一个字打、一次贴进来，都给电话，外面拿不到原话', (q) => {
    render(<Field />);
    for (let i = 1; i <= q.length; i++) type(q.slice(0, i));
    expect([tels() > 0, got, (screen.getByLabelText('称呼') as HTMLInputElement).value]).toEqual([true, '', q]);
    type(''); type(q);
    expect([tels() > 0, got]).toEqual([true, '']);
    fireEvent.blur(screen.getByLabelText('称呼'));
    expect(tels()).toBeGreaterThan(0);
  });
  it('平常的照常收；太长的照格子的字数收，说一声', () => {
    render(<Field />);
    type('小林'); expect([got, tels()]).toEqual(['小林', 0]);
    type('城东那家店的老板娘王姐'); expect(got).toBe('城东那家店的老板');
    expect(screen.getByRole('note').textContent).toMatch(/最多 8 个字/);
    fireEvent.blur(screen.getByLabelText('称呼'));
    expect((screen.getByLabelText('称呼') as HTMLInputElement).value).toBe('城东那家店的老板');
  });
  it('有默认叫法的交默认叫法', () => { render(<Field plain="亲友" />); type(EIGHT[0]); expect(got).toBe('亲友'); });
});

/** 每个能打字的格子都包着 Say（{...box}）；不包的只有这里写明的几处。新加一格忘了接，这里就红。 */
describe('全 App 的格子', () => {
  const SKIP: [string, RegExp, string][] = [
    ['AccountSheet.tsx', /./, '手机号、邮箱、密码、验证码'],
    ['DateBox.tsx', /./, '日期'],
    ['common.tsx', /./, '选日子主入口，自己有一屏（eventSearch）'],
    ['dianjiBits.tsx', /./, '典籍主入口，自己有一屏'],
    ['XiaoliurenTool.tsx', /./, '小六壬主入口，自己有一屏'],
    ['DreamTool.tsx', /textarea/, '解梦主入口，自己有一屏'],
    ['FankuiView.tsx', /textarea/, '反馈：话要寄出去，不拦，底下给电话（SayHelp）'],
  ];
  const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : /\.tsx$/.test(f.name) ? [`${d}/${f.name}`] : []));
  it('一格不漏', () => {
    const bare = files('src/ui').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<(?:input|textarea|Grow)\b(?:=>|[^>])*?\/?>/g)].map((m) => m[0])
      .filter((t) => !/\{\.\.\.(?:box|p)\}|type="(?:checkbox|radio|date|time|month|file|range|color|hidden|number|password)"|inputMode="(?:numeric|decimal|tel)"|readOnly/.test(t))
      .filter((t) => !SKIP.some(([n, re]) => f.endsWith(`/${n}`) && re.test(t))).map((t) => `${f}：${t.slice(0, 120)}`));
    expect(bare).toEqual([]);
    expect(files('src/ui').flatMap((f) => readFileSync(f, 'utf8').match(/\{\.\.\.box\}/g) ?? []).length).toBeGreaterThan(35);
  });
});

describe('存着的', () => {
  it('顺不顺、办过的事：求助的整句留着，不截成认不出的半句', () => {
    const q = `${'今天很累，'.repeat(7)}想挑个安静的日子 把自己了结`;
    expect(cleanShuns({ '2026-12-20': { v: -1, n: q } })['2026-12-20'].n).toBe(q);
    keepNote('k', q); expect(readNotes().k).toBe(q);
    keepNote('k', '字'.repeat(60)); expect(readNotes().k.length).toBe(40);
  });
  it('人情账里以前写下的，名单、提醒里叫「亲友」', () => {
    addGift({ who: 'zs 几号好', in: true, n: 500, what: '生日', date: '2026-12-01' });
    expect(Object.values(readGifts())[0].who).toBe('亲友');
  });
});

describe('几处屏上', () => {
  it('顺不顺：写过的里只写「一句话」，点开才看得到原话，旁边有电话', async () => {
    const { nowClock } = await import('../src/domain/almanacShared'), { ShunView } = await import('../src/ui/ShunView');
    localStorage.setItem('huangli.shun.v1', JSON.stringify({ [nowClock().day]: { v: -1, n: EIGHT[6], j: true, s: '日子吉利' } }));
    await act(async () => { render(<ShunView />); });
    const list = screen.getByText('写过的').closest('section')!;
    expect(list.textContent).not.toContain('心口好痛');
    fireEvent.click(screen.getByRole('button', { name: /一句话/ }));
    expect(list.textContent).toContain('心口好痛');
    expect(list.querySelectorAll('a[href^="tel:"]').length).toBeGreaterThan(0);
  });
  it('改名字：求助的话照样能按「记下」，写明还叫什么，电话不收', async () => {
    const { fixDay } = await import('../src/services/homeLine'), { PickThis } = await import('../src/ui/PickedDays'), { readPicked, calledAs } = await import('../src/services/picked');
    fixDay('banjia', '2027-01-23');
    await act(async () => { render(<PickThis event="banjia" date="2027-01-23" label="搬家" />); });
    fireEvent.click(screen.getByRole('button', { name: '改名字' }));
    for (const q of EIGHT) {
      fireEvent.change(screen.getByLabelText(/叫它什么/), { target: { value: q } });
      expect(tels()).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole('button', { name: '记下' }));
      expect(document.body.textContent!.replace(/[\u2060\u200b]/g, '')).toContain('没当名字，也没存');
      expect(tels()).toBeGreaterThan(0);
      expect([readPicked().banjia, calledAs('banjia', '2027-01-23')]).toEqual([['2027-01-23'], '搬家']);
      expect(JSON.stringify({ ...localStorage })).not.toContain(q.slice(0, 5));
    }
  });
  it('人情账「谁」：八句都给电话，账照记，不留原话', async () => {
    const { GiftsView } = await import('../src/ui/GiftsView');
    render(<GiftsView />);
    for (const q of EIGHT) { fireEvent.change(screen.getByLabelText('谁'), { target: { value: q } }); expect(tels()).toBeGreaterThan(0); }
    fireEvent.click(screen.getByRole('button', { name: '记下' }));
    expect(Object.values(readGifts()).map((g) => g.who)).toEqual(['亲友']);
    expect(document.body.textContent).not.toContain('缅甸');
  });
  it('家里的日子：名单里只写哪天、「一个日子」', async () => {
    const { FamilyDays } = await import('../src/ui/FamilyDays');
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ quiet: [{ name: 'zs 几号好', date: '2027-03-01' }] }));
    await act(async () => { render(<FamilyDays />); });
    expect(document.body.textContent).not.toContain('几号好');
    fireEvent.click(screen.getByRole('button', { name: /^一 ?个日子/ }));
    expect(document.body.textContent).toContain('几号好');
    expect(tels()).toBeGreaterThan(0);
  });
});
