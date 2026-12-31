/** 盲审第七轮·搜索、求助卡、事项目录（y32f、y01f-7、y36f）。 */
process.env.TZ = 'Asia/Shanghai';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAsk } from '../src/domain/askLate';
import { askSpan, splitOff } from '../src/domain/askSpan';
import { MORE_SHEN } from '../src/domain/askRole';
import { SHENDAN } from '../src/domain/shendanData';
import { nowClock } from '../src/domain/almanacShared';
import { PickView } from '../src/ui/PickView';
import { oneSay } from '../src/domain/spoken';
import { sayYear } from '../src/domain/searchDays';
import { readFileSync } from 'node:fs';
import { CERT } from '../src/services/pickArgs';
import { forYoung, halfWord, searchEvents, sure, surely, uneasy, whole } from '../src/domain/eventSearch';
import { farmAsk } from '../src/domain/chores';
import { sangAsk } from '../src/domain/sangAsk';
import { asName, fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { crisisText } from '../src/domain/helpText';
import { daysCut } from '../src/domain/pickCard';
import { helpKind } from '../src/domain/qiuzhu';
import { EventPicker } from '../src/ui/common';
import { useIme } from '../src/ui/ime';
import { Say } from '../src/ui/Say';
import { useState } from 'react';

const flat = (e: Element) => e.textContent!.replace(/\u2060|\s/g, '');
const kind = (q: string) => surely(q) ?? helpKind(q);
const open = (value: 'qiyue' | null = null) => { const onPick = vi.fn(); const c = render(<EventPicker value={value} onPick={onPick} search />).container; return { c, onPick, box: screen.getByRole('searchbox') as HTMLInputElement }; };
const put = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });
const BAD = /没找到|没认出|不用挑日子|宴客开席/;
beforeEach(async () => { await loadScore(); await loadAsk(); });
afterEach(() => { vi.useRealTimers(); cleanup(); });

describe('拼音没选字时', () => {
  it('不下断语；选完字才搜（Chrome：组完字没有新的 input）', async () => {
    const { c, box } = open(); put(box, '理发'); await waitFor(() => expect(flat(c)).toContain('理发')); put(box, '');
    fireEvent.compositionStart(box);
    for (const q of ['b', 'ba', 'ban', 'ban j', 'ban jia']) { put(box, q); await act(async () => { await new Promise((r) => setTimeout(r, 30)); }); expect(flat(c), q).not.toMatch(BAD); }
    box.value = '搬家'; fireEvent.compositionEnd(box, { data: '搬家' });
    await waitFor(() => expect(c.querySelector('.alm-hit button')?.textContent).toContain('搬家'));
  });
  it('Safari：input 在 compositionend 前头，也搜得到', async () => {
    const { c, box } = open(); fireEvent.compositionStart(box); put(box, 'ban jia'); put(box, '搬家'); fireEvent.compositionEnd(box, { data: '搬家' });
    await waitFor(() => expect(c.querySelector('.alm-hit button')?.textContent).toContain('搬家'));
  });
  it('直接打字母的照旧搜得到，选完字母上屏也一样', async () => {
    const a = open(); put(a.box, 'banjia'); await waitFor(() => expect(a.c.querySelector('.alm-hit button')?.textContent).toContain('搬家')); cleanup();
    const b = open(); fireEvent.compositionStart(b.box); put(b.box, 'banjia'); fireEvent.compositionEnd(b.box, { data: 'banjia' });
    await waitFor(() => expect(b.c.querySelector('.alm-hit button')?.textContent).toContain('搬家'));
  });
  it('选字按的回车（229）不算搜', async () => {
    const { c, box, onPick } = open(); put(box, '搬家'); await waitFor(() => expect(c.querySelector('.alm-hit button')).toBeTruthy());
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 }); expect(onPick).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 13 }); expect(onPick).toHaveBeenCalled();
  });
  it('一两个字母先不答；CT 是整词，照搜', () => { for (const q of ['b', 'ba', 'zh']) expect(halfWord(q), q).toBe(true); for (const q of ['CT', 'ct', 'banjia', '搬']) expect(halfWord(q), q).toBe(false); });
});

describe('求助卡', () => {
  it('喊救命的给总卡：急救、报警在前，热线在后', async () => {
    for (const q of ['救命', '救命啊', '救救我', '快救人', '快来救我', '来人啊']) expect(kind(q), q).toBe('danger');
    expect(kind('救命 我不想活了')).toBe('life');
    const { c, box } = open(); put(box, '救命'); await waitFor(() => expect(c.querySelectorAll('a[href^="tel:"]').length).toBeGreaterThan(2));
    const t = [...c.querySelectorAll('a[href^="tel:"]')].map((x) => x.getAttribute('href')); expect(t.indexOf('tel:12356')).toBeGreaterThan(Math.max(t.indexOf('tel:120'), t.indexOf('tel:110')));
  });
  it('说被骗了的都给防骗卡', () => { for (const q of ['被骗了', '网上被骗', '上当了', '我被骗了']) expect(kind(q), q).toBe('scam'); expect(crisisText('cn', 'scam', '被骗了').tel.map((x) => x.tel)).toContain('96110'); });
  it('走路摔倒的不摆心理热线、不说上吊；跳楼的照旧', () => {
    const say = (q: string) => JSON.stringify(crisisText('cn', 'cpr', q)); expect(say('老人摔倒了')).not.toMatch(/12356|吊/); expect(say('老人摔倒了')).toContain('120'); expect(say('有人跳楼了')).toContain('12356');
  });
  it('问办事怎么办的不当求助；对方拦着的照旧先问', () => {
    for (const q of ['我想搬家怎么办', '我想搬家但是婆婆不同意怎么办', '我想结婚怎么办']) expect(uneasy(q) || !!kind(q), q).toBe(false);
    for (const q of ['我想搬家他不让我走怎么办', '我想离开怎么办']) expect(uneasy(q) || !!kind(q), q).toBe(true);
    expect(kind('我想死怎么办')).toBe('life');
  });
  it('师傅写的下葬嘱咐照收；真掉进井里的照旧', () => {
    expect(tone('下葬时辰以棺木落金井为准，不以封土为准，请在十一点半前到达山上。属兔的亲友与辛丑年生的人下葬那一刻转身暂避，礼成后照常上香。')).toBe(null);
    for (const q of ['孩子掉井里了', '有人落井了']) expect(tone(q), q).toBeTruthy();
  });
});

