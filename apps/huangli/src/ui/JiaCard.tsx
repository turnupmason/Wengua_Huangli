/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：一家之主生日、妻子生日、房子大门朝向（内部存坐山）。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。界面只说大门朝哪边，不让用户懂「坐山」。
 * 创始人 2026-12-07：会员按事选日必须先填生日与大门朝向（更准）；直接说人——夫妻填丈夫、妻子，单身填自己。
 * 第三轮试用（B 区）：不预选已婚，不选就按「你」一个人算；朝向只在页面要求时必填（need === true），need === 'birth' 只要生日；
 * 性别改按钮；孩子称呼可空（存「宝宝」）；摘要写出各处与孩子，并写现在按哪一处挑。
 * 第三轮裁决（D-0020）：可存多套（D-0022 第 24 点起最多 5 套）、可改称呼、身份加「准备结婚」（B-11、B-19）；以谁为主（B-12）；只看人的事不问大门朝向（B-09）；
 * 摘要写「大门朝西（坐卯山）」（B-14）；出生时刻可选出生地时区，先换成北京时间（O-04②）。
 */
import { tidy } from './tidy';
import { stays } from '../services/stays';
import { backIntoView } from './motion';
import { Fragment, createContext, useContext, useLayoutEffect, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { hint } from './common';
import './r10-today.css';
import './review-jia.css'; // 复审 g2：「我家」卡的复审样式单放一个文件
import { COUPLE_EVENTS, KID_EVENTS, shiftDay } from '../services/pickArgs';
import type { EventId } from '../domain/almanacShared';
import { EmptyJiaHint } from './EmptyJiaHint';
import { hasNativeBridge } from '../services/platform';
import { ymd, chosenZone, cityName, SHAN_RING, menXiang, overseas, zhuPlain } from '../domain/almanacShared';
import { MAX_ELDERS, MAX_SETS, TZ_OPTIONS, dropSet, elderName, exportJia, restoreJia, gzOfYear, partnerLabel, isLichunDay, jiaNames, aliasOf, leadBirth, needsHouse, oneSide, pickSet, putJia, shopHour, toBeijing, badTime, useJia, useJiaStore, usePlace, wifeLead, yearGz, zhuFor, LICHUN_NOTE, moveForWho, type Jia, type JiaStore } from '../services/jia';
import { setWhereCn, whereCn } from '../services/api';
import { DateBox } from './DateBox';

/** 改版：表单标题拆成两层——问题本身墨色，括号里的说明另起一行小字（原来整句一样灰，读不出要填什么）。 */

/** 导出的文件存到本机（不上传；日课单导出委托、「我家」导出共用）。 */
export function saveFile(text: string, name: string) {
  // iPhone App 的网页内核不认 a.download（点了没反应），主屏幕图标打开的网页也不稳：改用系统分享，可「存储到文件」
  const file = new File([text], name, { type: 'application/json' });
  if ((hasNativeBridge() || (navigator as { standalone?: boolean }).standalone) && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 本机记的一项（JSON 字符串）；读不到给 null。 */
const localGet = (k: string): string | null => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return typeof v === 'string' && v ? v : null; } catch { return null; } };
/** 换手机：导出、导入「我家」（fix16 D-13，x20）。导出的是本机文件，不上传；导入加在已有的几套后面。 */
function JiaIO({ editing }: { editing: boolean }) {
  const editingRef = useRef(editing);
  useLayoutEffect(() => { editingRef.current = editing; }, [editing]);
  const [store] = useJiaStore();
  const [msg, setMsg] = useState('');
  const doImport = (text: string) => {
    if (editingRef.current) return setMsg('资料有改动，导入已暂停。请先保存，再重新选文件。');
    const r = restoreJia(text);
    if (!r) return setMsg('没有可导入的资料，请选择「我家」导出的文件并核对日期。');
    const notes = [`导入 ${r.added} 套`];
    if (r.same) notes.push(`${r.same} 套和这台设备上的一样，没有重复加`);
    if (r.invalidDates) notes.push(`${r.invalidDates} 个生日无效，已略过，请核对后补填`);
    if (r.over) notes.push(`${r.over} 套没加（最多 ${MAX_SETS} 套，先删去不用的再导入）`);
    if (r.memoryOnly) notes.push('家庭资料只在本页生效，未存入本机，请保留备份');
    for (const [key, value, label] of [['huangli.wang', r.wang, '过世的人的生日'], ['huangli.fen', r.fen, '坟的朝向']] as const) {
      if (!value) continue;
      try {
        const previous = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (previous) {
          notes.push(`${label}已填过，保留本机资料`);
        } else {
          localStorage.setItem(key, JSON.stringify(value));
          notes.push(`${label}也已带过来`);
        }
      } catch {
        notes.push(`${label}未存入本机，请保留备份后重试`);
      }
    }
    setMsg(notes.join('；') + '。');
  };
  return (
    <details className="alm-jia-fine">
      <summary>{tidy("换手机：导出、导入「我家」")}</summary>
      <p className="alm-jia-small">{tidy([`${stays('home', '「我家」')}。这里只带「我家」；定好的日子、问过的事也要带，到`, <a key="a" href="#/cunfen">存一份资料</a>, '。换手机前请导出备份，文件里有生日和称呼（丧事页填过的过世的人生日、坟的朝向也在内），请妥善保管。导入时保留原资料，跳过重复项，最多 ', MAX_SETS, " 套。"])}</p>
      {(store.sets.length > 0 || localGet('huangli.wang') || localGet('huangli.fen')) && <button type="button" className="alm-jia-add" onClick={() => { saveFile(exportJia(store, { wang: localGet('huangli.wang'), fen: localGet('huangli.fen') }), `huangli-wojia-${new Date().toISOString().slice(0, 10)}.json`); setMsg(`已发起下载，共 ${store.sets.length} 套。请确认文件已保存。`); }}>导出我家资料</button>}
      {editing && <p className="alm-jia-small" role="status">有改动尚未保存。备份只包含已保存的资料，请先保存再导入。</p>}
      <label className="alm-jia-add file-pick">{/* 审图 2026-12-21：原生文件框在电脑、iPad 上露出英文「Choose File」，改成中文按钮，框藏起来（键盘仍能点） */}
        导入我家资料（选备份文件）
        <input type="file" aria-label="导入我家资料" disabled={editing} accept=".json,application/json" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = '';
          if (!f) return;
          try { doImport(await f.text()); }
          catch { setMsg('读取失败，请检查文件后重新选择。'); } }} />
      </label>
      {msg && <p className="alm-jia-small" role="status">{tidy(msg)}</p>}
    </details>
  );
}

/** 大门朝向的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => SHAN_RING[Math.round((((deg + 180) % 360) + 360) % 360 / 15) % 24];
/** 按大门朝向从北起顺时针排的选项。 */
const OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const deg = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)}°`;
const animal = (gz: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gz[1])];
// 第四轮 B-05：「坐午山」看不懂；D-0020 定摘要写坐山，这里改成白话说明它是老说法
// 第六轮 B-22：店铺只写大门朝向，不带坐山老说法
const door = (s: string, shop?: boolean) => (shop ? `大门朝${menXiang(s).dir}` : `大门朝${menXiang(s).dir}（坐${s}山）`);

/** 摘要：人、各处大门（place＝现在按哪一处挑，'' 是家）、孩子（AI 用户 n2、m1、m3、n5：不写孩子和店铺，选了店铺还写家的朝向）。 */
/** noDoors：这件事不看房子朝向（第五轮 B-09、B-21：签约、室内装修的摘要冒出「按家挑」「新房大门朝南」），只写人。 */
/** hun：婚嫁、订婚页上已婚的一套（替别人看婚期，生肖不自动带入，fix16 B1-24）：不说「只按一方算」「以谁为主」，说按下面选的新人生肖算。 */
export function jiaSummary(j: Jia, place = '', noDoors = false, hun = false): string {
  const z = zhuFor({ ...j, shan: undefined });
  const doors: NonNullable<Jia['places']> = noDoors ? [] : [...(j.shan ? [{ name: '家', shan: j.shan }] : []), ...(j.places ?? [])];
  // 第五轮 B-07、B-20、B-50：另一处也写坐山、标店铺；住处叫「住家」；只有店铺一处时写店名，不像住家大门
  const nm = (p: NonNullable<Jia['places']>[number]) => `${p.name === '家' ? '住家' : p.name}${p.shop ? `（店铺${p.partner ? `，${partnerLabel(p.partner.name)}属${animal(gzOfYear(p.partner.year))}` : ''}）` : ''}`;
  const at = doors.find((p) => p.name === (place || '家'));
  const rest = doors.filter((p) => p !== at);
  const kids = (j.kids ?? []).map((k) => {
    const g = yearGz(k.birth);
    return `${k.name}${g ? `属${animal(g)}` : ''}`;
  });
  // 第四轮 B-40：两个人的都写以谁为主（「爸妈家」没写）；D-0021 第 23 点：只填了一个人的写「只按一方算」
  return [
    // 第五轮 B-55：旧资料没选以谁为主，摘要不说「以丈夫为主」，说先按谁算
    z && `${zhuPlain(z, j.single)}${j.single ? '' : hun ? '（婚嫁按下面选的新人生肖算）' : oneSide(j) ? '（只填了一个人的生日，只按一方算）' : !z.nv || j.engaged ? '' : j.lead ? `（以${jiaNames(j)[wifeLead(j) ? 1 : 0]}为主）` : '（还没选以谁为主）'}`,
    at ? (doors.length > 1 ? `按${at.name === '家' ? '家' : nm(at)}挑：${door(at.shan, at.shop)}` : at.name === '家' ? door(at.shan) : `${nm(at)}${door(at.shan, at.shop)}`) : noDoors ? (z || place ? `${place ? `按${place}挑，` : ''}这件事不看房子朝向` : '') : j.noHouse && '不看房子',
    rest.length && `${at ? '另有' : ''}${rest.map((p) => `${nm(p)}${door(p.shan, p.shop)}`).join('、')}`,
    kids.length && `孩子：${kids.join('、')}`,
    j.elders?.length && `长辈：${j.elders.map((e) => `${elderName(e, j.elders!)}属${animal(gzOfYear(e.year))}`).join('、')}`,
    j.pregnant && '家有孕妇',
  ]
    .filter(Boolean)
    .join('；');
}

export { jiaReady } from '../services/jia';

const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const DAY_CN = (d: number) => (d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${'一二三四五六七八九'[d - 21]}` : '三十');
const pad = (n: number) => String(n).padStart(2, '0');

