/**
 * 第三轮裁决（D-0020）「我家」：多套资料与旧版迁移（B-11）、以谁为主（B-12）、称呼与准备结婚（B-11、B-19）、
 * 只问用得上的（B-09）、摘要写坐山（B-14）、出生地时区换成北京时间（O-04②）。不改规则：判定仍由 server 原样算。
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { EVENT_LIST, NO_SHAN, ruleOf, zhuPlain } from '../src/domain/almanacShared';
import { zhuWire } from '../src/services/api';
import { plainXz, xzOwners } from '../src/domain/plain';
import { dayFacts } from '../server/yuxiaji';
import { xiangzhuOf } from '../server/xiangzhu';
import { addSet, dropSet, jiaNames, loadStore, needsHouse, pickSet, putJia, toBeijing, yearGz, zhuFor, zhuOf, type Jia } from '../src/services/jia';
import { jiaReady, jiaSummary } from '../src/ui/JiaCard';

// 虚构：丈夫 1990-06-15（属马），妻子 1980-09-10（属猴），大门朝西（卯山）
const fam: Jia = { birth: '1990-06-15', nvBirth: '1980-09-10', shan: '卯' };

describe('多套资料（B-11）', () => {
  beforeEach(() => localStorage.clear());
  it('旧版单套原样迁成第一套「我们家」，旧数据不动', () => {
    const old = { birth: '1990-06-15', time: '08:30', nvBirth: '1980-09-10', shan: '卯', places: [{ name: '奶茶店', shan: '酉' }], kids: [{ name: 'BB', birth: '2026-11-20' }] };
    localStorage.setItem('huangli.jia.v1', JSON.stringify(old));
    const s = loadStore();
    expect(s).toEqual({ cur: 0, sets: [{ ...old, name: '我们家' }] });
    expect(JSON.parse(localStorage.getItem('huangli.jia.v1')!)).toEqual(old);
  });
  it('没有资料就是空的；新版有就读新版', () => {
    expect(loadStore()).toEqual({ cur: 0, sets: [] });
    localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1970-01-01' }));
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 1, sets: [{ name: '我们家', birth: '1990-06-15' }, { name: '爸妈家', birth: '1960-03-03' }] }));
    expect(loadStore().sets[loadStore().cur].name).toBe('爸妈家');
  });
  it('新版坏了退回旧版；当前序号越界收回来', () => {
    localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1970-01-01' }));
    localStorage.setItem('huangli.jia.v2', '{坏');
    expect(loadStore().sets[0].birth).toBe('1970-01-01');
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 5, sets: [{ name: 'a' }] }));
    expect(loadStore().cur).toBe(0);
  });
  it('加、切换、改名、删，最多 5 套（D-0022 第 24 点）', () => {
    let s = putJia({ cur: 0, sets: [] }, { birth: '1990-06-15' });
    expect(s.sets[0].name).toBe('我们家');
    s = addSet(s);
    expect(s.cur).toBe(1);
    s = putJia(s, { ...s.sets[1], name: ' 爸妈家 ', birth: '1960-03-03' });
    expect(s.sets.map((x) => x.name)).toEqual(['我们家', '爸妈家']);
    s = addSet(s);
    expect(s.sets).toHaveLength(3);
    const full = addSet(addSet(s));
    expect(full.sets).toHaveLength(5);
    expect(addSet(full)).toBe(full);
    s = pickSet(s, 1);
    expect(s.sets[s.cur].birth).toBe('1960-03-03');
    expect(pickSet(s, 7)).toBe(s);
    s = dropSet(s, 0);
    expect(s.sets.map((x) => x.name)).toEqual(['爸妈家', '第3套']);
    expect(s.sets[s.cur].name).toBe('爸妈家'); // 删的不是当前这套：仍是爸妈家
    s = dropSet(s, s.cur);
    expect(s).toEqual({ cur: 0, sets: [{ name: '第3套' }] });
  });
});

describe('以谁为主（B-12）：只换主事人', () => {
  it('以妻子为主：主事人换成妻子，丈夫退到另一方；安床、安灶本来就以女主人为主，不换', () => {
    const w: Jia = { ...fam, lead: '妻子' };
    const z = zhuOf(fam)!;
    expect(zhuFor(w, 'banjia')).toMatchObject({ gz: z.nv, nv: z.gz, shan: '卯', who: ['妻子', '丈夫'] });
    expect(zhuFor(w, 'anchuang')).toMatchObject({ gz: z.gz, nv: z.nv, who: ['丈夫', '妻子'] });
    expect(zhuFor(fam, 'banjia')).toMatchObject({ gz: z.gz, nv: z.nv, who: ['丈夫', '妻子'] });
    // 一个人不分谁为主
    expect(zhuFor({ birth: '1990-06-15', single: true, lead: '妻子' }, 'banjia')?.gz).toBe(yearGz('1990-06-15'));
  });
  it('规则不变：以妻子为主的结论＝把妻子的生年当主事人原样算', () => {
    const d = '2027-04-17';
    const f = dayFacts(d);
    const z = zhuOf(fam)!;
    const lead = zhuFor({ ...fam, lead: '妻子' }, 'kaiye')!;
    expect(xiangzhuOf(d, 'kaiye', f, lead)).toEqual(xiangzhuOf(d, 'kaiye', f, { gz: z.nv, nv: z.gz, shan: '卯' }));
  });
  it('称呼跟着换：事主是妻子，另一方是丈夫', () => {
    const lead = zhuFor({ ...fam, lead: '妻子' }, 'kaiye')!;
    const ow = xzOwners(lead);
    expect(plainXz(`日支寅冲事主本命${lead.gz![1]}`, false, false, ow)).toBe('这天和妻子的生肖（属猴）相冲');
    expect(zhuPlain(lead)).toBe('妻子属猴，丈夫属马，大门朝西');
    expect(jiaSummary({ ...fam, lead: '妻子' })).toBe('妻子属猴，丈夫属马（以妻子为主）；大门朝西（老说法叫坐卯山）');
  });
  it('以妻子为主：妻子没填、丈夫填了，按丈夫一方算（D-0021 第 23 点）', () => {
    expect(jiaReady({ nvBirth: '1980-09-10', lead: '妻子' }, false)).toBe(true);
    expect(jiaReady({ birth: '1990-06-15', lead: '妻子' }, false)).toBe(true);
    expect(zhuFor({ birth: '1990-06-15', lead: '妻子' }, 'banjia')?.gz).toBe('庚午');
    // 以丈夫为主、只填了妻子：按妻子算
    expect(zhuFor({ nvBirth: '1980-09-10' }, 'banjia')).toMatchObject({ gz: '庚申', who: ['妻子', '丈夫'] });
    expect(jiaReady({}, false)).toBe(false);
  });
});

describe('身份与称呼（B-11、B-19）', () => {
  it('准备结婚称新郎、新娘；可改称呼（如阿仔、新抱）', () => {
    expect(jiaNames({ engaged: true })).toEqual(['新郎', '新娘']);
    expect(jiaNames({ nanName: '阿仔', nvName: ' 新抱 ' })).toEqual(['阿仔', '新抱']);
    expect(jiaNames({ single: true })).toEqual(['你', '你']);
    // 第四轮 B-39、B-41：一个人也能填称呼
    expect(jiaNames({ single: true, nanName: '王姐' })).toEqual(['王姐', '王姐']);
    expect(jiaSummary({ ...fam, engaged: true })).toContain('新郎属马，新娘属猴');
    expect(jiaSummary({ ...fam, nanName: '阿仔', nvName: '新抱', kids: [{ name: '孙仔', birth: '2026-11-20' }] })).toBe('阿仔属马，新抱属猴（还没选以谁为主，暂按阿仔算）；大门朝西（老说法叫坐卯山）；孩子：孙仔属马');
    const z = zhuFor({ ...fam, nanName: '阿仔', nvName: '新抱' }, 'anchuang')!;
    expect(plainXz(`日支子冲女主人本命${z.nv![1]}`, false, false, xzOwners(z))).toBe('这天和新抱的生肖（属猴）相冲');
  });
  it('称呼只在本机，发给服务器的仍只有生年干支与坐山', () => {
    const z = zhuFor({ ...fam, nanName: '阿仔' }, 'banjia')!;
    const sent = JSON.parse(JSON.stringify(z));
    // 服务器的 zhuOf 只收 gz、nv、shan、fen（server/almanac.ts），who、her（第六轮 B-15）只是页面称呼，zhuWire 发出前去掉
    expect(Object.keys(sent).filter((k) => !['gz', 'nv', 'shan', 'fen'].includes(k))).toEqual(['who', 'her']);
    expect(Object.keys(zhuWire(z)!).sort()).toEqual(['gz', 'nv', 'shan']);
  });
});

describe('只问用得上的（B-09）', () => {
  it('要问大门朝向的事＝服务器看房子坐向的事（营造、搬家入宅、安床、安灶）', () => {
    const d = '2027-04-15';
    for (const { id } of EVENT_LIST) expect([id, needsHouse(id)]).toEqual([id, !NO_SHAN.has(id) && xiangzhuOf(d, ruleOf(id), dayFacts(d), { shan: '子' }).fushan]);
    expect(needsHouse('banjia') && needsHouse('dongtu') && needsHouse('anchuang') && needsHouse('anzao')).toBe(true);
    expect(needsHouse('zhuangxiu')).toBe(false); // 1.25.0：室内装修只看日子
    expect(needsHouse('kaoshi') || needsHouse('titou') || needsHouse('manyue') || needsHouse('ruxue')).toBe(false);
  });
});

describe('摘要写坐山（B-14）', () => {
  it('大门朝西（坐卯山）', () => {
    expect(jiaSummary({ birth: '1990-06-15', single: true, shan: '卯' })).toBe('你属马；大门朝西（老说法叫坐卯山）');
  });
});

describe('出生地时区（O-04②）', () => {
  it('先换成北京时间：洛杉矶冬令时、夏令时', () => {
    expect(toBeijing('2027-02-03', '19:00', 'America/Los_Angeles')).toEqual(['2027-02-04', '11:00']);
    expect(toBeijing('2026-07-01', '08:00', 'America/Los_Angeles')).toEqual(['2026-07-01', '23:00']);
    expect(toBeijing('1990-06-15', '08:30', 'Asia/Tokyo')).toEqual(['1990-06-15', '07:30']);
  });
  it('没填时刻、没选时区或认不出的，原样', () => {
    expect(toBeijing('2027-02-03', undefined, 'America/Los_Angeles')).toEqual(['2027-02-03', undefined]);
    expect(toBeijing('2027-02-03', '19:00')).toEqual(['2027-02-03', '19:00']);
    expect(toBeijing('2027-02-03', '19:00', 'Mars/Base')).toEqual(['2027-02-03', '19:00']);
  });
  it('立春前后出生：按北京时间分年', () => {
    // 2024 立春北京时间 2 月 4 日 16:27；纽约 2 月 4 日 05:00＝北京 18:00，已过立春
    expect(yearGz('2024-02-04', '05:00')).toBe('癸卯');
    expect(zhuOf({ birth: '2024-02-04', time: '05:00', tz: 'America/New_York', single: true })?.gz).toBe('甲辰');
    expect(zhuOf({ nvBirth: '2024-02-04', nvTime: '05:00', nvTz: 'America/New_York' })?.nv).toBe('甲辰');
  });
});
