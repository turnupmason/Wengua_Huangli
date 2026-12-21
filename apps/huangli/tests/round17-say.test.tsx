/**
 * D-0024（创始人 2026-12-12）说法与功能组：第 8、11、17、25 条。不改等级、不改规则集。资料一律虚构（甲先生、乙女士、公公、婆婆）。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest } from '../server/almanac';
import { SANNIANG_DAYS, bjLocal, sanniangSay, sujiDay, tierOf } from '../src/domain/almanacShared';
import { clockSay } from '../src/domain/share';
import { chongNamedLine, newCommission, type Commission } from '../src/domain/pro';
import { searchNotes } from '../src/domain/dianji';
import { setWhereCn, tzOf, whereCn } from '../src/services/api';
import { importJia, exportJia, loadStore, putJia, type Jia } from '../src/services/jia';
import { CHUXING_LEAD } from '../src/ui/common';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { SetSwitch, whereSwitchSay } from '../src/ui/JiaCard';
import type { EventId } from '../src/domain/almanacShared';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

describe('第 8 条：宝宝日课客户单家用版印冲家里人与胎神，专业版不印', () => {
  // 公公 1961 辛丑属牛；2027-02-21 冲牛（第七轮 x19 的复现：百日 2-21）
  const c: Commission = { ...newCommission('baobao', '2026-12'), zhuName: '小希', zhuBirth: '2026-11-14', family: [{ name: '公公', rel: '', gz: '辛丑' }, { name: '婆婆', gz: '癸卯' }] } as Commission;
  const gz = eventMonth('2027-02', 'manyue').days.find((d) => d.date === '2027-02-21')!.ganzhi;
  it('2027-02-21（冲牛）：家用版点名公公，专业版只印通用冲煞', () => {
    expect(gz[1]).toBe('未');
    expect(chongNamedLine(c, 'bairi', '2027-02-21', gz, true)).toMatch(/公公（属牛）当天也留意$/);
    expect(chongNamedLine(c, 'bairi', '2027-02-21', gz, false)).not.toContain('公公');
    expect(chongNamedLine(c, 'bairi', '2027-02-21', gz, false)).toBe('冲牛（乙丑、丁丑正冲），煞西，属牛 31、43 岁者当天宜谨慎'); // 第八轮 K13-4、R12（x19-T2）：和今日页同一套正冲名单
  });
  it('换一套：只有婆婆（属兔）的家，冲兔的日子家用版点名婆婆', () => {
    const c2 = { ...c, family: [{ name: '婆婆', gz: '癸卯' }] } as Commission;
    const d = eventMonth('2027-01', 'manyue').days.find((x) => x.ganzhi[1] === '酉')!;
    expect(chongNamedLine(c2, 'manyue', d.date, d.ganzhi, true)).toContain('婆婆（属兔）当天也留意');
    expect(chongNamedLine(c2, 'manyue', d.date, d.ganzhi, false)).not.toContain('婆婆');
  });
  it('胎神：家用版的客户单四处（横排网页、竖排红单／白底单、横排图、竖排图）都印，专业版不印', () => {
    const p = src('src/ui/ProView.tsx');
    expect(p).toContain("const tsClient = (it: FinalVersion['items'][number]) => (home ? tsWarn(it) : '');");
    expect(p).toContain('tsClient(it) && cnNums(tsClient(it)),'); // redText：竖排红单、白底单与竖排图同一份
    expect(p).toContain("...(tsClient(it) ? [{ text: tsClient(it), kind: 'body' as const }] : []),"); // 横排图
    expect(p).toContain("{kind === 'client' && tsClient(it) && <p>{tidy(tsClient(it))}</p>}"); // 横排网页、打印
  });
});

describe('第 11 条：出行页顶「能改期的挑个好日子；日子定了的，挑个好时辰」', () => {
  it('出行一句改了；签约、考试、看病不动', () => {
    expect(CHUXING_LEAD).toBe('能改期的挑个好日子；日子定了的，挑个好时辰。');
    const p = pickSource;
    expect(p).toMatch(/: CHUXING_LEAD \/\* D-0024 第 11 点；D-0035 F45/); // D-0035 F45：签约也照出行说
    expect(p).toContain("'看病听医院安排，不必择时。'");
    expect(p).toContain("'这天不算好日子；签约的日子定了就照常去，挑下面的好时辰。'");
    expect(p).toContain("'这天不算好日子；出门能改期的挑个好日子，日子定了的，挑下面的好时辰。'");
    expect(p).not.toMatch(/出门'\}的日子定了就照常去/);
  });
});

describe('第 17 条：三娘煞只在纳采、嫁娶提醒一句，不改等级、先后', () => {
  it('每月初三、初七、十三、十八、廿二、廿七；只对 jiaqu、dinghun', () => {
    for (const d of SANNIANG_DAYS) {
      expect(sanniangSay(`十一月${d}`, 'jiaqu')).toContain(`这天是农历${d}`);
      expect(sanniangSay(`闰六月${d}`, 'dinghun')).toContain('这是民间讲究，不影响等级和先后');
      expect(sanniangSay(`十一月${d}`, 'banjia')).toBe('');
    }
    for (const d of ['初二', '初八', '十二', '十九', '廿三', '廿八', '二十', '三十']) expect(sanniangSay(`十一月${d}`, 'jiaqu')).toBe('');
    expect(sanniangSay(undefined, 'jiaqu')).toBe('');
  });
  it('不进俗忌（sujiDay 认的 cautions），说法和典籍搜索一致', () => {
    const s = sanniangSay('腊月十三', 'jiaqu');
    expect(sujiDay([s])).toBe(false);
    expect(s).toContain('不影响等级和先后');
    expect(searchNotes('三娘煞')[0]).toMatch(/收录的古书里没有这个说法；这里挑日子不按它算（等级、先后都不变），选纳采、嫁娶的日子碰上这几天会提醒一句/);
  });
  it('选日子详情、日课单候选卡各提醒一句', () => {
    expect(pickSource).toContain('{sanniangSay(j.lunarLabel, ev) && <p className="alm-why-note alm-sanniang">');
    expect(src('src/ui/ProView.tsx')).toContain('{sanniangSay(d.lunarLabel, it.ruleEvent) && <small className="c">');
  });
});

describe('第 25 条：「我家」每套各记在国内还是海外', () => {
  const A: Jia = { name: '我们家', birth: '1990-06-18', nvBirth: '1992-09-03', shan: '子' };
  const B: Jia = { name: '爸妈家', birth: '1961-03-02', single: true };
  const store = (cur: number, sets: Jia[]) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets }));
  beforeEach(() => localStorage.clear());
  it('不填我家：照全站开关', () => {
    setWhereCn(true);
    expect(localStorage.getItem('huangli.where')).toBe('cn');
    expect(whereCn()).toBe(true);
    setWhereCn(false);
    expect(whereCn()).toBe(false);
  });
  it('按套记：改的是当前这一套，切套自动按那一套', () => {
    store(0, [A, B]);
    setWhereCn(true);
    expect(localStorage.getItem('huangli.where')).toBeNull();
    expect(loadStore().sets.map((x) => x.where)).toEqual(['cn', undefined]);
    expect(whereCn()).toBe(true);
    store(1, loadStore().sets);
    expect(whereCn()).toBe(false);
    setWhereCn(true);
    store(1, loadStore().sets.map((x, i) => (i === 0 ? { ...x, where: 'local' as const } : x)));
    expect(whereCn()).toBe(true);
    store(0, loadStore().sets);
    expect(whereCn()).toBe(false);
  });
  it('旧数据迁移：原来全站开关的值记到当前那一套；别的套没记过的仍照全站开关', () => {
    localStorage.setItem('huangli.where', 'cn');
    store(1, [A, B]);
    expect(loadStore().sets.map((x) => x.where)).toEqual([undefined, 'cn']);
    expect(whereCn()).toBe(true);
    // 当前这套改按当地，不动别的套与全站开关
    setWhereCn(false);
    expect(whereCn()).toBe(false);
    expect(localStorage.getItem('huangli.where')).toBe('cn');
    store(0, loadStore().sets);
    expect(whereCn()).toBe(true);
  });
  it('保存我家、导出导入都带着这一套的钟点', () => {
    store(0, [{ ...A, where: 'cn' }]);
    expect(putJia(loadStore(), { ...A, birth: '1990-06-19' }).sets[0].where).toBe('cn');
    const back = importJia(exportJia({ cur: 0, sets: [{ ...B, where: 'cn' }] }), { cur: 0, sets: [] })!;
    expect(back.store.sets[0].where).toBe('cn');
    expect(importJia(JSON.stringify({ kind: 'jia', sets: [{ ...B, where: 'x' }] }), { cur: 0, sets: [] })!.store.sets[0].where).toBeUndefined();
  });
  it('时区、交节注当地、分享末行都按当前这一套', () => {
    store(0, [{ ...A, where: 'cn' }, { ...B, where: 'local' }]);
    expect(tzOf('2026-12-11')).toBeNull();
    expect(bjLocal('北京时间 22:10 交小寒', '2027-01-05')).toBe('北京时间 22:10 交小寒');
    expect(clockSay('2026-12-11')).toBe(''); // 2026-12-17：不写时差
    store(1, loadStore().sets);
    // 本机跑测试的时区：东八区时两种一样；海外时按当地
    const off = -new Date('2026-12-11T12:00:00').getTimezoneOffset();
    expect(tzOf('2026-12-11')).toBe(off === 480 ? null : off);
  });
  it('切套时说一句按哪里的钟点（海外才说）', () => {
    expect(whereSwitchSay('爸妈家', true)).toBe('已按「爸妈家」的北京时间排时辰。');
    expect(whereSwitchSay('我们家', false)).toBe('已按「我们家」的当地钟点排时辰。');
    const p = src('src/ui/JiaCard.tsx');
    expect(p).toContain("setNote(overseas() && name ? (fresh && !whereCn() ? newSetSay(name) : whereSwitchSay(name, whereCn())) : '');"); // D-0025 第 21 点加了新一套那句
  });
  it('海外（模拟洛杉矶）：切到记着北京时间的那套，SetSwitch 说一句', async () => {
    const spy = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(480);
    try {
      store(0, [{ ...A, where: 'local' }, { ...B, where: 'cn' }]);
      const r = render(<SetSwitch />);
      const btn = [...r.container.querySelectorAll('button')].find((b) => b.textContent === '爸妈家')!;
      act(() => btn.click());
      await waitFor(() => expect(r.container.textContent).toContain('已按「爸妈家」的北京时间排时辰。'));
      expect(whereCn()).toBe(true);
      act(() => [...r.container.querySelectorAll('button')].find((b) => b.textContent === '我们家')!.click());
      await waitFor(() => expect(r.container.textContent).toContain('已按「我们家」的当地钟点排时辰。'));
      expect(whereCn()).toBe(false);
      r.unmount();
    } finally {
      spy.mockRestore();
    }
  });
  it('缓存键：今日资料按时区分开存（切套换钟点不拿错）', () => {
    expect(src('src/services/api.ts')).toContain("once(`ziliao:${date}@${tzOf(date) ?? ''}`");
    expect(src('src/ui/common.tsx')).toContain('}, [key, tries, where]);');
  });
});

describe('页面走查：出行页顶、嫁娶三娘煞（PickView）', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 9, 20));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  async function pick(ev: EventId, d: string, extra: Partial<PickRoute> = {}) {
    setWhereCn(true);
    const route: PickRoute = { event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '', ...extra };
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('.alm-verdict-head')).not.toBeNull(), { timeout: 12000 });
    await new Promise((res) => setTimeout(res, 600));
    return r;
  }
  it('出行页顶是新句子；签约照旧', async () => {
    const r = await pick('chuxing', '2026-12-18');
    await waitFor(() => expect(r.container.querySelector('.alm-fixed-lead')?.textContent).toBe(CHUXING_LEAD), { timeout: 12000 });
    r.unmount();
    const q = await pick('qiyue', '2026-12-18');
    await waitFor(() => expect(q.container.querySelector('.alm-fixed-lead')?.textContent).toBe(CHUXING_LEAD), { timeout: 12000 }); // D-0035 F45：签约页顶同出行
    q.unmount();
  }, 60000);
  it('嫁娶（女鼠男牛）逢三娘煞的那天详情有一句，等级和服务器一样', async () => {
    const days = eventMonth('2027-01', 'jiaqu', { bride: '子', groom: '丑' }).days;
    const d = days.find((x) => SANNIANG_DAYS.some((s) => x.lunarLabel.endsWith(s)))!;
    const r = await pick('jiaqu', d.date, { bride: '子', groom: '丑' });
    await waitFor(() => expect(r.container.querySelector('.alm-sanniang')?.textContent).toContain('三娘煞'), { timeout: 12000 });
    expect(r.container.querySelector('.alm-verdict-head')?.textContent).toContain(tierOf(d) === '大凶' ? '大凶' : tierOf(d));
    r.unmount();
  }, 60000);
});