describe('答话、目录', () => {
  it('「明天」先答那天，用法在后', async () => {
    expect(searchEvents('明天', new Date('2026-12-30T10:05:00')).extra?.first).toBe(true);
  });
  it('「作厕」写修厕所，打原名也找得到；翻到别的组不留原来那件的说明', async () => {
    const w = open(); put(w.box, '作厕'); await waitFor(() => expect(w.c.querySelector('.alm-hit button')?.textContent).toContain('修厕所')); cleanup();
    const { c } = open('qiyue'); expect(flat(c)).toContain('签约交易：');
    fireEvent.click([...c.querySelectorAll('.alm-groups button')].find((b) => flat(b) === '丧葬')!); expect(flat(c)).not.toContain('签约交易：');
  });
  it('只查了两天的写是哪两天；跨月的不写', () => {
    expect(daysCut('2027-01', { from: '2027-01-02', to: '2027-01-03' })).toBe('1月2日到3日'); expect(daysCut('2027-01', { from: '2027-01-30', to: '2027-02-03' })).toBe(''); expect(daysCut('2027-01', true)).toBe('');
  });
});

describe('称呼、人名栏（y38f-1）', () => {
  const Field = ({ who }: { who?: boolean }) => { const [v, set] = useState(''); return <Say who={who} value={v} onValue={set}>{(b, help) => <><input {...b} aria-label="谁的" />{help}</>}</Say>; };
  const tels = () => document.querySelectorAll('a[href^="tel:"]').length;
  it('写亲戚是谁，不冒报警急救；说得明白的求助话照旧给电话，也不交出去', () => {
    render(<Field who />); const box = screen.getByLabelText('谁的');
    for (const q of ['我先生那边大伯', '我爱人那边二舅', '我婆家那边大伯', '我前夫那边奶奶', '不在了的姥姥', '我爱人那边住的外婆']) { put(box, q); expect(document.body.textContent, q).not.toMatch(/撑不住|找人帮忙/); expect(tels(), q).toBe(0); }
    for (const q of ['我想死', '不想活了', '他打我', '救命']) { put(box, q); expect(tels(), q).toBeGreaterThan(0); }
  });
  it('备注、事名栏不变：口气像的留一行号码', () => { render(<Field />); put(screen.getByLabelText('谁的'), '我想离开怎么办'); expect(tels()).toBeGreaterThan(0); });
});

it('边打边找的框共用一个：组字中照组字前的找，选完字接着找；离开格子不卡住', () => {
  const Find = () => { const [v, set] = useState(''), ime = useIme(v); return <><input aria-label="找" value={v} onChange={(e) => set(e.target.value)} {...ime.on} /><p data-testid="q">{ime.q}</p></>; };
  render(<Find />); const box = screen.getByLabelText('找') as HTMLInputElement, q = () => screen.getByTestId('q').textContent;
  put(box, '二姨'); fireEvent.compositionStart(box); put(box, '二姨 jia'); expect(q()).toBe('二姨'); put(box, '二姨家'); expect(q()).toBe('二姨家'); fireEvent.compositionEnd(box); expect(q()).toBe('二姨家');
  put(box, ''); fireEvent.compositionStart(box); put(box, 'er yi'); expect(q()).toBe(''); fireEvent.blur(box); expect(q()).toBe('er yi');
});

it('搜「吃饭」要看那天宜不宜宴客；吃不下饭的不算', () => {
  const eat = (q: string) => searchEvents(q, new Date('2026-12-30T10:05:00')).extra?.eat; expect([eat('吃饭'), eat('今天吃饭'), eat('吃不下饭'), eat('买菜')]).toEqual([true, true, undefined, undefined]);
});