/** 生日：公历或农历（AI 用户 u1：只记得农历生日）。农历换成公历存，服务器只收推出的生年干支。农历三项先显示「请选择」（AI 用户 n4：默认值像已填好）。 */
/** 设计复审 2026-12-20：框里已盖成中文日期（DateBox），不再「即 ……」写一遍；只留后面接的「属马」这类。传了 extra 的照旧占一行，免得填上后下面的框跳。 */
export const ZhDate = (p: { value?: string; id?: string; extra?: string }) =>
  !('extra' in p) ? null : /^\d{4}-\d{2}-\d{2}$/.test(p.value ?? '') && p.extra ? <small id={p.id} className="alm-jia-small alm-zhdate">{tidy(p.extra.replace(/^，/, ''))}</small> : <small id={p.id} className="alm-jia-small alm-zhdate" aria-hidden="true">{'\u00a0'}</small>;

/** name：输入框固定的名字（第四轮 B-36：标签随身份、称呼变，自动化和读屏认不准；name 不变）。 */
/** example：日期框示例（第六轮 B-10：孩子用孩子的年份，不用大人的 1968）。 */
/**
 * 第七轮 R9（m3）：「家有孕妇」旁边直接填预产期：填了记成上面「孩子」里一个还没出生的孩子（同 D-0022 第 25 点，满月、胎神都按它算）；
 * 已填过的只说填在哪儿，不重复。
 */
/** 预产期最晚填到一年后。 */
/** 有资料时第一次画出来就展开；之后开合由用户（原来 open 绑在资料上：删掉最后一个孩子，整段在手指下收起）。 */
const openOnce = (on: boolean) => (el: HTMLDetailsElement | null) => { if (el && on && !el.dataset.seen) el.open = true; if (el) el.dataset.seen = '1'; };
// 按本机日历校验生日，和 jiaDue 一致。闰日的下一年没有 2 月 29 日。
const dueMax = (today: string) => `${Number(today.slice(0, 4)) + 1}${today.endsWith('-02-29') ? '-02-28' : today.slice(4)}`;
function DueInput({ kids, today, onAdd }: { kids: { name: string; birth: string }[]; today: string; onAdd: (v: string) => void }) {
  const [bad, setBad] = useState(false);
  const due = kids.find((k) => k.birth > today);
  if (due) return <p className="alm-jia-small">{tidy(["预产期：", Number(due.birth.slice(0, 4)), "年", Number(due.birth.slice(5, 7)), "月", Number(due.birth.slice(8)), "日（在上面「孩子」里改；生了以后改成真实生日）"])}</p>;
  if (kids.length >= 6) return null;
  return (
    <label className="alm-jia-small">
      <span>{tidy('预产期（选填，填了记在上面「孩子」里）')}</span>
      {/* 2026-12-14：最晚一年后；失焦才记（日期框逐位输入时，日填到第一位就已是合法日期，曾提前存下） */}
      <DateBox type="date" aria-label="预产期" min={shiftDay(today, 1)} max={dueMax(today)} onChange={(e) => { const v = e.target.value; setBad(!!v && (v <= today || v > dueMax(today))); }} onBlur={(e) => { const v = e.target.value; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v > today && v <= dueMax(today)) onAdd(v); }} />
      {bad && <small>{tidy([' ', tidy('预产期要在明天到一年后之间；已出生的，在上面「孩子」里填生日。')])}</small>}
    </label>
  );
}
const BirthIssues = createContext<((id: string, problem?: string) => void) | null>(null);
const EMPTY_LUNAR = { y: 0, m: 0, d: 0 };

export function BirthInput({ label, value, onChange, required, name, example = '1968-03-15' }: { label: string; value?: string; onChange: (v: string) => void; required?: boolean; name?: string; example?: string }) {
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
    let error = !next.y ? `请填写 1901 到 ${lastYear} 年之间的四位年份`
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
    if (iso !== (value ?? '')) onChange(iso);
  };
  const toLunar = async () => {
    if (lunar) return;
    const L = lib ?? (await import('lunar-javascript').catch(() => null));
    setLibErr(!L);
    if (!L) return;
    setLib(L);
    setLunar(true);
  };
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
      setProblem('日期无法换算，请核对公历生日');
    }
  }, [lunar, lib, value, problem]);
  const lastYear = new Date().getFullYear() + 1; // 孩子可先填预产期，可能在明年
  return (
    <div className="alm-jia-birth">
      <span className="alm-jia-label">{hint(`${label}${required ? '（必填）' : ''}`)}</span>
      <div className="alm-jia-cal" role="group" aria-label={`${label}按公历还是农历`}>
        <button type="button" aria-pressed={!lunar} onClick={() => { setLunar(false); setProblem(''); setYear(''); setL(EMPTY_LUNAR); }}>公历</button>
        <button type="button" aria-pressed={lunar} onClick={toLunar}>农历</button>
      </div>
      {libErr && <small className="alm-jia-small" role="alert">{tidy("农历换算没加载出来，请检查网络后再点一次「农历」")}</small>}
      {lunar && lib ? (
        <div className="alm-jia-lunar">
          {/* 第四轮 B-35：从 2027 往下划 70 下才到 1957，改成直接填年份 */}
          <input aria-label="农历年（填四位数字，如 1957）" inputMode="numeric" placeholder="如：1957" maxLength={4} value={year} aria-describedby={zid} aria-invalid={!!problem && !l.y} onChange={(e) => {
            const raw = e.target.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
            const y = /^\d{4}$/.test(raw) ? Number(raw) : 0;
            apply({ ...l, y: y >= 1901 && y <= lastYear ? y : 0 }, raw);
          }} />
          <select aria-label="农历月" aria-describedby={zid} disabled={!l.y} value={l.m} onChange={(e) => apply({ ...l, m: Number(e.target.value) })}>
            <option value={0} disabled>请选择</option>
            {months.map((x: { m: number }) => <option key={x.m} value={x.m}>{x.m < 0 ? '闰' : ''}{MONTH_CN[Math.abs(x.m)]}月</option>)}
          </select>
          <select aria-label="农历日" aria-describedby={zid} disabled={!dayCount} value={l.d} onChange={(e) => apply({ ...l, d: Number(e.target.value) })}>
            <option value={0} disabled>请选择</option>
            {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{DAY_CN(d)}</option>)}
          </select>
          {/* 和公历时「即……」那一行同高，切换公历／农历时下面的框不跳 */}
          <small className="alm-jia-small alm-zhdate" id={zid} role="status">{problem || tidy(value && !!l.y ? `换成公历是 ${Number(value.slice(0, 4))}年${Number(value.slice(5, 7))}月${Number(value.slice(8))}日` : '\u00a0')}</small>
        </div>
      ) : (
        <>
          {/* 第五轮 B-44：系统不给日期滚轮、变成文字框时，看得到要怎么填 */}
          <DateBox type="date" aria-label={label} aria-describedby={zid} name={name} value={value ?? ''} min="1901-01-01" max={`${lastYear}-12-31`} placeholder={`如 ${example}`} required={required} onChange={(e) => onChange(e.target.value)} />
          <ZhDate value={value} id={zid} />
        </>
      )}
    </div>
  );
}

/** 八个大方向（大门朝向 → 坐山），先给这八个，24 个细分放在「更细」（AI 用户 u1）。 */
export const EIGHT: [string, string][] = [['北', '午'], ['东北', '坤'], ['东', '酉'], ['东南', '乾'], ['南', '子'], ['西南', '艮'], ['西', '卯'], ['西北', '巽']];

export function Direction({ value, onChange, allowNone, none, onNone }: { value?: string; onChange: (s: string) => void; allowNone?: boolean; none?: boolean; onNone?: (v: boolean) => void }) {
  const [input, setInput] = useState('');
  // 全角数字、全角点也认（AI 用户 u5）
  const degIn = input.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const ok = /^\d{1,3}(\.\d+)?$/.test(degIn) && Number(degIn) <= 360; // 第八轮 D15（z14）：360° 就是 0°（正北），照收
  return (
    <>
      <div className="alm-jia-eight" role="group" aria-label="大门朝向">
        {EIGHT.map(([d, s]) => <button key={d} type="button" aria-pressed={!none && value === s} onClick={() => { onNone?.(false); onChange(s); }}>{d}</button>)}
        {/* 第四轮 B-16、B-45：租房、住宿舍不知道朝向的也能选，不挡结果 */}
        {allowNone && <button type="button" aria-pressed={!!none} className="none" onClick={() => { onNone?.(true); onChange(''); }}>{tidy('不知道朝向、住宿舍或不看房子') /* 复审 g2-60：不用斜杠拼三个选项；租房、住宿舍照样点得到（第四轮 B-45） */}</button>}
      </div>
      <details className="alm-jia-fine">
        <summary>{tidy("更细：24 个方向，或用指南针度数")}</summary>
        <div className="alm-jia-compass">
          <p>{tidy("站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门；商场、市场里的铺位，以铺门、卷闸门朝外的方向为准，拿不准可以问管理处或看图纸）：")}</p>
          <input inputMode="decimal" enterKeyHint="done" placeholder="如：175" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && ok) { e.preventDefault(); onNone?.(false); onChange(shanFromFacing(Number(degIn))); } }} onBlur={() => { if (ok && value !== shanFromFacing(Number(degIn))) { onNone?.(false); onChange(shanFromFacing(Number(degIn))); } }} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} aria-label="按填的度数定大门朝向" onClick={() => { onNone?.(false); onChange(shanFromFacing(Number(degIn))); }}>确定</button>
          {input.trim() !== '' && !ok && <p className="alm-jia-small alm-jia-err">{tidy("请填 0 到 360 之间的度数，例如 175。")}</p>}
          <p className="alm-jia-small">{tidy("手机拿平，离开铁器、电器一米以上，读数稳定了再记。")}</p>
        </div>
        <label>
          <span>24 个方向</span>
          <select aria-label="大门朝向（24 个方向）" value={value ?? ''} onChange={(e) => { onNone?.(false); onChange(e.target.value); }}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}，坐{s}山）</option>;
            })}
          </select>
        </label>
      </details>
      {value && !none && <p className="alm-jia-small">{tidy(["已选：大门朝", menXiang(value).dir])}</p>}
    </>
  );
}

