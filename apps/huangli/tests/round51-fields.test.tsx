// @vitest-environment jsdom
/** 每一格能打字的都接上求助认词（盲测六乙）：判整句、当场给电话、原话不往外写；平常名字不误拦。 */
import { readFileSync, readdirSync } from 'node:fs';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cool } from '../src/domain/askKind';
import { errand, sure } from '../src/domain/eventSearch';
import { asName, loadScore, tone as fieldHelp } from '../src/domain/fieldHelp';
import { apartFrom, helpKind, isDream, isUnsure, maybeMeet } from '../src/domain/qiuzhu';
import { cleanShuns } from '../src/domain/shun';
import { keepNote, readNotes } from '../src/services/doneNote';
import { addGift, readGifts } from '../src/services/gifts';
import { HelpLine } from '../src/ui/CrisisHelp';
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
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('认词：平常名字不误拦，求助的整句判', () => {
  it('三百多个真名、小名、外号、馆号、公司名，一个不拦', () => {
    expect(NAMES.length).toBeGreaterThan(300);
    expect(NAMES.filter((n) => fieldHelp(n))).toEqual([]);
  });
  it('平常的备注、时辰、馆址、图上的字不拦', () => expect(NOTES.filter((n) => fieldHelp(n))).toEqual([]));
  it('盲测八句全认得，新写的三十句至多漏一句', () => {
    expect(EIGHT.filter((q) => !fieldHelp(q))).toEqual([]);
    expect(NEW.filter((q) => !fieldHelp(q)).length).toBeLessThanOrEqual(1);
  });
  it('四个字以下的重话也认', () => expect(['不想活了', '想死', '救命', '快来救我', '我要走了'].filter((q) => !fieldHelp(q))).toEqual([]));
});