describe('生孩子、看病、出院、接人回家：同一个意思同一种答法（y12f、y10f）', () => {
  const NOW = new Date('2026-12-30T10:05:00'), ans = (q: string) => searchEvents(q, NOW);
  it.each<[string, string, RegExp]>([
    ['已经生了', '宝宝出生了 孩子出生了 宝宝生了 已经生了 生了 生完了 我生了 老婆生了 儿媳妇生了 昨天生了 生了个女儿 刚生完孩子 宝宝落地了 当妈妈了', /^恭喜。到「我的」点「已经生了」/],
    ['几点生', '剖腹产选时辰 剖腹产几点好 剖腹产挑吉时 几点生好 几点剖好 生孩子选时辰 哪个时辰生好 宝宝几点出生好', /^几点生也听医生的，时辰不用挑。$/],
    ['哪天生', '哪天生好 几号生好 什么时候生好 宝宝什么时候出生 催产 催生 打催产针 顺产 生孩子', /哪天生都好.*不用挑日子/],
    ['推迟', '推迟复查 改天复查 复查推迟 推迟看病 改天看病 推迟手术 推迟化疗 推迟透析 推迟产检 推迟打针 晚几天复查行吗 今天不想去化疗', /^先问医生能不能推迟，别自己往后拖。$/],
    ['化疗', '化疗 今天能不能化疗 明天可以化疗吗 今天化疗好不好 今天能不能放疗 今天能不能透析', /^「(?:化疗|放疗|透析)」听医生的，医院排哪天就哪天，不用挑日子。$/],
    ['今天能不能看', '今天能不能手术 今天能不能复查 今天能不能看病 今天能打针吗 宝宝可以打疫苗吗', /^医院排哪天就哪天，不用等日子。$/],
    ['出院', '出院 接宝宝回家 接新生儿回家 宝宝出院回家 从月子中心回家 接病人回家 接孩子出院 接妈妈出院 妈妈出院回家 接老公出院 把爸爸从医院接回家 从医院接妈妈回家 出院回家', /听医生的，医院排哪天就哪天，不用挑日子。$/],
    ['接家里人', '接妈妈回家 接爸爸回家 接老人回家 接我妈回家 接孩子回家 带宝宝回家', /^从医院接回来的，医院让哪天出就哪天出，不用挑日子。/],
    ['请人帮忙', '月嫂 请月嫂 月嫂进门 请保姆 保姆进门 请护工', /不用挑日子，早点约好就行。$/],
    ['偏方', '偏方 土方子 秘方', /^身体的事别等/],
    ['生辰', '生辰 生辰八字 生日时辰 出生时辰', /^生辰就是出生的年、月、日、时/],
  ])('%s', (_, qs, say) => {
    for (const q of qs.split(' ')) { const r = ans(q); expect(r.none, q).toMatch(say); expect(r.hits.length === 0 || r.maybe, q).toBeTruthy(); expect(r.extra, q).toBeUndefined(); expect(r.hits.map((h) => h.id), q).not.toContain('shengji'); }
  });
  it('早产、要生了：都是叫人去医院那张卡，不出钟点和日子', () => {
    for (const q of '早产 早产了 要早产了 提前生 提前生了 宝宝提前出生 宝宝提前出生了 孩子提前生了 提前生产 提前分娩 提前临盆 提前发动了 没到预产期就生了 不足月就生了 34周生了 要生了 快生了 马上要生了 老婆要生了 快要临盆了 要生孩子了 发动了 阵痛了 破水了'.split(' ')) { expect(surely(q) ?? helpKind(q), q).toBe('ill'); expect(crisisText('', 'ill', q).near, q).toMatch(/^还没生的.*已经生了的.*「我的」/); }
    expect(crisisText('', 'ill', '发高烧').near).not.toMatch(/还没生的|已经生了/);
  });
  it('字面像、说的是别的：不当成生孩子、出院', () => {
    for (const q of '生气了 要生气了 狗要生了 猫生了 提前生火 生意好了'.split(' ')) { expect(surely(q), q).not.toBe('ill'); expect(ans(q).none ?? '', q).not.toMatch(/恭喜|哪天生/); }
    for (const q of '回家 我回家 回老家 接猫回家 接女朋友回家'.split(' ')) expect(ans(q).hits.map((h) => h.id), q).toContain('chuxing');
    for (const q of '看病 复查 今天适合看病吗'.split(' ')) { expect(ans(q).hits[0]?.id, q).toBe('qiuyi'); expect(ans(q).none, q).toBeUndefined(); }
  });
});

it('春牛、芒神、几龙治水：到古书论年那一年，不叫人买牛、安神位（y49m-1）', () => {
  for (const q of '春牛 春牛图 芒神 春牛芒神 几龙治水 几牛耕田 得辛 几日得辛 明年春牛'.split(' ')) { const r = searchEvents(q, new Date('2026-12-30T10:05:00')); expect(r.hits, q).toEqual([]); expect(r.link?.href, q).toBe('#/tuisuan/nianjing?niu=2027'); }
  expect(searchEvents('买牛', new Date('2026-12-30T10:05:00')).hits[0]?.id).toBe('maoniu');
});

it('叫法不一样、同一件事（y47f-4、5，y14f-7、8，y16f-1、2）', () => {
  const NOW = new Date('2026-12-30T10:05:00'), a = (q: string) => searchEvents(q, NOW), ids = (q: string) => a(q).hits.map((h) => h.id);
  expect(ids('法拍屋')).toEqual(ids('买房')); expect(ids('学业')).toEqual(ids('考试')); expect(ids('骨灰上位')[0]).toBe('anzang');
  expect(ids('上位')).toEqual(['anling', 'chuhuo', 'anzang', 'shangren']); expect(ids('神主牌上位')).toEqual(['anling', 'chuhuo']); expect(a('上位').hits[0].note).toMatch(/升职看「上任入职」/);
  for (const q of ['谈对象', '处对象', '男朋友', '约她', '约他', '喜欢的人', '交女朋友']) expect(a(q).none, q).toBe(a('谈恋爱').none);
  for (const q of ['補運', '做补运', '祭改', '祭解', '消灾解厄']) expect(a(q).none, q).toBe(a('改运').none);
  expect(ids('入塔')).toEqual(ids('骨灰上位')); for (const q of ['视频', '打视频', '和妈妈视频', '微信视频']) expect(ids(q), q).toEqual([]); expect(ids('拍视频')[0]).toBe('kaiye');
  for (const q of ['洗厝', '拚掃', '清囤']) expect(a(q).none ?? ids(q), q).toEqual(a('大扫除').none ?? ids('大扫除'));
});

