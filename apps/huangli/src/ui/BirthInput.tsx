/** 填生日（公历、农历）和出生地两块，「我家」、合婚、日课单共用。单独一份：表单先出来，不用等整张「我家」卡。 */
import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { animalOf } from '../domain/animalOf';
import { overseas } from '../domain/almanacShared';
import { TZ_OPTIONS, toBeijing, yearGz, type Bd } from '../services/jia';
import { holidayDefault } from '../services/holidayRegion';
import { DateBox } from './DateBox';
import { Heard } from './Say';
import { hint } from './hint';
import { ZhDate } from './JiaParts';
import { tidy } from './tidy';

export const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];

export const DAY_CN = (d: number) => (d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${'一二三四五六七八九'[d - 21]}` : '三十');

export const pad = (n: number) => String(n).padStart(2, '0');

export const BirthIssues = createContext<((id: string, problem?: string) => void) | null>(null);
const EMPTY_LUNAR = { y: 0, m: 0, d: 0 };

/** onChange 第二个：是按农历选的。自己家里人按农历填的，就按农历提醒（bd；没说过的仍照 D-0042 r14-3），填的地方当场写出来。 */
export function BirthInput({ label, value, onChange, required, name, bd, note, extra, max, err, example = '1995-08-12' }: { /** 填得不对：这一格标红、下面写哪里不对（盲审七 y45f-2：原来只在保存旁边一行灰字）。 */ err?: string; /** 最晚哪天（过世的日子不能在往后）；不给到明年年底。 */ max?: string; /** 栏名下一句说明，不算进名字。 */ note?: string; /** 框下一句：属什么。 */ extra?: string; label: string; value?: string; onChange: (v: string, lunar?: boolean) => void; bd?: Bd; required?: boolean; name?: string; example?: string }) {
  const [lunar, setLunar] = useState(false);
  // 「即 1954年5月20日」连到日期框，读屏停在框上也听得到（第四轮 L-42）
  const zid = useId();
  // 农历换算库（lunar-javascript，约 285KB）点「农历」时才加载，不进首屏主包（第三轮 M-08）
  const [lib, setLib] = useState<{ Lunar: any; LunarYear: any; Solar: any } | null>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [libErr, setLibErr] = useState(false);
  const [l, setL] = useState(EMPTY_LUNAR);
  const [year, setYear] = useState('');
  const [problem, setProblem] = useState('');
  const report = useContext(BirthIssues);
  useLayoutEffect(() => {
    if (!report || !lunar || !problem) return;
    report(zid, label.split('（')[0]);
    return () => report(zid);
  }, [report, zid, label, lunar, problem]);
  const monthsOf = (y: number): { m: number; n: number }[] => y && lib
    ? lib.LunarYear.fromYear(y).getMonthsInYear().map((m: { getMonth: () => number; getDayCount: () => number }) => ({ m: m.getMonth(), n: m.getDayCount() }))
    : [];
  const months = useMemo(() => monthsOf(l.y), [l.y, lib]);
  const dayCount = months.find((x) => x.m === l.m)?.n ?? 0;
  const apply = (next: typeof l, raw = year) => {
    // 先用新年份核对闰月、大小月。受控选项不存在时浏览器会显示第一项，不能沿用旧公历值。
    const month = (next.y === l.y ? months : monthsOf(next.y)).find((x) => x.m === next.m);
    const m = month?.m ?? 0;
    const d = month && next.d <= month.n ? next.d : 0;
    setYear(raw);
    setL({ y: next.y, m, d });
    let error = !next.y ? `年份填 1901 到 ${lastYear}` /* 320 特大一行放得下，不剩一个「份」（盲审七 y43m-7） */
      : !m ? (next.m ? '这一年没有这个闰月，请重新选择月、日' : '请选择农历月和日')
      : !d ? (next.d ? '这个月没有三十，请重新选择日期' : '请选择农历日') : '';
    let iso = '';
    if (!error && lib) {
      try {
        const solar = lib.Lunar.fromYmd(next.y, m, d).getSolar();
        iso = `${solar.getYear()}-${pad(solar.getMonth())}-${pad(solar.getDay())}`;
      } catch {
        error = '日期无法换算，请核对农历年、月、日';
      }
    }
    setProblem(error);
    if (iso !== (value ?? '')) onChange(iso, true);
  };
  const toLunar = async () => {
    if (lunar) return;
    const L = lib ?? (await import('lunar-javascript').catch(() => null));
    setLibErr(!L);
    if (!L) return;
    setLib(L);
    setLunar(true);
  };
  // 上回按农历填的，再打开还是农历（盲审五 w13m-D4）
  useEffect(() => { if (bd === '农历' && value) void toLunar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 切回农历、放弃修改或换一套时，始终以当前公历值为准。编辑到一半没有公历值时保留输入。
  useLayoutEffect(() => {
    if (!lunar || !lib) return;
    if (!value) {
      if (!problem) {
        setYear('');
        setL(EMPTY_LUNAR);
      }
      return;
    }
    try {
      const x = lib.Solar.fromYmd(...(value.split('-').map(Number) as [number, number, number])).getLunar();
      setYear(String(x.getYear()));
      setL({ y: x.getYear(), m: x.getMonth(), d: x.getDay() });
      setProblem('');
    } catch {
      setProblem('日期无法换算，请核对公历日期');
    }
  }, [lunar, lib, value, problem]);
  const lastYear = max ? Number(max.slice(0, 4)) : new Date().getFullYear() + 1; // 孩子可先填预产期，可能在明年
  return (
    <div className="alm-jia-birth">
      <span className="alm-jia-label">{hint(`${label}${required ? '（必填）' : ''}`)}{note && <small id={`${zid}n`} className="alm-jia-hint">{tidy(note)}</small>}</span>
      <div className="alm-jia-cal" role="group" aria-label={`${label}按公历还是农历`}>
        <button type="button" aria-pressed={!lunar} onClick={() => { setLunar(false); setProblem(''); setYear(''); setL(EMPTY_LUNAR); }}>公历</button>
        <button type="button" aria-pressed={lunar} onClick={toLunar}>农历</button>
      </div>
      {libErr && <small className="alm-jia-small" role="alert">{tidy("农历换算没加载出来，请检查网络后再点一次「农历」")}</small>}
      {lunar && lib ? (
        <div className="alm-jia-lunar">
          {/* 第四轮 B-35：从 2027 往下划 70 下才到 1957，改成直接填年份 */}
          <input aria-label={`农历年（填四位数字，如 ${max ? lastYear : 1957}）`} inputMode="numeric" placeholder={`年，如 ${max ? lastYear : 1957}`} /* 过世的年份多半就是今年 */ maxLength={4} value={year} aria-describedby={zid} aria-invalid={(!!problem && !l.y) || !!err} onChange={(e) => {
            const raw = e.target.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
            const y = /^\d{4}$/.test(raw) ? Number(raw) : 0;
            apply({ ...l, y: y >= 1901 && y <= lastYear ? y : 0 }, raw);
          }} />
          <Heard text={year} />
          <select aria-label="农历月" aria-describedby={zid} disabled={!l.y} value={l.m} onChange={(e) => apply({ ...l, m: Number(e.target.value) })}>
            <option value={0} disabled>几月</option>
            {months.map((x: { m: number }) => <option key={x.m} value={x.m}>{x.m < 0 ? '闰' : ''}{MONTH_CN[Math.abs(x.m)]}月</option>)}
          </select>
          <select aria-label="农历日" aria-describedby={zid} disabled={!dayCount} value={l.d} onChange={(e) => apply({ ...l, d: Number(e.target.value) })}>
            <option value={0} disabled>初几</option>
            {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{DAY_CN(d)}</option>)}
          </select>
          {/* 和公历时「即……」那一行同高，切换公历／农历时下面的框不跳 */}
          <small className="alm-jia-small alm-zhdate" id={zid} role="status" style={problem && !l.y ? { color: 'var(--xiong)' } : undefined}>{problem || tidy(value && !!l.y ? `换成公历是${Number(value.slice(0, 4))}年${Number(value.slice(5, 7))}月${Number(value.slice(8))}日${bd === '农历' ? '，每年按农历提醒' : ''}` : '\u00a0')}</small>
        </div>
      ) : (
        <>
          {/* 第五轮 B-44：系统不给日期滚轮、变成文字框时，看得到要怎么填 */}
          <DateBox type="date" aria-label={label} aria-describedby={[note && `${zid}n`, extra && value && `${zid}x`].filter(Boolean).join(' ') || undefined} name={name} aria-invalid={!!err || undefined} value={value ?? ''} min="1901-01-01" max={max ?? `${lastYear}-12-31`} placeholder={`如 ${example.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1年$2月$3日')}`} required={required} onChange={(e) => onChange(e.target.value)} />
        </>
      )}
      {err && <p className="dj-lead is-error dj-field-err" role="alert">{tidy(err)}</p>}
      {extra !== undefined && <ZhDate id={`${zid}x`} value={value} extra={extra} />}
    </div>
  );
}