type Who = '已婚' | '准备结婚' | '一个人' | undefined;
// 第五轮 B-48：选了「已婚」只填孩子也存成已婚（存下来的不是一个人、又填了东西，就是选过已婚）
const whoOf = (j: Jia): Who => (j.single ? '一个人' : j.engaged ? '准备结婚' : Object.entries(j).some(([k, v]) => k !== 'name' && v !== undefined) ? '已婚' : undefined);
/** 输入框到字数上限时说一声（第五轮 B-08：悄悄截掉，括号丢了）。 */
/** D-0037 Q12②（x9-T2）：两个人那套勾「拿手机的是我」，之后 App 对这位说「你」。 */
const SelfPick = ({ draft, setDraft, engaged }: { draft: Jia; setDraft: (f: (d: Jia) => Jia) => void; engaged: boolean }) => (
  <span className="alm-jia-small alm-jia-self" role="group" aria-label="拿手机的是我"><span>拿手机的是我</span>{(['男', '女'] as const).map((x, i) => (
    <label key={x}><input type="checkbox" checked={draft.self === x} onChange={(e) => setDraft((d) => ({ ...d, self: e.target.checked ? x : undefined }))} />{(i ? draft.nvName : draft.nanName)?.trim() || (engaged ? ['新郎', '新娘'] : ['丈夫', '妻子'])[i]}</label>
  ))}</span>
);
const MaxNote = ({ v, n }: { v?: string; n: number }) => ((v ?? '').length >= n ? <small className="alm-jia-small" role="note">{tidy(["最多 ", n, " 个字"])}</small> : null);
/** 新加的一套（还没保存）用的空资料。 */
/** 新加一套给谁看（第五轮 B-16）：预填的身份、称呼与套名。 */
const FOR_WHO: [string, { who?: Who; draft: Partial<Jia> } | null][] = [
  ['自己（另一处）', null],
  ['爸妈', { who: '已婚', draft: { nanName: '爸爸', nvName: '妈妈', name: '爸妈家' } }],
  // fix16 D-02：子女、客户、朋友只起套名，不把快捷身份填成称呼（原来选了「准备结婚」叫「新郎（朋友）」、已婚叫「丈夫（客户）」）；
  // 一个人没填称呼时按套名叫（「今天不冲客户」），两个人按新郎新娘、丈夫妻子叫
  ['子女', { draft: { name: '子女' } }],
  ['客户', { draft: { name: '客户' } }],
  // 第六轮 B-13：帮朋友挑（开业等），另开一套填朋友的生日
  ['朋友', { draft: { name: '朋友' } }],
  // 第八轮 D15（x1）：加「亲戚」「兄弟姐妹」
  ['亲戚', { draft: { name: '亲戚' } }],
  ['兄弟姐妹', { draft: { name: '兄弟姐妹' } }],
];
const NEW_SET: Jia = {};
/** 切换条上的名字（第八轮 D15 z10）：App 起的「我」有称呼时写称呼。 */
const setLabel = (x: Jia) => (x.name === '我' && x.single && x.nanName?.trim() ? x.nanName.trim() : x.name);
/** 没保存的「我家」改动（第九轮 D7，w8-B1）：只记在这次会话里（关掉页面就没了），整页重载后接着填。 */
export const DRAFT_KEY = 'huangli.jia.draft';
export function readDraft(cur: number): { cur: number; adding: boolean; who: Who; draft: Jia } | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null');
    return r && r.cur === cur && r.draft && typeof r.draft === 'object' ? r : null;
  } catch {
    return null;
  }
}

/** 时刻填了看不懂的字（第七轮 K19，k18：不认 time 控件的浏览器能填「9点」）：提示一句，存的时候按没填算。 */
const TimeBad = ({ t }: { t?: string }) => (badTime(t) ? <small className="alm-jia-small is-error" role="alert">{tidy(["时刻「", t, "」看不懂，存的时候按没填算；请按 24 小时制填，如 09:30。"])}</small> : null);

