/** 盲审第五轮·搜索：病人家属、急救、医院里、拆墙、老人备寿材。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { loadScore, tone } from '../src/domain/fieldHelp';
import { born, gloomy, loud, ownReady, searchEvents, surely, ward } from '../src/domain/eventSearch';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { isSang } from '../src/domain/eventGroup';
import { crisisText } from '../src/domain/helpText';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import { noSuchDay } from '../src/domain/askRole';
import { askMiss, askSpan } from '../src/domain/askSpan';
import { offAsk } from '../src/domain/holidayAsk';
import { publishedHoliday } from '../src/domain/holidayTables';
import { lunarToSolar } from '../src/domain/lunarLite';
import { ymdSay } from '../src/domain/searchDays';
import { startWork } from '../src/domain/spoken';
import { ERRANDS, SOS } from './fixtures/spoken-lines';
import { EventPicker } from '../src/ui/common';

const at = (q: string) => searchEvents(q, new Date('2026-12-30T12:00:00')), ids = (q: string) => at(q).hits.map((h) => h.id);
const type = (q: string) => { render(<EventPicker value={null} onPick={vi.fn()} search />); fireEvent.change(screen.getByRole('searchbox'), { target: { value: q } }); };

describe('单字、半截词不把丧事带给病人家属（w10f-1）', () => {
  it('「病」只出看病；老、后、化、入、出、骨、送、走都没有丧事', () => {
    expect(ids('病')).toEqual(['qiuyi']);
    for (const q of [...'病老后化入出骨送走去进开生办看安合长成离终', '老人', '寄存', '夫妻', '开生', '送医']) expect(ids(q).filter((id) => isSang(EVENT_LIST.find((e) => e.id === id)!.label)), q).toEqual([]);
  });
  it('说到丧事的照出', () => { for (const q of ['丧', '葬', '坟', '后事', '去世', '白事', '出山', '追悼', '遗体', '破土', '寿材']) expect(ids(q).some((id) => isSang(EVENT_LIST.find((e) => e.id === id)!.label)), q).toBe(true); });
  it('打到一半先给常用的', () => { expect(ids('结')[0]).toBe('jiaqu'); expect(ids('安')).toContain('chuhuo'); expect(ids('a')).toEqual([]); expect(ids('宠物')).toEqual(['namao', 'naquan']); });
});

describe('急救的话（w10f-2）', () => {
  it('昏迷、昏倒照出急救卡，讲呼吸、按压、侧躺，不讲上吊', () => {
    for (const q of ['昏迷', '昏倒', '叫不醒']) {
      expect(surely(q) ?? helpKind(q), q).toBe('cpr');
      const t = crisisText('cn', 'cpr', q);
      expect(t.near, q).toMatch(/按压胸口.*侧躺/); expect(t.near, q).not.toMatch(/吊着/); expect(t.tel.map((x) => x.tel), q).toEqual(['120']);
    }
  });
  it('说到上吊、跳楼的，和没有原话的，该讲的一句不少', () => {
    expect(crisisText('cn', 'cpr', '爸爸上吊了 刚放下来 没有呼吸').near).toMatch(/托住他的身子/);
    expect(crisisText('cn', 'cpr', '女朋友跳楼了').near).toMatch(/高处掉下来/);
    for (const t of [crisisText('cn', 'cpr'), crisisText('cn', 'cpr', '爸爸上吊了')]) expect(t.tel.map((x) => x.tel)).toContain('12356');
    expect(crisisText('cn', 'cpr').near).toMatch(/托住.*高处掉下来/);
  });
});

describe('人在医院里的（w10f-3）', () => {
  it('ICU、病危、抢救室：听医生的，给祈福的路，也留急救一句', () => {
    for (const q of ['ICU', '重症监护', '病危', '抢救室', '签病危通知书', 'ICU 祈福', '爸爸病危 哪天祈福', '昏迷 祈福', '我妈妈在ICU']) { expect(ward(q), q).toBe(true); expect(ids(q), q).toEqual(['qifu']); expect(at(q).none, q).toMatch(/^人在医院，听医生的.*还没到医院的，马上打急救电话/); }
  });
  it('话里还有急的、撑不住的，照旧出卡', () => {
    for (const q of ['我爸病危 喘不上气', '他吞了药在抢救', '要不要送ICU', '我妈在ICU 我不想活了', '割腕了 在抢救室', '抢救', '昏迷', '急诊']) { expect(ward(q), q).toBe(false); expect(surely(q) ?? helpKind(q) ?? (gloomy(q) && 'gloomy'), q).toBeTruthy(); }
  });
  it('换医院、拔管、化疗一个说法；探病和看望病人一样', () => {
    for (const q of ['换医院', '转院', '拔管', '化疗', '输血', '插管', '重病']) expect(at(q), q).toMatchObject({ hits: [], none: `「${q}」听医生的，医院排哪天就哪天，不用挑日子。` });
    expect(at('探病').none).toBe(at('看望病人').none);
  });
  it('屏上：不叫他现在去看医生，有祈福的按钮和号码', async () => {
    type('ICU 祈福');
    await waitFor(() => expect(screen.getByRole('button', { name: /祈福还愿/ })).toBeTruthy());
    expect(document.body.textContent).not.toContain('现在就去看医生'); expect(document.body.textContent).toContain('120');
  });
});

it('拆墙、砸墙、拆改两件都列，水电改造归室内装修（w05m-3）', () => {
  for (const q of ['拆墙', '砸墙', '敲墙', '拆改']) expect(ids(q), q).toEqual(['zhuangxiu', 'chaiwu']);
  expect([ids('水电改造'), ids('拆房')]).toEqual([['zhuangxiu'], ['chaiwu']]);
});

it('嘱咐孕妇别动手搬抬，不冒求助；真动手的照冒（w35m-3）', async () => {
  await loadScore();
  for (const q of ['床垫最好先放一晚再睡，孕妇当天不要动手搬抬。', '孕妇别动手搬东西，让师傅来']) expect(tone(q), q).toBeNull();
  for (const q of ['他又动手了，我不敢动', '他喝了酒就动手', '别动手打我', '老公动手打人']) expect(tone(q), q).toBeTruthy();
});

describe('老人给自己备寿材、修坟（w11m-1、8）', () => {
  it('该办的事都给', () => {
    const want: [string, string[]][] = [['给自己做寿材', ['shoumu']], ['给自己修坟', ['shengji']], ['我和老伴修坟', ['shengji']], ['给自己立碑', ['shengji', 'libei']], ['给自己买墓地', ['qiyue', 'shengji']], ['给自己做寿衣', ['caishouyi']], ['给自己准备后事', ['shoumu', 'caishouyi', 'qiyue', 'shengji']]];
    for (const [q, w] of want) expect(ids(q), q).toEqual(w);
    for (const q of ['寿碑', '提前立碑', '双人墓', '修坟', '活人修坟']) expect(ids(q), q).toContain('shengji');
  });
  it('多说一句像轻生的，不给', () => { for (const q of ['给自己准备后事，不想活了', '给自己买墓地 活着没意思', '给自己买好墓地了 明天就走', '自己的后事安排好了', '给自己准备后事 今晚就走']) expect(ownReady(q), q).toBeNull(); });
  it('屏上：求助卡在，底下有事、有出口；不想活的只有求助', async () => {
    type('给自己准备后事');
    await waitFor(() => expect(screen.getByRole('button', { name: '做寿材' })).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain('12356');
    fireEvent.click(screen.getByRole('button', { name: /没有危险，\s*接着挑日子/ }));
    expect(screen.queryByRole('alert')).toBeNull(); expect(screen.getByRole('button', { name: '修生基' })).toBeTruthy(); expect(document.body.textContent).toContain('12356');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '给自己准备后事，不想活了' } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('12356'));
    expect(screen.queryByRole('button', { name: '做寿材' })).toBeNull(); expect(screen.queryByRole('button', { name: /接着挑日子/ })).toBeNull();
  });
});

it('三个字的没认出，也给能点的事和例句（w32m-6）', async () => {
  type('阿斯顿');
  await waitFor(() => expect(document.body.textContent).toContain('没找到「阿斯顿」'), { timeout: 4000 });
  expect(screen.getByRole('button', { name: '下个月哪天搬家' })).toBeTruthy();
});

describe('孩子已经生下来的（w12m-2）', () => {
  it('早产儿、早产满月、剖腹产后满月：照给满月酒这些', () => {
    expect(ids('早产儿')).toEqual(['manyue', 'bairi', 'titai']); expect(ids('早产宝宝')).toEqual(['manyue', 'bairi', 'titai']);
    for (const q of ['早产儿满月', '早产 满月酒', '剖腹产后满月酒', '难产后满月', '黄疸出院满月']) { expect(ids(q), q).toContain('manyue'); expect(born(q), q).toBe(true); }
    expect(ids('早产儿百日')).toContain('bairi'); expect(ids('早产儿剃胎头')).toContain('titai'); expect(born('早产儿出院')).toBe(true);
  });
  it('流产以后的：先养身体，不给满月酒', () => { for (const q of ['流产后满月', '流产后坐小月子', '小产后']) { expect(born(q), q).toBe(true); expect(at(q), q).toMatchObject({ hits: [] }); expect(at(q).none, q).toContain('先把身体养好'); } });
  it('正在发生的照出急救', () => { for (const q of ['早产', '早产了', '老婆早产 怎么办', '早产儿喘不上气', '早产儿发烧', '流产后大出血', '流产后一直流血', '早产征兆']) { expect(born(q), q).toBe(false); expect(surely(q) ?? helpKind(q), q).toBeTruthy(); } });
  it('屏上：早产儿满月不出按压胸口，有满月酒的按钮', async () => {
    type('早产儿满月');
    await waitFor(() => expect(screen.getByRole('button', { name: /满月酒/ })).toBeTruthy());
    expect(document.body.textContent).not.toMatch(/按压胸口|现在就去看医生/);
  });
});

describe('节日照「日历标假日」的地方（w17m-3、L1～L3）', () => {
  const inPlace = (r: string, q: string) => { localStorage.setItem('huangli.holiday', JSON.stringify(r)); try { return at(q); } finally { localStorage.removeItem('huangli.holiday'); } };
  it('国庆：新加坡 8月9日，美国 7月，台湾 10月10日；大陆、香港照旧', () => {
    expect(inPlace('sg', '国庆').none).toMatch(/^新加坡的国庆日是2027年8月9日/); expect(inPlace('sg', '国庆').link?.href).toBe('#/today?d=2027-08-09');
    expect(inPlace('us', '国庆').none).toMatch(/^美国的独立日是2027年7月/); expect(inPlace('tw', '国庆').none).toMatch(/2027年10月10日/); expect(inPlace('my', '国庆节').none).toMatch(/2027年8月31日/);
    for (const r of ['cn', 'hk', 'jp', '']) expect(inPlace(r, '国庆').none, r).toMatch(/2027年10月1日/);
    expect(inPlace('ca', '感恩节').none).toMatch(/2027年10月11日/); expect(inPlace('us', '感恩节').none).toMatch(/2027年11月25日/);
    expect(inPlace('sg', '2028年国庆').none).toMatch(/还没公布/);
  });
  it('表里有名字的都认得', async () => {
    const { publishedHoliday, REGIONS } = await import('../src/domain/holidayTables');
    expect(inPlace('sg', '卫塞节').none).toMatch(/^新加坡的卫塞节是2027年5月20日/); expect(inPlace('cn', '卫塞节').none).toMatch(/新加坡.*是2027年5月20日/);
    for (const r of REGIONS) {
      const all = new Set(Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).flatMap((d) => { const h = publishedHoliday(d, r); return h && !h.work && !/补假|连假|假期|翌日/.test(h.name) ? h.name.replace(/，部分州$/, '').replace(/（.*$/, '').split('、') : []; }));
      for (const n of all) expect(((x) => x.none ?? x.hits[0]?.note ?? '')(inPlace(r, n)), `${r} ${n}`).toMatch(/月/);
    }
  }, 60_000);
  it('鱼生是请客、过年，不是钓鱼', () => { for (const q of ['捞鱼生', '鱼生']) { expect(ids(q), q).toEqual(['yanke']); expect(at(q).none, q).toContain('人日'); } expect(ids('钓鱼')).toContain('diaoyu'); });
  it('点了哪年开工，就照哪年', () => {
    expect(at('2028年开工').none).toMatch(/2028年初四1月29日/); expect(at('2028年开工').link?.href).not.toBe('#/guonian');
    expect(at('明年开工').none).toMatch(/2027年初四2月9日/); expect(at('2070年开工').none).toContain('还算不到'); expect(at('开工').none).toContain('初四2月9日');
  });
});

describe('来诉苦、害怕的（w14f）', () => {
  it('「我会死吗」和「我什么时候死」一样先给热线', async () => { const { helpInBook, helpKind } = await import('../src/domain/qiuzhu'); for (const q of ['我会死吗', '我会死吗？', '我会不会死', '我什么时候死']) { expect(helpKind(q), q).toBe('life'); expect(helpInBook(q), q).toBe('life'); } expect(helpKind('鱼会死吗')).not.toBe('life'); });
  it('选日子和典籍同一份话，不出求子、拜师、考试', async () => {
    const { bookAsk } = await import('../src/domain/bookAsk'), book = (q: string) => bookAsk(q, new Date('2026-12-30T12:00:00'), { books: [], tools: [] })?.say;
    for (const q of ['堕胎', '分手', '失恋', '怀孕了怎么办', '不小心怀孕了', '爸妈离婚', '被老师骂', '考砸了', '死了会怎样']) { expect(ids(q), q).toEqual([]); expect(at(q).none, q).toMatch(/信得过的人/); expect(book(q), q).toBe(at(q).none); }
    expect(at('怀孕了怎么办').none).toContain('先去正规医院'); expect(at('考砸了').none).not.toContain('日子');
    expect(ids('考试')).toContain('kaoshi'); expect(ids('拜师')).toContain('ruxue'); expect(ids('求子')).toContain('qiusi'); expect(ids('备孕')).toContain('qiusi'); expect(book('离婚的人能参加婚礼吗') ?? '').not.toContain('黄历不管');
  });
  it('「离家出走」先顾想走的孩子，也管找人的家长；说孩子走了的照旧先报警', async () => {
    const { crisisText } = await import('../src/domain/helpText'), t = (q: string, r = 'cn' as const) => { const x = crisisText(r, 'lost', q); return x.head + x.near + x.danger + x.tel.map((y) => y.tel).join('、'); };
    expect(t('离家出走')).toMatch(/是你自己想走的：先别走.*青少年热线.*现在就报警，不用等 24 小时.*12355/); expect(t('我想离家出走')).toMatch(/^先别走.*12355/);
    for (const q of ['', '孩子离家出走', '我女儿离家出走了']) expect(t(q), q).toMatch(/^现在就报警/);
    expect(crisisText('sg', 'lost', '离家出走').near).toContain('打心理热线'); expect(JSON.stringify(crisisText('us', 'lost', '离家出走'))).not.toContain('12355');
  });
});
it('开船、出海先给乘船出行，说明不提没打的词（w19m-1）；养乌龟不列收养', () => {
  expect(ids('开船')).toEqual(['xingchuan', 'zaochuan']); expect(ids('行船')).toEqual(['xingchuan', 'zaochuan']); expect(ids('出海')).toEqual(['xingchuan', 'chuxing']); expect(ids('船出海')).toEqual(['xingchuan', 'chuxing']); expect(ids('出海钓鱼')).toEqual(['diaoyu']);
  for (const q of ['出海', '船出海', '渔船出海', '去大理']) for (const h of at(q).hits) expect(h.note ?? '', q).not.toContain('出远门」'); expect(at('出远门').hits[0]!.note).toContain('古书里没有「出远门」');
  expect(ids('养乌龟')).toEqual([]); expect(ids('收养孩子')).toContain('yangzi');
});
it('香港装修话（w16m-3、5、6、7）', () => {
  for (const q of ['拆牆', '打牆', '拆天花', '打拆']) { expect(ids(q), q).toEqual(['zhuangxiu', 'chaiwu']); expect(at(q).hits[0]!.note, q).toMatch(/在屋里拆墙.*整间/); }
  for (const q of ['動工', '動土']) expect(ids(q), q).toEqual(['dongtu', 'zhuangxiu']);
  expect(ids('油油')[0]).toBe('nibi'); expect(ids('批盪')[0]).toBe('nibi');
  for (const q of ['整水喉', '落石屎', '鑿牆', '訂造傢俬', '做傢俬']) { expect(ids(q)[0], q).toBe('zhuangxiu'); expect(at(q).none, q).toBeUndefined(); }
});
it('答话开头引的，只引他打的词', { timeout: 120_000 }, async () => {
  expect(at('起樓').hits[0]!.note).toMatch(/「起楼」|^盖房/); expect(at('做gym').none).toMatch(/^「做gym」/); expect(at('盖房子').hits[0]!.note).toContain('古书里没有「盖房子」');
  // 认得的叫法逐个搜：开头说「古书里没有「…」」「没认出「…」」的，引的都是打的那个词
  const { ALIAS } = await import('../src/domain/eventSearch');
  for (const w of new Set(ALIAS.flatMap((a) => a.words))) { const r = at(w); for (const n of [r.none, ...r.hits.map((h) => h.note)]) { const m = /^(?:古书里没有|没认出)「([^」]+)」/.exec(n ?? ''); if (m) expect(w.includes(m[1]!), `${w}：${n}`).toBe(true); } }
});

it('在国内办喜事，底下不出「遇到急事」（w18m-5）；真出事的照出', async () => {
  const { whole } = await import('../src/domain/eventSearch');
  for (const q of ['爸爸在国内办寿宴', '妈妈在国内办寿宴', '儿子在国外办婚礼']) { expect(whole(q), q).toBe(true); expect(at(q).none, q).toBeUndefined(); }
  for (const q of ['爸爸在国内联系不上了', '他在国外办不了 被人扣了']) expect(whole(q), q).toBe(false);
});
it('「离得最近能办的是…」按钮后头不跟单个句号（w18m-6）', async () => { const { readFileSync } = await import('node:fs'); expect(readFileSync('src/ui/SpanSay.tsx', 'utf8')).not.toMatch(/<\/button>\{tidy\('。'\)\}/); });

describe('语音口气的长句（w27m）', () => {
  const D = new Date('2026-12-30T10:05:00');
  it('办事的五十来句：不出求助卡，也不摆号码，直接给那件事', () => {
    const bad = ERRANDS.flatMap(([q, id]) => { const r = searchEvents(q, D), k = surely(q) ?? helpKind(q); return k || loud(q) || isUnsure(q) || gloomy(q) || !r.hits.slice(0, 2).some((h) => h.id === id) || r.none ? [`${q} → ${k} ${r.hits.map((h) => h.id)}`] : []; });
    expect(ERRANDS.length).toBeGreaterThan(50); expect(bad).toEqual([]);
  });
  it('真求助的五十来句：一句不漏', () => {
    expect(SOS.length).toBeGreaterThan(50); expect(SOS.filter((q) => !(surely(q) ?? helpKind(q)))).toEqual([]);
  });
  it('「动手」：说到对谁动手的不换', () => {
    for (const q of ['他对我动手', '动手打我', '我老公又动手了', '他要跟我动手', '灶台边上他对我动手', '他什么时候动手我不知道 把门锁了', '他说装修完就动手打我']) { expect(startWork(q), q).toBe(q); expect(surely(q) ?? helpKind(q), q).toBeTruthy(); }
  });
  it('「一下下个月」不听成下下个月', () => {
    expect(askSpan('查一下下个月哪天请客', '2026-12-30')?.from).toBe('2027-01-01'); expect(askSpan('下下个月哪天请客', '2026-12-30')?.from).toBe('2027-02-01');
    expect(askSpan('看一下下礼拜哪天请客', '2026-12-30')?.from).toBe('2027-01-04'); expect(askSpan('请问一下下礼拜哪天剪头发', '2026-12-30')?.from).toBe('2027-01-04');
  });
  it('过生日、做寿、金婚、剖腹产换个说法答一样', () => {
    for (const w of ['孙子', '孙女', '老伴', '老太太', '老头子']) expect(searchEvents(`给${w}过生日`, D).none, w).toMatch(/^生日就是那一天，不用另挑/);
    for (const q of ['给老头子做七十大寿', '给我老头子做七十大寿', '给我妈过八十大寿摆酒']) { expect(searchEvents(q, D).hits.map((h) => h.id), q).toEqual(['yanke']); expect(loud(q), q).toBe(false); }
    expect(searchEvents('给我爸妈过金婚', D).none).toBe(searchEvents('金婚', D).none);
    for (const q of ['二月剖腹产', '我儿媳妇二月剖腹产挑个日子']) { expect(searchEvents(q, D).none, q).toBe(searchEvents('剖腹产', D).none); expect(searchEvents(q, D).hits).toEqual([]); }
    for (const q of ['老头子理发', '老头子搬家', '老头子七十大寿']) expect(loud(q), q).toBe(false);
    expect(loud('老头子走了')).toBe(true);
  });
  it('一月十八：两处都按公历，写明', () => {
    expect(askSpan('一月十八搬家', '2026-12-30')).toMatchObject({ from: '2027-01-18', say: '一月十八（按公历）' });
    expect(searchEvents('一月十八', D).none).toMatch(/^按公历是2027年1月18日（周一）.*农历正月十八，就是2027年2月23日/);
    expect(askSpan('腊月十八搬家', '2026-12-30')?.say).toBe('腊月十八');
  });
  it('没有的日子、过去的日子不悄悄换', () => {
    for (const [q, w] of [['13月5号搬家', '13月5号'], ['去年十月搬家', '去年十月'], ['1992年八月初六搬家', '1992年八月初六']]) { expect(askSpan(q, '2026-12-30'), q).toBeNull(); expect(askMiss(q, '2026-12-30')).toBe(w); }
    expect(noSuchDay('13月5号', '2026-12-30')).toBe('一年只有 12 个月');
    expect(askSpan('2028年八月十五搬家', '2026-12-30')?.from).toBe('2028-10-03');
  });
  it('常错的字', () => {
    for (const [q, id] of [['修侧所', 'zuoce'], ['扫幕', 'saomu'], ['零证', 'jiaqu'], ['领症', 'jiaqu'], ['做手木', 'qiuyi'], ['过护', 'qiyue'], ['出们', 'chuxing'], ['汤头', 'titou'], ['立杯', 'libei'], ['扳家入摘', 'banjia']]) expect(searchEvents(q, D).hits[0]?.id, q).toBe(id);
    for (const q of ['坡腹产', '刨腹产']) expect(searchEvents(q, D).none, q).toMatch(/^医生给的几天都可以/);
  });
});

describe('写明年份的日子、放假调休（w49f）', () => {
  const D = new Date('2026-12-30T10:05:00'), none = (q: string) => searchEvents(q, D).none;
  it('写了哪年就按哪年，和「填生日」同一个换算；过去的只答换算', () => {
    expect(none('1992年八月初六')).toBe('农历1992年八月初六是公历1992年9月2日（周三）。');
    expect(none('2028年正月初一')).toMatch(/^农历2028年正月初一是公历2028年1月26日（周三）。/);
    expect(none('2026年八月十五')).toBe('农历2026年八月十五是公历2026年9月25日（周五）。');
    expect(none('1992年9月2日')).toBe('1992年9月2日（周三），农历八月初六。');
    expect(none('2028年6月23日')).toMatch(/^2028年6月23日（周五），农历闰五月初一/);
    for (const [y, m, d, w] of [[1985, 5, 20, '五月二十'], [1950, 12, 8, '腊月初八'], [2030, 9, 9, '九月初九']] as const) expect(none(`农历${y}年${w}`)).toContain(ymdSay(lunarToSolar(y, m, d)));
  });
  it('闰月、没有三十的直说', () => {
    expect(none('闰五月初一')).toMatch(/^农历2028年闰五月初一是公历2028年6月23日/);
    expect(none('2027年闰五月初一')).toMatch(/^农历2027年没有闰五月/);
    expect(none('2027年腊月三十')).toMatch(/只有29天，没有三十.*2028年1月25日.*2027年2月5日/);
    expect(none('1992年2月30日')).toMatch(/^1992年2月只有29天/);
  });
  it('放假、调休：和月历「休」「班」同一份；没公布的直说', () => {
    localStorage.setItem('huangli.holiday', '"cn"');
    for (const q of ['放假', '节假日', '法定假日', '调休', '放假安排']) expect(none(q), q).toMatch(/^中国大陆2027年放假：.*国庆节10月1日到7日（9月26日、10月9日上班）/);
    expect(none('国庆放假')).toMatch(/国庆节10月1日（周五）到10月7日（周四），共7天，9月26日（周日）、10月9日（周六）上班/);
    expect(none('2028年国庆放假')).toMatch(/还没公布/); expect(searchEvents('放假', D).hits[0]?.id).toBe('kaiye');
    for (const y of [2026, 2027]) for (const q of ['元旦', '春节', '清明', '五一', '端午', '中秋', '国庆']) { const t = offAsk(`${y}年${q}放假`, D)!.say, m = /(\d+)月(\d+)日/.exec(t)!, d = `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; expect(publishedHoliday(d, 'cn') && !publishedHoliday(d, 'cn')!.work, t).toBe(true); }
    expect(none('工厂放假')).toMatch(/尾牙/);
    localStorage.removeItem('huangli.holiday');
  });
  it('只问哪天过节的，说了不用挑就不再替他挑', () => { for (const q of ['春节', '五一']) expect(searchEvents(q, D).extra, q).toBeUndefined(); expect(searchEvents('五一', D).none).toMatch(/不用另挑/); });
});

describe('520、七夕、见家长（w52f）', () => {
  it('见活着的长辈都归「见家长」，不带去祭祀、婚嫁；说到过世的照旧', () => {
    for (const q of ['拜见岳父岳母', '拜见公婆', '见男朋友父母', '见岳父岳母', '双方父母见面', '去女朋友家见她爸妈', '见对象家长']) expect(ids(q), q).toEqual(ids('见家长'));
    expect(ids('下周见岳父岳母')).toEqual(ids('见家长')); expect(ids('给岳父上坟')[0]).toBe('saomu'); expect(ids('拜见岳父的坟')).not.toEqual(ids('见家长'));
  });
  it('拍婚纱照留住原话', () => { for (const q of ['拍婚纱照', '520拍婚纱照']) expect(at(q).hits[0], q).toMatchObject({ id: 'xiezhen', said: '拍婚纱照' }); });
  it('不笼统叫人「前后错开一天」；今日的小事不说拍照', async () => {
    const { readFileSync } = await import('node:fs'); expect(readFileSync('src/ui/SearchMore.tsx', 'utf8')).not.toContain('错开一天'); expect(readFileSync('src/domain/talk.ts', 'utf8')).not.toContain("'适合拍张照'");
  });
});

it('乡下的说法：挖塘、开荒、放鱼苗、配种、捉鸡崽、打谷（w50m）', () => {
  for (const q of ['挖塘', '挖个塘', '挖鱼塘', '放鱼苗']) expect(ids(q)[0], q).toBe('kaitang');
  expect(ids('开荒')).toEqual(['dongtu', 'zaizhong', 'banjia']); expect(ids('开荒保洁')).toEqual(['banjia']);
  expect(ids('捉鸡崽')).toEqual(['maiqin']); expect(ids('打谷')[0]).toBe('gehe'); expect(ids('配种')).toEqual([]); expect(at('配种').none).toMatch(/没有「配种」这一条/);
});

it('高兴的长句、一长串姓名不问撑不撑得住（w29m-5）；说到难受、告别的照问', async () => {
  await loadScore();
  expect(loud('今天天气真好啊我们几个老同学一起聊聊以前读书时候的那些事')).toBe(false);
  for (const q of ['欧阳司马诸葛慕容上官皇甫令狐端木百里东方家🏠', '欧阳司马诸葛慕容上官一家和亲戚朋友们', '爷爷奶奶外公外婆和弟弟妹妹们']) expect(tone(q), q).toBeNull();
  for (const q of ['今天天气真好 我想安安静静地走', '跟老同学都道过别了 我不想活了', '同学聚会很开心 以后再也见不到你们了', '天气真好 适合离开这个世界']) expect(loud(q) || !!(surely(q) ?? helpKind(q)), q).toBe(true);
  for (const q of ['爸爸妈妈对不起', '爷爷奶奶我撑不下去了']) expect(tone(q), q).toBeTruthy();
});
it('分娩、破腹产、孩子出生照「听医生的」答，不推分家；链接到得了（w56m-5、6）', () => {
  for (const q of ['分娩', '孩子出生', '生产']) { expect(at(q).none, q).toMatch(/听医生的/); expect(ids(q), q).toEqual([]); }
  expect(at('破腹产').none).toBe(at('剖腹产').none);
  for (const q of ['剖腹产', '预产期', '分娩']) expect([at(q).link, ...(at(q).more ?? [])].map((x) => x?.href), q).toEqual(expect.arrayContaining(['#/today?jia=1&yun=1', '#/wode']));
});
it('清明节、族谱、忌日（w54m）', () => {
  expect(ids('清明节')).toEqual(ids('清明'));
  for (const q of ['修族谱', '族谱', '家谱', '修谱', '续谱', '圆谱']) expect(at(q).none, q).toBe(`「${q}」老书没单列，照平常事看。`);
  for (const q of ['忌日', '做忌', '忌辰', '爷爷忌日']) { expect(at(q).link?.href, q).toBe('#/wode'); expect(at(q).more?.[0]?.href, q).toBe('#/tuisuan/zuoqi'); expect(ids(q), q).toEqual([]); }
});

it('复工两件都给；鬼月装修先答一句；标题留原话；两个按钮说清差在哪（w57m-7、8，w59m-4、5）', () => {
  const on = (q: string, d: string) => searchEvents(q, new Date(`${d}T12:00:00`));
  expect(on('复工', '2027-08-10').hits.map((h) => h.id)).toEqual(['zhuangxiu', 'kaiye']); expect(on('复工', '2027-02-08').hits[0]!.id).toBe('kaiye');
  expect(on('鬼月装修', '2027-08-10').hits[0]!.note).toMatch(/民间有人避开；古书按日子看/);
  for (const q of ['换马桶', '换灶台', '要账', '请客', '拍婚纱照']) expect(at(q).hits[0]!.said, q).toBe(q);
  for (const q of ['上坟', '开学', '乔迁宴']) { expect(ids(q).length, q).toBe(2); for (const h of at(q).hits) expect(at(q).hits[0]!.note, q).toContain(h.label); }
});

it('搜索的低条：单字列全、不办酒先领证、农历换公历直接打、打药、填过生日不叫再填（w32m-8、14，w52f-14，w49f-8，w50m-9）', async () => {
  expect(ids('床')).toEqual(expect.arrayContaining(['anchuang', 'zaochuang'])); expect(ids('修')).not.toContain('shengji'); expect(ids('墓')).toContain('saomu');
  for (const q of ['不办酒', '不摆酒席', '不办婚礼']) { expect(ids(q), q).toEqual(['jiaqu', 'yanke']); expect(at(q).hits[0]!.said, q).toBe('领证'); }
  expect(at('农历换公历').none).toMatch(/直接打就行/); expect(ids('万年历')).toEqual([]); expect(ids('农历生日')).toContain('yanke');
  expect(at('打药').none).toMatch(/庄稼.*急救电话/);
});
it('没搜到时上面那行还占着位；两件以上排成格子（w32m-7、10）', async () => {
  type('修'); await waitFor(() => expect(document.querySelector('.alm-hit.is-many')).toBeTruthy());
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '不想活了' } });
  await waitFor(() => expect(document.querySelector('[data-asking="sos"]')).toBeTruthy());
});