/**
 * 出生地：选了外地，旁边写换成北京时间是几月几日几点（O-04②）。「我家」、合婚、出日课共用。
 * 第四轮 O-14、O-07：设备不在东八区、还没选过的，不默认「北京时间」，显示「请选出生地」；出生时刻照当地填，App 自己换算。
 */
// 复审 g4-36：同一页两处出生地都选了要换算的地方、又都没填出生时刻（合婚男女方、我家夫妻），只在后一处（again）说一次、点名两位，不再上下各出一句像报错
const lackTime = new Map<string, { who: string; again: boolean }>();
const lackSubs = new Set<() => void>();
let lackVer = 0;
const lackPing = () => { lackVer++; lackSubs.forEach((f) => f()); };
function useLackTimeSay(lacking: boolean, who: string, again: boolean): string {
  const id = useId();
  useEffect(() => {
    if (!lacking) return;
    lackTime.set(id, { who, again });
    lackPing();
    return () => { lackTime.delete(id); lackPing(); };
  }, [id, lacking, who, again]);
  useSyncExternalStore((f) => (lackSubs.add(f), () => { lackSubs.delete(f); }), () => lackVer, () => 0);
  if (!lacking) return '';
  const all = [...lackTime.entries()].filter(([k]) => k !== id).map(([, v]) => v);
  if (!again && all.some((x) => x.again)) return '';
  const names = again ? [...new Set([...all.filter((x) => !x.again).map((x) => x.who), who])] : [who];
  return `${names.length > 1 ? `${names.join('、')}都` : ''}填上出生时刻，才会换算成北京时间。`;
}