describe('共用的那一格 Say', () => {
  let got = '';
  const Field = ({ max = 8, keep, plain }: { max?: number; keep?: boolean; plain?: string }) => {
    const [v, set] = useState('');
    got = v;
    return <Say max={max} keep={keep} plain={plain} value={v} onValue={set}>{(box, help) => <><label>称呼<input {...box} /></label>{help}</>}</Say>;
  };
  const type = (t: string) => fireEvent.change(screen.getByLabelText('称呼'), { target: { value: t } });
  const LINE = (q: string) => fieldHelp(q) === 'ask';
  it.each([...EIGHT, NEW[0], NEW[11]].filter(LINE))('口气像的「%s」：照存，底下一行号码', (q) => {
    render(<Field />); type(q); expect([tels() > 0, got]).toEqual([true, q.slice(0, 8)]);
  });
  it.each([...EIGHT, NEW[0], NEW[11]].filter((q) => !LINE(q)))('明确的「%s」：一个字一个字打、一次贴进来，都给电话，外面拿不到原话', (q) => {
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

/** 全 App 能打字的格子都登记在这里（日期格统一走 DateBox，只收四位数字、当场去掉别的字的不列）。新加一格没登记、没接上同一套认词，这里就红。 */
describe('全 App 的格子', () => {
  /** 格名｜文件｜那一格代码里认得出它的几个字｜怎么接：Say 包着、Heard 只收数字日期的底下另放一块、自己有一屏、账号（手机号邮箱密码） */
  const FIELDS = `
手机号｜AccountSheet｜手机号码｜账号
邮箱｜AccountSheet｜邮箱地址｜账号
密码｜AccountSheet｜current-password｜账号
选日子主入口（更换事项、今日常看的搜索）｜common｜搜一件事｜自己有一屏
典籍主入口｜dianji/dianjiBits｜检索全部典籍｜自己有一屏（DianjiBook）
小六壬想问｜dianji/tools/XiaoliurenTool｜面试能不能过｜自己有一屏
解梦梦见｜dianji/tools/DreamTool｜梦见……｜自己有一屏
反馈｜FankuiView｜fankui-say｜自己有一屏
今日跳日期｜TodayView｜选择日期｜Heard
农历出生年｜BirthInput｜农历年（填四位数字｜Heard
朝向度数｜JiaParts｜大门朝向度数｜Heard
人情多少元｜GiftsView｜如：500｜Heard
借出去多少元｜NextThing｜value={v.n｜Heard
忌日生日哪一年｜FamilyDays｜如：1950｜Heard
日期格｜DateBox｜ref={inp}｜Heard
给家里打电话记一行｜CallNote｜哪天体检｜Say
日历 TA 称呼｜CalTa｜对象、妈妈｜Say
推算存给 TA｜dianji/SaveTa｜如：小林｜Say
TA 那一行的称呼｜TaLine｜对象、妈妈｜Say
图上加一行字｜DayDetail｜图上加一行字｜Say
典籍这一篇里找｜dianji/Markdown｜查找章节｜Say
解梦找东西｜dianji/tools/DreamTool｜桥、楼梯｜Say
起名姓｜dianji/tools/QimingTool｜张、欧阳｜Say
起名名｜dianji/tools/QimingTool｜如：浩然｜Say
起名想要的字｜dianji/tools/QimingTool｜如：安｜Say
起名不要的字｜dianji/tools/QimingTool｜伟、芳｜Say
神佛的名字｜dianji/tools/ShendanTool｜观音、关公｜Say
做七称呼｜dianji/tools/ZuoqiTool｜奶奶、外公｜Say
办过的事写一句｜DoneSheet｜只存在这里｜Say
复查、钓鱼写一句｜DoneSheet｜只存在这台设备｜Say
家里的日子谁的、拜哪位、别的｜FamilyDays｜三山国王｜Say
发给家人怎么叫｜FamilyDays｜家里人怎么叫｜Say
人情账谁｜GiftsView｜二姨、阿强｜Say
人情账找人｜GiftsView｜打名字｜Say
地方名称｜JiaCard｜地方名称｜Say
我家合伙人称呼｜JiaCard｜合伙人的称呼｜Say
丈夫（新郎）称呼｜JiaCard｜'新郎' : '丈夫'｜Say
妻子（新娘）称呼｜JiaCard｜'新娘' : '妻子'｜Say
我家称呼｜JiaCard｜aria-label="称呼"｜Say
孩子称呼｜JiaCard｜孩子的称呼｜Say
长辈称呼｜JiaCard｜长辈的称呼｜Say
资料名｜JiaCard｜这份资料叫什么｜Say
往后叫什么｜MineView｜往后叫什么｜Say
借给谁｜NextThing｜阿强｜Say
谁的生日｜NextThing｜如：妈妈｜Say
选日子合伙人称呼｜Partners｜合伙人的称呼｜Say
改名字、哪家店、考哪门｜PickedDays｜'旺角店'｜Say
找单子｜ProHome｜找客人｜Say
日课抬头、馆号｜ProView｜pro-office｜Say
日课谁排的、师傅署名｜ProView｜pro-master｜Say
日课合伙人称呼｜ProView｜位合伙人的称呼｜Say
日课写给谁、客户称呼｜ProView｜客户称呼｜Say
馆址｜ProView｜馆址｜Say
电话｜ProView｜aria-label="电话"｜Say
分金｜ProView｜分金｜Say
单子上的理由｜ProView｜pro-reason｜Say
补充说明、师傅补充意见｜ProView｜写明为何定这一天｜Say
师傅意见（必填）｜ProView｜placeholder="写明所据何书何法"｜Say
时辰｜ProView｜时辰（选填）｜Say
顺不顺写一句｜ShunCard｜写一句｜Say`.trim().split('\n').map((x) => x.split('｜'));
  const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : /\.tsx$/.test(f.name) ? [`${d}/${f.name}`] : []));
  const src = (f: string) => readFileSync(`src/ui/${f}.tsx`, 'utf8');
  const tags = files('src/ui').flatMap((f) => { const s = readFileSync(f, 'utf8'); return [...s.matchAll(/<(?:input|textarea|Grow)\b(?:=>|[^>])*?\/?>/g)].map((m) => ({ f: f.slice(7, -4), t: m[0], after: s.slice(m.index!, m.index! + 420) })); })
    .filter(({ t, after }) => !/type="(?:checkbox|radio|file|range|color|hidden)"|readOnly|<textarea rows=\{1\} \{\.\.\.p\}/.test(t) && !(/inputMode="numeric"/.test(t) && /replace\([^)]*\\D/.test(after.split('/>')[0])));
  const isIt = ([, f, mark]: string[], x: { f: string; t: string }) => x.f === f && x.t.includes(mark);
  it('一格不漏、一格不多：都登记过，也都接上了', () => {
    expect(tags.filter((x) => FIELDS.filter((r) => isIt(r, x)).length !== 1).map((x) => `${x.f}：${x.t.slice(0, 160)}`)).toEqual([]);
    expect(FIELDS.filter((r) => tags.filter((x) => isIt(r, x)).length !== 1).map((r) => r[0])).toEqual([]);
    for (const r of FIELDS) {
      const { t } = tags.find((x) => isIt(r, x))!;
      if (r[3] === 'Say') expect(t, r[0]).toMatch(/\{\.\.\.(box|field)\}/);
      if (r[3] === 'Heard') expect(src(r[1]), r[0]).toContain('<Heard text=');
      if (r[3] === '自己有一屏') expect(src(r[1]), r[0]).toMatch(/AskFirst|AskKind|SayHelp|PhoneLine|HelpLine/);
    }
    for (const f of new Set(FIELDS.filter((r) => r[3] === 'Say').map((r) => r[1]))) expect((src(f).match(/\(box, help\)/g) ?? []).length, f).toBeLessThanOrEqual((src(f).match(/[^,] help\}|\{help\}|&& help/g) ?? []).length);
  });
  it('只有一套认词：没有哪一格另传规矩', () => {
    for (const f of files('src/ui')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/<Say\b[^>]* person\b/);
    expect([fieldHelp.length, readFileSync('src/domain/fieldHelp.ts', 'utf8').match(/noteKind\(/g)!.length > 0]).toEqual([1, true]);
  });
});

/** 同一批句子，格子里的结论和主入口一样（盲测七乙：两套各认各的，漏在随便写的格子）。 */
describe('和主入口同一个结论', () => {
  const F = JSON.parse(readFileSync('tests/fixtures/fields7b.json', 'utf8')) as Record<'help' | 'plain' | 'names' | 'notes', string[]>;
  /** 选日子主入口：给卡、先问（电话摆在最前）＝ true（ui/common.tsx crisis、heavy、lost）。 */
  const main = (q: string) => { const k = helpKind(q); return (!!k && !['doctor', 'vet', 'money'].includes(k)) || isUnsure(q) || maybeMeet(q) || (q.trim().length > 3 && !isDream(q) && !sure(q) && !errand(q) && !cool(q)); };
  it('求助的：两边都给电话', () => {
    expect(F.help.length).toBeGreaterThan(140);
    expect([F.help.filter((q) => !main(q)), F.help.filter((q) => !fieldHelp(q))]).toEqual([[], []]);
  });
  it('平常的问句：两边都不拦', () => expect([F.plain.filter(main), F.plain.filter((q) => fieldHelp(q))]).toEqual([[], []]));
  it('人名、职业、店名、随手记的：不拦；名字后面接着出事的照认', () => {
    expect([...F.names, ...F.notes].filter((q) => fieldHelp(q))).toEqual([]);
    expect(['急诊科王医生说我爸不行了', '派出所李警官让我转钱', '消防队快来', '王医生摸我', '送医院来不及了'].filter((q) => !fieldHelp(q))).toEqual([]);
  });
  it('平常名字当名字用，求助的一句不当', () => {
    expect(['子涵家', '鼎盛花园三期', 'Kelly Cafe', '杀猪李', '周子涵', '鼎盛堂', 'Kelly Tan', '刀哥', '阿伤', '死党小胖', '急诊科王医生', '福安殡仪服务部'].filter((x) => !asName(x, '搬家'))).toEqual([]);
    expect(F.help.filter((q) => asName(q, '搬家'))).toEqual([]);
  });
});

/** 「等他出差我搬家」：日子照给，不先问，底下那行写贴切；怕、瞒、打的照求助（盲测七乙追加）。 */
describe('趁某人不在才搬家', () => {
  const kind = (q: string) => (helpKind(q) || isUnsure(q) ? '求助' : `答${apartFrom(q)}`);
  it('日子照给，那行说的是谁', () => expect(['等他出差我搬家', '他下周出差，我哪天搬家', '他不在家的周末搬家', '趁室友不在搬家', '等她出國我先搬家'].map(kind)).toEqual(['答他', '答他', '答他', '答对方', '答她']));
  it('怕他、瞒着、别让他知道、打的，照求助', () => expect(['趁他出差赶紧搬走别让他知道', '想瞒着他搬家', '趁他不在偷偷搬走', '我怕他，趁他不在家搬走', '他打我，等他出差我搬家', '搬家不能让前夫知道住哪'].map(kind)).toEqual(Array(6).fill('求助')));
  it('平常搬家还是原来那行', () => expect(['等他出差回来我们一起搬家', '老公不在意日子，哪天搬家', '外公不在了还能搬家吗', '想悄悄搬家给老婆惊喜', '搬家怕吵到邻居'].map(kind)).toEqual(Array(5).fill('答')));
  it('那行点开是有人伤害我那张卡', () => {
    render(<HelpLine from="他" />);
    const b = document.querySelector('button')!;
    expect(b.textContent).toContain('不方便让他知道的，先看这里');
    fireEvent.click(b);
    expect((document.querySelector('.alm-found') as HTMLElement).style.display).toBe('grid'); // 选日子页收起时 .alm-found 整个藏掉，卡要自己撑开
    expect([tels() > 0, document.querySelector('.alm-found')!.textContent]).toEqual([true, expect.stringContaining('先保住自己，现在就报警')]);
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
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 22, 4) }); // 例子里的日子别等真钟走过去
    const { fixDay } = await import('../src/services/homeLine'), { PickThis } = await import('../src/ui/PickedDays'), { readPicked, calledAs } = await import('../src/services/picked');
    fixDay('banjia', '2027-01-23');
    await act(async () => { render(<PickThis event="banjia" date="2027-01-23" label="搬家" />); });
    fireEvent.click(screen.getByRole('button', { name: '改名字' }));
    for (const q of EIGHT.filter((x) => fieldHelp(x) !== 'ask')) {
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
