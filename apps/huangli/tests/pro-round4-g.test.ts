// @vitest-environment jsdom
/** 第四轮试用 G 区（出日课）：冲新人／主事人、造葬两个主事人、竖排数字、交节提醒、次序提醒、导入覆盖。资料均为虚构。 */
import { describe, expect, it, beforeEach } from 'vitest';
import { chongWho, clientReasons, cnNums, exportText, finalize, importText, jieClient, loadCommissions, minguo, newCommission, orderWarnings, peopleOf, saveCommission, wangGzOf, type Commission } from '../src/domain/pro';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const at = (m: Record<string, string>) => (id: string) => m[id];

describe('冲到谁（G-18、G-08、G-34）', () => {
  it('婚嫁看新郎新娘生肖；入宅看宅主、女主人；造葬安葬看亡者', () => {
    const m: Commission = { ...newCommission('marriage', '2027-01'), couple: { bride: '酉', groom: '辰' } };
    expect(chongWho(m, 'nacai', '壬戌')).toEqual(['新郎（属龙）']);
    expect(chongWho(m, 'nacai', '丁卯')).toEqual(['新娘（属鸡）']);
    const r: Commission = { ...newCommission('ruzhai', '2027-01'), zhuBirth: '1990-05-01', nvBirth: '1985-03-01' }; // 庚午、乙丑
    expect(chongWho(r, 'anchuang', '甲子')).toEqual(['宅主（属马）']);
    expect(chongWho(r, 'anchuang', '辛未')).toEqual(['女主人（属牛）']);
    const z: Commission = { ...newCommission('zaozang', '2027-01'), items: ['shuzao', 'anzang'], zhuBirth: '1990-05-01', wangBirth: '1956-03-10' }; // 宅主庚午，亡者丙申
    expect(peopleOf(z, 'anzang')).toEqual([['亡者', '丙申']]); // 第七轮 C10：新建的默认亡者
    expect(peopleOf(z, 'shuzao')).toEqual([['宅主', '庚午']]);
  });
  it('只择安葬的旧委托：亡者用原来的主事人生日', () => {
    expect(wangGzOf({ items: ['anzang'], zhuBirth: '1956-03-10' })).toBe('丙申');
    expect(wangGzOf({ items: ['shuzao', 'anzang'], zhuBirth: '1956-03-10' })).toBeUndefined();
  });
  it('新建造葬日课不默认勾竖造（G-32）', () => {
    expect(newCommission('zaozang', '2027-01').items).toEqual([]);
  });
});

describe('客户单（G-08、G-42、G-46）', () => {
  const j = (date: string, ganzhi: string): AlmanacJudgedData => ({ date, level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi, jianchu: '成', zonghe: { tier: '上吉', key: [], yes: ['玉匣记'], no: [], dengdi: null, why: ['上吉', '大吉神：天德', '黄道'] } });
  it('黄道写明是哪位黄道神；吉神不说「化解不吉」', () => {
    const rs = clientReasons(j('2027-03-06', '甲申'));
    expect(rs[0]).toBe('这天有天德吉神');
    expect(rs[1]).toMatch(/^这天值\S{2}黄道$/);
  });
  it('自定的日子冲主事人：客户单理由默认留空', () => {
    const c: Commission = { ...newCommission('kaiye', '2026-12'), office: '某某堂', master: '某师傅', items: ['qiyue'], zhuBirth: '1987-05-01', choices: { qiyue: { date: '2026-12-25', custom: true, note: '店主自己要这天（示例）' } } };
    const v = finalize(c, () => j('2026-12-25', '癸酉')).finals[0]; // 1987 丁卯，酉冲卯
    expect(v.items[0].clientReasons).toEqual([]);
  });
});

describe('竖排与纪年（G-15、G-40）、交节（G-20）', () => {
  it('数字改汉字，钟点「七至九点」', () => {
    expect(cnNums('属蛇 27 岁者回避')).toBe('属蛇二十七岁者回避');
    expect(cnNums('巳时（9–11 点）')).toBe('巳时（九至十一点）');
    expect(cnNums('这天北京时间 22:10 交小寒')).toBe('这天北京时间二十二点十分交小寒');
    expect(minguo('2027-03-06')).toBe('民国一一六年');
  });
  it('交节日客户单提醒；时辰没定的不再叫人定在交节以后（第五轮 G-41）', () => {
    expect(jieClient('2027-01-05')).toBe(''); // 四柱那行已写交节前后各是哪个月
    expect(cnNums(jieClient('2027-01-05', '辰时'))).toMatch(/^这天北京时间二十二点十分交小寒$/); // 第九轮 RF5：交节时刻改「22:10」，竖排照旧转汉字（二十二点十分）
    expect(jieClient('2027-01-05', '辰时')).not.toContain('时辰请');
    expect(jieClient('2027-01-06')).toBe('');
  });
});

describe('先后次序（G-13）', () => {
  it('签约离开业太近、入宅后很久才安床，都提醒', () => {
    expect(orderWarnings('kaiye', at({ qiyue: '2026-12-17', kaiye: '2026-12-18' })).map((w) => w.text).join()).toContain('只隔 1 天');
    expect(orderWarnings('kaiye', at({ qiyue: '2026-12-19', kaiye: '2026-12-18' }))[0].text).toContain('排在了签约交易（12月19日）之前');
    expect(orderWarnings('ruzhai', at({ banjia: '2027-03-01', anchuang: '2027-03-26' }))[0].text).toContain('之后 25 天');
    expect(orderWarnings('ruzhai', at({ banjia: '2027-03-01', anchuang: '2027-03-03' }))).toEqual([]);
  });
});

describe('导入覆盖（G-26）', () => {
  beforeEach(() => localStorage.clear());
  it('默认不覆盖同号的；选覆盖时用导入的', () => {
    const a = { ...newCommission('ruzhai', '2027-01'), client: '甲先生（虚构）' };
    saveCommission(a);
    const text = exportText([{ ...a, client: '乙女士（虚构）' }]);
    expect(importText(text)).toEqual({ added: 0, skipped: 1, bad: 0, long: 0, ok: true });
    expect(loadCommissions()[0].client).toBe('甲先生（虚构）');
    expect(importText(text, true)).toEqual({ added: 1, skipped: 0, bad: 0, long: 0, ok: true });
    expect(loadCommissions()).toHaveLength(1);
    expect(loadCommissions()[0].client).toBe('乙女士（虚构）');
  });
});