/** 没选过、也没填过时刻的：人在台湾、港澳就默认当地（盲审三 t17m-7）；填时刻时一起存下，照当地算。填过时刻又没选的是以前存的，照旧算大陆。 */
export const birthTz = (tz?: string, time?: string): string | undefined => tz ?? (time || overseas() ? undefined : { tw: 'Asia/Taipei', hk: 'Asia/Hong_Kong' }[holidayDefault() as string]);
export function BirthPlace({ who, time, tz, date, onTz, again }: { who: string; time?: string; tz?: string; date?: string; onTz: (v: string) => void; again?: boolean }) {
  const place = `${who}${/方$/.test(who) ? '' : '的'}出生地`; // 走查 2026-12-20：合婚表单「男方出生日期」「男方出生地」同一句式
  const [bd, bt] = toBeijing(date, time, tz);
  const ask = tz === undefined && overseas();
  const near = /Taipei|Hong_Kong/.test(tz ?? ''), same = near && bd === date && bt === time; // 港台和北京同一钟点的，不说「换成北京时间」
  const lackSay = useLackTimeSay(!!tz && !time && !near, who, !!again);
  return (
    <label>
      <span>{hint(again ? place : `${place}（不在大陆出生的请选，出生时刻照当地钟点填，会自己换算）`)}</span>
      <select aria-label={place} value={ask ? '?' : birthTz(tz, time) ?? ''} onChange={(e) => onTz(e.target.value)}>
        {ask && <option value="?" disabled>请选出生地</option>}
        {TZ_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {/* 第五轮 B-41：换算后直接说属什么。选了海外的，这一行固定占位，填时刻时下面的框不跳；在国内的不留空行 */}
      {((tz && !same) || lackSay) && <small className="alm-jia-small alm-zhdate">{tidy(tz && bd && bt ? <>换成北京时间是{Number(bd.slice(5, 7))}月{Number(bd.slice(8))}日 {bt}{yearGz(bd, bt) ? `，属${animalOf(yearGz(bd, bt)!)}` : ''}</> : lackSay || '\u00a0' /* 复审 g4-36 */)}</small>}
    </label>
  );
}
