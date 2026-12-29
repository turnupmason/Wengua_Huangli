/** 公历日子的写法全排一遍：哪年 × 几月 × 几号／旬／几号到几号，数字和中文都算。「明年十二月」认成大年十二、「二月二八号」整页出错，都是没全排过漏的。 */
import { expect, it } from 'vitest';
import { askMiss, askSpan } from '../src/domain/askSpan';
import { isDay } from '../src/domain/almanacShared';
import { noSuchDay } from '../src/domain/askRole';
import { searchEvents } from '../src/domain/eventSearch';
import { lunarMD } from '../src/domain/searchDays';

const T = '2026-12-28', C = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const cn = (n: number) => (n <= 10 ? C[n]! : n < 20 ? `十${C[n - 10]!}` : `${C[Math.floor(n / 10)]}十${n % 10 ? C[n % 10] : ''}`), p2 = (n: number) => String(n).padStart(2, '0');
const last = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate(), iso = (y: number, m: number, d: number) => `${y}-${p2(m)}-${p2(d)}`;
const nextY = (m: number, d: number) => (iso(2026, m, d) >= T ? 2026 : 2027);
const YEARS: [string, number][] = [['', 0], ['明年', 2027], ['后年', 2028], ['2027年', 2027], ['2027年的', 2027], ['明年的', 2027]];

function* cases(): Generator<[string, string, string]> {
  for (const [yw, y0] of YEARS) for (let m = 1; m <= 12; m++) for (const [k, f] of [['数', String], ['字', cn]] as const) {
    const at = (d: number) => y0 || nextY(m, d), M = `${yw}${f(m)}月`, end = last(at(31), m), from = (d: string) => (d < T ? T : d);
    if (!(m === 1 && k === '字' && !yw)) yield [M, from(iso(at(31), m, 1)), iso(at(31), m, end)];
    yield [`${M}份`, from(iso(at(31), m, 1)), iso(at(31), m, end)];
    for (const [w, a, b] of [['上旬', 1, 10], ['中旬', 11, 20], ['下旬', 21, end]] as const) yield [`${M}${w}`, from(iso(at(b), m, a)), iso(at(b), m, b)];
    for (let d = 1; d <= last(at(31), m); d++) {
      const s = iso(at(d), m, d);
      yield [`${M}${f(d)}号`, s, s]; yield [`${M}${f(d)}日`, s, s];
      if (k === '数') yield [`${M}${d}`, s, s];
      for (const j of [1, 3, 9]) if (d + j <= last(at(31), m)) for (const to of ['到', '至', '-']) { const a = iso(at(d + j), m, d); yield [`${M}${f(d)}号${to}${f(d + j)}号`, from(a), iso(at(d + j), m, d + j)]; }
    }
  }
}
for (const tail of ['搬家', '开业哪天好']) it(`每一种写法都是那几天（${tail}）`, () => {
  const bad: string[] = []; let all = 0;
  for (const [q, a, b] of cases()) { all++; const s = askSpan(q + tail, T), miss = askMiss(q + tail, T); if (s?.from !== a || (s.days?.at(-1) ?? s.to) !== b || miss) bad.push(`${q}：${s?.from}~${s?.to}${miss && ` 按不上${miss}`}（要 ${a}~${b}）`); }
  expect(bad.slice(0, 40), `${bad.length}/${all}`).toEqual([]);
}, 300_000);

