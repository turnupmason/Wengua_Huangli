/**
 * 出日课：第五轮 AI 试用 G 区「可直接改」（说法、显示、先后提醒；不改判定）。资料一律虚构。
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { isGood } from '../src/domain/almanacShared';
import {
  BUYI_HOME, buyiOn, buyiText, chongFamilyOf, chongLine, cnNums, coupleOf, coupleText, defaultReasons, exportText, finalize, finalizeProblems, importText, isBlank, jieClient, mergeNotes, minguo, newCommission, noteName, orderClash, orderWarnings, saveCommission, siZhu, suClash, type Commission,
} from '../src/domain/pro';
import { cellsOf } from '../src/domain/redSheetImage';

const at = (m: Record<string, string>) => (id: string) => m[id];

describe('G-01 家用版不说「师傅」', () => {
  it('另有不宜、意见栏、自定日期的提示', () => {
    expect(buyiText(true)).toBe(BUYI_HOME);
    expect(BUYI_HOME).toBe('这天另有不宜，商量后仍定这天');
    expect(noteName(true)).toBe('备注');
    expect(noteName()).toBe('师傅意见');
    const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d))!;
    const c: Commission = { ...newCommission('ruzhai', '2026-12'), home: true, items: ['banjia'], choices: { banjia: { date: bad.date, custom: true } } };
    expect(finalizeProblems(c).join()).not.toContain('师傅');
    expect(orderWarnings('ruzhai', at({ banjia: '2027-03-01', anchuang: '2027-03-26' }), true)[0].text).toContain('家里先商量好');
  });
});

describe('G-08 自定的凶日', () => {
  const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d) && d.zonghe?.why.some((w) => /黄道|大吉神/.test(w)))!;
  const c: Commission = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'] };
  it('客户单理由默认留空（输入框与定稿同一个）', () => {
    const ch = { date: bad.date, custom: true, note: '另有安排（示例）' };
    expect(defaultReasons(c, 'banjia', ch, bad)).toEqual([]);
    expect(finalize({ ...c, choices: { banjia: ch } }, () => bad).finals[0].items[0].clientReasons).toEqual([]);
  });
  it('家用版自定了不是吉日的，「此日另有不宜」默认印；取消勾选就不印', () => {
    expect(buyiOn({ home: true }, { date: bad.date, custom: true }, bad)).toBe(true);
    expect(buyiOn({ home: true }, { date: bad.date, custom: true, buyi: false }, bad)).toBe(false);
    // 第八轮 K8-3（z6-T5）：职业版默认不勾（客户看了犯嘀咕），要印再勾（第六轮 G-64 原为默认勾上）
    expect(buyiOn({}, { date: bad.date, custom: true }, bad)).toBe(false);
    expect(buyiOn({}, { date: bad.date, custom: true, buyi: true }, bad)).toBe(true);
    expect(buyiOn({}, { date: bad.date, custom: true, buyi: false }, bad)).toBe(false);
  });
  it('值日宿：这件事的歌诀忌它的，不当理由', () => {
    expect(suClash('值日的娄宿古书说吉利', { ji: ['造床忌宿歌：心昴奎娄箕尾参，危宿逢之总不安（今日娄宿）'] })).toBe(true);
    expect(suClash('值日的井宿古书说吉利', { ji: ['造床忌宿歌：心昴奎娄箕尾参，危宿逢之总不安（今日娄宿）'] })).toBe(false);
  });
});

describe('G-14、G-22 只知一方生肖', () => {
  it('嫁娶一方也能定稿；单子写明只按一方算；发给服务器只发知道的一方', () => {
    const c: Commission = { ...newCommission('marriage', '2027-03'), office: '某某堂', master: '某师傅', items: ['jiaqu'], couple: { bride: '午', groom: '' }, choices: { jiaqu: { date: '2027-03-10' } } };
    expect(finalizeProblems(c)).toEqual([]);
    expect(finalizeProblems({ ...c, couple: { bride: '', groom: '' } })).toContain('嫁娶至少要选一方的生肖');
    expect(coupleText({ bride: '午', groom: '' })).toBe('新娘属马（只按新娘算）');
    expect(coupleText({ bride: '午', groom: '丑' })).toBe('新郎属牛，新娘属马'); // 第七轮 R3：新郎在前；第九轮 K1：按身份叫
    expect(coupleOf({ bride: '', groom: '丑', brideGz: '' })).toEqual({ groom: '丑' });
    expect(coupleOf({ bride: '', groom: '' })).toBeNull();
  });
  it('服务器按一方筛嫁娶（同选日子）', () => {
    const days = eventMonth('2027-03', 'jiaqu', coupleOf({ bride: '午', groom: '' })!).days;
    expect(days).toHaveLength(31);
  });
});

describe('G-06、G-07、G-11、G-70 先后次序', () => {
  it('装修入伙每一项都和前面所有已定项比，合成一条', () => {
    const w = orderWarnings('zhuangxiu', at({ dongtu: '2027-01-11', anmen: '2027-03-09', anzao: '2026-12-17', banjia: '2027-01-23', anchuang: '2026-12-17' }));
    const zao = w.find((x) => x.ids.includes('anzao') && x.text.includes('安灶（12月17日）排在了'))!;
    expect(zao.text).toContain('装修开工（1月11日）');
    expect(zao.text).toContain('安门（装大门）（3月9日）');
    expect(w.some((x) => x.text.startsWith('装修入伙') && x.text.includes('安床（12月17日）') && x.text.includes('装修开工'))).toBe(true);
  });
  it('候选卡标出和已定项先后反了的', () => {
    const d = at({ dongtu: '2027-01-05' });
    expect(orderClash('zhuangxiu', 'anchuang', '2026-12-17', d)).toEqual(['早于装修开工（1月5日）：按理装修开工要在安床之前']);
    expect(orderClash('zhuangxiu', 'anchuang', '2027-01-17', d)).toEqual([]);
    expect(orderClash('kaiye', 'anmen', '2027-03-09', at({ kaiye: '2027-02-26' }))).toEqual(['晚于开业开张（2月26日）：按理安门要在开业开张之前']);
    // 第六轮 G-22：同一天不说「晚于」
    expect(orderClash('kaidian', 'anmen', '2027-02-26', at({ kaiye: '2027-02-26' }))).toEqual(['和开业开张同一天（2月26日）：按理安门要在开业开张之前']);
  });
  it('签约、开业同一天只说一条；安门早于签约提醒', () => {
    const w = orderWarnings('kaiye', at({ qiyue: '2027-02-20', kaiye: '2027-02-20' }));
    expect(w).toHaveLength(1);
    expect(w[0].text).toContain('签约和开业定在同一天');
    expect(orderWarnings('kaiye', at({ anmen: '2026-12-16', qiyue: '2026-12-17' }))[0].text).toContain('安门（装店门）（12月16日）排在了签约交易（12月17日）之前');
  });
});

describe('G-16 冲家里其他人', () => {
  it('孩子、长辈只提醒', () => {
    // 2027-01-09 戊子日冲马
    expect(chongFamilyOf({ family: [{ name: '宝宝', gz: '丙午' }, { name: '妈妈', gz: '戊申' }] }, '戊子')).toEqual(['家里的宝宝（属马）']);
    // 第六轮 G-21：合伙人写「合伙人某某」
    expect(chongFamilyOf({ family: [{ name: '阿明叔', gz: '庚午', rel: '合伙人' }] }, '戊子')).toEqual(['合伙人阿明叔（属马）']);
  });
});

describe('G-41、G-51、G-73 交节', () => {
  it('手填几点的按几点算月柱；跨交节没写几点的提醒', () => {
    expect(siZhu('2027-01-05', '亥时（22:30 以后）')).toContain('辛丑月');
    expect(siZhu('2027-01-05', '亥时')).toContain('庚子月');
    expect(siZhu('2027-01-05', '辰时（22:30）')).toContain('庚子月'); // 钟点不在这个时辰里的不认
    expect(jieClient('2027-01-05', '亥时（21–23点）')).toContain('亥时跨着交节');
    expect(jieClient('2027-01-05', '亥时（22:30 以后）')).not.toContain('跨着');
    expect(jieClient('2027-01-05', '辰时')).not.toContain('跨着');
  });
});

describe('G-69、G-74 冲煞一句', () => {
  it('不说回避；年轻的那一轮再列大一轮', () => {
    const s = chongLine('2027-01-09');
    // 第八轮 R12：两个正冲干支各列一轮，九十岁以上不列
    expect(s).toMatch(/属马 \d+(、\d+)+ 岁的人当天多留意$/);
    expect(s.match(/\d+/g)!.map(Number).every((a) => a <= 90)).toBe(true);
  });
});

describe('G-35 只安床、不动工', () => {
  it('岁破、三煞合成一句，安床说「只安床」', () => {
    const n = ['只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐子山（大门朝南），丙午年逢岁破（背后正冲着丙午年的太岁）', '只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐子山（大门朝南），丙午年犯三煞（三煞落在背后这一方，老说法是三煞可以面朝、不可以背靠）'];
    const m = mergeNotes(n, 'anchuang');
    expect(m).toHaveLength(1);
    // 第六轮回归 G-42：安床不再带「要装修请另挑室内装修」
    expect(m[0]).toMatch(/^房子坐子山（大门朝南），丙午年逢岁破（.+）、犯三煞（.+）：只安床、不动工就不受影响$/);
    expect(mergeNotes(['这天和房子朝向相冲：只搬进去、不动工，只提醒，不降等'], 'anzao')[0]).toContain('只安灶、不动工');
  });
});

describe('G-12、G-54、G-58 竖排与纪年', () => {
  it('钟点全改汉字；民国年横排用阿拉伯数字；图里英文数字一串一格', () => {
    expect(cnNums('巳时（9–11点）')).toBe('巳时（九至十一点）');
    expect(minguo('2027-01-23', true)).toBe('民国116年');
    expect(cellsOf('委托编号 K20261208-J7K4')).toEqual(['委', '托', '编', '号', ' ', 'K20261208-J7K4']);
  });
});

describe('G-46、G-55、G-65 本机委托', () => {
  const store: Record<string, string> = {};
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v), removeItem: (k: string) => delete store[k] } });
  });
  it('本机定稿版本比导入的多：先说出来', () => {
    const good = eventMonth('2026-12', 'banjia').days.find(isGood)!;
    const c: Commission = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { date: good.date } } };
    const v1 = finalize(c, () => good);
    const text = exportText([v1]);
    saveCommission(finalize({ ...v1, choices: { banjia: { date: good.date, note: '第二版（示例）' } } }, () => good));
    expect(importText(text)?.newer).toEqual([c.id]);
  });
  it('称呼过长的导入文件不收', () => {
    const c = { ...newCommission('ruzhai', '2026-12'), client: '某'.repeat(500) };
    expect(importText(exportText([c]))).toMatchObject({ added: 0, bad: 1 });
  });
  it('什么都没动过的新委托算空委托', () => {
    const c = newCommission('zhuangxiu', '2026-12');
    expect(isBlank(c)).toBe(true);
    expect(isBlank({ ...c, home: undefined })).toBe(true);
    expect(isBlank({ ...c, client: '甲先生（虚构）' })).toBe(false);
    expect(isBlank({ ...c, choices: { dongtu: { date: '2026-12-20' } } })).toBe(false);
  });
});