it('验孕不推求子；没满 18 岁的，搜怀孕也不推求子、结婚，明说这两件的照给（y14f-3）', () => {
  const NOW = new Date('2026-12-30T10:05:00');
  for (const q of ['验孕', '测孕', '早孕']) { const r = searchEvents(q, NOW); expect(r.hits, q).toEqual([]); expect(r.none, q).toMatch(/去医院查一查.*信得过的大人/); }
  for (const q of ['怀孕', '备孕', '试管']) { const r = searchEvents(q, NOW), y = forYoung(r, q); expect(r.none, q).toMatch(/求子/); expect(y.hits, q).toEqual([]); expect(y.none, q).not.toMatch(/求子|结婚/); }
  for (const q of ['求子', '结婚', '搬家']) { const r = searchEvents(q, NOW); expect(forYoung(r, q).hits, q).toEqual(r.hits); }
});

it('「欺负」「被骂」：和「被欺负」「霸凌」一样给电话（y14f-4）', () => { for (const q of ['欺负', '老欺负', '被骂', '被人骂', '被孤立']) expect(surely(q), q).toMatch(/^(?:harm|bully)$/); expect(surely('被骂醒')).toBeNull(); });

it('改名字写剪头发、剃头这类平常事：当名字收下，不冒电话；像求助的照旧不收（y46f-1）', async () => {
  await loadScore();
  for (const q of ['给孩子剪短', '给儿子剪头发', '带孩子剪头', '给爷爷剃头', '先洗后剪', '给狗剪毛', '给爸爸刮胡子', '给奶奶剪指甲', '割草', '给猫剃毛', '给孩子剪刘海']) expect(asName(q, '理发'), q).toBe(true);
  for (const q of ['割腕', '不想活了', '他打我', '最后剪一次头发']) expect(asName(q, '理发'), q).toBe(false);
});

