/**
 * 第三次回归后修复（fx4）：regress8/t2 新发现 1–5，以及照实记录的现状（pk3「也可以」备选、fx3 落地页冲一句、fx3 安葬落地页冲说两遍）。
 * 只改说法，不改等级、不改规则集、不重做基线。每条原资料走一遍，再换两三套「我家」；同一天跨页（详情 vs 分享 vs 落地页）写成对比。
 */
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest, teaserOf } from '../server/almanac';
import { isGood, tierOf, type AlmanacJudgedData, type EventId, type Zhu } from '../src/domain/almanacShared';
import { downWhy, tierWhy, xzOwners } from '../src/domain/plain';
import { bestCaution, bestWhy, worstWhy } from '../src/domain/rank';
import { chongLine, chongOf, dayShareLines, detailCautions, heedFromCodes, hunSaid, saidInTier, snapChongLine, shareText, tierLine, type DayShareOpts } from '../src/domain/share';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { recMind } from '../src/domain/hourSay';
import { pickArgs, ZANG_EVENTS } from '../src/services/pickArgs';
import { shareFam, type Jia } from '../src/services/jia';
import { PickView, leastBad, origLine, type PickRoute } from '../src/ui/PickView';

const TODAY = '2026-12-11';
const T1: Jia = { name: '陈家', nanName: '陈先生', nvName: '陈太', birth: '1979-02-20', nvBirth: '1983-11-05', lead: '妻子', shan: '卯', places: [{ name: '花店', shan: '午', shop: true }], kids: [{ name: '囡囡', birth: '2026-11-26' }], elders: [{ name: '奶奶', year: 1950 }] } as Jia;
const T2: Jia = { name: '我', single: true, sex: '男', nanName: '老周', birth: '1988-10-10', shan: '酉' } as Jia;
const T3 = (lead: string): Jia => ({ name: '我们俩', engaged: true, nanName: '小林', nvName: '阿雅', birth: '1992-01-25', nvBirth: '1994-09-09', lead, noHouse: true, elders: [{ name: '妈妈', year: 1965 }] }) as Jia;
const T4: Jia = { name: '刘家', nanName: '老刘', nvName: '刘嫂', birth: '1975-07-07', nvBirth: '1977-12-12', lead: '丈夫', shan: '午', places: [{ name: '新房', shan: '子', newHome: true }], elders: [{ name: '爷爷', year: 1944 }, { name: '奶奶', year: 1946 }] } as Jia;
const K23: Jia = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15', noHouse: true, elders: [{ name: '妈妈', year: 1960 }] } as Jia;
const K13: Jia = { name: '张哥家', nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', shan: '子' } as Jia;

/** 照 PickView 的拼法组一份分享选项（同 round12-fx3 build）。 */
function build(ev: EventId, date: string, jia: Jia, x: { wang?: string; fen?: string; bride?: string; groom?: string } = {}) {
  const a = pickArgs({ event: ev, jia, today: TODAY, bride: x.bride ?? '', groom: x.groom ?? '', whoSel: null, fen: x.fen, wangBirth: x.wang });
  const j = (eventMonth(date.slice(0, 7), ev, a.couple, a.zhu).days as AlmanacJudgedData[]).find((d) => d.date === date)!;
  const owners = xzOwners(a.zhu, !!jia.single || !!a.wangGz);
  const jiaWord = a.zang ? (a.wangGz ? '过世的人' : '主祭的人') : jia.single ? '我' : shareFam(jia);
  const o: DayShareOpts & { judged: AlmanacJudgedData } = { date, eventLabel: ev, judged: j, ev, shan: a.zhu?.shan, owners, jiaWord, single: jia.single, grave: a.zang, couple: a.couple, chong: { names: [], known: false }, fam: jia.single ? '我' : a.zang ? jiaWord : '家里人' };
  return { a, j, o, owners };
}

describe('新发现 1：葬事说坟背靠的方向，不说房子坐的那一方（结论、为什么、最好最凶卡、退一步、分享同一说法）', () => {
  const HOUSE = /房子坐|大门背后|房子的坐向|房子朝向/;
  // 原资料：T1 坟午（过世 1956）、T2 坟卯（过世 1949）、k23 坟午；换资料：只填过世的人＋坟子、夫妻＋坟酉
  const cases: [string, Jia, { wang?: string; fen?: string }][] = [
    ['T1 坟午 1956', T1, { wang: '1956-03-10', fen: '午' }],
    ['T2 坟卯 1949', T2, { wang: '1949-12-01', fen: '卯' }],
    ['k23 坟午（没填房子）', K23, { wang: '1956-03-10', fen: '午' }],
    ['只填过世的人 1970 坟子', {} as Jia, { wang: '1970-08-08', fen: '子' }],
    ['张哥家 坟酉（不填过世的人）', K13, { fen: '酉' }],
  ];
  for (const [name, jia, x] of cases)
    it(name, () => {
      let hit = 0;
      for (const ev of [...ZANG_EVENTS].filter((e) => e !== 'all') as EventId[])
        for (const m of ['2026-12', '2027-01', '2027-02', '2027-03']) {
          const { a, o, owners } = build(ev, `${m}-01`, jia, x);
          const days = eventMonth(m, ev, a.couple, a.zhu).days as AlmanacJudgedData[];
          for (const j of days) {
            if (!j.zonghe?.xz) continue;
            const say = [
              downWhy(j.zonghe, { single: true, owners, ji: j.ji }), // 今日撕页那句（common.tsx 没传 grave）
              tierWhy(j, { single: true, owners, jiaWord: o.jiaWord }), // 详情「为什么」（没传 grave）
              isGood(j) ? bestWhy(j, { owners, single: true }) : worstWhy(j),
              shareText({ ...o, date: j.date, judged: j }),
            ].join('\n');
            if (/坟背靠/.test(say)) hit++;
            expect(say, `${ev} ${j.date}`).not.toMatch(HOUSE);
          }
          const lb = leastBad(days, { owners, single: true, grave: true }); // 同 PickView（zang）
          if (lb) expect(lb.why, `${ev} ${m} 退一步`).not.toMatch(HOUSE);
        }
      if (x.fen) expect(hit).toBeGreaterThan(0);
    });
  it('原步骤：T1 坟午 安葬 12/18 结论「坟背靠的方向（坐山）这个月犯三煞」，和分享同一说法', () => {
    const { j, o, owners } = build('anzang', '2026-12-18', T1, { wang: '1956-03-10', fen: '午' });
    expect(downWhy(j.zonghe!, { single: true, owners })).toContain('坟背靠的方向（坐山）这个月犯三煞');
    expect(tierWhy(j, { single: true, owners, jiaWord: '过世的人' })).toContain('坟背靠的方向（坐山）这个月犯三煞');
    expect(shareText(o)).toContain('坟背靠的方向（坐山）这个月犯三煞');
  });
});

describe('新发现 2、3：分享升降一句已说的降等原因，「要留意」不再说第二遍（落地页短码照带）', () => {
  it('saidInTier 认得归忌、往亡、气往亡、妨翁姑／父母、刑新人', () => {
    expect(saidInTier('归忌日：《协纪》《象吉通书》……', ['逢忌搬家的日子（归忌、《协纪》忌般移、远回）（已是「凶」，不再往下降）'])).toBe(true);
    expect(saidInTier('往亡日：……', ['这天逢气往亡，降一等'])).toBe(false);
    expect(saidInTier('十二月妨翁姑（无翁姑或父母者不忌）', ['这个月对公婆稍有不利，降一等'])).toBe(true);
    expect(saidInTier('正月妨父母（无翁姑或父母者不忌）', ['这个月对公婆稍有不利，降一等'])).toBe(false);
    expect(saidInTier('未日与女方本命（属狗）相刑：《剋择讲义》称有三合、六合、贵人可化', ['这天刑新娘的生肖（属狗），最多只算「凶」'])).toBe(true);
    expect(saidInTier('未日与女方本命（属狗）相刑：……', ['几部古书合看是「平」'])).toBe(false);
  });
  // 原资料 T1、T4 搬家 1/9；换资料：一个人坐酉（T2）、夫妻坐子（张哥家）、不填我家
  for (const [name, jia] of [['T1', T1], ['T4', T4], ['T2', T2], ['张哥家', K13], ['不填', {} as Jia]] as const)
    it(`搬家 1/9 ${name}：归忌只说一次，链接照带短码`, () => {
      const { o } = build('banjia', '2027-01-09', jia);
      const s = dayShareLines(o);
      const t = shareText(o);
      expect(t.split('归忌').length - 1, t).toBeLessThanOrEqual(1);
      if (/归忌/.test(s.why.join(''))) {
        expect(s.heed).not.toMatch(/归忌/);
        expect(s.heedCodes.split('.')).toEqual(expect.arrayContaining([expect.stringMatching(/^gb0?$/)]));
        expect(heedFromCodes(s.heedCodes).join('')).toContain('归忌'); // 落地页没有升降那一句，照短码说
      }
    });
  // 原资料 T3（准备结婚）1/23 以妻子为主、2/21 以新郎为主；换资料：张哥家（夫妻）、阿哲／小雨
  const K11: Jia = { name: '我们俩', engaged: true, nanName: '阿哲', nvName: '小雨', birth: '1998-05-20', nvBirth: '2000-08-16', lead: '丈夫', noHouse: true } as Jia;
  const hun: [string, Jia, string, string, string][] = [
    ['T3 1/23', T3('妻子'), '2027-01-23', '戌', '未'],
    ['T3 2/21', T3('丈夫'), '2027-02-21', '戌', '未'],
    ['张哥家 婚嫁 1/23（新人生肖下拉）', K13, '2027-01-23', '戌', '未'],
    ['阿哲／小雨 逐日', K11, '2027-03-01', '辰', '午'],
  ];
  for (const [name, jia, d, bride, groom] of hun)
    it(`婚嫁 ${name}：妨翁姑／父母、刑新人不在「要留意」再说`, () => {
      const months = name.includes('逐日') ? ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'] : [d.slice(0, 7)];
      for (const m of months) {
        const { a } = build('jiaqu', `${m}-01`, jia, { bride, groom });
        if (!a.couple) continue;
        for (const j of (eventMonth(m, 'jiaqu', a.couple, a.zhu).days as AlmanacJudgedData[]).filter((x) => name.includes('逐日') || x.date === d)) {
          const { o } = build('jiaqu', j.date, jia, { bride, groom });
          const s = dayShareLines(o);
          const why = s.why.join('\n');
          if (/这个月对公婆/.test(why)) expect(s.heed, j.date).not.toMatch(/出嫁对公婆不利/);
          if (/这个月对新娘的父母/.test(why)) expect(s.heed, j.date).not.toMatch(/出嫁对女方的父母不利/);
          const x = /刑(新娘|新郎)的生肖（属(.)）/.exec(why);
          if (x) expect(s.heed, j.date).not.toContain(`和${x[1] === '新娘' ? '女方' : '男方'}的生肖（属${x[2]}）相刑`);
        }
      }
    });
  it('原步骤 T3 1/23、2/21 复制文字（改前两处重复）', () => {
    const a = shareText(build('jiaqu', '2027-01-23', T3('妻子'), { bride: '戌', groom: '未' }).o);
    // 1.31.0（D-0027 第 5 条）：男方辛未命逢壬寅日正冲天官，嫁娶不能用；妨公婆一句改说「不再往下降」，仍不重复
    expect(a).toContain('有一部老书按出生年说另挑；这个月不是新娘的大利月（老讲究，不在意的照常办），所以不宜'); // r14h-1、r12h-3（主线裁决）：头一眼、分享不写对谁不利； 第十轮复测 z7-N3：「命正冲天官」改说白话（原断言「按老书推，这天正冲新郎出生年的「天官」……」）；第九轮 S1：凶日说「所以不宜」
    expect(a).not.toMatch(/正冲新郎|天官/); // 原因只说一次
    expect(a).not.toContain('不再往下降');
    expect(a).not.toMatch(/公婆|事业/);
    const b = shareText(build('jiaqu', '2027-02-21', T3('丈夫'), { bride: '戌', groom: '未' }).o);
    expect(b).toContain('这天刑新娘的生肖（属狗）'); // 第八轮 T1：不报「最多只算「凶」」
    expect(b).not.toMatch(/最多只算|降成「/);
    expect(b).not.toMatch(/正月出嫁对女方的父母不利|和女方的生肖（属狗）相刑/);
  });
});

describe('新发现 4：「平」不叫好日子（免费预告周末、最近的那一天）', () => {
  it('teaser：周末那天是平时，页面不说「周末好日子」（组件里按等级换说法）；服务器 nextFlat 标出只到平的最近一天', () => {
    // 原资料 T2 室内装修 2027-01（最近的周末 1/23 是平）；1.34.0（D-0031）起 1/23 叠了说忌的旧书讲究掉到凶，T2 各事近半年也没有「平」的周末，
    // 换不填我家的破土动工 2027-04：最近的周末 4/17 是平（最好的一天 4/8 不是周末）
    const t = teaserOf('2027-04', 'dongtu', undefined, '2026-12-11');
    expect(t.weekend?.tier).toBe('平');
    // nextFlat：本月没有能办的、往后最近只到平的一天
    let seen = 0;
    let flat = 0;
    for (const [ev, zhu] of [['anzang', { fen: '子' }], ['anzang', { fen: '午' }], ['dongtu', { gz: '壬戌', shan: '子' }], ['dongtu', { gz: '壬戌', shan: '午' }], ['xiuzao', { gz: '戊辰', shan: '子' }], ['jiaqu', undefined]] as [EventId, Zhu | undefined][])
      for (const m of ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']) {
        const couple = ev === 'jiaqu' ? { bride: '子', groom: '午' } : undefined;
        const r = eventMonth(m, ev, couple, zhu);
        if (!r.nextGood) continue;
        seen++;
        const nm = r.nextGood.slice(0, 7);
        const nd = (eventMonth(nm, ev, couple, zhu).days as AlmanacJudgedData[]).find((d) => d.date === r.nextGood)!;
        if (r.nextFlat) flat++;
        expect(!!r.nextFlat, `${ev} ${m} → ${r.nextGood}`).toBe(tierOf(nd) === '平');
      }
    expect(seen).toBeGreaterThan(0);
    console.log('nextGood', seen, '其中只到平', flat);
  });
});

describe('新发现 5：各书原话不再书名号套书名号', () => {
  it('洗浴 12/13 原话；所有事项 2026-12、2027-01 逐日的原话都没有「《…《」', () => {
    expect(origLine('辛酉日不在《洗头沐浴（《鳌头通书》）》之列')).toBe('辛酉日不在《鳌头通书》「洗头沐浴」之列');
    for (const ev of ['muyu', 'jisi', 'saomu', 'chaiwu', 'yanke', 'chengfu', 'gaizang', 'yangzi', 'chuchong', 'titou', 'qiuyi'] as EventId[])
      for (const m of ['2026-12', '2027-01'])
        for (const j of eventMonth(m, ev).days as AlmanacJudgedData[])
          for (const r of [...j.reasons, ...j.ji, ...j.cautions, ...(j.zonghe?.why ?? [])]) expect(origLine(r), `${ev} ${j.date}`).not.toMatch(/《[^》]*《/);
  });
});

describe('pk3 照实记录：「也可以（次吉）」备选和推荐行同一说法', () => {
  it('recMind 把「介意的可避开」换成「只作提醒，不影响推荐」', () => {
    expect(recMind('虽是黑道，但有贵人；只是和张哥（属狗）相害、和张嫂（属鼠）相破，介意的可避开')).toBe('虽是黑道，但有贵人；只是和张哥（属狗）、张嫂（属鼠）有点不顺，古书叫相害、相破（照样能用）'); // fix16 B1-06a
  });
});

describe('fx3 照实记录①：落地页冲一句和分享文字、选日子详情同一说法', () => {
  for (const [ev, d] of [['banjia', '2026-12-24'], ['kaiye', '2026-12-18'], ['chuxing', '2026-12-18'], ['jiaqu', '2027-01-23'], ['kaoshi', '2026-12-16']] as const)
    it(`${ev} ${d}`, () => {
      const j = (eventMonth(d.slice(0, 7), ev, ev === 'jiaqu' ? { bride: '戌', groom: '未' } : undefined).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
      const a = chongOf(j.ganzhi);
      const small = ev === 'kaoshi' || ev === 'chuxing';
      const share = chongLine(j.ganzhi, { small });
      const landing = snapChongLine(ev, a, small);
      expect(landing).not.toContain('宜谨慎');
      if (small) expect(share).not.toMatch(/留意/), expect(landing).not.toMatch(/留意/);
      else expect(share).toContain(`属${a}的家人当天留意即可`), expect(landing).toContain(`属${a}的家人当天留意即可`);
    });
});

describe('附带 1：升降一句同一处（坟、房子）只说一次开头', () => {
  const cnt = (t: string, x: string) => t.split(x).length - 1;
  it('原步骤：T1 坟午 安葬 12/18「坟背靠的方向（坐山）这个月犯三煞、和它相冲」', () => {
    expect(tierLine(build('anzang', '2026-12-18', T1, { wang: '1956-03-10', fen: '午' }).j, { grave: true, single: true })).toContain('坟背靠的方向（坐山）这个月犯三煞，这天又和坐山相冲'); // 第九轮 S3（x6-T2）：不说「和它」
  });
  // 换资料：葬事（坟午、坟卯、只填过世的人坟子），山重类（修造坐子、动土坐午、上梁坐卯）、搬家坐酉
  const cases: [EventId, Jia, { wang?: string; fen?: string }][] = [
    ['anzang', T1, { wang: '1956-03-10', fen: '午' }], ['anzang', T2, { wang: '1949-12-01', fen: '卯' }], ['anzang', {} as Jia, { wang: '1970-08-08', fen: '子' }],
    ['xiuzao', { name: '我', single: true, sex: '男', birth: '1975-07-07', shan: '子' } as Jia, {}], ['dongtu', { name: '我', single: true, sex: '女', birth: '1979-08-08', shan: '午' } as Jia, {}],
    ['shangliang', T1, {}], ['banjia', T2, {}], ['dongtu', K13, {}],
  ];
  for (const [ev, jia, x] of cases)
    it(`${ev} ${jia.name ?? '只填过世的人'} 2026-12～2027-03 逐日`, () => {
      for (const m of ['2026-12', '2027-01', '2027-02', '2027-03']) {
        const { a, o } = build(ev, `${m}-01`, jia, x);
        for (const j of eventMonth(m, ev, a.couple, a.zhu).days as AlmanacJudgedData[]) {
          const l = tierLine(j, { grave: o.grave, single: o.single, owners: o.owners, jiaWord: o.jiaWord }); // 分享升降一句（dayShareLines 同一份）
          for (const h of ['坟背靠的方向（坐山）', '房子朝向']) expect(cnt(l, h), `${ev} ${j.date} ${l}`).toBeLessThanOrEqual(1);
        }
      }
    });
  it('修造坐子 3/16、动土坐午 2/14（改前「和房子朝向相冲」重说）', () => {
    const a = build('xiuzao', '2027-03-16', { name: '我', single: true, sex: '男', birth: '1975-07-07', shan: '子' } as Jia);
    expect(dayShareLines(a.o).why.join('\n')).toContain('2027年被年份五行所克，这天又和朝向相冲' /* 第十轮 p11-10：分享写明哪一年 */);
    const b = build('dongtu', '2027-02-14', { name: '我', single: true, sex: '女', birth: '1979-08-08', shan: '午' } as Jia);
    expect(dayShareLines(b.o).why.join('\n')).toContain('2027年逢阴府太岁，这天又和朝向相冲');
  });
});

describe('附带 2：婚嫁详情、日课单「留意」和分享同一口径（降等理由已列的妨翁姑／父母、刑新人不再说）', () => {
  it('hunSaid 认服务器原文（「这个月（节气月十二月）对公婆」），归忌、往亡不归它管', () => {
    expect(hunSaid('十二月妨翁姑（无翁姑或父母者不忌）', ['这个月（节气月十二月）对公婆不利，降一等'])).toBe(true);
    expect(hunSaid('正月妨父母（无翁姑或父母者不忌）', ['这个月（节气月正月）对新娘的父母不利，降一等'])).toBe(true);
    expect(hunSaid('十二月妨翁姑（无翁姑或父母者不忌）', [])).toBe(false); // 勾了公婆已不在：不降等，提醒照留
    expect(hunSaid('未日与女方本命（属狗）相刑：《剋择讲义》称有三合、六合、贵人可化', ['这天刑新娘的生肖（属狗），不宜'])).toBe(true);
    expect(hunSaid('归忌日：……', ['逢忌搬家的日子（归忌）'])).toBe(false);
  });
  // 原资料 T3（1/23 以妻子为主、2/21 以新郎为主）；换张哥家（夫妻）、阿哲／小雨，勾「公婆已不在」的提醒照留
  const K11: Jia = { name: '我们俩', engaged: true, nanName: '阿哲', nvName: '小雨', birth: '1998-05-20', nvBirth: '2000-08-16', lead: '丈夫', noHouse: true } as Jia;
  for (const [name, jia, bride, groom] of [['T3', T3('妻子'), '戌', '未'], ['张哥家', K13, '戌', '未'], ['阿哲／小雨', K11, '辰', '午']] as const)
    it(`${name} 2027-01～06 逐日：降等理由里有的，详情留意不再说；没降等的照说`, () => {
      for (const m of ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']) {
        const { a } = build('jiaqu', `${m}-01`, jia, { bride, groom });
        for (const j of eventMonth(m, 'jiaqu', a.couple, a.zhu).days as AlmanacJudgedData[]) {
          const left = detailCautions(j, 'jiaqu').filter((c) => !hunSaid(c.raw, j.zonghe?.why ?? []));
          const why = (j.zonghe?.why ?? []).join('\n');
          if (/这个月（[^）]*）对公婆不利/.test(why)) expect(left.map((c) => c.text).join(''), j.date).not.toMatch(/出嫁对公婆不利/);
          if (j.cautions.some((c) => /月妨翁姑/.test(c)) && !/对公婆不利/.test(why)) expect(left.map((c) => c.text).join(''), j.date).toMatch(/出嫁对公婆不利/);
        }
        const free = eventMonth(m, 'jiaqu', { ...a.couple!, noWengGu: true, noFumu: true }, a.zhu).days as AlmanacJudgedData[];
        for (const j of free) if (j.cautions.some((c) => /月妨(翁姑|父母)/.test(c))) expect(detailCautions(j, 'jiaqu').filter((c) => !hunSaid(c.raw, j.zonghe?.why ?? [])).some((c) => /出嫁对/.test(c.text)), j.date).toBe(true);
      }
    });
  it('日课单（候选卡、两日比较、核对单）共用 tsCauDup，接了 hunSaid', () => {
    const pro = readFileSync(resolve(__dirname, '../src/ui/ProView.tsx'), 'utf8');
    expect(pro).toMatch(/const tsCauDup = [^\n]*\|\| hunSaid\(x, d\.zonghe\?\.why \?\? \[\]\)/);
    expect(pro.match(/\.filter\(\(x\) => !tsCauDup\(x, [dj]\)\)/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe('页面（组件）：同一屏同一说法', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 10, 0));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  const open = async (ev: EventId, d: string, jia: object | null, ls: Record<string, string> = {}, route: Partial<PickRoute> = {}) => {
    if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '', ...route }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('.alm-verdict-sum')).not.toBeNull(), { timeout: 15000 });
    await waitFor(() => expect(r.container.querySelector('.zl-hours')).not.toBeNull(), { timeout: 15000 });
    r.container.querySelectorAll('details').forEach((x) => ((x as HTMLDetailsElement).open = true));
    return r;
  };
  it('新发现 1：安葬 12/18（T1、k23 坟午）、1/6（T2 坟卯）整页不说房子', async () => {
    for (const [jia, d, wang, fen] of [[T1, '2026-12-18', '1956-03-10', '午'], [K23, '2026-12-18', '1956-03-10', '午'], [T2, '2027-01-06', '1949-12-01', '卯']] as const) {
      const r = await open('anzang', d, jia, { 'huangli.wang': JSON.stringify(wang), 'huangli.fen': JSON.stringify(fen) });
      const t = r.container.textContent ?? '';
      expect(t).toContain('坟背靠的方向（坐山）这个月犯三煞');
      expect(t).not.toMatch(/房子坐的那一方|大门背后|房子的坐向/);
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  // 1.43.0 换例：坟坐午的，不算年忌也没有能葬的周末了，这段不出；换坟坐乾的（2027 年逢阴府太岁，7月4日、8月22日不算这条是平）
  it('新发现 1：k23 坟乾 安葬全年「不算这一条」的周末说明说坟，不说房子', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [K23] }));
    localStorage.setItem('huangli.wang', '"1956-03-10"');
    localStorage.setItem('huangli.fen', '"乾"');
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: 'anzang', month: '2026-12', date: null, bride: '', groom: '' }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('details.alm-year')).not.toBeNull(), { timeout: 15000 });
    const el = r.container.querySelector<HTMLDetailsElement>('details.alm-year')!;
    el.open = true;
    fireEvent(el, new Event('toggle'));
    await waitFor(() => expect(el.textContent).toContain('和那一年不合'), { timeout: 60000 });
    expect(el.textContent).toContain('都是坟背靠的方向（坐山）和那一年不合');
    expect(el.textContent).not.toMatch(/房子的坐向|房子坐的那一方/);
    r.unmount();
  }, 120_000);
  // 1.34.0（D-0031）：原用 T2 室内装修 2027-01（1/23 平），那天叠了说忌的旧书讲究掉到凶；换不填我家的破土动工 2027-04（4/17 周六是平）
  it('新发现 4：免费破土动工 2027-04 预告，周末那天是平不叫「周末好日子」', async () => {
    const r = render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={{ event: 'dongtu', month: '2027-04', date: null, bride: '', groom: '' }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.textContent).toContain('4月起最近的好日子，也是周末'), { timeout: 15000 });
    const t = r.container.textContent ?? '';
    // 第十一轮结论卡：周末好日子给 5月15日（1.43.0 起次吉，原上吉）；4月17日（周六）是平，不叫好日子
    expect(t).toMatch(/5月15日（周六） 次吉4月起最近的好日子，也是周末/);
    expect(t).not.toMatch(/4月17日（周六）[^。]{0,8}好日子/);
    r.unmount();
  }, 60_000);
  it('附带 2：婚嫁详情 T3 1/23（以妻子为主）、2/21（以新郎为主）留意不再说妨公婆／父母、刑新娘，✕ 照列', async () => {
    // 1.31.0：1/23 男方正冲天官（嫁娶不能用），妨公婆已不再降等
    for (const [d, lead, want] of [['2027-01-23', '妻子', '有一部老书按出生年说另挑' /* r14h-1：不写对谁不利 */], ['2027-02-21', '丈夫', '刑阿雅的生肖（属狗），不宜' /* 第八轮 T10：「我家」那一对按名字叫（原断言「刑新娘的生肖」） */]] as const) {
      const r = await open('jiaqu', d, T3(lead), {}, { bride: '戌', groom: '未' });
      const notes = [...r.container.querySelectorAll('.alm-verdict *')].map((x) => x.textContent ?? '').filter((x) => x.startsWith('· ')); // 复审 g2-40：「和你家的配合」里的留意改在小标题下，每条只以「· 」开头
      for (const n of notes) expect(n).not.toMatch(/出嫁对(公婆|女方的父母)不利|和女方的生肖（属狗）相刑/);
      expect(r.container.querySelector('.alm-verdict')?.textContent).toContain(want);
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  it('pk3：k13 装修 12/18、T3 订婚 2/8 的「也可以」备选不叫人避开，逐时说明同一个时辰也一样', async () => {
    for (const [ev, d, jia] of [['zhuangxiu', '2026-12-18', K13], ['dinghun', '2027-02-08', T3('丈夫')]] as const) {
      const r = await open(ev, d, jia);
      const alt = [...r.container.querySelectorAll('.alm-why-note')].map((x) => x.textContent ?? '').filter((x) => x.startsWith('也可以（次吉'));
      for (const x of alt) expect(x).not.toContain('介意的可避开');
      const zs = alt.flatMap((x) => [...x.matchAll(/(\S)时（/g)].map((m) => m[1]));
      for (const li of r.container.querySelectorAll('.zl-hours > li')) {
        const z = (li.querySelector('.zl-hhead b')?.textContent ?? '')[0];
        if (zs.includes(z)) expect(li.querySelector('.zl-say')?.textContent, z).not.toContain('介意的可避开');
      }
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  it('fx3 ②：安葬落地页（会员没填我家）冲属×只在顶上说一次；换资料只填过世的人', async () => {
    for (const [d, ls] of [['2026-12-12', {}], ['2027-01-06', { 'huangli.wang': '"1949-12-01"' }]] as const) {
      const j = (eventMonth(d.slice(0, 7), 'anzang').days as AlmanacJudgedData[]).find((x) => x.date === d)!;
      const a = chongOf(j.ganzhi);
      location.hash = `#/pick?e=anzang&m=${d.slice(0, 7)}&d=${d}&v=${encodeURIComponent(tierOf(j))}`;
      const r = await open('anzang', d, null, ls);
      await waitFor(() => expect(r.container.querySelector('.alm-snap')?.textContent).toContain(`这天冲属${a}的人`), { timeout: 15000 });
      const t = r.container.textContent ?? '';
      expect(t.split(`属${a}的孝子当天留意`).length - 1, t).toBe(1);
      r.unmount();
      localStorage.clear();
      location.hash = '';
    }
  }, 120_000);
});

describe('第三次回归后（主会话页面核）：最吉卡「要留意」不再重说第一句已说的降等原因', () => {
  it('T3 婚嫁 2027-01 到 06：第一句说过「所以降了一等」的原因，「要留意」不再说', () => {
    let seen = 0;
    for (const m of ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']) {
      const { a, owners } = build('jiaqu', `${m}-01`, T3('妻子'), { bride: '戌', groom: '未' });
      for (const j of (eventMonth(m, 'jiaqu', a.couple, a.zhu).days as AlmanacJudgedData[]).filter(isGood)) {
        const said = bestWhy(j, { owners, single: false });
        const heed = bestCaution(j, { owners, single: false, said });
        // 第八轮 R13（X2）：有升有降时写成「降一等：…」「又降一等：…」，两种写法都认
        for (const r of said.replace(/。$/, '').split('；').filter((x) => /所以降了一等$|^又?降一等：/.test(x)).map((x) => x.replace(/，所以降了一等$/, '').replace(/^又?降一等：/, '').replace(/^这天/, ''))) {
          seen++;
          expect(heed, `${j.date} ${r}`).not.toContain(r);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

// 连续多个同步重算期间也要给 Vitest 回传进度的机会。
afterEach(async () => { await yieldToRunner(); });