/** 出生时刻与出生地时区（O-04②：在外地出生的，先换成北京时间再算生年）。 */
function TimeTz({ who, time, tz, date, onTime, onTz, again }: { who: string; time?: string; tz?: string; date?: string; onTime: (v: string) => void; onTz: (v: string) => void; again?: boolean }) {
  // 2026-12-21 新用户试用：多数人用不上，两个人各摆两格把表撑到四屏；收起来，立春那天出生、填过的直接打开
  return (
    <details className="alm-jia-fine" open={isLichunDay(date) || !!time || !!tz || undefined}>
      <summary>{tidy(`${who}的出生时刻、出生地（选填；在海外出生或立春那天出生的才用得上）`)}</summary>
      <label>
        <span>{hint(`${who}的出生时刻（选填）`)}</span>
        <DateBox type="time" aria-label={`${who}的出生时刻`} value={time ?? ''} onChange={(e) => onTime(e.target.value)} />
        <TimeBad t={time} />
        {/* 第四轮 B-56：正好是立春那天，主动说 */}
        {isLichunDay(date) ? <small className="alm-jia-small" role="note">{tidy(LICHUN_NOTE(who))}</small> : again ? null /* 第二个人不再重复同一句说明 */ : <small className="alm-jia-small">{tidy("只有生日正好是立春那天才用得上，其他日子出生的不用填。")}</small>}
      </label>
      {/* 第四轮 O-13：出生地总是给出来，海外出生的不一定想到先填时刻 */}
      <BirthPlace who={who} date={date} time={time} tz={tz} onTz={onTz} again={again} />
    </details>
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

export function BirthPlace({ who, time, tz, date, onTz, again }: { who: string; time?: string; tz?: string; date?: string; onTz: (v: string) => void; again?: boolean }) {
  const place = `${who}${/方$/.test(who) ? '' : '的'}出生地`; // 走查 2026-12-20：合婚表单「男方出生日期」「男方出生地」同一句式
  const [bd, bt] = toBeijing(date, time, tz);
  const ask = tz === undefined && overseas();
  const lackSay = useLackTimeSay(!!tz && !time, who, !!again);
  return (
    <label>
      <span>{hint(again ? place : `${place}（在海外出生的请选；出生时刻照当地钟点填，这里会自己换算）`)}</span>
      <select aria-label={place} value={ask ? '?' : tz ?? ''} onChange={(e) => onTz(e.target.value)}>
        {ask && <option value="?" disabled>请选出生地</option>}
        {TZ_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {/* 第五轮 B-41：换算后直接说属什么。这一行固定占位，选出生地、填时刻时下面的框不跳 */}
      <small className="alm-jia-small alm-zhdate">{tidy(tz && bd && bt ? <>换成北京时间是 {Number(bd.slice(5, 7))}月{Number(bd.slice(8))}日 {bt}{yearGz(bd, bt) ? `，属${animal(yearGz(bd, bt)!)}` : ''}</> : lackSay || '\u00a0' /* 复审 g4-36 */)}</small>
    </label>
  );
}

/** 几套「我家」之间切换（B-11）；今日页也放一个（第四轮 B-38：要去选日子才能切）。只有一套时不显示。 */
/** onAdd：「我家」卡里也放「＋ 再加一套」（第五轮 B-15：保存后面板收起就找不到）。 */
/** hold：这一套有没保存的改动，切换前先说（2026-12-14：原来一切换改动就悄悄没了）。 */
export function SetSwitch({ onAdd, hold }: { onAdd?: () => void; hold?: boolean }) {
  const [store, update] = useJiaStore();
  const [held, setHeld] = useState(false);
  const go = (i: number) => (hold ? setHeld(true) : (setHeld(false), update((s) => pickSet(s, i))));
  const add = onAdd && store.sets.length >= 1 && store.sets.length < MAX_SETS;
  const [full, setFull] = useState(false);
  const whereNote = useWhereSwitchNote(store);
  if (store.sets.length < 2 && !add) return null;
  // 第七轮 x8（fix14 K16）：三套以上收成一个下拉，手机首屏不再被一排套名占满；两套仍是两个按钮
  const pick = store.sets.length >= 3;
  // 第六轮 B-04：满 5 套时按钮不再悄悄消失；第七轮 x8：「最多 5 套」点了「再加一套」才说
  return (
    <div className={`alm-jia-who alm-jia-sets${store.sets.length < 2 ? ' is-one' : ''}`} role="group" aria-label="按哪一套资料看">
      {/* 第六轮 L-12：只有一套时不写这行标签，手机上日历往上提 */}
      {store.sets.length >= 2 && !pick && <span className="alm-jia-label">按哪一套资料看</span>}
      {pick ? (
        <label className="alm-jia-label">按哪一套资料看 <select value={store.cur} onChange={(e) => go(Number(e.target.value))}>{store.sets.map((x, i) => <option key={i} value={i}>{setLabel(x)}</option>)}</select></label>
      ) : store.sets.map((x, i) => (
        <button key={i} type="button" aria-pressed={i === store.cur} onClick={() => go(i)}>{setLabel(x)}</button>
      ))}
      {(add || (onAdd && store.sets.length >= MAX_SETS)) && <button type="button" className="alm-jia-add" onClick={add ? onAdd : () => setFull(true)}>＋ 再加一套</button>}
      {full && store.sets.length >= MAX_SETS && <small className="alm-jia-small">{tidy(["最多 ", MAX_SETS, " 套；要加新的，先删去一套。"])}</small>}
      {held && hold && <small className="alm-jia-small" role="alert">{tidy('这一套有改动还没保存：先在下面点「保存」或「放弃修改」，再切换。')}</small>}
      {whereNote && (
        <small className="alm-jia-small" role="status">
          {whereNote}
          {whereNote === newSetSay((store.sets[store.cur] && setLabel(store.sets[store.cur])) ?? '') && <button type="button" className="zl-where" onClick={() => { setWhereCn(true); location.reload(); }}>改按北京时间<span className="go" aria-hidden="true"> ›</span></button>}
        </small>
      )}
    </div>
  );
}
/**
 * 切到另一套「我家」时（这里、选日子「切到某套」都算）说一句时辰按哪里的钟点（D-0024 第 25 点，每套各记在国内还是海外）。
 * 只在海外说：手机在东八区，两种钟点一样。
 */
export function useWhereSwitchNote(store: JiaStore): string {
  const [note, setNote] = useState('');
  const prev = useRef([store.cur, store.sets.length]);
  // 第九轮 D7（x17-B4）：和切换条同一个叫法（一个人「我」那套写称呼「美玲」），不说「『我』这一套」
  const name = store.sets[store.cur] && setLabel(store.sets[store.cur]);
  const n = store.sets.length;
  useEffect(() => {
    const [cur0, n0] = prev.current;
    if (cur0 === store.cur && n0 === n) return;
    prev.current = [store.cur, n];
    // D-0025 第 21 点：新加的一套（加完就是当前这一套）说按当地钟点、可改按北京时间
    const fresh = n > n0 && store.cur === n - 1;
    if (!fresh && cur0 === store.cur) return;
    const zone = chosenZone();
    if (name && zone && !whereCn()) setNote(`已按「${name}」的${cityName(zone)}时间排时辰。`);
    else setNote(overseas() && name ? (fresh && !whereCn() ? newSetSay(name) : whereSwitchSay(name, whereCn())) : '');
  }, [store.cur, name, n]);
  return note;
}
export const whereSwitchSay = (name: string, cn: boolean) => `已按「${name}」的${cn ? '北京时间' : '当地钟点'}排时辰。`;
export const newSetSay = (name: string) => `「${name}」按当地时间排时辰。替国内家人办事，可改用北京时间。`;

/**
 * need：页面要求先填（true＝生日和大门朝向，'birth'＝只要生日）。
 * onSaved：点「保存」后通知页面（页面据此算好后浮出「已算好」）。改动先放在草稿里，点「保存」才生效（创始人 2026-12-07：动一下就更新，人不知道点没点）。
 */
/** need 'kid'：这件事只看孩子，填孩子的生日就行（第四轮 B-08）。event：摘要按这件事选的那一处写；fold：这件事不看房子，房子那一段收起来（B-14）。 */
/** lite：今日页「填生日，看冲不冲你」打开的（第六轮 B-03）：还没有资料时先只露生日（一个人还有性别），其余收起。 */
export function JiaCard({ born, need, onSaved, event, fold, lite, deferForm, initialOpen, restoreFocus }: { born?: boolean; initialOpen?: boolean; restoreFocus?: boolean; deferForm?: boolean; need?: boolean | 'birth' | 'kid'; onSaved?: () => void; event?: string; fold?: boolean; lite?: boolean }) {
  const [jia, save] = useJia();
  const [store, update, memoryOnly] = useJiaStore();
  const [askDel, setAskDel] = useState(false);
  const [place] = usePlace(jia, event);
  // 第九轮 D7（w8-B1）：填到一半点「改按北京时间」（整页重载）表单不丢——没保存的改动记在这次会话里，重载后接着填
  const [boot] = useState(() => readDraft(store.cur));
  const skipJia = useRef(!!boot);
  const bootJia = useRef(JSON.stringify(jia));
  const [draft, setDraft] = useState<Jia>(boot?.draft ?? jia);
  const [birthIssues, setBirthIssues] = useState<Record<string, string>>({});
  const reportBirth = useMemo(() => (id: string, problem?: string) => setBirthIssues((old) => {
    const next = { ...old };
    if (problem) next[id] = problem;
    else delete next[id];
    return next;
  }), []);
  // 新加一套先只在表单里，保存了才加进去、才变成当前这一套（第五轮 B-54：空白新一套自动成当前，今日页按空白算；B-16：没填就显示「已保存」）
  const [adding, setAdding] = useState(!!boot?.adding);
  // 已婚还是一个人：不预选（AI 用户 y1、y2、y4：默认已婚、丈夫必填，劝退单身的人）；不选就按「你」一个人算
  const [who0, setWho] = useState<Who>(() => (boot ? boot.who : whoOf(jia)));
  // 第十轮 p11-9：挑结婚、订婚的日子、还没有资料时，一开就是两位新人的生日，不用先点「准备结婚」（身份那排仍可改）
  const pair = COUPLE_EVENTS.has(event as EventId) && !adding;
  const who = who0 ?? (pair && !store.sets.length ? '准备结婚' : undefined);
  const [saved, setSaved] = useState(false);
  const ref = useRef<HTMLDetailsElement>(null);
  // fix16 D-10：卡片展开时下面已有「＋ 再加一套」，上面切换行那个不再放
  const [open, setOpen] = useState(!!initialOpen);
  useLayoutEffect(() => {
    if (!initialOpen || !ref.current) return;
    ref.current.open = true;
    if (restoreFocus && document.activeElement === document.body) ref.current.querySelector('summary')?.focus({ preventScroll: true });
  }, []); // 只在首次接替折叠栏时展开，之后由用户控制
  // 选日首屏只需摘要。第一次展开后不卸载，保留未保存内容和输入框内部的校验状态。
  const [formMounted, setFormMounted] = useState(!deferForm || !!initialOpen || !!boot);
  const [more, setMore] = useState(false);
  useEffect(() => { if (boot && ref.current) ref.current.open = true; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 只管整页重载：在 App 里离开这张卡（换页、收起）照旧不留草稿，下次打开不冒出上回没存的
  useEffect(() => () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* 不记 */ } }, []);
  // 首次挂载已用当前资料初始化。晚到的 effect 不能清掉刚输入的第一笔草稿。
  const lastJia = useRef(jia);
  useEffect(() => {
    if (lastJia.current === jia) return;
    lastJia.current = jia;
    // 刚接回的草稿，不拿存着的资料盖掉（存着的资料没真变之前都不盖：载入时同一份资料会重发几次）
    if (skipJia.current) { if (JSON.stringify(jia) === bootJia.current) return; skipJia.current = false; }
    setMore(false);
    setDraft(jia);
    setWho(whoOf(jia));
    setAskDel(false);
    setAdding(false);
  }, [jia]);
  // 第五轮 B-16：新加一套先问给谁看，按回答预填称呼和套名（都能再改）
  const [forWho, setForWho] = useState('');
  const pickFor = (k: string) => {
    setForWho(k);
    const pre = FOR_WHO.find(([w]) => w === k)?.[1];
    if (!pre) return;
    if (pre.who) setWho(pre.who);
    setDraft((d) => ({ ...d, ...pre.draft }));
  };
  const startAdd = () => {
    setForWho('');
    setSaved(false); // fix16 D-27：上一套的「已保存」不留在新的一套上
    setAdding(true);
    setDraft(NEW_SET);
    setWho(undefined);
    setAskDel(false);
    if (ref.current) ref.current.open = true;
    requestAnimationFrame(() => backIntoView(ref.current)); // 「＋ 再加一套」在卡片最下面，新的一套从最上面问起
  };
  const stopAdd = () => {
    setAdding(false);
    setDraft(jia);
    setWho(whoOf(jia));
  };
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, [saved]);
  const set = (k: keyof Jia, v: string) => setDraft((d) => ({ ...d, [k]: v || undefined }));
  const wed = who === '已婚' || who === '准备结婚';
  // 第七轮 C2：一个人↔已婚／准备结婚时，本人那一行（选了「女」的）跟着挪到妻子／新娘
  const pickWho = (w: Who) => {
    const toWed = w === '已婚' || w === '准备结婚';
    if (toWed !== wed) setDraft((d) => moveForWho(d, toWed));
    setWho(w);
  };
  // 照身份整理过的草稿：一个人不留另一方、称呼与「以谁为主」
  const eff: Jia = wed
    ? { ...draft, single: undefined, sex: undefined, engaged: who === '准备结婚' || undefined, nanName: draft.nanName?.trim() || undefined, nvName: draft.nvName?.trim() || undefined }
    : { ...draft, single: true, engaged: undefined, lead: undefined, self: undefined, nanName: draft.nanName?.trim() || undefined, nvName: undefined, nvBirth: undefined, nvTime: undefined, nvTz: undefined };
  // fix16 D-02：新加的一套选了「子女」「客户」「朋友」、一个人没填称呼的，表单里按套名叫（「子女的生日」），和存下以后各页同一个叫法（withAlias）
  const forOther = adding && !!forWho && forWho !== FOR_WHO[0][0] && !wed && !eff.nanName && !!draft.name?.trim();
  const [me, she] = jiaNames(forOther ? { ...eff, alias: aliasOf(draft.name!.trim()) } : eff);
  const sexSay = '性别（选填，挑安床、安灶的日子才用）'; // 第十轮 p01-11：原来括号里连着解释按谁算，要读三遍
  // 开业、签约没选店铺：时辰不按朝向排，摘要不写「按家挑」（D-0021 第 20 点）
  // 第五轮 B-09、B-21：不看房子朝向的事（签约、室内装修、开业还没有店铺）摘要只写人
  const sum = jiaSummary(jia, place, !!event && event !== 'all' && !needsHouse(event) && !(shopHour(event) && place), (event === 'jiaqu' || event === 'dinghun') && !jia.engaged && !jia.single);
  const today = ymd(new Date());
  const places = draft.places ?? [];
  const kids = draft.kids ?? [];
  const kidFirst = need === 'kid' && KID_EVENTS.has(event as EventId) /* 第十轮 p40-1：百日宴、断乳、坐栏也一样，点「加孩子的生日」就只问宝宝的生日 */ && !adding && !more && !jia.kids?.length && kids.length <= 1;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open || !el || !kidFirst) return;
    const birth = el.querySelector('input');
    const bar = document.querySelector('.app-tabbar')?.getBoundingClientRect().top || innerHeight;
    const save = el.querySelector('.alm-jia-ok');
    if (birth && save && save.getBoundingClientRect().bottom > bar) birth.scrollIntoView?.({ block: 'center' });
  }, [open, kidFirst]);
  const names = places.map((p) => p.name.trim());
  const elders = draft.elders ?? [];
  // 第五轮 B-23：加了一行却什么都没填的（孩子、长辈、另一处），保存时自动丢掉，不挡保存
  const keptPlaces = places.filter((p) => p.name.trim() || p.shan);
  const keptKids = kids.filter((k) => k.name.trim() || k.birth);
  const keptElders = elders.filter((e) => e.name.trim() || e.year);
  // 第五轮 B-14：改了称呼，标签保留原来的身份（「丈夫（爸爸）的生日」），不像页面跳了
  const role = (r: string, n: string) => (n === r ? r : `${r}（${n}）`);
  const [meR0, sheR0] = wed ? [role(who === '准备结婚' ? '新郎' : '丈夫', me), role(who === '准备结婚' ? '新娘' : '妻子', she)] : [me, she];
  // 第六轮 B-01、B-02（D-0023）：生日格子标题一律按身份与称呼取名（新建、没保存时也是），不再叫「第 1 位」「第 2 位」
  const [meR, sheR] = [meR0, sheR0];
  const thisYear = Number(today.slice(0, 4));
  // D-0021 第 21、22 点：生日、朝向都可以不填（不填先给通用结论）；两人都填了生日才要选以谁为主
  const missing = [
    // 第五轮 B-25：准备结婚两人一起看，不用选以谁为主（不选先按新郎算）
    // fix15 T17（u3）：已定不改（D-0021 第 22 点：已婚两人都填由用户选、不默认丈夫；第五轮 B-25：准备结婚不用选），说清为什么已婚要选
    // fix16 D-06：和摘要同一说法（没选时暂按丈夫算），不再一处说「先按爸爸算」一处说「不默认丈夫」
    who === '已婚' && eff.birth && eff.nvBirth && !eff.lead && '以谁为主（已婚的搬家、开业等按主事的那位算，请选一位）' /* 第八轮 F24（创始人选 A）：不让存，不再说「暂按丈夫算」 */,
    // fix16 D-08：点名是哪一处缺什么
    ...keptPlaces.map((p, i) => (!p.name.trim() ? `另外的地方第 ${i + 1} 处的名称` : !p.shan ? `「${p.name.trim()}」的大门朝向` : '')),
    kidFirst ? !kids[0]?.birth && '孩子的生日' : keptKids.some((k) => !k.birth) && '孩子的生日（不填就点「删去这个孩子」）',
    // 第四轮 O-14：海外填了出生时刻的，出生地要选（不默认北京时间）
    overseas() && draft.birth && draft.time && draft.tz === undefined && `${me}的出生地`,
    overseas() && wed && draft.nvBirth && draft.nvTime && draft.nvTz === undefined && `${she}的出生地`,
    // fix16 D-07：填了年份但不对的，放到「请核对」里说年份不对，这里只管没填的
    keptElders.some((e) => !e.year) && '长辈的出生年（不填就点「删去这一位」）',
    overseas() && adding && !draft.where && !!(draft.birth || draft.nvBirth) && '这一套的人在哪里办事（在国内还是在你这边）', // 第九轮 D7（x17-B2）
    keptPlaces.some((p) => p.shop && p.partner && p.partner.name.trim() && !p.partner.year) && '合伙人的出生年（不填就把称呼也清空）',
  ].filter(Boolean);
  const wrong = [
    ...Object.values(birthIssues).map((label) => `${label}的农历日期未填完整`),
    draft.birth && draft.birth > today && `${me}的生日晚于今天`,
    wed && draft.nvBirth && draft.nvBirth > today && `${she}的生日晚于今天`,
    // 第五轮 B-42：1901 年以前的推不了
    [draft.birth, wed && draft.nvBirth, ...kids.map((k) => k.birth)].some((b) => b && b < '1901-01-01') && '生日早于 1901 年（最早能查 1901 年）',
    kids.some((k) => k.birth && k.birth > dueMax(today)) && '孩子的生日（预产期）最晚填到一年后',
    names.some((n, i) => n && (n === '家' || names.indexOf(n) !== i)) && '另外的地方不能同名，也不能叫「家」',
    keptElders.some((e) => e.year && !(e.year >= 1901 && e.year <= thisYear)) && `长辈的出生年要在 1901 到 ${thisYear} 年之间`,
    keptPlaces.some((p) => p.shop && p.partner?.year && !(p.partner.year >= 1901 && p.partner.year <= thisYear)) && `合伙人的出生年要在 1901 到 ${thisYear} 年之间`,
  ].filter(Boolean);
  // 第六轮回归 rB 新发现：今日页空表单什么都没填，不算改过（不显示「改好了」、不能存一套空资料）；只点了身份、起了名字也不算
  const blank = (x: Jia) => JSON.stringify({ ...x, single: undefined, engaged: undefined, name: undefined, where: undefined }) === '{}';
  const dirty = adding || !store.sets[store.cur] ? !blank(eff) : JSON.stringify(eff) !== JSON.stringify(jia);
  useEffect(() => { try { if (dirty) sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ cur: store.cur, adding, who, draft })); else sessionStorage.removeItem(DRAFT_KEY); } catch { /* 私密窗口：不记 */ } }, [dirty, draft, adding, who, store.cur]);
  const setPlace = (i: number, p: Partial<NonNullable<Jia['places']>[number]>) => setDraft({ ...draft, places: places.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const setKid = (i: number, k: Partial<{ name: string; birth: string; sex: '男' | '女'; time: string }>) => setDraft((d) => ({ ...d, kids: (d.kids ?? []).map((x, j) => (j === i ? { ...x, ...k } : x)) }));
  const kidBirth = (i: number) => (
    <>
      <BirthInput label={`${kids[i]?.name.trim() || '宝宝'}的生日`} example={`${new Date().getFullYear() - 5}-09-12`} value={kids[i]?.birth || undefined} onChange={(birth) => {
        if (kids[i]) setKid(i, { birth });
        else setDraft({ ...draft, kids: [{ name: '', birth }] });
        // 第九轮 D7（u3-T5）：只有宝宝的事页「先填孩子」（自己家的宝宝）才顺手勾「家有孕妇」；我家里加孩子填预产期不自动勾（表姐家的宝宝也算进自己家）
        if (kidFirst && birth > today) setDraft((d) => ({ ...d, pregnant: true }));
      }} />
      {kids[i]?.birth > today && <p className="alm-jia-small">{tidy(["这天还没到：", kidFirst && draft.pregnant ? '已勾选「家有孕妇」。' : '还没出生的，可以先填预产期；', "生了以后改成真实生日。", !kidFirst && !draft.pregnant ? '孕妇住在这个家的，下面勾上「家有孕妇」。' : ''])}</p>}
    </>
  );
  const setElder = (i: number, e: Partial<{ name: string; year: number }>) => setDraft((d) => ({ ...d, elders: (d.elders ?? []).map((x, j) => (j === i ? { ...x, ...e } : x)) }));
  const commit = () => {
    if (missing.length || wrong.length) return;
    const data: Jia = {
      ...eff,
      // 合伙人只跟着店铺存；称呼、出生年都没填的不存（D-0022 第 26 点）
      places: keptPlaces.length ? keptPlaces.map(({ partner, ...p }) => ({ ...p, name: p.name.trim(), ...(p.shop && partner && (partner.name.trim() || partner.year) ? { partner: { name: partner.name.trim() || '合伙人', year: partner.year } } : {}) })) : undefined,
      kids: keptKids.length ? keptKids.map((k) => ({ ...k, name: k.name.trim() || '宝宝' })) : undefined,
      elders: keptElders.length ? keptElders.map((e) => ({ ...e, name: e.name.trim() || '长辈' })) : undefined,
    };
    if (adding) update((s) => putJia({ ...s, cur: s.sets.length }, data));
    else save(data);
    setAdding(false);
    setSaved(true);
    // 收起后把卡片留在眼前，不让页面跳到下面日卡中间（AI 用户 u1）
    if (ref.current) {
      ref.current.open = false;
      ref.current.scrollIntoView?.({ block: 'nearest' });
    }
    onSaved?.();
  };
  const multi = store.sets.length > 1;
  // 复审 g2-8、g2-62：页头「我家」那句整句用次级墨色，只把「点这里填」标成链接色；已展开时不再叫人「点这里」，说填好后点保存
  const go = (t: string) => (open ? '填好后点「保存」' : <span className="alm-jia-go">{t}</span>);
  const liteOn = !!lite && !store.sets.length && !adding;
  // 第五轮 B-19：开业、签约的房子一段收起时，「另外的地方、是店铺」放在外面，不用展开两层
  const folded = need === 'birth' || need === 'kid' || (!!fold && need !== true);
  const shopOut = folded && shopHour(event);
  const placesBlock = (
      <div className="alm-jia-places">
        {/* 第四轮 B-11：店铺、公司、厂房放这里，不用另开一套 */}
        <span className="alm-jia-label">{hint(`另外的地方（选填）：店铺、公司、新房等另有大门朝向的，加在这里。`) /* 走查 2026-12-20：一句太长、缺句号；复审 g2-66：开业、签约、新家各按哪一处，下面勾选框旁已写，这里不再说一遍 */}</span>
        {places.map((p, i) => (
          <div key={i} className="alm-jia-place">
            <input aria-label="地方名称" placeholder="如：新房、新店、厂房" value={p.name} maxLength={12} onChange={(e) => setPlace(i, { name: e.target.value })} />
            <MaxNote v={p.name} n={12} />
            <Direction value={p.shan} onChange={(s) => setPlace(i, { shan: s })} />
            {/* D-0021 第 20 点：开业、签约按店铺（分店）的大门朝向排时辰 */}
            <label className="alm-jia-small"><input type="checkbox" checked={!!p.shop} onChange={(e) => setPlace(i, { shop: e.target.checked || undefined })} />是店铺（分店）、公司：开业按它的大门朝向排时辰；签约在签约页点店名才按</label>
            {/* D-0022 第 26 点（B-30）：店铺可加 1 位合伙人，只填出生年；开业、签约只提醒这天冲不冲他，不影响日子好坏 */}
            {p.shop && (
              <div className="alm-jia-partner">
                <span className="alm-jia-small">{p.name.trim() ? `「${p.name.trim()}」的` : ''}合伙人（选填，1 位，只填出生年）：开业、签约时提醒这天冲不冲他，不影响日子好坏</span>
                <input aria-label={`${p.name.trim() ? `「${p.name.trim()}」的` : ''}合伙人的称呼` /* 第八轮 D15（u5）：两个店的合伙人框写明哪家店 */} placeholder="如：老王" value={p.partner?.name ?? ''} maxLength={8} onChange={(x) => setPlace(i, { partner: { name: x.target.value, year: p.partner?.year ?? 0 } })} />
                <input aria-label={`${p.name.trim() ? `「${p.name.trim()}」的` : ''}合伙人的出生年（四位数字）`} inputMode="numeric" placeholder="出生年，如 1985" maxLength={4} value={p.partner?.year || ''} onChange={(x) => setPlace(i, { partner: { name: p.partner?.name ?? '', year: Number(x.target.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '')) || 0 } })} />
                {!!p.partner && p.partner.year >= 1901 && p.partner.year <= thisYear && <small className="alm-jia-small">{tidy(["属", animal(gzOfYear(p.partner.year)), "（立春前出生的算上一年的生肖）"])}</small>}
              </div>
            )}
            {/* 第五轮 B-11：不靠名字带「新」字，勾了就是要搬进的新家（只能勾一处） */}
            {!p.shop && <label className="alm-jia-small"><input type="checkbox" checked={!!p.newHome} onChange={(e) => setDraft({ ...draft, places: places.map((x, j) => ({ ...x, newHome: j === i ? e.target.checked || undefined : e.target.checked ? undefined : x.newHome })) })} />是要搬进的新家：搬家、动土默认按这一处挑</label>}
            <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, places: places.filter((_, j) => j !== i) })}>删去这一处</button>
          </div>
        ))}
        {places.length < 3 && <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, places: [...places, { name: '', shan: '' }] })}>＋ 加一处</button>}
      </div>
  );
  const house = (
    <>
      <span className="alm-jia-label">{hint(`房子大门朝哪个方向${need === true ? '（建议填；不知道就选最下面一项）' /* 复审 g2-65：不填也能保存，原写「必填」和「不知道朝向」那一项矛盾 */ : '（装修、动土、搬家、安床、安灶要看；只看人的事可以不填）'}`)}</span>
      {/* 第四轮 B-37：一句一件事 */}
      {/* 第五轮 B-09：室内装修不看朝向，不说「装修按新房」 */}
      <p className="alm-jia-small">{tidy(event === 'banjia' && !jia.shan ? '搬家看新房：就填要搬进的那处大门朝哪边。现在住的房子不用填。' /* 2026-12-21 新用户试用：从搬家点进来的，都会直接填新房 */ : '这里填现在住的房子。要搬家的，把新房加在下面「另外的地方」，勾上「是要搬进的新家」（或名字带个「新」字，如「新房」），挑搬家、动土的日子就默认按新房。')}</p>
      <Direction value={draft.shan} none={draft.noHouse} allowNone onNone={(v) => setDraft((d) => ({ ...d, noHouse: v || undefined, shan: v ? undefined : d.shan }))} onChange={(s) => setDraft((d) => ({ ...d, shan: s || undefined }))} />
      {draft.noHouse && <p className="alm-jia-small">{tidy("不看房子：只按生肖挑。结婚、开业、出行等照常挑；装修动土、搬家就不按房子朝向挑了。")}</p>}
      {!shopOut && placesBlock}
    </>
  );
  // 第十轮 p11-9：结婚、订婚两人一起看，不用选以谁为主；称呼、出生时刻收进「更多」
  const simple = pair && wed;
  const nameBlock = wed ? (
          <div className="alm-jia-who">
            <span className="alm-jia-label">{hint(`称呼（选填；替家人看时可改，如「儿子」「儿媳」）`) /* 复审 g2-63：例子留两个 */}</span>
            <input aria-label={`${who === '准备结婚' ? '新郎' : '丈夫'}的称呼`} placeholder={who === '准备结婚' ? '新郎' : '丈夫'} value={draft.nanName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nanName: e.target.value }))} />
            <input aria-label={`${who === '准备结婚' ? '新娘' : '妻子'}的称呼`} placeholder={who === '准备结婚' ? '新娘' : '妻子'} value={draft.nvName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nvName: e.target.value }))} />
            <MaxNote v={(draft.nanName ?? '').length >= 10 ? draft.nanName : draft.nvName} n={10} />
            <SelfPick draft={draft} setDraft={setDraft} engaged={who === '准备结婚'} />
          </div>
        ) : (
          <div className="alm-jia-who">
            <span className="alm-jia-label">{hint(`称呼（选填；替别人看时填，如「妈妈」）`) /* 复审 g2-63：分号串句缩短；不填叫什么，框里灰字已写 */}</span>
            <input aria-label="称呼" placeholder={jia.alias && !adding ? jia.alias : '你'} value={draft.nanName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nanName: e.target.value }))} />
            <MaxNote v={draft.nanName} n={10} />
          </div>
        );
  const time1 = <TimeTz who={meR} date={draft.birth} time={draft.time} tz={draft.tz} onTime={(v) => set('time', v)} onTz={(v) => setDraft((d) => ({ ...d, tz: v }))} />;
  const time2 = <TimeTz again who={sheR} date={draft.nvBirth} time={draft.nvTime} tz={draft.nvTz} onTime={(v) => set('nvTime', v)} onTz={(v) => setDraft((d) => ({ ...d, nvTz: v }))} />;
  // 第十轮 p16-8：从搬家进来先问新家大门朝哪（存成「另外的地方」里勾了「要搬进的新家」那一处），现在住的收起来
  const moving = event === 'banjia' && !adding;
  const newHome = places.find((p) => p.newHome) ?? places.find((p) => !p.shop && p.name.includes('新'));
  const setNewHome = (shan: string) => {
    if (newHome) return setDraft({ ...draft, places: shan || newHome.name !== '新房' ? places.map((p) => (p === newHome ? { ...p, shan } : p)) : places.filter((p) => p !== newHome) });
    if (shan) setDraft({ ...draft, places: [...places, { name: '新房', shan, newHome: true }] });
  };
  return (
    <BirthIssues.Provider value={reportBirth}>
    {/* 帮爸妈、子女看日子：最多存 MAX_SETS 套，切换后选日子、今日、坐向工具、出日课带入都按这一套（B-11） */}
    <SetSwitch onAdd={!open && !adding && store.sets[store.cur] && !dirty ? startAdd : undefined} hold={dirty && !adding && !!store.sets[store.cur]} />
    {/* D-0021 第 21 点：没填也能先看通用结论，不再自动摊开挡在日历前面 */}
    <details ref={ref} className={`alm-jia${need ? ' is-need' : ''}`} onToggle={({ currentTarget }) => {
      setOpen(currentTarget.open);
      if (currentTarget.open) setFormMounted(true);
    }}>
      {/* 点击、键盘激活时就挂载，避免等浏览器异步派发 toggle 才看到表单。脚本直接设置 open 仍由上面的 onToggle 接住。 */}
      <summary onClick={() => setFormMounted(true)}>
        {/* 第四轮 B-53：起了名的刚保存就显示 */}
        <b>{tidy(["我家", adding ? '·新的一套（还没保存）' : jia.name && jia.name !== '我家' && (multi || (jia.name !== '我们家' && jia.name !== '我')) /* 第十轮复测 y3-N7：不写「我家·我家」 */ ? `·${jia.name}` : ''])}</b>
        {!open && !adding && dirty && !!store.sets[store.cur] ? (
          <span className="alm-jia-must">有改动还没保存：点开保存或放弃</span>
        ) : adding ? (
          <span className="alm-jia-empty">填好点「保存」才会加上这一套</span>
        ) : need === true && leadBirth(jia) ? (
          /* 第五轮 A-16：已填生日的，日历已按生日算，不再说「没按你家算」 */
          place ? <span>{tidy(sum)}</span> : <span className="alm-jia-must">已按生日算（{sum}）；大门朝向没填，房子那部分没算，{go('点这里填')}</span>
        ) : need === true && (place || jia.shan) ? (
          <span className="alm-jia-must">{sum}。已按大门朝向算，还没填生日，{go('点这里补充')}</span>
        ) : !need && sum ? (
          <span>{tidy(sum)}</span>
        ) : (
          <EmptyJiaHint born={born} need={need} event={event} liteOn={liteOn} open={open} />
        )}
        <span role="status">{memoryOnly ? '未存入本机，仅本页有效。请在刷新前导出备份。' : saved ? '已保存' : ''}</span>
      </summary>
      {formMounted && <div className="alm-jia-body">
        {kidFirst ? (
          <>
            <p className="alm-jia-small">{tidy('只填宝宝生日或预产期即可，大人的生日可以不填。')}</p>
            {kidBirth(0)}
            <p className="alm-jia-small">{tidy(`${stays('home', '生日')}；查日子时只把出生年的干支发给服务器。分享前看一眼称呼、生肖和家里的情况。`)}</p>
          </>
        ) : (
          <>
        {/* 第四轮 B-30：替亲友、客户看的要知道填谁的 */}
        {liteOn ? <p className="alm-jia-note">{tidy(`只填生日就能看这天冲不冲你。${stays('home', '完整生日')}，联网查黄历时只送出生那年的干支（如甲子年）；你主动分享的图文里可能带称呼和生肖。`)}</p> : <p className="alm-jia-note">{tidy(simple ? '填两位新人的生日就行，填一位也能算。替亲友、客户看的，就填他们的。' /* 第十轮 p11-9 */ : "挑日子看两样：人的出生年、房子大门朝向。替亲友、客户看的，就填他们的。") /* 复审 g2-64：三行缩成一句；哪些事看房子，下面「大门朝向」的说明里有；第四轮 B-30 替人填照说 */}</p>}
        {adding && !forWho && (
          <div className="alm-jia-who" role="group" aria-label="这一套给谁看">
            <span className="alm-jia-label">{hint(`这一套是给谁看的？（选了先替你填好称呼，都能再改）`)}</span>
            {FOR_WHO.map(([k]) => <button key={k} type="button" onClick={() => pickFor(k)}>{k}</button>)}
          </div>
        )}
        {/* 第六轮 B-03：今日页「填生日」先只要生日（一个人还有性别），其余收进「更多」 */}
        {liteOn ? (
          <>
        {!wed && (
          <div className="alm-jia-who" role="group" aria-label="性别">
            <span className="alm-jia-label">{sexSay}</span>
            {(['男', '女'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={draft.sex === s} onClick={() => setDraft({ ...draft, sex: draft.sex === s ? undefined : s })}>{s}</button>
            ))}
          </div>
        )}
        {/* D-0021 第 22 点：两人都是「建议填」；只填一个就只按一方算 */}
        <BirthInput name="birth" label={`${meR}的生日（建议填）`} value={draft.birth} onChange={(v) => set('birth', v)} />
            <details className="alm-jia-fine">
              <summary><span>更多：已婚或准备结婚、称呼、出生时刻、房子朝向、孩子长辈（都是选填<span className="alm-fold-tip">，点开</span>）</span></summary>
        <div className="alm-jia-who" role="group" aria-label="身份">
          {/* 第四轮 B-19、B-20 */}
          <span className="alm-jia-label">你现在是（可以不选，不选就按一个人算）</span>
          {(['已婚', '准备结婚'] as const).map((w) => (
            <button key={w} type="button" aria-pressed={who === w} onClick={() => pickWho(w)}>{w}</button>
          ))}
          <button type="button" aria-pressed={who === '一个人'} onClick={() => pickWho('一个人')}>一个人</button>
        </div>
        {/* 第四轮 B-09：称呼举例用各地都懂的；B-32：放宽到 10 个字；B-39、B-41：一个人也能填称呼 */}
        {wed ? (
          <div className="alm-jia-who">
            <span className="alm-jia-label">称呼（选填；替家人看时可改，如「儿子」「儿媳」）{/* 复审 g2-63 */}</span>
            <input aria-label={`${who === '准备结婚' ? '新郎' : '丈夫'}的称呼`} placeholder={who === '准备结婚' ? '新郎' : '丈夫'} value={draft.nanName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nanName: e.target.value }))} />
            <input aria-label={`${who === '准备结婚' ? '新娘' : '妻子'}的称呼`} placeholder={who === '准备结婚' ? '新娘' : '妻子'} value={draft.nvName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nvName: e.target.value }))} />
            <MaxNote v={(draft.nanName ?? '').length >= 10 ? draft.nanName : draft.nvName} n={10} />
            <SelfPick draft={draft} setDraft={setDraft} engaged={who === '准备结婚'} />
          </div>
        ) : (
          <div className="alm-jia-who">
            <span className="alm-jia-label">称呼（选填；替别人看时填，如「妈妈」）{/* 复审 g2-63：不填叫什么，框里灰字已写 */}</span>
            <input aria-label="称呼" placeholder={jia.alias && !adding ? jia.alias : '你'} value={draft.nanName ?? ''} maxLength={10} onChange={(e) => setDraft((d) => ({ ...d, nanName: e.target.value }))} />
            <MaxNote v={draft.nanName} n={10} />
          </div>
        )}
        {wed && (
          <div className="alm-jia-who" role="group" aria-label="以谁为主">
            {/* D-0021 第 22 点：两人都填了生日由用户选，不默认男方；只填了一个就按填了的那一个 */}
            <span className="alm-jia-label">以谁为主（{who === '准备结婚' ? `结婚、订婚两人一起看，不用选` : '必选；房子在谁名下、谁主事，就选谁'}）</span>
            <button type="button" aria-pressed={eff.lead === '丈夫'} onClick={() => setDraft((d) => ({ ...d, lead: '丈夫' }))}>以{me}为主</button>
            <button type="button" aria-pressed={eff.lead === '妻子'} onClick={() => setDraft((d) => ({ ...d, lead: '妻子' }))}>以{she}为主</button>
          </div>
        )}
        {/* 第五轮 B-26：选「中国大陆」（值是空字符串）要存成空字符串，不能当没选 */}
        <TimeTz who={meR} date={draft.birth} time={draft.time} tz={draft.tz} onTime={(v) => set('time', v)} onTz={(v) => setDraft((d) => ({ ...d, tz: v }))} />
        {wed && <BirthInput name="nvBirth" label={`${sheR}的生日（建议填，安床、安灶看${she}的出生年）`} value={draft.nvBirth} onChange={(v) => set('nvBirth', v)} />}
        {wed && oneSide(eff) && <p className="alm-jia-small">{tidy(["不知道", eff.birth ? she : me, "的生日也行：只按", eff.birth ? me : she, "一方算。"])}</p>}
        {wed && <TimeTz again who={sheR} date={draft.nvBirth} time={draft.nvTime} tz={draft.nvTz} onTime={(v) => set('nvTime', v)} onTz={(v) => setDraft((d) => ({ ...d, nvTz: v }))} />}
        {/* 只看人的事不问大门朝向（B-09）：收起来，想填也能填；第四轮 B-14：免费版也一样 */}
        {folded ? (
          <>
            <details className="alm-jia-fine">
              <summary>{tidy(shopOut ? '住家大门朝向（开业、签约用不上，以后再填也行）' : '房子大门朝向、店铺（这件事用不上，以后再填也行）')}</summary>
              {house}
            </details>
            {shopOut && placesBlock}
          </>
        ) : (
          house
        )}
        {/* 第五轮 B-05：孩子、长辈、孕妇都是选填，收起来，表单不那么长；填过的自动展开 */}
        <details className="alm-jia-fine" ref={openOnce(!!(kids.length || elders.length || draft.pregnant || draft.noWengGu || draft.noFumu))}>
        <summary><span>孩子、长辈、家有孕妇<span className="alm-nw">（选填<span className="alm-fold-tip">，点开</span>）</span></span></summary>
        <div className="alm-jia-places">
          <span className="alm-jia-label">孩子、孙辈（选填）：填了生日，满月日、起名能直接用；还没出生的可以先填预产期</span>
          {kids.map((k, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="孩子的称呼（可不填）" placeholder="称呼可不填，不填就叫「宝宝」" value={k.name} maxLength={8} onChange={(e) => setKid(i, { name: e.target.value })} />
              <MaxNote v={k.name} n={8} />
              {kidBirth(i)}
              {/* 第五轮 B-18：性别、出生时刻选填，起名时一起带入 */}
              <label className="alm-jia-small">
                性别（选填）
                <select aria-label="孩子的性别" value={k.sex ?? ''} onChange={(e) => setKid(i, { sex: (e.target.value || undefined) as '男' | '女' | undefined })}>
                  <option value="">不填</option>
                  <option value="男">男孩</option>
                  <option value="女">女孩</option>
                </select>
              </label>
              <label className="alm-jia-small">出生时刻（选填，起名用）<DateBox type="time" aria-label="孩子的出生时刻" value={k.time ?? ''} onChange={(e) => setKid(i, { time: e.target.value || undefined })} /><TimeBad t={k.time} /></label>
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, kids: kids.filter((_, j) => j !== i) })}>删去这个孩子</button>
            </div>
          ))}
          {kids.length < 6 && <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, kids: [...kids, { name: '', birth: '' }] })}>＋ 加一个孩子</button>}
        </div>
        {/* D-0021 第 23 点：长辈只填出生年，只提醒冲不冲；家有孕妇勾了才提醒胎神 */}
        <div className="alm-jia-places">
          <span className="alm-jia-label">长辈（选填，最多 {MAX_ELDERS} 位，只填出生年）：只用来提醒这天冲不冲长辈，不影响日子好坏</span>
          {/* 第五轮 B-17：准备结婚的，长辈已不在存在这里，和婚嫁页同步 */}
          {who === '准备结婚' && (
            <>
              <label className="alm-jia-small"><input type="checkbox" checked={!!draft.noWengGu} onChange={(e) => setDraft((d) => ({ ...d, noWengGu: e.target.checked || undefined }))} />{tidy('男方父母（公婆）已不在（挑婚期时不用避对公婆不利的月份）')}</label>
              <label className="alm-jia-small"><input type="checkbox" checked={!!draft.noFumu} onChange={(e) => setDraft((d) => ({ ...d, noFumu: e.target.checked || undefined }))} />{tidy('女方父母已不在（挑婚期时不用避对女方父母不利的月份）')}</label>
            </>
          )}
          {elders.map((e, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="长辈的称呼" placeholder="如：爸爸、婆婆" value={e.name} maxLength={8} onChange={(x) => setElder(i, { name: x.target.value })} />
              <MaxNote v={e.name} n={8} />
              <input aria-label="长辈的出生年（四位数字）" inputMode="numeric" placeholder="出生年，如 1956" maxLength={4} value={e.year || ''} onChange={(x) => setElder(i, { year: Number(x.target.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '')) || 0 })} />
              {e.year >= 1901 && e.year <= thisYear && <small className="alm-jia-small">{tidy(["属", animal(gzOfYear(e.year)), "（立春前出生的算上一年的生肖）"])}</small>}
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, elders: elders.filter((_, j) => j !== i) })}>删去这一位</button>
            </div>
          ))}
          {elders.length < MAX_ELDERS ? <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, elders: [...elders, { name: '', year: 0 }] })}>＋ 加一位长辈</button> : <small className="alm-jia-small">{tidy(["最多 ", MAX_ELDERS, " 位长辈；要加别人，先删去一位。"])}</small>}
        </div>
        <label className="alm-jia-check">
          <input type="checkbox" name="pregnant" aria-label="家有孕妇" checked={!!draft.pregnant} onChange={(e) => setDraft((d) => ({ ...d, pregnant: e.target.checked || undefined }))} />
          家有孕妇（勾了才提醒胎神方位：这天哪里别动土、钉钉子、搬重物；预产期填在上面「孩子」里，填了会自动勾上）
        </label>
        <DueInput kids={kids} today={today} onAdd={(v) => setDraft((d) => ({ ...d, pregnant: true, kids: [...(d.kids ?? []), { name: '', birth: v }] }))} />
        </details>
            </details>
          </>
        ) : (
          <>
        {moving && (
          <div className="alm-jia-who" role="group" aria-label="新家大门朝向">
            <span className="alm-jia-label">{hint('新家大门朝哪个方向（不知道可以不选）')}</span>
            <Direction value={newHome?.shan} onChange={setNewHome} />
          </div>
        )}
        <div className="alm-jia-who" role="group" aria-label="身份">
          {/* 第四轮 B-19、B-20 */}
          <span className="alm-jia-label">{hint(`你现在是（可以不选，不选就按一个人算）`)}</span>
          {(['已婚', '准备结婚'] as const).map((w) => (
            <button key={w} type="button" aria-pressed={who === w} onClick={() => pickWho(w)}>{w}</button>
          ))}
          <button type="button" aria-pressed={who === '一个人'} onClick={() => pickWho('一个人')}>一个人</button>
        </div>
        {!simple && nameBlock}
        {wed && !simple && (
          <div className="alm-jia-who" role="group" aria-label="以谁为主">
            {/* D-0021 第 22 点：两人都填了生日由用户选，不默认男方；只填了一个就按填了的那一个 */}
            <span className="alm-jia-label">{hint(`以谁为主（${who === '准备结婚' ? `结婚、订婚两人一起看，不用选` : '必选；房子在谁名下、谁主事，就选谁'}）`)}</span>
            <button type="button" aria-pressed={eff.lead === '丈夫'} onClick={() => setDraft((d) => ({ ...d, lead: '丈夫' }))}>以{me}为主</button>
            <button type="button" aria-pressed={eff.lead === '妻子'} onClick={() => setDraft((d) => ({ ...d, lead: '妻子' }))}>以{she}为主</button>
          </div>
        )}
        {!wed && (
          <div className="alm-jia-who" role="group" aria-label="性别">
            <span className="alm-jia-label">{hint(sexSay)}</span>
            {(['男', '女'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={draft.sex === s} onClick={() => setDraft({ ...draft, sex: draft.sex === s ? undefined : s })}>{s}</button>
            ))}
          </div>
        )}
        {/* D-0021 第 22 点：两人都是「建议填」；只填一个就只按一方算 */}
        <BirthInput name="birth" label={`${meR}的生日（建议填）`} value={draft.birth} onChange={(v) => set('birth', v)} />
        {/* 第五轮 B-26：选「中国大陆」（值是空字符串）要存成空字符串，不能当没选 */}
        {!simple && time1}
        {wed && <BirthInput name="nvBirth" label={`${sheR}的生日（建议填，安床、安灶看${she}的出生年）`} value={draft.nvBirth} onChange={(v) => set('nvBirth', v)} />}
        {wed && oneSide(eff) && <p className="alm-jia-small">{tidy(["不知道", eff.birth ? she : me, "的生日也行：只按", eff.birth ? me : she, "一方算。"])}</p>}
        {wed && !simple && time2}
        {simple && (
          <details className="alm-jia-fine">
            <summary>{tidy('更多：称呼、出生时刻（选填）')}</summary>
            {nameBlock}{time1}{time2}
          </details>
        )}
        {/* 只看人的事不问大门朝向（B-09）：收起来，想填也能填；第四轮 B-14：免费版也一样 */}
        {folded ? (
          <>
            <details className="alm-jia-fine">
              <summary>{tidy(shopOut ? '住家大门朝向（开业、签约用不上，以后再填也行）' : '房子大门朝向、店铺（这件事用不上，以后再填也行）')}</summary>
              {house}
            </details>
            {shopOut && placesBlock}
          </>
        ) : moving ? (
          <details className="alm-jia-fine">
            <summary>{tidy('现在住的房子、另外的地方（选填）')}</summary>
            {house}
          </details>
        ) : (
          house
        )}
        {/* 第五轮 B-05：孩子、长辈、孕妇都是选填，收起来，表单不那么长；填过的自动展开 */}
        <details className="alm-jia-fine" ref={openOnce(!!(kids.length || elders.length || draft.pregnant || draft.noWengGu || draft.noFumu))}>
        <summary><span>孩子、长辈、家有孕妇<span className="alm-nw">（选填<span className="alm-fold-tip">，点开</span>）</span></span></summary>
        <div className="alm-jia-places">
          <span className="alm-jia-label">{hint(`孩子、孙辈（选填）：填了生日，满月日、起名能直接用；还没出生的可以先填预产期`)}</span>
          {kids.map((k, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="孩子的称呼（可不填）" placeholder="称呼可不填，不填就叫「宝宝」" value={k.name} maxLength={8} onChange={(e) => setKid(i, { name: e.target.value })} />
              <MaxNote v={k.name} n={8} />
              {kidBirth(i)}
              {/* 第五轮 B-18：性别、出生时刻选填，起名时一起带入 */}
              <label className="alm-jia-small">
                性别（选填）
                <select aria-label="孩子的性别" value={k.sex ?? ''} onChange={(e) => setKid(i, { sex: (e.target.value || undefined) as '男' | '女' | undefined })}>
                  <option value="">不填</option>
                  <option value="男">男孩</option>
                  <option value="女">女孩</option>
                </select>
              </label>
              <label className="alm-jia-small">出生时刻（选填，起名用）<DateBox type="time" aria-label="孩子的出生时刻" value={k.time ?? ''} onChange={(e) => setKid(i, { time: e.target.value || undefined })} /><TimeBad t={k.time} /></label>
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, kids: kids.filter((_, j) => j !== i) })}>删去这个孩子</button>
            </div>
          ))}
          {kids.length < 6 && <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, kids: [...kids, { name: '', birth: '' }] })}>＋ 加一个孩子</button>}
        </div>
        {/* D-0021 第 23 点：长辈只填出生年，只提醒冲不冲；家有孕妇勾了才提醒胎神 */}
        <div className="alm-jia-places">
          <span className="alm-jia-label">{hint(`长辈（选填，最多 ${MAX_ELDERS} 位，只填出生年）：只用来提醒这天冲不冲长辈，不影响日子好坏`)}</span>
          {/* 第五轮 B-17：准备结婚的，长辈已不在存在这里，和婚嫁页同步 */}
          {who === '准备结婚' && (
            <>
              <label className="alm-jia-small"><input type="checkbox" checked={!!draft.noWengGu} onChange={(e) => setDraft((d) => ({ ...d, noWengGu: e.target.checked || undefined }))} />{tidy('男方父母（公婆）已不在（挑婚期时不用避对公婆不利的月份）')}</label>
              <label className="alm-jia-small"><input type="checkbox" checked={!!draft.noFumu} onChange={(e) => setDraft((d) => ({ ...d, noFumu: e.target.checked || undefined }))} />{tidy('女方父母已不在（挑婚期时不用避对女方父母不利的月份）')}</label>
            </>
          )}
          {elders.map((e, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="长辈的称呼" placeholder="如：爸爸、婆婆" value={e.name} maxLength={8} onChange={(x) => setElder(i, { name: x.target.value })} />
              <MaxNote v={e.name} n={8} />
              <input aria-label="长辈的出生年（四位数字）" inputMode="numeric" placeholder="出生年，如 1956" maxLength={4} value={e.year || ''} onChange={(x) => setElder(i, { year: Number(x.target.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '')) || 0 })} />
              {e.year >= 1901 && e.year <= thisYear && <small className="alm-jia-small">{tidy(["属", animal(gzOfYear(e.year)), "（立春前出生的算上一年的生肖）"])}</small>}
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, elders: elders.filter((_, j) => j !== i) })}>删去这一位</button>
            </div>
          ))}
          {elders.length < MAX_ELDERS ? <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, elders: [...elders, { name: '', year: 0 }] })}>＋ 加一位长辈</button> : <small className="alm-jia-small">{tidy(["最多 ", MAX_ELDERS, " 位长辈；要加别人，先删去一位。"])}</small>}
        </div>
        <label className="alm-jia-check">
          <input type="checkbox" name="pregnant" checked={!!draft.pregnant} onChange={(e) => setDraft((d) => ({ ...d, pregnant: e.target.checked || undefined }))} />
          家有孕妇（勾了才提醒胎神方位：这天哪里别动土、钉钉子、搬重物；预产期填在上面「孩子」里，填了会自动勾上）
        </label>
        <DueInput kids={kids} today={today} onAdd={(v) => setDraft((d) => ({ ...d, pregnant: true, kids: [...(d.kids ?? []), { name: '', birth: v }] }))} />
        </details>
          </>
        )}
          </>
        )}
        <div className="alm-jia-save alm-jia-bar">
          <button type="button" className="alm-jia-ok" disabled={missing.length > 0 || wrong.length > 0 || (!dirty && !memoryOnly)} onClick={commit}>保存</button>
          <span>{missing.length ? <>还差：{missing.map((m, i) => { const k = String(m).search(/（[^（]*）$/); return <Fragment key={i}>{i ? '、' : ''}{k > 0 ? <>{String(m).slice(0, k)}<span className="alm-jia-paren">{String(m).slice(k)}</span></> : m}</Fragment>; })}</> /* 审图 2026-12-21：括号里的说明在大字、窄屏吸底条里藏起来（只藏样子，读屏照读），条子不再占三分之一屏 */ : wrong.length ? `请核对：${wrong.join('、')}` : dirty ? '改好了，点「保存」后重新挑日子' : adding ? '还没填：填好点「保存」，才会加上这一套' : !store.sets[store.cur] ? <>还没填：<span className="alm-nw">填好点「保存」</span></> : memoryOnly ? '未存入本机，可重新保存或导出备份' : '已保存'}</span>
          {adding && <button type="button" className="alm-jia-clear" onClick={stopAdd}>不加了</button>}
          {/* 2026-12-14（交互自查）：卡片展开后很长，顶上的标题是唯一收起处；这里给「放弃修改」「收起」，整行跟着屏幕走 */}
          {!adding && dirty && !!store.sets[store.cur] && <button type="button" className="alm-jia-clear" onClick={() => { setDraft(jia); setWho(whoOf(jia)); }}>放弃修改</button>}
          <button type="button" className="alm-jia-clear alm-jia-fold" onClick={() => { if (ref.current) ref.current.open = false; backIntoView(ref.current); }}>收起</button>
        </div>
        {/* J-09：存在哪、会提交什么放到保存旁边（原在卡片顶上，和「要填什么」连成一大段，超大字号时生日框掉出首屏） */}
        {!kidFirst && !liteOn && <p className="alm-jia-small">{tidy(`${stays('home', '生日和称呼')}；查日子时只把出生年的干支和房子朝向发给服务器。`)}</p>}
        {kidFirst && <button type="button" className="alm-jia-add" onClick={() => setMore(true)}>更多资料（孩子称呼、家人、房子等）</button>}
        {/* 第四轮 B-34：起名放到后面，老人先填生日；B-52：再加一套就在旁边。今日页的简表只问生日，这些都不摆（2026-12-14） */}
        {!liteOn && <>
        <label>
          <span>{tidy('这份资料叫什么（选填）') /* 复审 g2-67：不再括号套引号、不说抽象的「一套」；不填时的默认名保存后页头、切换钮上看得到 */}</span>
          {/* 第五轮 B-46：店铺、公司也是常见的一套；B-08：放宽到 12 个字，到上限说一声 */}
          <input aria-label="这份资料叫什么" value={draft.name ?? ''} maxLength={12} placeholder="如：爸妈家、公司" onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          <MaxNote v={draft.name} n={12} />
        </label>
        {/* 第九轮 D7（x17-B2）：人在海外新加一套，问一句这一套的人在国内还是这边办事（原来默认按手机所在地，替国内爸妈看的出行算成当地钟点） */}
        {overseas() && adding && (
          <div className="alm-jia-who" role="group" aria-label="这一套的人在哪里办事">
            <span className="alm-jia-label">{tidy('这一套的人在哪里办事（时辰按哪里的钟点排）')}</span>
            <button type="button" aria-pressed={draft.where === 'cn'} onClick={() => setDraft((d) => ({ ...d, where: 'cn' }))}>在国内（北京时间）</button>
            <button type="button" aria-pressed={draft.where === 'local'} onClick={() => setDraft((d) => ({ ...d, where: 'local' }))}>在我这边（当地钟点）</button>
          </div>
        )}
        <div className="alm-jia-save">
          {/* 第四轮 B-18、B-52：没保存时也看得到，存满时说一声 */}
          {store.sets.length < MAX_SETS ? (
            <button type="button" className="alm-jia-add" disabled={!store.sets[store.cur] || dirty || adding} onClick={startAdd}>＋ 再加一套</button>
          ) : (
            <span className="alm-jia-small">最多存 {MAX_SETS} 套；要再加，先删去不用的一套。</span>
          )}
          {store.sets.length < MAX_SETS && !adding && (!store.sets[store.cur] || dirty ? <span className="alm-jia-small">{tidy('先保存这一套，才能再加一套。')}</span> : <span className="alm-jia-small">{tidy('可以帮爸妈、子女、朋友、客户各存一套。') /* 复审 g2-61（创始人 2026-12-21）：按钮只写「再加一套」，说明挪到小字 */}</span>)}
          {!!store.sets[store.cur] && !adding &&
            (askDel ? (
              <span role="alert">
                {multi ? `删去「${jia.name}」这一套？` : '清除我家资料？'}删了找不回来。
                <button type="button" className="alm-jia-clear" onClick={() => { update((s) => dropSet(s, s.cur)); setAskDel(false); }}>确定删去</button>
                <button type="button" className="alm-jia-clear" onClick={() => setAskDel(false)}>不删</button>
              </span>
            ) : (
              <button type="button" className="alm-jia-clear" onClick={() => setAskDel(true)}>{multi ? '删去这一套' : '清除我家资料'}</button>
            ))}
        </div>
        {!adding && <JiaIO editing={JSON.stringify(draft) !== JSON.stringify(jia) || !!Object.keys(birthIssues).length} />}
        </>}
      </div>}
    </details>
    </BirthIssues.Provider>
  );
}