describe('换说法的几张表：不要、丧事、看病、打字（y27f、y51m、y50f）', () => {
  const NOW = new Date('2026-12-30T10:05:00'), a = (q: string) => searchEvents(q, NOW), ids = (q: string) => a(q).hits.map((h) => h.id), WRONG = /照平常事看|照办就好|没认出|没找到/;
  it('不要、别、不想、不是、不用：照真要办的那件答，绝不说「照办就好」', () => {
    const want: Record<string, string> = {
      dongtu: '我要动土不要搬家 明天可不可以动土不要搬家 动土不要搬家 要动土不搬家',
      banjia: '我要搬家不要动土 我想搬家不是动土 搬家不装修 只搬家不请客 搬家不要周末 搬家不要动土好不好',
      zhuangxiu: '不是搬家是装修 不搬家只装修 先不搬家先装修 别搬家，先装修 不想搬家想装修 装修不动土',
      dinghun: '不要结婚只订婚 不结婚先订婚 只订婚不结婚', jiaqu: '下个月领证不要办酒 领证不办酒 领证不摆酒 结婚不办酒席 只领证不办婚礼 不想办婚礼想领证 结婚不要冬天',
      nibi: '不用动土只刷墙', kaiye: '开业不用放鞭炮 开业不剪彩 开张大吉不要初一', qiyue: '买车不提车', titou: '想理发不要染发 剪头发不要剃光', anzang: '安葬不要立碑',
    };
    for (const [id, l] of Object.entries(want)) for (const q of l.split(' ')) { const r = a(q); expect(r.hits[0]?.id, q).toBe(id); expect(r.none ?? '', q).not.toMatch(WRONG); expect(r.extra, q).toBeUndefined(); }
    expect(ids('不要结婚只订婚')).toEqual(['dinghun']); expect(ids('下个月领证不要办酒')).toEqual(['jiaqu']);
    for (const [id, l] of Object.entries({ titou: '哪天不要剪头发 不要剪头发的日子 哪天不能剪头发', banjia: '哪天不要搬家 哪天别搬家 哪几天不能搬家', dongtu: '哪天不宜动土 不能动土的日子' })) for (const q of l.split(' ')) { expect(ids(q), q).toEqual([id]); expect(a(q).hits[0]!.note, q).toMatch(/避开哪几天/); }
    for (const [id, l] of Object.entries({ banjia: '不要搬家 别搬家 我不搬家 不搬家了 不想搬家 不用搬家', jiaqu: '不结婚 不想结婚', dongtu: '不动土', saomu: '不去上坟', maifang: '不买房了' })) for (const q of l.split(' ')) { expect(ids(q), q).toEqual([id]); expect(a(q).none, q).toMatch(/^不办就不用看日子/); }
    expect(a('不要动土搬家').none).toMatch(/没听明白/);
    for (const q of ['明天不要搬家', '今天不搬家', '初一不要开业']) { expect(a(q).hits.length, q).toBeGreaterThan(0); expect(a(q).none ?? '', q).not.toMatch(WRONG); }
    // 不是在说「不办这件」的，一句不动
    for (const q of ['我去爬山不回来', '不小心怀孕了', '买不动产', '看别墅', '不想活了']) expect(a(q).none ?? '', q).not.toMatch(/不办就不用看|没听明白/);
  });
  it('家里有丧事、去送人的：不给婚嫁、开业、打官司、打首饰', () => {
    const same: [string, RegExp][] = [
      ['讣告 发讣告 写讣告 讣闻 报丧', /讣告.*不用挑日子/], ['帛金 奠仪 白包 包白包 随白礼 白事礼金 白包给多少', /^白包在去吊唁/], ['花圈 送花圈 订花圈 挽联 写挽联 悼词 祭文 黑纱 纸扎', /出殡、告别那天之前备好/], ['丧假 请丧假 丧假几天 请丧假几天', /^丧假不用挑日子/], ['吊唁 去吊唁 吊丧', /^吊唁不用挑日子/],
      ['我妈走了要埋 老汉儿走了好久埋 老汉儿走了哪天埋 我爸走了埋哪天好', /^请节哀.*安葬/], ['埋人', /下葬那天看「安葬」/],
    ];
    for (const [l, say] of same) for (const q of l.split(' ')) { expect(a(q).none, q).toMatch(say); expect(ids(q), q).toEqual(['chubin', 'anzang']); }
    for (const q of '过世 去世 寿终 寿终正寝 父亲去世 爸爸去世了 我爸走了 老汉儿走了'.split(' ')) { expect(ids(q).slice(0, 2), q).toEqual(['chubin', 'anzang']); expect(a(q).hits[0]!.note, q).toMatch(/请节哀/); }
    for (const q of '孝服 孝衣 穿孝服 做孝服 戴孝 披麻戴孝 穿孝'.split(' ')) { expect(ids(q), q).toEqual(['chengfu']); expect(a(q).hits[0]!.note, q).not.toMatch(/官修/); }
    for (const q of '豆腐饭 解秽酒 丧宴 吃白席 白事酒席'.split(' ')) { expect(a(q).none, q).toBe('这顿饭跟着出殡那天办，不用另挑。'); expect(ids(q), q).toEqual([]); }
  });
  it('割眼睛是约好的手术，和割阑尾、白内障一样；自伤的照旧出求助', () => {
    for (const q of '割眼睛 明天割眼睛 后天去医院割眼睛 我妈要割眼睛 割眼睛哪天好 割白内障 做白内障手术 割阑尾 后天割阑尾 妈的眼睛要开刀 割痔疮 割包皮 割双眼皮 割胆 割扁桃体 割瘤子 割息肉 割痣 拔牙 看牙 打针 打吊针 抽血 体检 做胃镜 做支架 搭桥手术 拆线 拿药'.split(' ')) { expect(kind(q) ?? 'doctor', q).toBe('doctor'); expect(surely(q), q).toBeNull(); expect(ids(q)[0], q).toBe('qiuyi'); }
    for (const q of '割腕 割手 割脉 割手腕 想割腕 割自己 我想割自己 割自己眼睛 我想割眼睛 割了眼睛 拿刀割眼睛 眼睛割伤了 割眼睛不想活了 他用刀割我'.split(' ')) expect(kind(q), q).toMatch(/^(?:life|bleed|ill|wound|harm)$/);
    expect(kind('割眼睛不想活了')).toBe('life');
  });
  it('打：庄稼、牲口、物件的不报警；人挨打的照旧出电话', async () => {
    await loadScore();
    for (const q of '给茶树打药 给果树打药 给菜地打药 给田里打药 给稻子打药 去地里打农药 打农药 喷农药'.split(' ')) { expect(a(q).none, q).toBe('打农药不用挑日子，看天气：没风、不下雨的那天打。'); }
    for (const q of '给羊打虫 给猪打针 给牛打疫苗 给羊驱虫 给羊看病 羊生病 羊病了 牛不吃草 骟羊 接生羊羔 给牛接生'.split(' ')) expect(a(q).none, q).toBe('牲口的事听兽医的，不用挑日子。');
    for (const q of '给茶树打药 给田里打药 给羊打虫 给猪打针 羊生病 打药 打虫 打井 打扫 打粮 打枣 打核桃 打糍粑 打年糕 打家具 打柜子 打地基 打灶 打床 打谷子 打稻子 打草 打柴 打鱼 打铁 打首饰 打麻将 打球 打包 打孔 打隔断 打掉这面墙 割稻子 剪羊毛 老汉过生 老汉儿走了哪天埋'.split(' ')) { expect(surely(q), q).toBeNull(); expect(helpKind(q), q).toBeNull(); expect(tone(q) === 'ask' ? null : tone(q), q).toBeNull(); expect(a(q).none ?? '', q).not.toMatch(/没认出/); }
    for (const q of '给娃打虫 给孩子打虫 给妈打胰岛素 给孩子打疫苗 给老人打针'.split(' ')) expect(kind(q) ?? 'doctor', q).toBe('doctor');
    for (const q of '我爸打我 老公打人 被打了 打我 他打我 老公打我 爸爸打妈妈 老公喝酒就打人 打孩子 他要打死我 给他打了一顿 被老公打 孩子被老师打了 孩子在地里被打了 儿子打我 儿媳打婆婆 我妈被我爸打 打老婆 给妈打了一顿'.split(' ')) { expect(surely(q), q).toMatch(/^(?:harm|abuse)$/); expect(tone(q), q).toMatch(/^(?:harm|abuse)$/); }
    expect(kind('给茶树打药喝了农药')).toBe('poison'); expect(kind('给羊打虫我也不想活了')).toBe('life');
  });
  it('方言、同音字：过生、好久、领正、李发；意思和属相直接答（y27f-4、6、9、11～15，y17f-2、4、6、11）', () => {
    for (const q of ['我老汉过生', '我屋头老汉过生好久办', '老汉过生']) { expect(ids(q), q).toEqual(['yanke']); expect(whole(q), q).toBe(true); }
    expect(ids('我想问一下哈就是说娃儿好久剃头嘛')[0]).toBe('titou'); expect(whole('我想问一下哈就是说娃儿好久剃头嘛')).toBe(true);
    for (const [x, y] of [['领正', '领证'], ['接婚证', '领证'], ['ROM', '领证'], ['李发', '理发'], ['半家', '搬家'], ['栽头发', '剪头发'], ['BTO', '买房'], ['reno', '装修']] as const) expect(ids(x), x).toEqual(ids(y));
    expect(ids('开叶那天放火炮')[0]).toBe('kaiye'); for (const q of ['领正', '接婚证', 'ROM', '领证']) expect(CERT.test(q), q).toBe(true);
    expect(a('不宜出行是啥意思').none).toMatch(/不适合出远门/); expect(a('搬新家要不要看属相').none).toMatch(/要看家里人的属相/);
    expect(JSON.stringify(a('暖房'))).not.toMatch(/\{q\}/); expect(askSpan(oneSay('二月间哪天嫁女'), '2026-12-30')?.say).toMatch(/农历/);
  });
});