/** 农历、周几、跨月、几月到几月、点号写法 */
const ldn = (d: number) => (d <= 10 ? `初${C[d]}` : d === 20 ? '二十' : d === 30 ? '三十' : d < 20 ? `十${C[d - 10]}` : `廿${C[d - 20]}`), add = (s: string, k: number) => new Date(Date.parse(s) + k * 864e5).toISOString().slice(0, 10);
it('农历、周几、跨月、点号，每一种写法都是那几天', () => {
  const bad: string[] = [];
  const chk = (q: string, a: string, b = a) => { const s = askSpan(q, T), m = askMiss(q, T), f = s?.days ? s.days[0] : s?.from, t = s?.days ? s.days.at(-1) : s?.to; if (f !== a || t !== b || m) bad.push(`${q}：${f}~${t}${m && ` 按不上${m}`}（要 ${a}~${b}）`); };

 // 农历：往后 370 天里的每一天
 const MN=['','正','二','三','四','五','六','七','八','九','十','冬','腊'];
 const seen=new Set<string>();
 for(let i=0;i<383;i++){ const d=add(T,i),l=lunarMD(d)!; const k=l[0]+'-'+l[1]; if(l[2]||seen.has(k)) continue; seen.add(k);
  const m=MN[l[0]]!; const w=ldn(l[1]), w2=cn(l[1]);
  for(const x of l[0]===1||l[0]>10?[`${m}月`,`农历${m}月`]:[`农历${m}月`,`阴历${m}月`]) for(const y of new Set([w,w2,...(l[1]>10&&l[1]<20?[]:[])])) if(y!==C[l[1]]) chk(x+y+'搬家',d);
  if(l[0]>1&&l[0]<11&&(l[1]<=10||(l[1]>20&&l[1]<30))&&w!=='二十') chk(m+'月'+w+'搬家',d);
  if(l[0]===11) chk('农历十一月'+w+'搬家',d); if(l[0]===12) chk('农历十二月'+w+'搬家',d);
 }
 // 周几：12-28 是周一
 const WD='一二三四五六日'; for(const wk of ['周','星期','礼拜']) for(const [p,o] of [['这',0],['这个',0],['下',7],['下个',7],['下下',14],['下下个',14]] as const) for(let i=0;i<7;i++){ chk(p+wk+WD[i]+'搬家',add(T,o+i)); if(i===6) chk(p+wk+'天搬家',add(T,o+i)); if(i<6) chk(p+wk+WD[i]+'到'+wk+WD[i+1]+'搬家',add(T,o+i),add(T,o+i+1)); chk(p+wk+WD[i]+'或者'+wk+WD[(i+2)%7>i?(i+2)%7:i]+'搬家',add(T,o+i),add(T,o+((i+2)%7>i?(i+2)%7:i))); }
 for(const wk of ['周','星期','礼拜']) for(let i=0;i<7;i++) chk(wk+WD[i]+'搬家',add(T,i));
 // 跨月
 for(const f of [String,cn]) for(const [m,d,n,e] of [[1,25,2,5],[3,28,4,6],[4,30,5,2],[10,20,11,10],[6,11,7,21],[2,1,3,31],[1,1,1,31]] as const) for(const to of ['到','至','-','~']) for(const h of ['号','日','']) if(f===String||h) chk(`${f(m)}月${f(d)}${h}${to}${f(n)}月${f(e)}${h}搬家`,`2027-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,`2027-${String(n).padStart(2,'0')}-${String(e).padStart(2,'0')}`);
 // 几月到几月
 for(const f of [String,cn]) for(let m=1;m<=11;m++) for(let n=m+1;n<=Math.min(12,m+3);n++) for(const x of [`${f(m)}月到${f(n)}月`,`${f(m)}到${f(n)}月`,`${f(m)}月和${f(n)}月`,`${f(m)}月或者${f(n)}月`]) chk(x+'搬家',`2027-${String(m).padStart(2,'0')}-01`,new Date(Date.UTC(2027,n,0)).toISOString().slice(0,10));
 for(let m=1;m<=11;m++) if(m!==10) chk(`${cn(m)}${m<10?cn(m+1):m===10?'十一':'十二'}月搬家`,`2027-${String(m).padStart(2,'0')}-01`,new Date(Date.UTC(2027,m+1,0)).toISOString().slice(0,10));
 // 只说几号、点号
 for(let d=1;d<=31;d++){ const a=d>=28?`2026-12-${d}`:`2027-01-${String(d).padStart(2,'0')}`; for(const x of [`${d}号`,`${cn(d)}号`,`${d}日`]) chk(x+'搬家',a); if(d<=28){ chk(`下个月${d}号搬家`,`2027-01-${String(d).padStart(2,'0')}`); chk(`下个月${cn(d)}号搬家`,`2027-01-${String(d).padStart(2,'0')}`);} for(const x of [`1.${d}`,`1/${d}`,`1-${d}`,`2027.1.${d}`,`2027-1-${d}`,`2027/1/${d}`,`2027年1月${d}日`,`0${1}${String(d).padStart(2,'0')}`]) chk(x+'搬家',`2027-01-${String(d).padStart(2,'0')}`); if(d<31){ const a1=`2027-01-${String(d).padStart(2,'0')}`,b1=`2027-01-${String(d+1).padStart(2,'0')}`; for(const x of [`1月${d}、${d+1}号`,`1月${d}号和${d+1}号`,`1月${d}或${d+1}号`,`1月${d}号还是${d+1}号`,`1月${cn(d)}号、${cn(d+1)}号`,`1月${d},${d+1}号`,`1月${d} ${d+1}号`]) chk(x+'搬家',a1,b1);} }

  expect(bad).toEqual([]);
}, 300_000);
it('没有这一天的，说按不上，不悄悄换成月底', () => { for (const q of ['4月31号', '2月30号', '2月29号', '六月三十一号', '2027年2月29号', '9月31日']) expect(askMiss(`${q}搬家`, T), q).toContain(q.replace('2027年', '')); expect(askSpan('2028年2月29号搬家', T)?.from).toBe('2028-02-29'); });
it('三月二八号、三月二三号、闰五月、年底说几月到几月', () => {
  for (const [q, want] of [['三月二八号', '2027-03-28'], ['三月二八', '2027-03-28'], ['二八号', '2026-12-28'], ['三月二三号', '2027-03-02 2027-03-03'], ['一月二是八号', '2027-01-28'], ['闰五月十五', '2028-07-07'], ['圣诞后一周', '2026-12-28~2027-01-01'], ['11月到12月', '2027-11-01~2027-12-31'], ['十一到十五号', '2027-01-11~2027-01-15']] as const) { const s = askSpan(`${q}搬家`, T)!; expect(s.days?.join(' ') ?? (s.from === s.to ? s.from : `${s.from}~${s.to}`), q).toBe(want); }
});
it('没有的那天，页面说得出这个月有几天', () => { expect([noSuchDay('4月31号', T), noSuchDay('2月29号', T), noSuchDay('4月30号', T), noSuchDay('不下雨', T)]).toEqual(['2027 年 4 月只有 30 天', '2027 年 2 月只有 28 天', '', '']); });
it('这几句认得是哪件事', () => { for (const [q, id] of [['二月别搬了三月吧', 'banjia'], ['保洁阿姨头一天来哪天好', 'shangren'], ['金婚补个仪式哪天好', 'jiaqu'], ['三月二八号开业', 'kaiye']]) expect(searchEvents(q!, new Date(`${T}T12:00:00`)).hits[0]?.id, q).toBe(id); });
it('测试环境照 Safari：没有的那天解不出来；搜这种话不出错', () => { expect(Number.isNaN(Date.parse('2027-04-31T00:00:00Z'))).toBe(true); expect(() => searchEvents('4月31号搬家', new Date(`${T}T12:00:00`))).not.toThrow(); expect(isDay('2027-02-30')).toBe(false); });
