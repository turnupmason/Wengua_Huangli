/** 盲审三：搜索框的答话（t27m 全部、t16m-13、t19m-M5）。 */
import { describe, expect, it } from 'vitest';
import { answered, searchEvents, surely } from '../src/domain/eventSearch';
import { fieldHelp, loadScore, plainDay } from '../src/domain/fieldHelp';
import { homeAsk } from '../src/domain/homeAsk';
import { oneYear } from '../src/domain/searchTerms';
import { daoSay } from '../src/ui/SearchMore';
import type { AlmanacCellData } from '../src/domain/almanacShared';

const now = new Date('2026-12-30T17:20:00');
const ids = (q: string) => searchEvents(q, now).hits.map((h) => h.id as string);
const text = (q: string) => JSON.stringify(searchEvents(q, now));
const DEAD = /殡|丧|葬|白事|节哀|过世|后事|寿衣|做七|扫墓/;

describe('人还病着，一个字不提白事', () => {
  const WHO = ['', '老伴', '我妈', '婆婆', '孙子'];
  const ASK = ['的病哪天能好', '啥时候能好起来', '哪天能出院', '住院了怎么办', '手术哪天做好', '做完手术多久能恢复', '发烧了怎么办', '的腿哪天能好', '病了', '的病情会好吗', '身体什么时候能恢复'];
  it('家里人 × 病、住院、手术、恢复', () => { for (const w of WHO) for (const a of ASK) expect(text(w + a), w + a).not.toMatch(DEAD); }, 120_000);
  it('遗传病、后遗症、吃三七也不算', () => { for (const q of ['家里有遗传病', '中风后遗症啥时候好', '我妈的病吃三七好不好']) expect(text(q), q).not.toMatch(DEAD); });
  it('问哪天能好的，正面答', () => { for (const q of ['老伴的病哪天能好', '我的腿哪天能好', '我老头子啥时候能好']) { expect(searchEvents(q, now).none, q).toMatch(/听医生的/); expect(answered(q, searchEvents(q, now)), q).toBe(true); } });
  it('发烧先去医院，不摆别的事', () => { expect(searchEvents('孙子发烧了怎么办', now)).toMatchObject({ hits: [], none: expect.stringMatching(/先去医院.*急救电话/) }); });
  it('撑不住、好不了的不接，照旧听口气', () => { for (const q of ['我的病好不了了', '老伴的病哪天能好我撑不住了', '我不想治了']) expect(homeAsk(q, now), q).toBeNull(); });
  it('真办白事的照旧', () => { expect(ids('我妈去世了哪天下葬')).toContain('anzang'); expect(text('我爸走了')).toMatch(/节哀/); });
});

it('过世好几年的上坟，不当成刚过世', () => {
  for (const q of ['老伴去世三周年上坟', '妈妈去世一年了哪天扫墓', '奶奶过世两年上坟挑哪天', '老伴走了三周年哪天烧纸', '忌日哪天上坟']) { expect(ids(q), q).toEqual(['saomu', 'jisi']); expect(text(q), q).not.toMatch(/节哀|出殡|安葬/); }
});

describe('哪天是黄道吉日', () => {
  it('列出日子；说了什么事的照旧进那件事', () => {
    expect(searchEvents('哪天是黄道吉日', now).extra).toMatchObject({ dao: true, say: '往后一个月' });
    expect(searchEvents('明天是不是黄道日', now).extra).toMatchObject({ dao: true, days: ['2026-12-31'] });
    expect(ids('下个月哪天黄道吉日适合搬家')[0]).toBe('banjia');
    expect(searchEvents('黄道日', now).extra?.dao).toBeUndefined();
  });
  it('和月历同一份：能办的事不多的分开说', () => {
    const c = (date: string, o = {}) => ({ date, huangdao: true, ...o }) as AlmanacCellData, d = ['2027-01-04', '2027-01-05', '2027-01-06'];
    expect(daoSay(d, '往后几天', [c(d[0]), c(d[0]), c(d[1], { soft: true }), c(d[2], { huangdao: false })])).toBe('往后几天的黄道日：1月4日（周一）、1月5日（周二）。大事也能挑的有 1 天，别的几天能办的事不多。\n1月4日（周一）');
    expect(daoSay([d[1]], '那天', [c(d[1], { soft: true })])).toMatch(/是黄道日，但能办的事不多/);
    expect(daoSay([d[2]], '那天', [c(d[2], { huangdao: false })])).toMatch(/不是黄道日/);
  });
});

it('属什么的问今年：说犯不犯太岁、还剩几天、明年怎么样，不拿年底两天当一年', () => {
  const r = searchEvents('我属猴今年运气咋样', now);
  expect(r.extra).toBeUndefined();
  expect(r.none).toContain(oneYear('猴', 2026)); expect(r.none).toContain(oneYear('猴', 2027)); expect(r.none).toMatch(/到2月3日为止，只剩 36 天/);
  expect(searchEvents('我属猴明年运气怎么样', now).none).not.toMatch(/只剩/);
  expect(searchEvents('属猴今年运气', new Date('2026-06-01T10:00:00')).none).not.toMatch(/只剩/);
});

it('两个人合不合：先到八字合婚', () => { for (const q of ['我和老伴合不合', '我们俩合适吗', '老公和我合不合']) { const r = searchEvents(q, now); expect(r.link?.href, q).toBe('#/tuisuan/hehun'); expect(answered(q, r), q).toBe(true); } });
it('吵架不给约会的日子；挨打的不在这里答', () => { for (const q of ['今天宜不宜吵架', '家里老是吵架是不是风水不好']) { const r = searchEvents(q, now); expect(r.none, q).toMatch(/吵架不看日子/); expect(r.extra ?? r.meet, q).toBeUndefined(); } expect(homeAsk('老公老是跟我吵架还打我', now)).toBeNull(); });
it('只说进了贼：报警那张；人还躲着的照旧', () => { expect(surely('家里进了贼怎么办')).toBe('danger'); expect(surely('家里进贼了我和孩子躲在衣柜')).toBe('harm'); });
it('接亲几点：先定婚礼那天', () => { const r = searchEvents('几点出门接亲', now); expect(r.hits.map((h) => h.id)).toEqual(['jiaqu']); expect(r.hits[0].note).toMatch(/先定日子/); expect(r.link?.label).not.toMatch(/今天/); });
it('天气答过了，不说「按不上」', () => { for (const q of ['今天天气怎么样', '明天下雨吗']) expect(text(q)).not.toMatch(/按不上/); });
it('粤语：返新工、執屋', () => { expect(ids('返新工')).toEqual(['shangren']); expect(searchEvents('執屋', now).none).toMatch(/日常小事/); });
it('打完电话记一行：平常话不带号码那行，求助的照出', async () => {
  await loadScore();
  for (const t of ['想吃饺子', '周三体检', '妈妈血压正常']) expect(plainDay(t), t).toBe(true);
  for (const t of ['说活着没意思', '不想吃饭', '买了安眠药', '一个人在家闷', '想吃饺子最后一顿']) expect(plainDay(t), t).toBe(false);
  expect(fieldHelp('说活着没意思')).toBe('life');
});