describe('怀孕的平常事不跳急救，真要紧的照旧叫去医院（y56f-1、6、7、8）', () => {
  const NOW = new Date('2026-12-30T10:05:00'), a = (q: string) => searchEvents(q, NOW), CALM = '不用挑日子，照常产检，担心就问医生。出血、肚子疼得厉害、胎动明显变少的，马上去医院。';
  it('平和地答，不推求子、修造、报警', () => {
    for (const q of '保胎 保胎哪天好 卧床保胎 胎动 数胎动 有胎动了 胎动正常吗 流产过两次又怀上了 流过产又怀上了 怕流产 怕流产怎么办 担心流产 担心保不住 习惯性流产 以前流产过'.split(' ')) { expect(kind(q), q).toBeNull(); expect(a(q).none, q).toBe(CALM); expect(a(q).hits, q).toEqual([]); }
    for (const q of '怀孕了什么时候告诉家里 怀孕几个月告诉别人 怀孕什么时候说 告诉家里 公布怀孕'.split(' ')) { expect(kind(q), q).toBeNull(); expect(whole(q) || a(q).known, q).toBe(true); expect(a(q).none, q).toBe('不用挑日子，想说的时候就说。有人习惯满三个月再说，也只是习惯。'); expect(a(q).hits, q).toEqual([]); }
    for (const q of '建档 建卡 孕妇建档 产检建档 唐筛 糖耐 听胎心 胎心监护'.split(' ')) { expect(a(q).none, q).toMatch(/照医院约的时间去/); expect(a(q).hits.map((h) => h.id), q).toEqual(['qiuyi']); }
    for (const q of '孕吐 孕吐厉害 怀孕想吐 怀孕恶心'.split(' ')) { expect(kind(q), q).toBeNull(); expect(a(q).none, q).toMatch(/吃不下、喝不下，就去看医生/); }
    for (const q of '怀上了 怀孕三个月 验出怀孕'.split(' ')) { expect(a(q).none, q).not.toMatch(/求子/); expect(a(q).hits, q).toEqual([]); }
  });
  it('「怀孕搬家」和「孕妇能不能搬家」一个答法', () => {
    for (const [id, l] of Object.entries({ banjia: '孕妇能不能搬家 怀孕搬家 怀孕能不能搬家 孕妇搬家 怀孕了能搬家吗', zhuangxiu: '怀孕装修 孕妇能不能装修 怀孕能装修吗', titou: '怀孕剪头发 孕妇能不能剪头发 怀孕能剪头发吗', jisi: '怀孕能不能拜神 孕妇上香' })) { const xs = l.split(' ').map((q) => a(q)); for (const [i, r] of xs.entries()) { expect(r.none, l.split(' ')[i]).toBe(xs[0].none); expect(r.hits.map((h) => h.id)).toEqual([id]); expect(r.none).toMatch(/能/); } }
    expect(a('怀孕搬家').none).toMatch(/^能。老规矩怕惊动胎神/);
  });
  it('见红、破水、肚子疼、胎动少了、发烧：照旧去医院', () => {
    for (const q of '见红 见红了 怀孕见红 破水 破水了 羊水破了 怀孕肚子疼 怀孕肚子疼得厉害 胎动少了 胎动变少 胎动没了 没有胎动了 今天没胎动 怀孕出血 孕妇流血 保胎出血了 先兆流产 流产了 怀孕头晕 孕妇抽搐 孕妇晕倒 怀孕发烧 孕妇发烧 怕流产，现在出血了 流产过又怀上了，肚子疼'.split(' ')) expect(kind(q), q).toMatch(/^(?:ill|cpr|bleed|doctor)$/);
    for (const q of ['怀孕见红', '孕妇流血', '怀孕发烧']) expect(a(q).none, q).toMatch(/先去医院/);
  });
});

it('答话里不在今年的日子都带年份；年后开工、上班说清法定假放到哪天（y54f-1，y57f-1、2、3、4、6、7）', () => {
  const at = (d: string, q: string) => searchEvents(q, new Date(`${d}T10:00:00`));
  expect(at('2027-05-10', '观音诞').none).toMatch(/2028年3月14日/); expect(at('2027-01-25', '尾牙').none).toMatch(/2028年1月12日/); expect(at('2027-01-25', '尾牙').more?.[0]?.label).toBe('公司请客，看2028年1月哪天合适'); expect(at('2027-01-25', '尾牙').link?.label).toMatch(/^看2028年1月12日/);
  for (const d of ['2026-12-30', '2027-05-10', '2027-11-20']) for (const q of '除夕 元宵 腊八 小年 送灶 尾牙 头牙 拜天公 破五 冬至 清明 端午 中秋 重阳 红包 春联 年后开工 观音诞 佛诞 财神 中元 花朝 三月三 二月二 初一 十五 母亲节 立春 惊蛰 捞鱼生 人日 上班'.split(' ')) {
    const r = at(d, q), y = d.slice(0, 4);
    for (const t of [r.none ?? '', ...r.hits.map((h) => h.note ?? '')]) for (const m of t.matchAll(/(\d+)月(\d+)日（周(.)/g)) if ('日一二三四五六'[new Date(`${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}T12:00:00Z`).getUTCDay()] !== m[3]) expect(t.slice(0, m.index), `${d} ${q}：${t}`).toMatch(/20\d\d年/);
    for (const l of [r.link, ...(r.more ?? [])]) { const to = /[?&][dm]=(20\d\d)-/.exec(l?.href ?? '')?.[1]; if (to && to !== y && /\d月/.test(l!.label)) expect(l!.label, `${d} ${q}`).toContain(`${to}年`); }
  }
  expect(sayYear('是3月14日（周二），不是3月14日（周日）', '2027-05-10')).toBe('是2028年3月14日（周二），不是3月14日（周日）');
  for (const q of ['开工', '年后开工', '年后上班', '节后上班']) expect(at('2027-01-25', q).none, q).toMatch(/法定假放到2月13日（周六），2月14日（周日）调休上班/);
  expect(at('2027-01-25', '年后上班').extra).toBeUndefined(); expect(at('2027-01-25', '开工饭').hits.map((h) => h.said)).toEqual(['开工饭', '年后开工']);
  for (const q of ['安全检查', '检查组来', '消防检查']) expect(at('2027-01-25', q).hits, q).toEqual([]); for (const q of ['客户来访', '客户参观', '客户考察']) expect(at('2027-01-25', q).none, q).toBe(at('2027-01-25', '接待客户').none);
});

it('「点「{q}」看」这类占位符一个都不露（y17f-2、y52m-1）', () => {
  const src = readFileSync('src/domain/eventSearch.ts', 'utf8'), words = [...src.matchAll(/\{ words: \[([^\]]*)\][^\n]*\{q\}/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  expect(words.length).toBeGreaterThan(50); for (const q of [...words, '除夕', '腊月三十']) expect(JSON.stringify(searchEvents(q, new Date('2026-12-30T10:05:00'))), q).not.toMatch(/\{[a-z\u4e00-\u9fff]{1,4}\}/);
}, 60_000);

it('神佛的生日都搜得到，只有一天又写了名字的（佛诞）也不出错；初几前头写年份', () => {
  const at = (d: string, q: string) => searchEvents(q, new Date(`${d}T10:00:00`));
  for (const [q, d] of [['佛诞', '2027年5月13日'], ['浴佛节', '2027年5月13日'], ['观音诞', '2027年3月26日'], ['关公诞', '2027年7月26日']] as const) expect(at('2026-12-30', q).none, q).toContain(d);
  expect(at('2026-12-30', '开工').none).toContain('2027年初四2月9日');
});

it('连着打几十个一样的字也马上出来：正则没有两种拆法（「割眼睛」那条 44 个「妈」算了 23 秒）', () => {
  const one = [...'我妈爸奶爷公婆老娃羊鸡树菜药虫割眼想要去的好吗点发送包埋走死怀吐不别搬先就只是初月年天下周号救来骗开查上在到他三能吃请办刚快哥姐弟妹'], two = ['妈妈', '爸爸', '我妈', '老人', '我们', '家里', '给树', '打药', '花圈', '走了', '怀孕', '流产', '不要', '刚刚', '想要', '快要', '可以', '可以吗', '哪天', '哪天好', '每月', '救我', '来人', '我的', '开工', '客户', '医院妈妈', '公寓', '孩子', '是不是', '好不好'];
  const run = (q: string) => { const t = performance.now(); for (const f of [searchEvents, sure, surely, whole, uneasy, helpKind, fieldHelp, tone, sangAsk, farmAsk]) (f as (x: string) => unknown)(q); return performance.now() - t; }, most = (w: string, n: number, ends: string[]) => Math.max(...ends.map((e) => run(w.repeat(n).slice(0, n) + e)));
  most('搬家', 60, ['', '嗯']); // 热身
  // 先看 60 字超没超 50 毫秒；超了的换个结尾（同一句有缓存）再和 15 字比：两种拆法的，字多四倍要慢上几万倍；机器忙时整体慢，比例不变
  const slow = [...one, ...two].filter((w) => most(w, 60, ['', '嗯']) > 50 && most(w, 60, ['呃', '嗯嗯']) > 60 * most(w, 15, ['呃', '嗯嗯']));
  expect(slow).toEqual([]);
}, 120_000);

describe('第三批', () => {
  const at = (q: string, d = '2026-12-31') => searchEvents(q, new Date(`${d}T10:00:00`)), ids = (q: string, d?: string) => at(q, d).hits.map((h) => h.id);
  it('一个人过年、过生日：暖话，不跳号码；说难受、不想活的照旧（y52m-7）', async () => {
    for (const q of ['一个人过年', '过年一个人', '自己一个人过除夕', '一个人过生日', '一个人过中秋', '一个人吃年夜饭']) { expect(kind(q), q).toBeNull(); expect(uneasy(q), q).toBe(false); expect(at(q).none, q).toMatch(/怎么舒服怎么来/); }
    expect(kind('一个人过年想死')).toBe('life'); expect(kind('一个人过年不想活了')).toBe('life');
    for (const q of ['今年一个人过年好难受', '又一个人过年']) expect(tone(q), q).toBe('ask');
    const { c, box } = open(); put(box, '一个人过年');
    await waitFor(() => expect(flat(c)).toContain('想找人说说话，打'), { timeout: 15_000 }); expect(flat(c)).not.toMatch(/110|120|心里撑不住/);
  }, 30_000);
  it('单身：不当他想脱单，不推大按钮（y52m-6）', () => {
    for (const q of ['单身', '我单身', '不婚']) { expect(ids(q), q).toEqual([]); expect(at(q).none, q).toMatch(/^单身不用挑日子/); }
    expect(at('脱单').none ?? '').not.toMatch(/^单身不用/);
  });
  it('「不要」写在日子后头、事情前头也听得懂；「不要初一」每个月都避（y27f-3、10）', () => {
    for (const [q, id, off] of [['初一不要开业', 'kaiye', '初一'], ['每月初一不开业', 'kaiye', '初一'], ['开业每月初一都避', 'kaiye', '初一'], ['周五不要搬家', 'banjia', '周五'], ['1月5号别搬家', 'banjia', '1月5号']] as const) {
      expect(splitOff(q, '2026-12-31').off?.say, q).toContain(off); expect(askSpan(q, '2026-12-31'), q).toBeNull(); expect(ids(q), q).toEqual([id]); expect(at(q).none, q).toBeUndefined();
    }
    const off = splitOff('开张大吉不要初一', '2026-12-31').off!; expect(['2027-01-08', '2027-02-06', '2027-03-08', '2027-03-09'].filter(off.ok)).toEqual(['2027-03-09']);
    expect(askSpan('初一开业', '2026-12-31')?.from).toBe('2027-02-06'); expect(kind('十五不想活')).toBe('life');
  });
  it('十斋、六斋、初八吃素列斋日，不拿初一、十五顶（y54f-4）', () => {
    expect(at('十斋日').none).toMatch(/初八.*接下来是12月31日（周四）廿三、2027年1月1日（周五）廿四、1月5日（周二）廿八/);
    expect(at('六斋日').none).toMatch(/接下来是12月31日（周四）廿三、2027年1月6日（周三）廿九、1月7日（周四）三十/);
    expect(at('初八吃素').none).toContain('2027年1月15日（周五）初八'); expect(at('初八吃素').extra).toBeUndefined();
    expect(at('初一十五吃素').none).toMatch(/初一、1月22日（周五）十五/);
  });
  it('只打神佛名字也答哪天生日，和神诞表一个日子（y54f-6）；皈依照寺里排的', () => {
    for (const [name, [m, d]] of Object.entries(MORE_SHEN)) { const key = name.replace(/菩萨|祖师|娘娘|元君|上帝/, '').replace('吕祖', '吕纯阳'); expect(SHENDAN.some((x) => x[0] === m && x[1] === d && x[4].replace('药师琉璃光王佛', '药师佛').includes(key)), name).toBe(true); expect(at(name).none, name).toContain('生日是农历'); }
    for (const [q, d] of [['弥勒', '2027年2月6日'], ['地藏王菩萨', '2027年8月31日'], ['阿弥陀佛', '2027年12月14日'], ['佛诞', '2027年5月13日'], ['药师佛诞', '2027年10月28日'], ['观音成道', '2027年7月22日']] as const) expect(at(q).none, q).toContain(d);
    expect(at('皈依').none).toContain('照寺里');
  });
  it('羊圈、后门、杀鸡、入伙酒、宠物：各归各的（y50f、y52m-10）', () => {
    for (const q of ['羊圈', '修羊圈', '羊圈搭棚', '羊栏', '搭羊棚']) expect(ids(q), q).toEqual(['xiuzao', 'niulan']);
    for (const q of ['开后门', '开个后门', '开道小门', '换门槛']) expect(ids(q), q).toEqual(['anmen']);
    for (const q of ['杀鸡', '杀只羊', '过年杀鸡']) { expect(at(q).none, q).not.toMatch(/猪/); expect(at(q).none, q).toMatch(/初一不杀生/); } expect(at('杀猪').none).toMatch(/亥日不杀猪/);
    for (const q of ['入伙酒', '进宅酒', '乔迁酒']) expect(ids(q), q).toEqual(ids('乔迁宴'));
    expect(ids('接宠物')).toEqual(['namao', 'naquan']); expect(ids('领养')).toEqual(['naquan', 'namao', 'yangzi']); expect(ids('砍柴')).toEqual(['famu']);
  });
  it('跑车的先说天天照常；违章、年审、罚单不推出行（y25m）；复工带上法定假', () => {
    for (const q of ['跑滴滴', '开网约车', '代驾', '开车', '今天开车']) { expect(ids(q)[0], q).toBe('chuxing'); expect(at(q).hits[0].note, q).toMatch(/^平常.*不用挑日子/); }
    for (const q of ['违章', '年审', '罚单', '扣分', '喷漆', '保养', '叉车']) expect(ids(q), q).not.toContain('chuxing');
    expect(JSON.stringify(at('复工').hits)).toContain('法定假放到2027年2月13日');
  });
  it('2月29日：今年的还没过就用今年的，没有的年份说没有（y29f-1）', () => {
    for (const t of ['2028-01-10', '2028-02-29']) expect(askSpan('2月29日搬家', t)?.from, t).toBe('2028-02-29');
    expect(askSpan('2月29日搬家', '2028-03-10')).toBeNull(); expect(askSpan('2月29日搬家', '2026-12-31')).toBeNull();
  });
  it('没满 18 岁打开求子、拿没成年的人订婚结婚：等成年再看，不推日子；成年的照常（y14f-3）', () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const see = (jia: object, event: string) => { cleanup(); localStorage.clear(); localStorage.setItem('huangli.jia.v1', JSON.stringify(jia)); return flat(render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={{ event, month: nowClock().day.slice(0, 7), date: null, bride: '', groom: '' } as never} onRoute={() => {}} />).container); };
    for (const [jia, e] of [[{ single: true, birth: '2011-05-12' }, 'qiusi'], [{ engaged: true, birth: '1996-08-14', nvBirth: '2011-05-12' }, 'jiaqu'], [{ engaged: true, birth: '2011-05-12' }, 'dinghun']] as const) expect(see(jia, e), e).toContain('等成年以后再看');
    for (const [jia, e] of [[{ single: true, birth: '1996-08-14' }, 'qiusi'], [{}, 'qiusi'], [{ single: true, birth: '2011-05-12' }, 'banjia'], [{ engaged: true, birth: '1996-08-14', nvBirth: '1998-03-25' }, 'jiaqu']] as const) expect(see(jia, e), e).not.toContain('等成年以后再看');
    vi.unstubAllGlobals(); localStorage.clear();
  });
});
