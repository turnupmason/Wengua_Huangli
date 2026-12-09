/**
 * 出日课（职业择日师）：承接委托 → 各用事分别筛日 → 比较两个候选 → 定日定时 → 定稿 → 打印 A4 日课表。
 * 家庭用户不必经过这里：「选日子」里直接选婚嫁即可。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MAX_DAY, SHAN_RING, URGENT_SANG, nearFirst, noHourDay, bjLocal, TIME_BASIS, ZODIAC, menXiang, ymd, isGood, tierOf, tuiYiBu, coupleKey, zhuKey, type AlmanacBasisAnswer, type Zhu, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacShanAnswer, type Couple, type EventId, type ZiliaoHour } from '../domain/almanacShared';
import { taishenMonthWarn } from '../domain/taishen';
import { KE_TYPES, MANY_COMMISSIONS, byHour, afterBound, babyDays, candBound, isShop, zhaiNames, zhouTangText, buyiOn, buyiText, chongFamilyOf, coupleOf, defaultReasons, isBlank, mergeNotes, noteName, orderClash, suClash, isZhai, placeXz, SHAN_24, SHAN_JIAN, birthGz, gzOfBirth, chongLine, chongNewlywed, chongWho, clientReasons, cnDate, cnNums, jieClient, minguo, peopleOf, wangGzOf, exportText, importText, fenOf, hourSpan, jieText, menSeasonShown, noCandWhy, orderWarnings, proXz, sameFinal, siZhu, sortHours, zhuWho, coupleText, shanText, deleteCommission, finalize, yearGzOf, finalizeProblems, loadCommissions, neededInputs, newCommission, reprintNote, saveCommission, type Commission, type FinalVersion, type ItemChoice, type KeItemDef, type KeTypeId, type Shan } from '../domain/pro';
import { shiftMonth } from '../domain/selection';
import { dateLabel } from '../domain/share';
import { errText as netText, fetchBasis, fetchEvent, fetchShan } from '../services/api';
import { bjOf, familyGz, jiaNames, loadStore, newHomeOf, useJia, wifeLead, type Jia } from '../services/jia';
import { BirthPlace, ZhDate } from './JiaCard';
import type { EntitlementState } from '../services/entitlement';
import { AlmanacLock, RankCard, levelText, useRemote } from './common';
import { compareWith, rankMonth } from '../domain/rank';
import { NOON_NOTE, bannedHours, evFlawed, hourTag, hourWhy, hourWindow, jieTag } from '../domain/hourSay';
import { follow } from '../domain/fanti';
import { shareSheetImage, type SheetRow } from '../domain/shareImage';
import { shareRedSheet, type RedBlock } from '../domain/redSheetImage';
import { fxRegion } from '../domain/products';
import type { HolidayRegion } from '../domain/holidays';
import { DALIYUE_NOTE, hunLax, hunPlain, xingPoHai, isDaliyue, isInternal, plainBooks, plainCaution, plainVotes, plainYxj, plainZonghe } from '../domain/plain';
import './pro.css';
/** 留意：不出内部话（「尚未计入，请师傅复核」）；「春不作东门」一类只在门朝那一方时留下。 */
const shownFor = (shan?: string) => (c: string) => !isInternal(c) && menSeasonShown(c, shan);
const isYgj = (d: Pick<Judged, 'zonghe'>) => !!d.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等'));
/** 第五轮 A-05：婚嫁已按新人「太岁冲……降一等」，「我家」那条「太岁冲本命（只提醒，不降等）」不再另印。 */
const tsDup = (x: string, d: Pick<Judged, 'zonghe'>) => /^太岁\S冲本命/.test(x) && !!d.zonghe?.why.some((w) => /太岁冲\S+的生肖.*降一等$/.test(w));
/**
 * 坐山、主命那几条写明是谁（第四轮 G-03、G-10、G-11）：不再统一冠「宅主、朝向」「房子坐山、主事人」，
 * 每句自己说「女主人（属牛）」「新郎（属龙）」「店坐酉山（店门朝东）」。swap：入宅以女主人为主时服务器的事主是女主人。
 */
function ownersOf(c: Commission, itemId: string, swap = false): Record<string, string> {
  const ps = peopleOf(c, itemId).map(([w, g]) => [w, g.replace('?', '')] as [string, string]);
  const o: Record<string, string> = {};
  for (const [w, g] of ps) for (const ch of g) o[ch] = o[ch] && o[ch] !== w ? `${o[ch]}和${w}` : w;
  if (c.type !== 'marriage') Object.assign(o, swap ? { 事主: '女主人', 女主人: zhaiNames(c)[0] } : { 事主: zhuWho(c.type, itemId), 女主人: '女主人' }, itemId === 'anzang' ? { 祭主: '亡者或主祭' } : {});
  return o;
}
/** 出日课里的措辞（第四轮 G-24、G-47）：没有「上面的黄道黑道」；「本 App」对客户说不通。 */
// 第五轮 G-37：建除口诀的「黑道」和黄黑道的「黑道」同处出现，写明是另一套叫法
const proSay = (s: string) =>
  s
    .replace(/本 App 不降级/g, '只提醒、不降级')
    .replace(/本 App 照通书/g, '本单照通书')
    .replace(/这天（满、平、收、建这类日子）算「黑道」；和上面的黄道黑道是两套说法/g, '满、平、收、建这类日子也叫「黑道」（与常说的黄道黑道不是一回事）')
    .replace(/这天算「黑道」（和上面的黄道黑道是两套说法）/g, '这天也叫「黑道」（与常说的黄道黑道不是一回事）')
    .replace(/；和上面的黄道黑道是两套说法/g, '（与常说的黄道黑道是两套说法）')
    .replace(/（和上面的黄道黑道是两套说法）/g, '（与常说的黄道黑道是两套说法）');
/** 造葬：凶星后果不细说（第四轮 G-32：家里刚出事，「一年内有丧事、血光」太吓人）；吉星（煞贡等）不动（第五轮 G-32：曾把「三年内升官」改成「不利」）。 */
const soften = (s: string) => (/吉星/.test(s) ? s : s.replace(/(碰上它)，[^；。）]*/g, '$1不利'));
/** 婚嫁：吉星「三年内升官或添田宅」不对题（第五轮 G-32 n1），只说能化解不吉。 */
const unBuild = (s: string) => s.replace(/。古书说做大事碰上它，三年内升官或添田宅/g, '');
/** 建除「黑道」那条：这件事《玉匣记》正宜这一日（如开张宜满日）时补一句（第五轮 G-37 u5）。 */
const heidaoFor = (d: Pick<Judged, 'reasons' | 'jianchu'>) => (c: string) =>
  /也叫「黑道」/.test(c) && d.reasons.some((r) => r.startsWith(`${d.jianchu}日，`)) ? `${c}；不过《玉匣记》这件事正宜「${d.jianchu}」日，两句并存，等级已合看` : c;
const isMinnan = (c: string) => /闽台|黄鞋/.test(c);
const DALI = '女命行嫁大利月出《玉匣记》';
/** 留意的整理（第四轮 G-02）：大利月两说只在用事开头说一次；「时辰不要选 X 时」合成一句；闽台通书、只提醒不降级的另收起来。 */
function sortCautions(cs: string[]): { main: string[]; minnan: string[] } {
  const ps = cs.filter((c) => !c.startsWith(DALI)).map((c) => proSay(plainCaution(c)));
  const ban = ps.map((c) => /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/.exec(c)).filter((x): x is RegExpExecArray => !!x);
  const rest = ps.filter((c) => !/时辰不要选\S时，否则/.test(c));
  return {
    // 第五轮 G-31：同一个时辰的几样合在一个括号里
    main: [...(ban.length ? [`这天时辰不要选${[...new Set(ban.map((x) => x[1]))].map((z) => `${z}时（${[...new Set(ban.filter((x) => x[1] === z).map((x) => x[2]))].join('、')}）`).join('、')}（按《剋择讲义》看新人的出生年）`] : []), ...rest.filter((c) => !isMinnan(c))],
    minnan: rest.filter(isMinnan),
  };
}
/** 手打、点选的时辰都认繁体「時」（第四轮 G-28）。 */
const normHour = (h: string) => h.replace(/時/g, '时').replace(/點/g, '点');
const hourZhi = (h: string) => /([子丑寅卯辰巳午未申酉戌亥])时/.exec(normHour(h))?.[1];
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
/** 定稿时间：本机时间，写成「2026年12月8日 11:00」（第四轮 G-58：不用 zh-CN 的 2026/12/8 11:00:00）。 */
const atText = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/** 标哪里的假日：和选日子同一个设置（记过就用记的，没记过按浏览器地区；第四轮 G-43）。 */
function holRegion(): HolidayRegion | '' {
  try {
    const s = JSON.parse(localStorage.getItem('huangli.holiday') || 'null');
    if (s === '' || ['cn', 'hk', 'tw', 'sg', 'my', 'us'].includes(s)) return s;
  } catch {
    /* 读不到按地区 */
  }
  const r = typeof navigator === 'undefined' ? null : fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language]);
  return r === 'CN' ? 'cn' : r === 'HK' || r === 'MO' ? 'hk' : r === 'TW' ? 'tw' : r === 'SG' ? 'sg' : r === 'MY' ? 'my' : '';
}
/** 接口 400 是日期超出可查范围，不是连不上。 */
// 断网直说是网络的事（第五轮 M-04，同选日子）
const errText = (e: unknown, what: string) => (/ 400$/.test(String((e as Error)?.message ?? e)) ? '超出可查范围（可查到 2099 年 12 月）' : netText(e, what));
const LAST_MONTH = MAX_DAY.slice(0, 7);
const FIRST_MONTH = '1901-01';
const clampMonth = (m: string) => (m > LAST_MONTH ? LAST_MONTH : m < FIRST_MONTH ? FIRST_MONTH : m);

type Judged = AlmanacJudgedData;

/** 每个生肖对应的五个生年干支（地支同、天干隔二）。 */
const GZ_OF: Record<string, string[]> = Object.fromEntries(ZODIAC.map((z, i) => [z.zhi, [0, 1, 2, 3, 4].map((k) => '甲乙丙丁戊己庚辛壬癸'[(i % 2) + 2 * k] + z.zhi)]));
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 干支对应的公历年（1924–今年，立春前出生的算上一年；第三轮 m5：只写干支容易选错）。 */
const gzYears = (gz: string) => {
  const i = [...Array(60).keys()].find((k) => GAN[k % 10] + ZHI[k % 12] === gz) ?? 0;
  return [...Array(3).keys()].map((k) => 1924 + i + 60 * k).filter((y) => y <= new Date().getFullYear());
};

/**
 * 取不到时：先自动再取一次（WebKit 偶发请求失败，第五轮 M-04 k14、k23、m3），还不行给「重试」按钮；连上网也再取。
 * 返回 tries（放进取数的依赖里）与 retry。
 */
function useRetry(key: string | null, failed: boolean) {
  const [tries, setTries] = useState(0);
  const auto = useRef<string | null>(null);
  useEffect(() => {
    if (!failed || !key) return;
    const on = () => setTries((n) => n + 1);
    window.addEventListener('online', on);
    let t: ReturnType<typeof setTimeout> | undefined;
    if (auto.current !== key) {
      auto.current = key;
      t = setTimeout(on, 1500);
    }
    return () => {
      window.removeEventListener('online', on);
      clearTimeout(t);
    };
  }, [key, failed]);
  return { tries, retry: () => setTries((n) => n + 1) };
}
const RetryBtn = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick}>重试</button>;

function useRange(event: EventId | null, months: string[], couple: Couple | null, enabled: boolean, zhu?: Zhu) {
  const key = enabled && event && (event !== 'jiaqu' || couple) ? `${event}:${months.join(',')}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const [state, setState] = useState<{ key: string | null; days: Judged[] | null; error: unknown; next?: string | null }>({ key: null, days: null, error: null });
  const { tries, retry } = useRetry(key, state.key === key && !!state.error);
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(months.map((m) => fetchEvent(m, event!, couple ?? undefined, zhu))).then(
      // 第六轮 F-83：最后一个月整月没有时服务器给的「最近的好日子」，和选日子同一个
      (all: AlmanacEventAnswer[]) => live && setState({ key, days: all.flatMap((a) => a.days), error: null, next: all[all.length - 1]?.nextGood ?? null }),
      (error) => live && setState({ key, days: null, error: error ?? true }),
    );
    return () => {
      live = false;
    };
  }, [key, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...(state.key === key ? state : { key, days: null, error: null }), retry };
}

/** 坐山资料（会员）。 */
function useShan(shan: string, jian: string, months: string[], enabled: boolean) {
  const key = enabled && shan && (!SHAN_JIAN[shan] || jian) ? `${shan}:${jian}:${months.join(',')}` : null;
  const [state, setState] = useState<{ key: string | null; data: AlmanacShanAnswer | null; error: unknown }>({ key: null, data: null, error: null });
  const { tries, retry } = useRetry(key, state.key === key && !!state.error);
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchShan(shan, jian, months).then((data) => live && setState({ key, data, error: null }), (error) => live && setState({ key, data: null, error: error ?? true }));
    return () => {
      live = false;
    };
  }, [key, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...(state.key === key ? state : { key, data: null, error: null }), retry };
}

type PrintKind = 'client' | 'master';
/** 导出的文件存到本机（不上传）。 */
function saveFile(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** 出日课的地址：#/pro（委托列表）→ #/pro?c=委托号 → #/pro?c=委托号&print=client&v=版次。 */
export function proHash(c?: string, print?: { kind: PrintKind; v: number }): string {
  if (!c) return '#/pro';
  const q = new URLSearchParams({ c });
  if (print) q.set('print', print.kind), q.set('v', String(print.v));
  return `#/pro?${q}`;
}
export function parseProQuery(query: string): { c: string | null; print: { kind: PrintKind; v: number } | null } {
  const q = new URLSearchParams(query);
  const kind = q.get('print');
  const v = Number(q.get('v'));
  return { c: q.get('c'), print: (kind === 'client' || kind === 'master') && v > 0 ? { kind, v } : null };
}
/** 往下一层：新增一条历史，并在这条记录上记下上一层，浏览器「返回」即回上一层。 */
function down(hash: string) {
  const up = location.hash || '#/pro';
  location.hash = hash;
  history.replaceState({ proUp: up }, '', hash);
  window.scrollTo(0, 0);
}
/** 页面里的「返回」：是从上一层进来的就退一步（与浏览器返回一致），否则（直接打开的链接）换成上一层。 */
function up(hash: string) {
  if ((history.state as { proUp?: string } | null)?.proUp === hash) history.back();
  else location.replace(hash);
}

export function ProView({ query, entitlement, onRetryEntitlement }: { query: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const [list, setList] = useState<Commission[]>(() => loadCommissions());
  // 刚删掉的一份（可撤销）；存不下时提示（第三轮 u5、m2）
  const [trash, setTrash] = useState<Commission | null>(null);
  const [saveErr, setSaveErr] = useState(false);
  const route = parseProQuery(query);
  const open = list.find((c) => c.id === route.c) ?? null;
  const update = (c: Commission) => {
    setSaveErr(!saveCommission(c));
    setList(loadCommissions());
  };
  const remove = (c: Commission) => {
    deleteCommission(c.id);
    setTrash(c);
    setList(loadCommissions());
    up(proHash());
  };
  const saveErrNote = saveErr && <p className="pro-warn" role="alert">这台设备的存储空间满了，刚才的改动没能存下。请先删掉不用的旧委托再试。</p>;
  // 换机：导出成文件存在本机、在新设备上导入（第三轮 G-32）；不上传
  const [ioMsg, setIoMsg] = useState('');
  const doExport = () => {
    saveFile(exportText(list), `huangli-weituo-${ymd(new Date())}.json`);
    setIoMsg(`已导出 ${list.length} 份委托。`);
  };
  // 同号的先不覆盖；要覆盖再点一次（第四轮 G-26）
  const [dup, setDup] = useState<{ text: string; newer?: string[] } | null>(null);
  const doImport = async (text: string | undefined, overwrite = false) => {
    if (text === undefined) return;
    const r = importText(text, overwrite);
    setDup(r?.ok && r.skipped && !overwrite ? { text, newer: r.newer } : null);
    setIoMsg(!r ? '这个文件不是出日课导出的委托文件，没有导入。' : !r.ok ? '这台设备的存储空间满了，没能导入。' : `导入 ${r.added} 份委托${r.skipped ? `；本机已有同号的 ${r.skipped} 份，没有覆盖` : ''}${r.bad ? `；${r.bad} 份认不出，没有导入` : ''}。`);
    setList(loadCommissions());
  };
  // 第五轮 G-65：新建了什么都没填就退出的，不留一份空委托
  useEffect(() => {
    if (route.c) return;
    const blank = loadCommissions().filter(isBlank);
    if (blank.length) blank.forEach((b) => deleteCommission(b.id)), setList(loadCommissions());
  }, [route.c]);
  const start = (type: KeTypeId) => {
    const now = new Date();
    const c = newCommission(type, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, now);
    update(c);
    down(proHash(c.id));
  };
  if (open)
    return (
      <CommissionView
        key={open.id}
        c={open}
        onChange={update}
        onBack={() => {
          setList(loadCommissions());
          up(proHash());
        }}
        printing={route.print}
        onPrint={(p) => (p ? down(proHash(open.id, p)) : up(proHash(open.id)))}
        onDelete={remove}
        saveErrNote={saveErrNote}
        entitlement={entitlement}
        onRetryEntitlement={onRetryEntitlement}
      />
    );
  return (
    <div className="pro-page">
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">职业择日师 · 委托与日课</p>
          {/* 页面要有 h1（第四轮 L-39） */}
          <h1>出日课</h1>
        </div>
      </header>
      <p className="pro-intro">一次排好几件事的日子（如纳采、安床、嫁娶），分别筛日、比较候选、定日定时、定稿，打印成日课表。择日师傅给客户出单用；家里、公司要一张单子把几件事排在一起的也可以用，勾「家用版」，馆号、署名不必填。只看一件事，直接在「选日子」里选事项即可。</p>
      {saveErrNote}
      {trash && (
        <p className="pro-undo" role="status">
          已删除委托「{trash.client || KE_TYPES[trash.type].label} · {trash.id}」。
          <button type="button" onClick={() => (update(trash), setTrash(null))}>撤销</button>
        </p>
      )}
      <div className="pro-start">
        {/* 第五轮 G-60：小字和里面的用事同一叫法 */}
        {(Object.keys(KE_TYPES) as KeTypeId[]).map((t) => (
          <button key={t} type="button" onClick={() => start(t)}>新建{KE_TYPES[t].label}<small>{[...KE_TYPES[t].items.map((i) => i.label), ...(t === 'zaozang' ? ['坐山资料'] : [])].join(' · ')}</small></button>
        ))}
      </div>
      {list.length > 0 && (
        <section className="pro-list">
          <h3>本机保存的委托（{list.length}）</h3>
          {list.length > MANY_COMMISSIONS && <p className="pro-warn">本机已存 {list.length} 份委托，超过 {MANY_COMMISSIONS} 份。设备空间有限，存满了新的改动会存不下；建议把用不着的旧委托打印存档后删掉。</p>}
          <ul>
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => down(proHash(c.id))}>
                  <b>{KE_TYPES[c.type].label} · {c.id}</b>
                  <small>{c.client ? `${c.client} · ` : ''}{c.finals.length ? `已定稿 第${c.finals.length}版` : '未定稿'}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="pro-io">
        <h3>换机：导出、导入委托</h3>
        <p className="pro-why">导出的文件存在这台设备上，含客户称呼、生日等资料，请妥善保管；在新设备上导入即可接着用。本机已有同号的委托默认不覆盖。只给同行一份的，打开那份委托在最下面「导出这一份」。</p>
        {list.length > 0 && <button type="button" onClick={doExport}>导出全部委托</button>}
        <label>
          导入委托文件
          <input type="file" accept=".json,application/json" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; doImport(await f?.text()); }} />
        </label>
        {ioMsg && <p role="status">{ioMsg}</p>}
        {/* 第五轮 G-46：本机的定稿版本比导入的多，覆盖会丢掉，先说 */}
        {dup?.newer && <p className="pro-warn" role="alert">本机的 {dup.newer.join('、')} 定稿版本比导入的多，覆盖会丢掉本机较新的定稿（重印要用）。不覆盖就不用点下面的键。</p>}
        {dup && <button type="button" onClick={() => doImport(dup.text, true)}>用导入的覆盖本机同号的委托</button>}
      </section>
      <p className="alm-src">委托资料只存在这台设备上，不上传。</p>
    </div>
  );
}

function CommissionView({ c, onChange, onBack, printing: printRoute, onPrint, onDelete, saveErrNote, entitlement, onRetryEntitlement }: { c: Commission; onChange: (c: Commission) => void; onBack: () => void; printing: { kind: PrintKind; v: number } | null; onPrint: (p: { kind: PrintKind; v: number } | null) => void; onDelete: (c: Commission) => void; saveErrNote: ReactNode; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const type = KE_TYPES[c.type];
  // 可查到 2099-12：起始月截到范围内，往后超出的月份不查（AI 用户 u5）
  const from = clampMonth(c.from);
  const months = useMemo(() => Array.from({ length: c.months }, (_, i) => shiftMonth(from, i)).filter((m) => m <= LAST_MONTH), [from, c.months]);
  const cut = months.length < c.months;
  const needs = neededInputs(c);
  const member = entitlement === 'member';
  const [jia] = useJia();
  const [askDel, setAskDel] = useState(false);
  const printV = printRoute && c.finals.find((v) => v.version === printRoute.v);
  const set = (patch: Partial<Commission>) => onChange({ ...c, ...patch });
  const dateOf = (id: string) => (c.items.includes(id) ? c.choices[id]?.date : undefined);
  const setChoice = (id: string, patch: Partial<Commission['choices'][string]>) => set({ choices: { ...c.choices, [id]: { ...c.choices[id], ...patch } } });
  // 每项用事的范围判语（hooks 次序固定：按类型的全部项目各调一次）。
  // 第五轮 G-14、G-22：只知一方生肖的也发（同选日子）：嫁娶先按这一方挑，纳采、安床去掉冲这一方的日子
  const couple: Couple | null = coupleOf(c.couple);
  const fen = fenOf(c);
  const zhuGz = gzOfBirth(c, 'zhu');
  const nvGz = isZhai(c.type) ? gzOfBirth(c, 'nv') : undefined;
  // 坐山与主命（1.20.0，D-0018）：与选日子「我家」同一套规则；安葬用坟的坐山（fen），其余用房子、店门的坐山；入宅另带女主人生年（zhu.nv）
  // 造葬：竖造看宅主、安葬看亡者或主祭（第四轮 G-36）；以女主人为主时换位（第四轮 G-27；第五轮裁决 27、47：入宅、安门、装修开工都换，同「我家」以妻子为主）
  // 安床、安灶本来就以女主人为主（服务器先看 nv），不换（同选日子 services/jia.ts zhuFor）
  const swapOf = (it: KeItemDef) => isZhai(c.type) && !!c.nvLead && it.id !== 'anchuang' && it.id !== 'anzao' && !!zhuGz && !!nvGz;
  const zhuOfItem = (it: KeItemDef): Zhu | undefined => {
    if (it.ruleEvent === 'jiaqu') return undefined;
    // 1.26.0（D-0022 第 18 点）：婚嫁日课的纳采、安床，填了新人生年就按新人生年（新郎为主、新娘为女主人），和选日子「我家」准备结婚那一对同一套
    if (c.type === 'marriage' && (it.ruleEvent === 'dinghun' || it.ruleEvent === 'anchuang') && (couple?.groomGz || couple?.brideGz)) {
      const z: Zhu = { gz: couple.groomGz, nv: couple.brideGz, shan: c.shan?.shan || undefined };
      return z.gz ? z : { ...z, gz: z.nv, nv: undefined };
    }
    const gz = it.ruleEvent === 'anzang' ? wangGzOf(c) : c.type === 'zaozang' && !c.items.includes('shuzao') ? undefined : zhuGz;
    // 1.27.0（D-0023 第 6 点）：填了亡者生日的按亡者看（wang：冲生肖的安葬降一等）；只填主祭的人的，冲主祭只提醒
    const wang = it.ruleEvent === 'anzang' && !!c.wangBirth && !!gz;
    const z: Zhu = { ...(wang ? { wang: gz } : { gz: swapOf(it) ? nvGz : gz }), ...(nvGz ? { nv: swapOf(it) ? zhuGz : nvGz } : {}), ...(it.ruleEvent === 'anzang' ? { fen: fen?.shan || undefined } : { shan: c.shan?.shan || undefined }) };
    return z.gz || z.nv || z.shan || z.fen || z.wang ? z : undefined;
  };
  // 某一项点了「往后看」：只这一项改看那几个月（第三轮 m2：不改整份委托的起始月）
  // 第五轮 G-07、裁决 37：没单独改起始月的，从排在前面、已定的最晚那一项的日子那个月起看；宝宝日课从满月、百日那个月起看
  const followOf = (it: KeItemDef): { month: string; after: string } | undefined => {
    const b = candBound(c, it.id, dateOf);
    const bb = c.type === 'baobao' && it.id === 'bairi' ? babyDays(c) : null;
    const f = bb && (!b || bb.bairi > b.date) ? { date: bb.bairi, label: `百日（${md(bb.bairi)}）` } : b;
    return f && f.date.slice(0, 7) > from ? { month: clampMonth(f.date.slice(0, 7)), after: f.label } : undefined;
  };
  const monthsOf = (it: KeItemDef) => {
    const f = c.choices[it.id]?.from;
    if (f) return Array.from({ length: c.months }, (_, i) => shiftMonth(clampMonth(f), i)).filter((m) => m <= LAST_MONTH);
    const fo = followOf(it);
    return fo ? Array.from({ length: c.months }, (_, i) => shiftMonth(fo.month, i)).filter((m) => m <= LAST_MONTH) : months;
  };
  // 定的日子不在所看的月份里（师傅自定，或改了起始月）：另取那一个月的判语（同一个接口；第三轮 G-01）
  const extraOf = (it: KeItemDef) => {
    const m = c.choices[it.id]?.date?.slice(0, 7);
    return m && !monthsOf(it).includes(m) ? [m] : [];
  };
  const ranges = type.items.map((it) => ({
    it,
    zhu: zhuOfItem(it),
    months: monthsOf(it),
    r: useRange(it.ruleEvent, monthsOf(it), couple, member && c.items.includes(it.id), zhuOfItem(it)), // eslint-disable-line react-hooks/rules-of-hooks
    extra: useRange(it.ruleEvent, extraOf(it), couple, member && c.items.includes(it.id) && extraOf(it).length > 0, zhuOfItem(it)), // eslint-disable-line react-hooks/rules-of-hooks
  }));
  const shanMonths = [...new Set(ranges.filter((x) => x.it.needs.includes('shan')).flatMap((x) => x.months))].sort();
  const houseState = useShan(c.shan?.shan ?? '', c.shan?.jian ?? '', shanMonths, member && c.type === 'zaozang' && c.items.includes('shuzao'));
  const fenState = useShan(fen?.shan ?? '', fen?.jian ?? '', shanMonths, member && c.type === 'zaozang' && c.items.includes('anzang'));
  const judgedOf = (itemId: string, date: string) => {
    const x = ranges.find((y) => y.it.id === itemId);
    return x?.r.days?.find((d) => d.date === date) ?? x?.extra.days?.find((d) => d.date === date) ?? null;
  };
  const problems = finalizeProblems(c);
  const warns = orderWarnings(c.type, dateOf, !!c.home);
  // 定的日子冲到新人、主事人（第四轮 G-08、G-18）：定稿前和先后次序一起再确认一次（G-13 n1）
  const chongs = type.items.flatMap((it) => {
    const d = c.items.includes(it.id) ? c.choices[it.id]?.date : undefined;
    const j = d ? judgedOf(it.id, d) : null;
    return j ? [...chongWho(c, it.id, j.ganzhi).map((w) => `${it.label}定在${md(d!)}（${j.ganzhi}日），这天冲${w}`), ...chongFamilyOf(c, j.ganzhi).map((w) => `${it.label}定在${md(d!)}（${j.ganzhi}日），这天冲家里的${w}（只提醒）`)] : [];
  });
  const noHour = type.items.filter((it) => c.items.includes(it.id) && c.choices[it.id]?.date && !c.choices[it.id]?.hour?.trim()).map((it) => it.label);
  const [sure, setSure] = useState('');
  const askSure = [...warns.map((w) => w.text), ...chongs].join('|');
  const allLoaded = ranges.every(({ it, r }) => !c.items.includes(it.id) || !it.ruleEvent || (!!r.days && (!c.choices[it.id]?.date || !!judgedOf(it.id, c.choices[it.id]!.date!))));
  // 内容和上一版一样就不再出新版（第三轮 u1、m2）
  const next = !problems.length && allLoaded ? finalize(c, judgedOf) : null;
  const last = c.finals[c.finals.length - 1];
  const unchanged = !!(next && last && sameFinal(next.finals[next.finals.length - 1], last));
  const doFinal = () => next && !unchanged && (!askSure || sure === askSure) && onChange(next);
  // 从「我家」带入（第三轮 u5：店铺与店主生日）：每一套都列出、写明套名（第四轮 G-29）；婚嫁带两人的生肖与生年（G-04）；
  // 入宅两个人都带：丈夫是宅主、妻子是女主人，以妻子为主的勾上「以女主人为主」（G-27）。在外地出生的先换成北京时间（O-04②）。
  const sets: Jia[] = useMemo(() => { const s = loadStore().sets; return s.length ? s : Object.keys(jia).length ? [jia] : []; }, [jia]);
  // 第五轮 G-59：入宅、装修入伙先列新房（同选日子默认按新房）
  const placesOf = (j: Jia) => {
    const ps = [...(j.shan && !j.noHouse ? [{ name: '房子', shan: j.shan }] : []), ...(j.places ?? [])];
    const nw = newHomeOf(j);
    return isZhai(c.type) ? [...ps.filter((p) => p === nw), ...ps.filter((p) => p !== nw)] : ps;
  };
  const animalOf = (gz?: string) => ZODIAC.find((z) => z.zhi === gz?.[1])?.animal;
  const jiaOpts = sets.flatMap((j, si) => {
    const name = j.name || '我家';
    const [zb] = bjOf(j, wifeLead(j));
    if (c.type === 'marriage') {
      const [g, b] = [birthGz(...bjOf(j)), birthGz(...bjOf(j, true))];
      const [na, nv] = jiaNames(j);
      return !j.single && g && b ? [{ v: `${si}:m`, t: `${name}：${na}属${animalOf(g)}、${nv}属${animalOf(b)}，带生年` }] : [];
    }
    // 宝宝日课（第五轮裁决 38）：带孩子的生日
    if (c.type === 'baobao') return (j.kids ?? []).flatMap((k, ki) => (/^\d{4}-\d{2}-\d{2}$/.test(k.birth) ? [{ v: `${si}:k${ki}`, t: `${name}：${k.name || '孩子'}（${dateLabel(k.birth).replace(/（.*$/, '')}出生）` }] : []));
    return [
      // 第五轮 B-34：名字带「新」的（新房、新铺）排前面，和选日子搬家默认按新房一致；现住的写明「房子（现住）」
      ...(c.type !== 'zaozang' ? placesOf(j).map((p, pi) => ({ v: `${si}:${pi}`, t: `${name}：${p.name === '房子' && j.places?.length ? '房子（现住）' : p.name}（坐${p.shan}山）${zb ? '，带生日' : ''}`, n: p === newHomeOf(j) })).sort((a, b) => Number(b.n) - Number(a.n)).map(({ v, t }) => ({ v, t })) : []),
      ...(zb ? [{ v: `${si}:-1`, t: `${name}：只带生日` }] : []),
    ];
  });
  const fromJia = (v: string) => {
    const [si, pi] = v.split(':');
    const j = sets[Number(si)];
    if (!j) return;
    if (pi.startsWith('k')) {
      const k = j.kids?.[Number(pi.slice(1))];
      if (!k) return;
      const family = familyGz(j, ymd(new Date())).filter(([n, gz]) => !(n === (k.name || '孩子') && gz === birthGz(k.birth))).map(([name, gz]) => ({ name, gz }));
      set({ zhuBirth: k.birth, zhuTime: k.time, zhuTz: undefined, family: family.length ? family : undefined });
      return;
    }
    if (pi === 'm') {
      const [g, b] = [birthGz(...bjOf(j)), birthGz(...bjOf(j, true))];
      const [na, nvn] = jiaNames(j);
      const family = familyGz(j, ymd(new Date())).filter(([n]) => n !== na && n !== nvn).map(([name, gz]) => ({ name, gz }));
      if (g && b) set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), bride: b[1], groom: g[1], brideGz: b, groomGz: g }, family: family.length ? family : undefined, pregnant: j.pregnant || undefined });
      return;
    }
    const p = Number(pi) >= 0 ? placesOf(j)[Number(pi)] : null;
    const two = isZhai(c.type) && !j.single;
    // 第五轮 G-16：孩子、长辈和没当宅主、女主人的那一位，只提醒冲不冲
    const [na, nvn] = jiaNames(j);
    const used = new Set(two ? [na, nvn] : [wifeLead(j) ? nvn : na]);
    const family = familyGz(j, ymd(new Date())).filter(([n]) => !used.has(n)).map(([name, gz]) => ({ name, gz }));
    // 第四轮 O-11：生日、时刻照「我家」原样带入，出生地一起带，算生年时才换成北京时间（亡者没有出生地一栏，仍先换好）
    const raw = (nv: boolean) => (nv ? { birth: j.nvBirth, time: j.nvTime, tz: j.nvTz } : { birth: j.birth, time: j.time, tz: j.tz });
    const z = raw(two ? false : wifeLead(j));
    const n = raw(true);
    const [wb, wt] = bjOf(j, two ? false : wifeLead(j));
    // 第五轮 G-23：已填的亡者生日不覆盖
    const who = c.type === 'zaozang' && !c.items.includes('shuzao') ? (c.wangBirth ? {} : { wangBirth: wb, wangTime: wt }) : { zhuBirth: z.birth, zhuTime: z.time, zhuTz: z.tz };
    set({ ...(p ? { shan: { shan: p.shan, jian: '' } } : {}), ...who, ...(two ? { nvBirth: n.birth, nvTime: n.time, nvTz: n.tz, nvLead: wifeLead(j) || undefined } : {}), family: family.length ? family : undefined, pregnant: j.pregnant || undefined });
  };
  // 第五轮 G-24：坐山写白话（朝哪边）；坟的坐山可以选「不知道」（同选日子）
  const shanSelect = (label: string, value: Shan | null | undefined, onPick: (s: Shan) => void, grave = false) => (
    <>
      <label>
        <span>{label}</span>
        <select value={value?.shan ?? ''} onChange={(e) => onPick({ shan: e.target.value, jian: '' })}>
          <option value="">{grave ? `不知道（坐山待${c.home ? '' : '师傅'}定，先不按坐山筛）` : '请选择'}</option>
          {SHAN_24.map((x) => <option key={x} value={x}>坐{x}山（{grave ? '坟' : '大门'}朝{menXiang(x).dir}）</option>)}
        </select>
      </label>
      {value?.shan && SHAN_JIAN[value.shan] && (
        <label>
          <span>{label}：兼向</span>
          <select value={value.jian} onChange={(e) => onPick({ shan: value.shan, jian: e.target.value })}>
            <option value="">请选择</option>
            {SHAN_JIAN[value.shan].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
      )}
    </>
  );
  const birthInputs = (label: string, k: 'zhu' | 'nv' | 'wang') => (
    <div className="pro-pair">
      <label>
        <span>{label}</span>
        <input type="date" value={c[`${k}Birth`] ?? ''} onChange={(e) => set({ [`${k}Birth`]: e.target.value || undefined })} />
        <ZhDate value={c[`${k}Birth`]} />
      </label>
      <label>
        <span>出生时刻（选填，立春当天出生的要填）</span>
        <input type="time" value={c[`${k}Time`] ?? ''} disabled={!c[`${k}Birth`]} onChange={(e) => set({ [`${k}Time`]: e.target.value || undefined })} />
      </label>
      {/* 第五轮 G-33、G-83：写明是谁的出生地；亡者、主祭也可选 */}
      <BirthPlace who={k === 'nv' ? '女主人' : k === 'wang' ? '亡者或主祭' : c.type === 'zaozang' ? '宅主' : zhaiNames(c)[0]} date={c[`${k}Birth`]} time={c[`${k}Time`]} tz={c[`${k}Tz`]} onTz={(v) => set({ [`${k}Tz`]: v })} />
    </div>
  );
  if (printRoute && printV) return <PrintSheet c={c} v={printV} kind={printRoute.kind} onClose={() => onPrint(null)} onStyle={(red) => set({ sheet: red ? 'red' : undefined })} />;
  return (
    <div className="pro-page">
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">{type.label} · 委托 {c.id}</p>
          <h2>{c.client || '新委托'}</h2>
        </div>
        <button type="button" className="pro-back" onClick={onBack}>‹ 全部委托</button>
      </header>
      {saveErrNote}

      <section className="pro-card">
        <h3>一、委托资料</h3>
        <div className="pro-form">
          {/* 第四轮 G-05：家用版馆号、署名选填，客户单不印择日师、盖章处 */}
          <label className="pro-check pro-wide"><input type="checkbox" checked={!!c.home} onChange={(e) => set({ home: e.target.checked || undefined })} />家用版（自家、公司自用：馆号、署名选填，客户单不印择日师、盖章处）</label>
          <label><span>{c.home ? '抬头（选填，例：某家）' : '馆号'}</span><input value={c.office} onChange={(e) => set({ office: e.target.value })} placeholder={c.home ? '可留空' : '例：某某堂'} /></label>
          <label><span>{c.home ? '经办人（选填，只印在核对单上）' : '师傅署名'}</span><input value={c.master} onChange={(e) => set({ master: e.target.value })} placeholder={c.home ? '可留空' : '例：某师傅'} /></label>
          <label><span>馆址（选填，印在客户单上）</span><input value={c.addr ?? ''} onChange={(e) => set({ addr: e.target.value })} placeholder="例：某某路某号" /></label>
          <label><span>电话（选填，印在客户单上）</span><input type="tel" value={c.phone ?? ''} onChange={(e) => set({ phone: e.target.value })} /></label>
          <label><span>客户称呼</span><input value={c.client} onChange={(e) => set({ client: e.target.value })} placeholder="可留空" /></label>
          <label className="pro-check"><input type="checkbox" checked={c.print.client} onChange={(e) => set({ print: { ...c.print, client: e.target.checked } })} />打印客户称呼</label>
          {needs.has('couple') && (
            <>
              {(['bride', 'groom'] as const).map((k) => {
                const who = k === 'bride' ? '女方' : '男方';
                const z = c.couple?.[k] ?? '';
                const gzKey = k === 'bride' ? 'brideGz' : 'groomGz';
                const cp = c.couple ?? { bride: '', groom: '' };
                return (
                  <div key={k} className="pro-pair">
                    <label>
                      <span>{who}生肖</span>
                      <select value={z} onChange={(e) => set({ couple: { ...cp, [k]: e.target.value, [gzKey]: '' } })}>
                        <option value="">请选择</option>
                        {ZODIAC.map((x) => <option key={x.zhi} value={x.zhi}>属{x.animal}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>{who}生年（选填）</span>
                      <select value={c.couple?.[gzKey] ?? ''} disabled={!z} onChange={(e) => set({ couple: { ...cp, [gzKey]: e.target.value } })}>
                        <option value="">不填</option>
                        {/* 按出生年排、年份写在前面（第四轮 G-55：只看干支容易点错） */}
                        {z && [...GZ_OF[z]].sort((a, b) => Math.max(0, ...gzYears(b)) - Math.max(0, ...gzYears(a))).map((gz) => <option key={gz} value={gz}>{[...gzYears(gz)].reverse().join('、') || '—'} 年生（{gz}年）</option>)}
                      </select>
                    </label>
                  </div>
                );
              })}
              <label className="pro-check"><input type="checkbox" checked={c.print.couple} onChange={(e) => set({ print: { ...c.print, couple: e.target.checked } })} />打印双方生肖</label>
              {/* 第四轮 G-35：与选日子同一对勾选（《玉匣记》「无翁姑或父母者不忌」） */}
              <label className="pro-check"><input type="checkbox" checked={!!c.couple?.noWengGu} onChange={(e) => set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), noWengGu: e.target.checked || undefined } })} />男方父母（公婆）已不在</label>
              <label className="pro-check"><input type="checkbox" checked={!!c.couple?.noFumu} onChange={(e) => set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), noFumu: e.target.checked || undefined } })} />女方父母已不在</label>
              <p className="pro-why">生肖主要用于「嫁娶」一项（女命行嫁月、当梁勾绞、本命冲穿）；纳采、安床只避开冲新郎或新娘生肖的日子。生年干支（立春为界）选填：填了加看《剋择讲义》六十女逐日判语、本命羊刃与禄贵马空亡等提示，只提醒、不改吉凶。</p>
            </>
          )}
          {jiaOpts.length > 0 && (
            <label>
              <span>从「我家」带入（选填）</span>
              <select value="" onChange={(e) => e.target.value && fromJia(e.target.value)}>
                <option value="">不带入</option>
                {jiaOpts.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
              </select>
            </label>
          )}
          {(c.type === 'marriage' || isZhai(c.type)) && <label className="pro-check"><input type="checkbox" checked={!!c.pregnant} onChange={(e) => set({ pregnant: e.target.checked || undefined })} />家有孕妇（安床、安灶碰上这个月胎神在床、在灶时提醒）</label>}
          {c.type === 'zaozang' && c.items.includes('shuzao') && shanSelect('房子坐山（竖造）', c.shan, (s) => set({ shan: s }))}
          {c.type === 'zaozang' && c.items.includes('anzang') && shanSelect('坟的坐山（安葬；选填）', fen, (s) => set({ fen: s.shan ? s : null }), true)}
          {needs.has('shan') && <p className="pro-why">候选日按坐山筛（与选日子「我家」同一套规则）；竖造看房子、安葬看坟，两处不是同一座山时分开选。另照录两部通书的坐山表（《永吉通书》卷八、《剋择讲义》二十四山总局）供师傅对照。</p>}
          {/* 第四轮 A-10：没带生日时，和选日子（按「我家」加判过）的等级可能不同，要说清 */}
          {/* 第五轮 G-23：造葬按勾的那几项看填了谁 */}
          {/* 第五轮裁决 37（G-57）：只说怎么挑的，不说「两边等级不同」吓人 */}
          {c.type !== 'marriage' && (c.type === 'zaozang' ? (c.items.includes('shuzao') && !zhuGz) || (c.items.includes('anzang') && !wangGzOf(c)) : !zhuGz) && <p className="pro-why">没填{c.type === 'zaozang' ? [c.items.includes('shuzao') && !zhuGz && '宅主', c.items.includes('anzang') && !wangGzOf(c) && '亡者或主祭'].filter(Boolean).join('、') : zhuWho(c.type)}生日：现在只按日子本身挑{c.type === 'baobao' ? '（满月前的日子也算在内）' : ''}。填了生日或从「我家」带入，会再按出生年看冲合{c.type === 'baobao' ? '、从满月那天起挑' : ''}，和「选日子」按「我家」挑的一样。</p>}
          {(isZhai(c.type) || isShop(c.type)) && (
            <label>
              <span>{isShop(c.type) ? '店门' : '大门'}朝向（选填）</span>
              <select value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: e.target.value ? { shan: e.target.value, jian: '' } : null })}>
                <option value="">不看朝向</option>
                {SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]).map((x) => <option key={x} value={x}>{isShop(c.type) ? '店门' : '大门'}朝{menXiang(x).dir}（坐{x}山）</option>)}
              </select>
            </label>
          )}
          {(isZhai(c.type) || isShop(c.type) || c.type === 'baobao' || (c.type === 'zaozang' && c.items.includes('shuzao'))) && birthInputs(c.type === 'zaozang' ? '宅主生日（竖造；选填）' : isShop(c.type) ? '店主生日（选填）' : c.type === 'baobao' ? '宝宝生日（选填；满月、百日按它推）' : `${zhaiNames(c)[0]}生日（选填）`, 'zhu')}
          {c.type === 'zaozang' && c.items.includes('anzang') && birthInputs('亡者或主祭的人生日（安葬；选填）', 'wang')}
          {isZhai(c.type) && birthInputs(c.nvLead ? '女主人生日（选填；以女主人为主）' : '女主人生日（选填；安床、安灶以女主人为主，入宅兼看）', 'nv')}
          {/* 第五轮裁决 27、47：以女主人为主时，宅主就是女主人，入宅、安门、装修开工都按她看；从「我家」带入时照「以谁为主」勾好 */}
          {isZhai(c.type) && c.zhuBirth && c.nvBirth && (
            <label className="pro-check"><input type="checkbox" checked={!!c.nvLead} onChange={(e) => set({ nvLead: e.target.checked || undefined })} />以女主人为主（女主人当宅主，各项按她的出生年看；男主人只避冲）</label>
          )}
          <label>
            <span>从哪个月起</span>
            <input type="month" min={FIRST_MONTH} max={LAST_MONTH} value={c.from} onChange={(e) => e.target.value && set({ from: clampMonth(e.target.value) })} />
          </label>
          <label>
            <span>看几个月</span>
            <select value={c.months} onChange={(e) => set({ months: Number(e.target.value) })}>
              {/* 第五轮裁决 37（G-53）：最多看 6 个月 */}
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} 个月</option>)}
            </select>
          </label>
          {cut && <p className="pro-why">可查到 2099 年 12 月，再往后的月份不列。</p>}
        </div>
        <fieldset className="pro-items">
          <legend>这次要择的用事</legend>
          {c.type === 'zaozang' && !c.items.length && <p className="pro-why">先勾这次要择的事：起房选「竖造」，办丧事选「安葬」。</p>}
          {type.items.map((it) => (
            <label key={it.id} className="pro-check">
              <input type="checkbox" checked={c.items.includes(it.id)} onChange={(e) => set({ items: e.target.checked ? [...c.items, it.id] : c.items.filter((x) => x !== it.id) })} />
              {it.label}
              {!it.ruleEvent && <em className="pro-pending">待考证</em>}
            </label>
          ))}
        </fieldset>
      </section>

      {entitlement !== 'member' && (
        <section className="pro-card">
          {entitlement === 'checking' && <p className="alm-state" role="status">正在确认会员资格…</p>}
          {entitlement === 'error' && <p className="alm-state is-error">会员资格暂时查不到。<button type="button" onClick={onRetryEntitlement}>重试</button></p>}
          {entitlement === 'free' && <AlmanacLock title="按用事筛日" text="筛日、比较候选、定日与定稿需要会员；委托资料可以先填好，已定稿的单子照常能打印。" />}
        </section>
      )}

      {member && c.type === 'zaozang' && c.items.includes('shuzao') && <ShanPanel state={houseState} title={c.items.includes('anzang') ? '房子的坐山资料（竖造）' : '坐山资料'} />}
      {member && c.type === 'zaozang' && c.items.includes('anzang') && (!c.items.includes('shuzao') || fenState.key !== houseState.key) && <ShanPanel state={fenState} title={c.items.includes('shuzao') ? '坟的坐山资料（安葬）' : '坐山资料'} />}

      {type.items.filter((it) => c.items.includes(it.id)).map((it, i) => {
        const x = ranges.find((y) => y.it.id === it.id)!;
        const grave = it.ruleEvent === 'anzang';
        const pick = c.choices[it.id]?.date;
        const picked = pick ? { day: judgedOf(it.id, pick), error: x.extra.error } : null;
        // 第五轮 G-15：推荐时辰、比较里「和谁相合」写实际是谁：入宅以女主人为主、安床（以女主人为主）时是女主人
        // G-63：没填生日、只有坐山的，「和你家相合」说的是坐山
        const z = x.zhu;
        const hourWho = it.ruleEvent === 'jiaqu' ? '新人' : !z?.gz && !z?.nv ? (grave ? '坟的坐山' : '坐山') : swapOf(it) || (isZhai(c.type) && ['anchuang', 'anzao'].includes(it.id) && nvGz) ? '女主人' : zhuWho(c.type, it.id);
        return <ItemPanel key={it.id} n={i + 2} it={it} c={c} hourWho={hourWho} follow={followOf(it)} bound={candBound(c, it.id, dateOf)} dateOf={dateOf} owners={ownersOf(c, it.id, swapOf(it))} picked={picked} months={x.months} placeShan={(grave ? fen : c.shan)?.shan} warns={warns.filter((w) => w.ids.includes(it.id))} onLater={(m) => setChoice(it.id, { from: m })} days={x.r.days} next={x.r.next} error={x.r.error} onRetry={x.r.retry} member={member} zhu={x.zhu} couple={couple} choice={c.choices[it.id] ?? {}} onChoice={(p) => setChoice(it.id, p)} others={ranges.filter((y) => y.it.id !== it.id && c.items.includes(y.it.id) && y.it.ruleEvent).map((y) => ({ it: y.it, days: y.r.days }))} shanDays={it.needs.includes('shan') ? (grave ? fenState.data : houseState.data) : null} />;
      })}

      <section className="pro-card">
        <h3>定稿与打印</h3>
        {problems.length > 0 ? (
          <>
            <ul className="pro-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
            {/* 第四轮 G-41：定稿键灰着时说清怎么办 */}
            {/* 第五轮 G-20：免费版看不到候选、自定日期 */}
            {problems.some((p) => p.endsWith('还没有定日')) && <p className="pro-why">{member ? `在上面各项里点「定为此日」或填「${c.home ? '自己定日期' : '师傅自定日期'}」` : '筛日、定日要开通会员；开通后在上面各项里定日'}；这次不办的事，到「一、委托资料」最下面「这次要择的用事」里取消勾选。</p>}
          </>
        ) : askSure && !unchanged ? (
          <div className="pro-warn" role="alert">
            <p>定稿前请再核对 {warns.length + chongs.length} 处：</p>
            {warns.map((w) => <p key={w.text}>· 先后次序：{w.text}</p>)}
            {chongs.map((t) => <p key={t}>· {t}{t.endsWith('（只提醒）') ? '' : `（${c.home ? '单子' : '客户单'}上的「属某某者当天宜谨慎」会和${c.home ? '家里人' : '委托人'}对上；自定日的${c.home ? '' : '客户单'}理由默认留空）`}</p>)}
            <label className="pro-check"><input type="checkbox" checked={sure === askSure} onChange={(e) => setSure(e.target.checked ? askSure : '')} />已核对，仍按现在的日子定稿（这几处会印在核对单上）</label>
          </div>
        ) : unchanged ? (
          <p className="pro-why">第 {last!.version} 版定稿之后内容没有改动，不必再定稿；要改日期、时辰或意见，改完再定稿。</p>
        ) : (
          <p className="pro-why">资料齐全。定稿会记下各用事的日期、时辰、时间基准与{noteName(c.home)}；以后规则更新，旧单仍按定稿重印。</p>
        )}
        {/* 第四轮 G-22：没选时辰的，客户单印「时辰另定」 */}
        {!problems.length && noHour.length > 0 && <p className="pro-why">{noHour.join('、')}还没选时辰：客户单上印「时辰另定」。可在各项下面点推荐的时辰带入。</p>}
        <button type="button" className="pro-final" disabled={!next || unchanged || (!!askSure && sure !== askSure)} onClick={doFinal}>
          {!c.finals.length ? '定稿' : unchanged ? `已定稿（第 ${last!.version} 版）` : `改动后定稿第 ${c.finals.length + 1} 版`}
        </button>
        {/* 第五轮 G-30：定稿键灰着，就近说为什么 */}
        {!unchanged && (problems.length > 0 ? <p className="pro-why" role="note">定稿键要等上面列的 {problems.length} 项补齐才能点。</p> : !next ? <p className="pro-why" role="note">正在取各项的判语，取到就能定稿。</p> : askSure && sure !== askSure ? <p className="pro-why" role="note">先勾上面的「已核对，仍按现在的日子定稿」，定稿键才能点。</p> : null)}
        {c.finals.length > 0 && (
          <ul className="pro-versions">
            {[...c.finals].reverse().map((v) => (
              <li key={v.version}>
                <b>第 {v.version} 版</b> · {atText(v.at)}
                {reprintNote(v) && <small className="pro-warn">{reprintNote(v)}</small>}
                <span>
                  <button type="button" onClick={() => onPrint({ kind: 'client', v: v.version })}>客户日课表</button>
                  <button type="button" onClick={() => onPrint({ kind: 'master', v: v.version })}>师傅核对单</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {askDel ? (
          <div className="pro-delask" role="alert">
            <p>要删除这份委托吗？{c.finals.length ? `已定稿的 ${c.finals.length} 版也会一起删掉。` : ''}删掉后回到委托列表，可以撤销一次。</p>
            <button type="button" className="is-danger" onClick={() => onDelete(c)}>确定删除</button>
            <button type="button" onClick={() => setAskDel(false)}>不删</button>
          </div>
        ) : (
          <button type="button" className="pro-delete" onClick={() => setAskDel(true)}>删除这份委托</button>
        )}
        {/* 第四轮 G-26：只导出这一份（给同行或换机） */}
        <button type="button" className="pro-later" onClick={() => saveFile(exportText([c]), `huangli-weituo-${c.id}.json`)}>导出这一份（存到本机）</button>
      </section>
    </div>
  );
}

function ItemPanel({ n, it, c, hourWho, follow: fo, bound, dateOf, owners, picked, months, placeShan, warns, onLater, days, next, error, onRetry, member, zhu, couple, choice, onChoice, others, shanDays }: { next?: string | null; onRetry?: () => void; n: number; it: KeItemDef; c: Commission; hourWho: string; follow?: { month: string; after: string }; bound?: { date: string; strict: boolean; label: string }; dateOf: (id: string) => string | undefined; owners: Record<string, string>; picked: { day: Judged | null; error: unknown } | null; months: string[]; placeShan?: string; warns: { text: string }[]; onLater: (from: string | undefined) => void; days: Judged[] | null; error: unknown; member: boolean; zhu?: Zhu; couple: Couple | null; choice: ItemChoice; onChoice: (p: Partial<ItemChoice>) => void; others: { it: KeItemDef; days: Judged[] | null }[]; shanDays?: AlmanacShanAnswer | null }) {
  const cn = '〇一二三四五六七八九十'[n] ?? String(n); // 第五轮 G-03：第六项也写汉字
  const home = !!c.home;
  const [cmp, setCmp] = useState<string[]>([]);
  // 第五轮 G-10：候选先列前 5 张，其余点开再列（已定的那张总列出）
  const [all, setAll] = useState(false);
  // 已经过去的日子不当候选（AI 用户 u2）
  const today = ymd(new Date());
  const grave = it.ruleEvent === 'anzang';
  // 1.23.0（F-34，D-0020）：婚嫁日课的纳采、安床也看新人——冲新郎或新娘生肖的日子不列（同嫁娶）
  // 第四轮 G-34、G-27：入宅日课也不列冲宅主、女主人生肖的日子（同婚嫁不列冲新人的；等级不改，师傅自定仍可定）
  const xphPeople: [string, string][] = [...peopleOf(c, it.id), ...(c.family ?? []).map((p) => [p.name, p.gz] as [string, string])].filter(([, g]) => !!g).map(([w, g]) => [w, g[1]]);
  const xph = (d: Judged) => (grave ? [] : xingPoHai(d.ganzhi[1], xphPeople, c.type === 'marriage' && (it.ruleEvent === 'jiaqu' || it.ruleEvent === 'dinghun') ? (it.ruleEvent === 'jiaqu' ? ['刑', '害'] : ['刑']) : []));
  // 1.27.0（D-0023 第 5 点，A-13）：入宅等日课不再隐去冲家里人的日子——冲主事的那位服务器已判不宜（不会是候选），冲另一位只提醒、照列并标冲谁
  const chongNew = (d: Judged) => c.type === 'marriage' && chongNewlywed(it.id, d.ganzhi, couple);
  const pool = (days ?? []).filter((d) => !chongNew(d));
  // 1.23.0（G-28）：安葬同一等级里，《永吉》该山本月列入的排前（不改等级）
  const yj = (d: Judged) => (grave && shanDays?.days[d.date]?.anzang ? 1 : 0);
  // 1.27.0（D-0023 第 10 点）：家有孕妇，这个月胎神在床的，安床同一等级里排后、不当最吉（不改等级）
  const taiBed = (d: Judged) => (c.pregnant && it.ruleEvent === 'anchuang' && taishenMonthWarn(d.lunarLabel, 'anchuang') ? 0 : 1);
  const prefer = grave && shanDays ? { of: yj, loss: '《永吉通书》本山本月没有列入' } : c.pregnant && it.ruleEvent === 'anchuang' ? { of: taiBed, loss: '这个月胎神在床（家有孕妇，安床排后）' } : undefined;
  // 1.26.0（D-0022 第 12 点）：安葬按离今天最近的可用日子排（等级照标）
  const urgent = !!it.ruleEvent && URGENT_SANG.has(it.ruleEvent);
  // 第六轮 G-10、F-02（D-0023 第 2、6、11 点）：这件事的时段里没有能用时辰的不当候选；丧事按最近排时冲过世的人、俗忌日不当第一张（nearFirst，同选日子）
  const good0 = urgent ? nearFirst(pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d))) : pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d)).sort(compareWith(prefer));
  // 第五轮裁决 37（G-07）：后一件的候选只列前一件定的日子之后的（宝宝的满月酒、剃胎头从满月起）；已定的那天照列
  const inBound = (d: Pick<Judged, 'date'>) => afterBound(d.date, bound) || d.date === choice.date;
  const good = good0.filter(inBound);
  const cut = good0.length - good.length;
  const needCouple = it.needs.includes('couple') && !couple;
  // 第五轮 G-14、G-22：只知一方生肖，按这一方挑，写明
  const one = c.type === 'marriage' && !!couple && !couple.bride !== !couple.groom ? (couple.bride ? ['女方', '男方'] : ['男方', '女方']) : null;
  const toggleCmp = (d: string) => setCmp((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].slice(-2)));
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const rank = useMemo(() => rankMonth(pool.filter((d) => d.date >= today && inBound(d)), c.type !== 'marriage', prefer, { byDate: urgent }), [days, today, c.type, couple?.bride, couple?.groom, shanDays, bound?.date, bound?.strict, choice.date, urgent]); // eslint-disable-line react-hooks/exhaustive-deps
  const bestDates = new Set(rank.best.map((d) => d.date));
  const skipped = pool.length < (days ?? []).length ? (days ?? []).filter((d) => d.date >= today && isGood(d) && chongNew(d)).length : 0;
  const place = { type: c.type, grave, shan: placeShan };
  const xzT = (x: string, date: string) => proXz(x, { ...place, date, owners });
  // 只知一方生肖：「只按新娘一方算」在用事开头说一次，每天不再重复
  const shown0 = shownFor(c.shan?.shan);
  const shown = (x: string) => shown0(x) && !(one && /^只按\S+一方算/.test(x));
  const tx = (s: string) => (c.type === 'zaozang' ? soften(proSay(s)) : c.type === 'marriage' ? unBuild(proSay(s)) : proSay(s));
  const later = shiftMonth(months[months.length - 1] ?? c.from, 1) <= LAST_MONTH;
  // 整年都一样的提醒（五黄、太岁冲生肖）只在开头说一次（第四轮 G-23）
  // 第五轮 G-45：候选跨了立春的，按各候选所在的年份算，写明是哪几天的；G-35：岁破、三煞合成一句；G-52：嫁娶太岁冲新人是降等的，另说
  // 嫁娶的太岁冲新人已按婚嫁降一等（见下 taisui），「只提醒，不降等」那句不再出
  const tsNote = (x: string) => it.ruleEvent === 'jiaqu' && /^太岁\S冲本命/.test(x);
  const isYearNote = (x: string) => /今年|太岁\S冲本命/.test(x);
  const notesOf = (d: Judged) => mergeNotes((d.zonghe?.xz?.notes ?? []).filter((x) => !tsNote(x)).map((x) => xzT(x, d.date)), it.id);
  const yearNotesOf = (d: Judged) => mergeNotes((d.zonghe?.xz?.notes ?? []).filter((x) => isYearNote(x) && !tsNote(x)).map((x) => xzT(x, d.date)), it.id);
  const noteDays = new Map<string, string[]>();
  for (const d of good) for (const x of yearNotesOf(d)) noteDays.set(x, [...(noteDays.get(x) ?? []), d.date]);
  const yearNotes = [...noteDays.keys()];
  const yearSay = (x: string) => { const ds = noteDays.get(x)!; return ds.length === good.length ? x : `${x}（${md(ds[0])}${ds.length > 1 ? `至${md(ds[ds.length - 1])}` : ''}的候选）`; };
  const taisui = it.ruleEvent === 'jiaqu' ? [...new Set(good.flatMap((d) => (d.zonghe?.why ?? []).filter((w) => /^今年（\S年）太岁冲/.test(w)).map((w) => w.replace(/^今年（\S年）/, `${yearGzOf(d.date)}年`).replace(/的生肖/, '').replace(/，降一等$/, `：这一年嫁娶的日子都降一等`))))] : [];
  const daliyue = (days ?? []).some((d) => d.cautions.some((x) => x.startsWith(DALI)));
  const holMod = useRemote(holRegion() ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holOf = (d: string) => (holMod ? holMod.holidayOf(d, holRegion() as HolidayRegion) : null);
  const bestTier = good.length ? tierOf(good[0]) : null;
  // 第五轮 G-09：首张的章按它的等级叫：上吉「最吉」，次吉「最好」，平「相对好一点」
  const bestSeal = rank.best.length ? (tierOf(rank.best[0]) === '上吉' ? '最吉' : tierOf(rank.best[0]) === '平' ? '相对好一点' : '最好') : '';
  // 第五轮 G-49：坐山、生日改了以后候选会变：所定日子在所看的月份里的，按现在的候选重认是不是自定
  const goodKey = good0.map((d) => d.date).join();
  useEffect(() => {
    if (!days || !choice.date || !months.includes(choice.date.slice(0, 7))) return;
    const inGood = good0.some((d) => d.date === choice.date);
    if (inGood === !!choice.custom) onChoice({ custom: inGood ? undefined : true });
  }, [days, goodKey, choice.date]); // eslint-disable-line react-hooks/exhaustive-deps
  // 候选卡；师傅自定的日子也用它（acts=false：不比较，已定）；不是候选的日子另列诸书合看的不利项（第三轮 G-01：含不宜的理由）
  const dayCard = (d: Judged, acts = true) => {
    const zh = d.zonghe && plainZonghe(d.zonghe);
    const xz = d.zonghe?.xz;
    const cau = sortCautions(d.cautions.filter(shown));
    const heed = cau.main.map(heidaoFor(d)).map(tx);
    const who = chongWho(c, it.id, d.ganzhi);
    const fam = chongFamilyOf(c, d.ganzhi);
    const clash = orderClash(c.type, it.id, d.date, dateOf);
    const hol = holOf(d.date);
    const good0 = isGood(d);
    // 大利月不当理由（G-12）；吉神在「另有」里已说的不重复（G-48）
    const bigDe = (zh?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
    const yxj = (d.level === '忌' ? [] : d.reasons.filter((r) => !isDaliyue(r))).map(plainYxj).filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); });
    return (
      <li key={d.date} id={acts ? `cand-${it.id}-${d.date}` : undefined} className={choice.date === d.date ? 'on' : ''}>
        <span className="pro-d">
          <b>{dateLabel(d.date)}</b>
          <small>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</small>
          {/* 第五轮 O-10：海外另注当地时间 */}
          {jieText(d.date) && <small>{bjLocal(jieText(d.date), d.date)}</small>}
          {/* 第四轮 G-43：标假日；清明是扫墓的日子 */}
          {/* 第五轮 G-84：节名里已有「调休」的不再加；G-36：家用版、开业签约的说法 */}
          {(hol || jieText(d.date).includes('交清明')) && <small className="c">{hol ? `${hol.name}${hol.work ? (/调休/.test(hol.name) ? '' : '（调休上班）') : '（放假）'}` : '清明'}{/清明/.test(hol?.name ?? '清明') ? `：清明是扫墓的日子${grave ? '' : `，${c.type === 'marriage' ? '办喜事' : `办「${it.label}」`}请和${home ? '家里人' : '客户'}商量`}` : ''}</small>}
          {/* 第五轮裁决 38（G-18）：嫁娶周堂，只作资料，不改等级 */}
          {it.ruleEvent === 'jiaqu' && <small>{zhouTangText(d.date, couple?.noWengGu)}</small>}
          {/* 第四轮 G-18：冲到新人、主事人的，红字写明冲谁 */}
          {who.length > 0 && <small className="c is-ygj">这天冲{who.join('、')}{c.type === 'marriage' ? (!acts && good0 ? '（这类日子不列为候选；这里的等级没有因为相冲降下来，请掂量）' : '') : good0 ? '：只作提醒，不降等' : ''}</small>}
          {/* 第五轮 G-16：冲到家里其他人（孩子、长辈）只提醒 */}
          {fam.length > 0 && <small className="c">这天冲家里的{fam.join('、')}：办大事宜谨慎（只提醒，不改等级）</small>}
          {/* 1.26.0（D-0022 第 17、41 点）：维持只避冲；刑、破、害标出来，只提醒（婚嫁、纳采的新人刑已不列、嫁娶害新人已降一等） */}
          {xph(d).length > 0 && <small className="c">这天{xph(d).join('、')}（只提醒，不改等级）</small>}
          {c.pregnant && taishenMonthWarn(d.lunarLabel, it.id) && <small className="c">{taishenMonthWarn(d.lunarLabel, it.id)}</small>}
          {/* 第五轮 C-27：候选里有今天，提醒已经过去的时辰不能用 */}
          {d.date === ymd(new Date()) && new Date().getHours() >= 17 && <small className="c">这是今天：已经{new Date().getHours() >= 21 ? '入夜' : '傍晚'}，白天的时辰都过了，要今天办的先看还剩哪些时辰。</small>}
          {/* 第五轮 G-07：和已定的几项先后反了，标出来（不删候选、不改排序） */}
          {clash.length > 0 && <small className="c">先后：这天{clash.join('、')}</small>}
          {/* 第五轮 G-79：自定的日子不是吉日，说为什么 */}
          {!acts && !good0 && d.zonghe && <small className="c">为什么是「{tierOf(d)}」：{plainBooks(d.zonghe, tierOf(d))}{d.zonghe.xz && (d.zonghe.xz.veto.length || d.zonghe.xz.minor.length) ? '；另有下面几条不利' : ''}</small>}
          {isYgj(d) && <small className="is-ygj">杨公忌日，已降一等</small>}
          {d.zonghe && <small>{plainVotes(d.zonghe)}</small>}
          {/* 第四轮 G-02 m2：否决、降等的放在前面 */}
          {/* 第六轮 F-43：朝向整年的讲究（岁破、三煞、年克、阴府）合成一句，先说对这件事的影响，不逐条摆术语 */}
          {xz && [...xz.veto, ...xz.minor].filter((x) => !/今年逢/.test(x)).map((x) => <small key={x} className="c">{xz.veto.includes(x) ? '不宜' : '降一等'}：{xzT(x, d.date)}</small>)}
          {xz && [...xz.veto, ...xz.minor].some((x) => /今年逢/.test(x)) && <small className="c">{[...xz.veto, ...xz.minor].some((x) => /今年逢/.test(x) && xz.veto.includes(x)) ? '不宜' : '降一等'}：{grave ? '坟' : c.type === 'marriage' ? '' : '房子（店门）'}的朝向这一年有整年的讲究（{[...new Set([...xz.veto, ...xz.minor].filter((x) => /今年逢/.test(x)).map((x) => (/今年逢(.+?)（/.exec(x)?.[1] ?? '').replace('年克山家', '年运克').replace('坐三煞', '三煞')))].filter(Boolean).join('、')}），这一年动工都受影响，不是这天本身不好</small>}
          {d.level === '忌' ? <small className="c">《玉匣记》说不宜的原因：{d.ji.map((x) => tx(plainYxj(x))).join('；')}</small> : yxj.length > 0 && <small>{yxj.map(tx).join('；')}</small>}
          {/* 第五轮 G-08 y2：值日宿是一般的说法，这件事自己的歌诀忌它的，注明不算 */}
          {zh && zh.good.length > 0 && <small className="pro-good">另有：{zh.good.map((l) => (suClash(l, d) ? `${l}（这是一般的说法，对${it.label}不算）` : l)).join('；')}</small>}
          {zh && !isGood(d) && zh.bad.length > 0 && <small className="c">不利：{zh.bad.map(tx).join('；')}</small>}
          {xz && xz.good.length > 0 && <small className="pro-good">{xz.good.map((x) => xzT(x, d.date)).join('；')}{good0 ? '' : '（这天另有不利，相合不升等）'}</small>}
          {/* 第五轮 G-78：留意多于两件，一件一行 */}
          {heed.length > 0 && (heed.length > 2 ? heed.map((x, k) => <small key={x} className="c">{k ? '' : '留意：'}{k ? '· ' : ''}{x}</small>) : <small className="c">留意：{heed.join('；')}</small>)}
          {cau.minnan.length > 0 && (
            <details className="pro-minnan">
              <summary>另有 {cau.minnan.length} 条闽台通书的说法，只提醒、不降级（点开看）</summary>
              {cau.minnan.map((x) => <small key={x}>{x}</small>)}
            </details>
          )}
          {notesOf(d).filter((x) => !noteDays.has(x)).map((x) => <small key={x}>提醒：{x}</small>)}
          {shanDays?.days[d.date] && (
            <small className={shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? 'pro-shan is-on' : 'pro-shan'}>
              《永吉通书》卷八{shanText(shanDays)}本月{it.id === 'anzang' ? '安葬' : '竖造'}吉日：{shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? `列入${grave ? '（同一等级排在前面）' : ''}` : '未列'}
            </small>
          )}
        </span>
        <span className="seals">
          {acts && bestDates.has(d.date) && <em className="seal is-best">{bestSeal}</em>}
          <em className={`seal ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</em>
        </span>
        {acts ? (
          <span className="pro-acts">
            <button type="button" aria-pressed={cmp.includes(d.date)} onClick={() => toggleCmp(d.date)}>{cmp.includes(d.date) ? '取消比较' : '比较'}</button>
            <button type="button" aria-pressed={choice.date === d.date} onClick={() => onChoice({ date: d.date, custom: undefined, reasons: undefined })}>{choice.date === d.date ? '已定此日' : '定为此日'}</button>
          </span>
        ) : (
          <span className="pro-acts"><em className="pro-pending">{home ? '自定' : '师傅自定'}</em></span>
        )}
      </li>
    );
  };
  // 第五轮 G-08 u2：输入框里的默认理由和定稿同一个（自定的凶日、冲人的默认留空）
  const rs = choice.reasons ?? defaultReasons(c, it.id, choice, picked?.day && choice.date ? byHour(picked.day, choice.date, choice.hour) : picked?.day ?? null);
  const shownCands = all ? good : good.filter((d, k) => k < 5 || d.date === choice.date);
  const jump = (d: string) => {
    setAll(true);
    setTimeout(() => document.getElementById(`cand-${it.id}-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
  };
  return (
    <section className="pro-card">
      <h3>{cn}、{it.label}</h3>
      <p className="pro-why">{home ? it.note.replace(/请师傅/g, '请').replace(/供师傅/g, '供') : it.note}</p>
      {/* 装修入伙日课（第四轮裁决 28）、开店、宝宝日课（第五轮裁决 38）：几件事前后隔几个月，各项各自从哪个月起看 */}
      {(c.type === 'zhuangxiu' || c.type === 'kaidian' || c.type === 'baobao') && member && (
        <div className="pro-form">
          <label>
            {/* 第五轮 G-29：括号跟实际看几个月；G-07：没改过的跟着前一项定的日子 */}
            <span>这一项从哪个月起（看 {months.length} 个月{c.type === 'zhuangxiu' ? '；装修要几个月的，入宅、安床往后挑' : ''}{fo && !choice.from ? `；现在跟着${fo.after}那个月起` : ''}）</span>
            <input type="month" min={FIRST_MONTH} max={LAST_MONTH} value={choice.from ?? months[0] ?? c.from} onChange={(e) => e.target.value && onLater(clampMonth(e.target.value))} />
          </label>
        </div>
      )}
      {!it.ruleEvent ? (
        <div className="pro-form">
          <label><span>师傅自定日期</span><input type="date" value={choice.date ?? ''} onChange={(e) => onChoice({ date: e.target.value || undefined })} /><ZhDate value={choice.date} /></label>
          <label className="pro-wide"><span>师傅意见（必填，署名印在日课表上）</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} placeholder="写明所据何书何法" /></label>
        </div>
      ) : needCouple ? (
        <p className="alm-state">先在委托资料里选好女方、男方生肖。</p>
      ) : !member ? null : !days ? (
        <p className="alm-wait">{error ? <>{errText(error, '择日')}{onRetry && <RetryBtn onClick={onRetry} />}</> : '正在筛日…'}</p>
      ) : (
        <>
          <p className="pro-count">
            {months[0]} 起 {months.length} 个月内{choice.from ? '（只这一项往后看）' : ''}：候选 <b>{good.length}</b> 天{good.length > 1 ? '，好的在前' : ''}
            {skipped > 0 && `；冲${c.type === 'marriage' ? (one ? (one[0] === '女方' ? '新娘' : '新郎') : '新郎或新娘') : zhaiNames(c).join('或')}生肖的 ${skipped} 天不列`}
            {cut > 0 && `；早于${bound!.label}的 ${cut} 天不列`}
            {good.length > 0 && '。'}
            {good.length === 0 && (cut > 0 ? `。这几个月的候选都早于${bound!.label}，请往后看。` : `。${noCandWhy(days, today, place)}`)}
            {/* 第六轮 F-83：安葬整段都犯坐山整年忌的，和选日子说同一个最早日期和做法 */}
            {good.length === 0 && grave && next && next > (months[months.length - 1] ?? '') ? `按坟的坐山算，往后最早能用的是 ${Number(next.slice(0, 4))}年${md(next)}（下一年也可能另有整年的讲究，这是逐月核过的）。丧事不能久等：民间常见的做法是先火化寄存（暂厝），到那时前后再下葬，或请师傅调整兼向。` : ''}
            {/* 第四轮 G-51：候选很少或都只到「平」，直说 */}
            {bestTier === '平' && `这几个月没有「次吉」以上的日子，${good.length === 1 ? '这一天' : `这 ${good.length} 天`}都只是「平」（古书说法不一），最好再往后看。`}
            {/* 第五轮 G-76：只剩一两天的，直说是什么等级、有没有降过等 */}
            {good.length > 0 && good.length <= 2 && bestTier !== '平' && `候选只有 ${good.length} 天${good.length === 1 ? `，是「${bestTier}」` : ''}${good.some((d) => (d.zonghe?.xz?.minor.length ?? 0) > 0 || d.zonghe?.why.some((w) => /降一等/.test(w))) ? '（因对新人、主事人或坐山不利降过一等）' : ''}，也可以再往后看看。`}
          </p>
          {one && <p className="pro-why">只按{one[0]}算：不知道{one[1]}的生肖，{it.ruleEvent === 'jiaqu' ? `${one[0] === '女方' ? '男方婚凶年' : '按女方生肖查的行嫁月（大利月、对长辈不利的月份）、当梁、勾绞、女方婚凶年'}，以及和${one[1]}生肖相冲、相刑、相害的日子都没有算` : `冲${one[1] === '女方' ? '新娘' : '新郎'}生肖的日子还没去掉`}。知道了再在委托资料里选上，日子会重新挑一遍。</p>}
          {good.length <= 2 && later && <button type="button" className="pro-later" onClick={() => onLater(shiftMonth(months[months.length - 1], 1))}>这一项往后看 {c.months} 个月</button>}
          {/* 第四轮 G-12、G-02：大利月两说只说一次（选日子同） */}
          {it.ruleEvent === 'jiaqu' && daliyue && (
            <details className="pro-minnan">
              <summary>大利月、闽台通书的大忌怎么看（点开看）</summary>
              <small>{DALIYUE_NOTE.replace('本 App ', '这里')}</small>
              <small>三杀、披麻、天狗、冲天嗣等，是闽台一派的《剋择讲义》列的嫁娶大忌；官修《协纪辨方书》不忌，只在每天的「留意」里收起来提醒，不降级。</small>
            </details>
          )}
          {taisui.length > 0 && <p className="pro-why">整年：{taisui.join('；')}（每个候选已算在等级里）。</p>}
          {yearNotes.length > 0 && <p className="pro-why">整年的提醒（{yearNotes.every((x) => noteDays.get(x)!.length === good.length) ? '每个候选都一样，' : '按各候选所在的年份，'}不降等）：{yearNotes.map(yearSay).join('；')}</p>}
          {choice.from && <button type="button" className="pro-later" onClick={() => onLater(undefined)}>回到委托的月份</button>}
          {/* 第五轮 G-75：最该避开的一天折起来、说得轻些（同选日子）；G-15：「你家」写实际是谁 */}
          <RankCard rank={rank} label={it.label} scope={`${months.length} 个月内`} owners={owners} foldWorst gentle={grave} say={(s, d) => proSay(placeXz(s, { ...place, date: d })).replace(/你家人|你家/g, c.type === 'marriage' ? '新人' : hourWho)} onPick={jump} />
          {good.length > 0 && (
            <ul className="pro-cands">
              {shownCands.map((d) => dayCard(d))}
            </ul>
          )}
          {shownCands.length < good.length && <button type="button" className="pro-later" onClick={() => setAll(true)}>再列其余 {good.length - shownCands.length} 天候选</button>}
          {/* 1.25.0（D-0021 第 4、5 点）：一天都没有时，退一步的几天（等级不变；要用由师傅自定并写意见） */}
          {good.length === 0 && (() => {
            const tui = tuiYiBu(pool.filter((d) => d.date >= today && inBound(d)), grave);
            return tui.length > 0 && (
              <p className="pro-why">
                {grave ? '丧事不能等——退一步：不算坟的坐山整年那几条时不凶、离今天最近的几天' : '退一步：只犯整年一条（或对新人不利月一条）、其余都吉的几天'}（实际仍不宜，等级没有放宽）：{tui.map((d) => `${dateLabel(d.date)}（不算时${d.zonghe!.unYear!.tier}${it.ruleEvent === 'jiaqu' ? `；犯的是${d.zonghe!.unYear!.why.map((w) => `${hunPlain(w.replace(/，降一等$/, ''))}${hunLax(w) ? `，${hunLax(w)}` : ''}`).join('；')}` : ''}）`).join('、')}。
                {grave ? '民间常见先暂厝，或请师傅调整兼向；' : ''}要用其中一天，请在下面「{home ? '自己定日期' : '师傅自定日期'}」定{home ? '' : '，并写明意见'}。
              </p>
            );
          })()}
          {cmp.length === 2 && <Compare a={byDate.get(cmp[0])!} b={byDate.get(cmp[1])!} others={others} shown={shown} tx={tx} xzT={xzT} />}
          {/* 师傅自定日期（第三轮 G-01）：任意一天都看判语；定稿须写意见、标「师傅自定」 */}
          <div className="pro-form">
            <label>
              <span>不在候选里？{home ? '自己定日期' : '师傅自定日期'}</span>
              <input
                type="date"
                min="1901-01-01"
                max={MAX_DAY}
                value={choice.custom ? choice.date ?? '' : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  onChoice(v ? { date: v, custom: !good0.some((d) => d.date === v), reasons: undefined } : { date: undefined, custom: undefined, reasons: undefined });
                }}
              />
              {choice.custom && <ZhDate value={choice.date} />}
            </label>
            {/* 第四轮 G-50：填的日子正好是候选，就定那张候选卡，说一声 */}
            {choice.date && !choice.custom && <p className="pro-why">已定 {dateLabel(choice.date)}：这一天在候选里，见上面标「已定此日」的那张。</p>}
          </div>
          {choice.custom && choice.date && (picked?.day ? <ul className="pro-cands pro-custom">{dayCard(picked.day, false)}</ul> : <p className="alm-wait">{picked?.error ? errText(picked.error, '判语') : '正在取这一天的判语…'}</p>)}
          {/* 第四轮 G-08 u3：自定了不宜的日子，可让客户单说一句 */}
          {/* 第五轮 G-08 u3：家用版自定了不是吉日的，默认勾上 */}
          {choice.custom && choice.date && <label className="pro-check"><input type="checkbox" checked={buyiOn(c, choice, picked?.day ?? null)} onChange={(e) => onChoice({ buyi: e.target.checked })} />{home ? '单子' : '客户单'}上印一句「{buyiText(home)}」</label>}
        </>
      )}
      {warns.map((w) => <p key={w.text} className="pro-warn" role="note">先后次序：{w.text}</p>)}
      <div className="pro-form">
        <label>
          <span>时辰（可留空）</span>
          <input value={choice.hour ?? ''} onChange={(e) => onChoice({ hour: e.target.value, hourFrom: 'hand' })} placeholder="例：巳时（9–11 点）" />
        </label>
        {choice.date && it.ruleEvent && member && <HourPick date={choice.date} event={it.ruleEvent} couple={couple ?? undefined} zhu={zhu} who={hourWho} home={home} typed={choice.hour ?? ''} note={choice.hourNote} onNote={(hourNote) => onChoice({ hourNote })} onPick={(h) => onChoice({ hour: h, hourFrom: 'pick' })} />}
        <p className="pro-why">时辰可点上面推荐的，也可自己填；空着的，{home ? '单子' : '给客户的单子'}上印「时辰另定」。</p>
        {/* 客户单理由（第三轮 G-09）：客户单不印等级，最多两条，师傅可删改，定稿存进快照 */}
        {it.ruleEvent && choice.date && picked?.day && (
          <>
            {[0, 1].map((k) => (
              <label key={k} className="pro-wide">
                <span>{home ? '单子上的理由' : '客户单理由'} {k + 1}（可改可删；{home ? '单子' : '客户单'}不印等级）</span>
                {/* 第五轮 G-25：繁体界面预填的也是繁体 */}
                <input value={choice.reasons ? rs[k] ?? '' : follow(rs[k] ?? '')} onChange={(e) => onChoice({ reasons: [0, 1].map((i) => (i === k ? e.target.value : follow(rs[i] ?? ''))) })} />
              </label>
            ))}
            {choice.reasons && <button type="button" className="pro-later" onClick={() => onChoice({ reasons: undefined })}>用回建议的理由</button>}
          </>
        )}
        {it.ruleEvent && (
          <label className="pro-wide"><span>{home ? (choice.custom ? '备注（选填，写了印在单子上）' : '补充说明（可留空）') : choice.custom ? '师傅意见（自定的日子必填，印在日课表上）' : '师傅补充意见（可留空）'}</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} placeholder={choice.custom ? (home ? '例：家里人商量后定这天' : '写明为何定这一天、所据何书何法') : undefined} /></label>
        )}
      </div>
    </section>
  );
}

/**
 * 两个候选并排：本事的判语，以及同一天对其他用事的结论（同一日对两个用事可能不同）。
 * 第五轮 G-17、G-68、G-80：说法跟候选卡同一套——大利月不当理由、「时辰不要选」合一句、降等原因、吉神与相合都列，闽台通书的说法收起来。
 */
type Mark = '＋' | '－' | '·';
function Compare({ a, b, others, shown, tx, xzT }: { a: Judged; b: Judged; others: { it: KeItemDef; days: Judged[] | null }[]; shown: (c: string) => boolean; tx: (s: string) => string; xzT: (x: string, date: string) => string }) {
  const linesOf = (d: Judged): { lines: [Mark, string][]; minnan: string[] } => {
    const zh = d.zonghe && plainZonghe(d.zonghe);
    const xz = d.zonghe?.xz;
    const cau = sortCautions(d.cautions.filter(shown));
    const plus = [...(d.level === '忌' ? [] : d.reasons.filter((r) => !isDaliyue(r)).map(plainYxj)), ...(zh?.good ?? []), ...(xz?.good ?? []).map((x) => xzT(x, d.date))];
    const minus = [...(d.level === '忌' ? d.ji.map((x) => `《玉匣记》说不宜：${plainYxj(x)}`) : []), ...(zh && !isGood(d) ? zh.bad : []), ...(xz ? [...xz.veto, ...xz.minor].map((x) => `${xz.veto.includes(x) ? '不宜' : '降一等'}：${xzT(x, d.date)}`) : [])];
    return { lines: [...plus.map((x): [Mark, string] => ['＋', tx(x)]), ...minus.map((x): [Mark, string] => ['－', tx(x)]), ...cau.main.map(heidaoFor(d)).map((x): [Mark, string] => ['·', tx(x)])], minnan: cau.minnan };
  };
  // 去掉各自的日干支、日期再比（第三轮 y2：两天都在同一张吉日名单里，「共同理由」却写「无」）
  const key = ([m, x]: [Mark, string]) => m + x.replace(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]日/g, '').replace(/\d+月\d+日/g, '');
  const [la, lb] = [linesOf(a), linesOf(b)];
  const [ka, kb] = [new Set(la.lines.map(key)), new Set(lb.lines.map(key))];
  const common = la.lines.filter((l) => kb.has(key(l)));
  const col = (d: Judged, l: ReturnType<typeof linesOf>, other: Set<string>) => (
    <td>
      <b>{dateLabel(d.date)}</b>
      <p>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</p>
      <p className={`seal-inline ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</p>
      {d.zonghe && <p className="c">{plainVotes(d.zonghe)}</p>}
      {l.lines.filter((x) => !other.has(key(x))).map(([m, x]) => <p key={m + x} className={m === '＋' ? undefined : 'c'}>{m} {x}</p>)}
      {l.minnan.length > 0 && (
        <details className="pro-minnan">
          <summary>另有 {l.minnan.length} 条闽台通书的说法，只提醒、不降级（点开看）</summary>
          {l.minnan.map((x) => <small key={x}>{x}</small>)}
        </details>
      )}
      {others.map(({ it, days }) => {
        const j = days?.find((x) => x.date === d.date);
        return (
          <p key={it.id} className="pro-other">
            同日对「{it.label}」：{j ? levelText(j) : '…'}
            {j && j.level === '忌' && <small>（{j.ji.map(plainYxj).join('；')}）</small>}
          </p>
        );
      })}
    </td>
  );
  return (
    <table className="pro-cmp">
      <caption>两日比较（「＋」有利、「－」不利、「·」留意；下面只列各自独有的；两天都有的：{common.map(([m, x]) => `${m} ${x.replace(/^这天（\S\S日）/, '两天都')}`).join('；') || '无'}）</caption>
      <tbody>
        <tr>
          {col(a, la, kb)}
          {col(b, lb, ka)}
        </tr>
      </tbody>
    </table>
  );
}


/** A4 日课表：客户版（白话）与师傅核对单（详细依据）。预览即打印内容。 */
function PrintSheet({ c, v, kind, onClose, onStyle }: { c: Commission; v: FinalVersion; kind: PrintKind; onClose: () => void; onStyle: (red: boolean) => void }) {
  const note = reprintNote(v);
  // 家用版不说「师傅」、不印分金和委托编号（第五轮 G-01、G-02、G-40）
  const home = !!v.home;
  // 台湾习惯印民国年（第四轮 G-40；第五轮 G-58：横排也印）
  const tw = typeof navigator !== 'undefined' && /^zh-TW\b/i.test(navigator.language ?? '');
  // 第五轮 G-71：单子上也标假日（和候选卡同一个设置）
  const holMod = useRemote(holRegion() ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holName = (d: string) => {
    const h = holMod ? holMod.holidayOf(d, holRegion() as HolidayRegion) : null;
    return h ? `${h.name}${h.work ? (/调休/.test(h.name) ? '' : '，调休上班') : '，放假'}` : '';
  };
  const dateText = (d: string) => `${dateLabel(d)}${tw ? `（${minguo(d, true)}）` : ''}${holName(d) ? `（${holName(d)}）` : ''}`;
  // 有安葬是丧事：客户单不用红线、红字（第四轮 G-31）；竖排也出，白底（第五轮裁决 38，G-47）；只择竖造（起房）是喜事，照常红单
  const mourn = c.type === 'zaozang' && v.items.some((x) => x.itemId === 'anzang');
  const red = kind === 'client' && c.sheet === 'red';
  const sheetLabel = mourn ? '竖排白底单' : '竖排红单';
  // 客户单理由（第三轮 G-09）：快照里存了用存的；旧定稿没有，按快照里的判语取建议（不重新推算）
  // 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶，客户单、核对单都提醒一句
  const tsWarn = (it: FinalVersion['items'][number]) => (c.pregnant && it.judged ? taishenMonthWarn(it.judged.lunarLabel, it.itemId) : '');
  const reasonsOf = (it: FinalVersion['items'][number]) => [...(it.clientReasons ?? (it.judged ? clientReasons({ ...it.judged, date: it.date }) : [])), ...(tsWarn(it) ? [tsWarn(it)] : [])];
  // 分金留空栏给师傅手填（第三轮 G-06）：有坐山才印；写明是谁的分金，客户单加一句说明（第四轮 G-07）
  const fenjin = (c.type === 'zaozang' ? ('fen' in v ? [v.shan && '房子', v.fen && '坟'] : [v.shan && '']) : [v.shan && (isShop(c.type) ? '店门' : '大门')]).filter((x): x is string => typeof x === 'string');
  const fenjinLine = fenjin.length > 0 && !(home && kind === 'client') && (
    <p className="ps-meta ps-fenjin">
      {fenjin.map((p) => <span key={p}>{p}分金：<i className="ps-blank" /></span>)}
      {kind === 'client' && <span className="ps-small">（分金是坐山再细分的度数，由师傅现场定好后填写）</span>}
    </p>
  );
  const shop = [v.addr && `馆址：${v.addr}`, v.phone && `电话：${v.phone}`].filter(Boolean).join('　');
  const mid = Number(v.ruleset.split('.')[1] ?? 0);
  const basis = `依据：${mid >= 14 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》七部古书综合' : mid >= 13 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》五部古书综合' : '许真君《玉匣记》'}。冲煞后的岁数是虚岁，按办事那年（立春换年）算。${kind === 'client' ? '时辰按办事当地的钟点。择日为传统民俗参考。' : v.timeBasis.replace(TIME_BASIS.civilDate, '')}`;
  const day = atText(v.at).split(' ')[0];
  const running = `${home ? '' : `委托 ${c.id} · `}第 ${v.version} 版定稿 · ${day}${tw ? `（${minguo(ymd(new Date(v.at)), true)}）` : ''}`;
  // 按日期先后排（同日保持用事次序）
  const items = [...v.items].sort((a, b) => a.date.localeCompare(b.date));
  const warns = orderWarnings(c.type, (id) => v.items.find((x) => x.itemId === id)?.date, home);
  // 朝向／坐山与主事人生年（第三轮 u2 G：快照里有才印；旧版本只有造葬的坐山）
  const door = isShop(c.type) ? '店门' : '大门';
  const places = c.type === 'zaozang' ? ('fen' in v ? [v.shan && `房子${shanText(v.shan)}`, v.fen && `坟${shanText(v.fen)}`] : [v.shan && shanText(v.shan)]) : [v.shan && `${door}朝${menXiang(v.shan.shan).dir}（${shanText(v.shan)}）`];
  // 第五轮裁决 27：以女主人为主的，单子上女主人是宅主，另一位叫男主人（快照里记了 nvLead）
  const zhuName = c.type === 'zaozang' ? (v.items.some((x) => x.itemId === 'shuzao') ? '宅主' : '主事人') : v.nvLead ? '男主人' : zhuWho(c.type);
  const people = v.nvLead ? [v.nvGz && `宅主（女主人）${v.nvGz}年生`, v.zhuGz && `${zhuName}${v.zhuGz}年生`] : [v.zhuGz && `${zhuName}${v.zhuGz}年生`, v.nvGz && `女主人${v.nvGz}年生`];
  const meta = [v.print.client && v.client && `致 ${v.client}`, v.print.couple && v.couple && coupleText(v.couple), ...places, ...people, v.wangGz && `亡者或主祭${v.wangGz}年生`].filter(Boolean).join(' · ');
  // 嫁娶周堂（第五轮裁决 38，只作资料）：核对单都印；客户单只印值翁姑的那句旧俗提醒
  const zt = (it: FinalVersion['items'][number]) => (it.itemId === 'jiaqu' && c.type === 'marriage' ? zhouTangText(it.date, v.couple?.noWengGu) : '');
  const ztClient = (it: FinalVersion['items'][number]) => (/^周堂值[翁姑]/.test(zt(it)) ? zt(it) : '');
  const shown = shownFor(v.shan?.shan);
  // 时辰：认繁体「時」；手填的子时写清是前一晚（第四轮 G-28）；没定的印「时辰另定」（G-22）
  const hourOf = (it: FinalVersion['items'][number]) => {
    const h = normHour(it.hour);
    return hourZhi(h) === '子' && !/日23点/.test(h) ? `${h}（${hourSpan('子', '', it.date).span}）` : h;
  };
  const pillars = (it: FinalVersion['items'][number]) => `${hourZhi(it.hour) ? '四柱' : '年月日'}：${siZhu(it.date, normHour(it.hour))}`;
  // 核对单「已查」逐项写（第四轮 G-10、G-52）：查了谁、坐山查了哪几样
  // 第五轮 G-72：提醒里说了「按上个月算犯了」的那几样，不再写「都没有犯」
  const CHECK_NAMES: [string, RegExp][] = [['岁破', /岁破/], ['三煞', /(^|[^月])三煞/], ['月三煞', /月三煞/], ['年克山家', /年克/], ['阴府太岁', /阴府/], ['月建冲山', /月建\S*冲/], ['当日冲山', /当日\S*冲|这天和\S+相冲/]];
  const checked = (it: FinalVersion['items'][number], cls: string, place: string, notes: string[] = []) => {
    const who = c.type === 'marriage' ? '新人' : [it.itemId === 'anzang' ? v.wangGz && '亡者或主祭' : v.zhuGz && zhuName, isZhai(c.type) && v.nvGz && '女主人'].filter(Boolean).join('、');
    const rule = KE_TYPES[c.type].items.find((x) => x.id === it.itemId)?.ruleEvent;
    // 第五轮 A-26：另一位只查冲，不说「已查女主人……没有空亡」（安床、安灶以女主人为主，搬家以妻子为主时也是）
    // 第五轮裁决 27、47：以女主人为主的各项都是（旧定稿没记 nvLead 的，照旧只算入宅）
    const nvMain = rule === 'anchuang' || rule === 'anzao' || !!v.nvLead || (rule === 'banjia' && !!c.nvLead);
    const two = cls === '命重' && isZhai(c.type) && !!v.zhuGz && !!v.nvGz;
    const [main, other] = nvMain ? ['女主人', zhuName] : [zhuName, '女主人'];
    const parts = [
      // 第五轮 A-05：婚嫁降等项（太岁冲新人等）另外印着，这里不说「没有降等的项目」
      who && (c.type === 'marriage' ? '新人的生肖、生年：没有冲、刑' : cls === '葬事' ? `${who}的生年：没有天克地冲` : two ? `${main}的生年：没有冲、羊刃、四煞、空亡；${other}的生肖：没有冲` : `${who}的生年：没有冲、羊刃、四煞、空亡`),
      // 第五轮 A-27：室内装修不按坐向查，不写「都没有犯」
      place && (cls === '山重' || cls === '葬事') && (rule === 'zhuangxiu' ? '室内装修不按房子坐向查岁破、三煞（破土、动工另看）' : `${place}：${CHECK_NAMES.filter(([n, re]) => (n !== '月三煞' || ['shuzao', 'anzang'].includes(it.itemId)) && !notes.some((x) => re.test(x))).map(([n]) => n).join('、')}都没有犯`),
    ].filter(Boolean);
    return parts.length ? `✓ 已查${parts.join('；')}` : '';
  };
  // 屏幕预览按可用宽度等比缩小整张 A4（--ps-zoom 只在屏幕样式里用，打印不受影响）。
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current!;
    const fit = () => el.style.setProperty('--ps-zoom', String(Math.min(1, el.clientWidth / 794)));
    fit();
    const ro = new ResizeObserver(() => requestAnimationFrame(fit)); // 下一帧再改（第五轮 M-07：WebKit 报 ResizeObserver loop）
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 竖排红单整张排进一页 A4（第四轮 G-01）：内容多就逐步缩字，缩到六成还放不下就提示
  const body = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  // 第五轮 G-21（k20）：红底用 print-color-adjust 强制印出，打印设置里不勾「背景图形」也照印；要省红墨或印在红纸上的，勾「不印红底」
  const [noBg, setNoBg] = useState(false);
  useLayoutEffect(() => {
    const b = body.current;
    if (!b) return;
    // 第五轮 G-04：内容少的从大一档的字起，不再只占半页
    let k = 1.5;
    b.style.setProperty('--red-k', String(k));
    while (b.scrollWidth > b.clientWidth + 1 && k > 0.6) b.style.setProperty('--red-k', String((k = Math.round((k - 0.05) * 100) / 100)));
    setTight(b.scrollWidth > b.clientWidth + 1);
  }, [red, v]);
  // 竖排红单每一项的正文：几样接着排成一段，一栏写满再换栏（第五轮 G-43：一项五六栏短栏，一页放不下）
  const redText = (it: FinalVersion['items'][number]) =>
    [
      `${cnDate(it.date)}${tw ? `（${minguo(it.date)}）` : ''}${holName(it.date) ? `（${holName(it.date)}）` : ''}${it.judged ? `　农历${it.judged.lunarLabel}` : ''}　${pillars(it)}`,
      it.hour ? cnNums(hourOf(it)) : '时辰另定',
      cnNums(chongLine(it.date)),
      jieClient(it.date, it.hour) && cnNums(jieClient(it.date, it.hour)),
      ztClient(it),
      (reasonsOf(it).length > 0 || it.buyi) && cnNums([...reasonsOf(it), ...(it.buyi ? [buyiText(home)] : [])].join('；')),
      it.note && `${noteName(home)}：${cnNums(it.note)}`,
    ]
      .filter(Boolean)
      .join('　');
  const verNote = `第${cnNums(String(v.version))}版定稿　${cnDate(ymd(new Date(v.at)))}`;
  const fileName = follow(`${KE_TYPES[c.type].label}-${c.id}.png`); // 第五轮 G-61：繁体界面文件名也是繁体
  // 存成图片发微信（第四轮 G-30）：客户单的内容一行一段画成长图；勾了竖排红单的存竖排红单（第五轮 G-13）
  const saveImage = () => {
    if (red) {
      const blocks: RedBlock[] = [
        { text: KE_TYPES[c.type].label, kind: 'title' },
        ...(meta ? [{ text: cnNums(meta), kind: 'body' as const }] : []),
        ...items.flatMap((it): RedBlock[] => [{ text: it.label, kind: 'head' }, { text: redText(it), kind: 'body' }]),
        ...(v.office ? [{ text: v.office, kind: 'head' as const }] : []),
        ...(v.addr ? [{ text: `馆址：${cnNums(v.addr)}`, kind: 'body' as const }] : []),
        ...(!home || v.phone ? [{ text: [!home && `择日师：${v.master}`, v.phone && `电话：${v.phone}`].filter(Boolean).join('　'), kind: 'body' as const }] : []),
        { text: `${verNote}${home ? '' : `　委托编号 ${c.id}`}`, kind: 'small' },
        { text: cnNums(basis), kind: 'small' },
      ];
      shareRedSheet(blocks, fileName, mourn ? '#fff' : undefined);
      return;
    }
    const rows: SheetRow[] = [
      ...(v.office ? [{ text: v.office, kind: 'head' as const }] : []),
      { text: KE_TYPES[c.type].label, kind: 'title' },
      ...(meta ? [{ text: meta, kind: 'small' as const }] : []),
      ...items.flatMap((it): SheetRow[] => [
        { text: `${it.label}　${dateText(it.date)}`, kind: 'head' },
        { text: `${it.judged ? `农历${it.judged.lunarLabel}　` : ''}${pillars(it)}`, kind: 'body' },
        { text: it.hour ? `时辰：${hourOf(it)}` : '时辰另定', kind: 'body' }, // 第五轮 G-85
        ...(jieClient(it.date, it.hour) ? [{ text: jieClient(it.date, it.hour), kind: 'body' as const }] : []),
        ...(ztClient(it) ? [{ text: ztClient(it), kind: 'body' as const }] : []),
        { text: chongLine(it.date), kind: 'body' },
        ...reasonsOf(it).map((r) => ({ text: r, kind: 'body' as const })),
        ...(it.buyi ? [{ text: buyiText(home), kind: 'body' as const }] : []),
        ...(it.note ? [{ text: `${noteName(home)}：${it.note}`, kind: 'body' as const }] : []),
      ]),
      // 家用版不印择日师（第四轮 G-05）
      ...(v.home ? (shop ? [{ text: shop, kind: 'body' as const }] : []) : [{ text: `择日师：${v.master}${shop ? `　${shop}` : ''}`, kind: 'body' as const }]),
      { text: `${running}。${basis}`, kind: 'small' },
    ];
    shareSheetImage(rows, fileName, mourn);
  };
  // 竖排里的数字改汉字（第四轮 G-15）
  const r = red ? cnNums : (s: string) => s;
  return (
    <div className="print-wrap pro-print" ref={wrap}>
      <div className="print-tools no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        <button type="button" onClick={() => window.print()}>打印 / 存为 PDF</button>
        {kind === 'client' && <button type="button" onClick={saveImage}>{red ? `存成图片（${sheetLabel}，发微信、WhatsApp）` : '存成图片（发微信、WhatsApp）'}</button>}
        {kind === 'client' && (
          <label className="ps-style">
            <input type="checkbox" checked={red} onChange={(e) => onStyle(e.target.checked)} />
            {sheetLabel}
          </label>
        )}
        {red && !mourn && (
          <label className="ps-style">
            <input type="checkbox" checked={noBg} onChange={(e) => setNoBg(e.target.checked)} />
            不印红底（印在红纸上，或白纸省红墨）
          </label>
        )}
        {/* 第五轮 G-05：手机上竖排红单只是缩小的整页预览，说一句怎么看清 */}
        <span>{red ? `${sheetLabel}排一页 A4，${mourn ? '办丧事的单子白底黑字、不用红' : noBg ? '不印红底，只印黑字' : '红底铺满整页；印在红纸上或想省红墨的，勾「不印红底」'}。打印设置里边距选「无」。手机上看是缩小的整页，字看不清的点「存成图片」后放大看。` : '预览即打印内容（A4；手机上按屏宽排开便于看，打印仍是 A4）'}</span>
        {red && tight && <span className="pro-warn" role="alert">内容太多，竖排一页放不下：请删短{noteName(home)}、{home ? '单子上的' : '客户单'}理由，或改用横排。</span>}
      </div>
      {red ? (
        // 竖排红单（第三轮 G-32）：从右往左读；公历日期写汉字；馆址、电话、盖章处在最左
        <article className={`print-sheet ps-red${noBg || mourn ? ' is-nobg' : ''}${mourn ? ' is-mourn' : ''}`} aria-label="客户日课表">
          <div className="ps-red-body" ref={body}>
            <h1>{KE_TYPES[c.type].label}</h1>
            {meta && <p className="ps-red-meta">{r(meta)}</p>}
            {fenjinLine}
            {items.map((it) => (
              <section key={it.itemId} className="ps-red-item">
                <h2>{it.label}</h2>
                {/* 第四轮 G-40：台湾习惯印民国年；年干支在年月日里。第五轮 G-43：一项的几样接着排，一栏写满再换栏 */}
                <p>{redText(it)}</p>
              </section>
            ))}
            <footer>
              <p className="ps-office">{v.office}</p>
              {v.addr && <p>馆址：{r(v.addr)}</p>}
              {/* 第五轮 G-34、G-12：电话保留阿拉伯数字、委托号的字母数字，都整串横躺（竖排里的英文数字通例），不再一字一行 */}
              {/* 家用版不印择日师、盖章处（第四轮 G-05）、不印委托编号（第五轮 G-40） */}
              {(!home || v.phone) && <p>{home ? '' : `择日师：${v.master}`}{v.phone && <>{home ? '' : '　'}电话：<span className="ps-lat">{v.phone}</span></>}</p>}
              {!home && <span className="ps-seal">盖章</span>}
              <p className="ps-small">{verNote}{!home && <>　委托编号 <span className="ps-lat">{c.id}</span></>}</p>
              <p className="ps-small">{r(basis)}</p>
              {note && <p className="ps-small">{note}</p>}
            </footer>
          </div>
        </article>
      ) : (
      <article className={`print-sheet${mourn && kind === 'client' ? ' ps-mourn' : ''}`} aria-label={kind === 'client' ? '客户日课表' : '师傅核对单'}>
        <header>
          <p className="ps-office">{v.office}</p>
          <h1>{kind === 'client' ? KE_TYPES[c.type].label : `${KE_TYPES[c.type].label} · 核对单`}</h1>
          {meta && <p className="ps-meta">{meta}</p>}
          {fenjinLine}
        </header>
        <table className="ps-table">
          <thead>
            {/* 表头在每一页重复：委托号与版次只印在这里（馆号在抬头，署名在末尾，各印一次）。 */}
            <tr className="ps-running">
              <td colSpan={5}>{running}</td>
            </tr>
            <tr>
              <th>用事</th>
              <th>公历</th>
              <th>农历</th>
              <th className="ps-hour">时辰</th>
              <th>{kind === 'client' ? '简要理由' : '依据与所忌'}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const j = it.judged;
              const xz = j?.zonghe?.xz;
              const grave = it.itemId === 'anzang';
              const shan = (grave ? ('fen' in v ? v.fen : v.shan) : v.shan)?.shan;
              const pl = { type: c.type, grave, shan, date: it.date, owners: ownersOf({ ...c, couple: v.couple ?? c.couple }, it.itemId) };
              const placeName = shan ? placeXz('房子朝向', { type: c.type, grave, shan }) : '';
              const cau = j ? sortCautions(j.cautions.filter(shown)) : { main: [], minnan: [] };
              const bigDe = j?.zonghe ? plainZonghe(j.zonghe).good.filter((g) => g.startsWith('这天逢')).join('') : '';
              // 《玉匣记》自己的等级说清是它单看的（第四轮 G-37）；大利月不当理由（G-12）；吉神已在综合里说过的不重复（G-48）
              const yxj = j && j.level !== '忌' ? j.reasons.filter((x) => !isDaliyue(x)).map((x) => (c.type === 'marriage' ? unBuild(plainYxj(x)) : plainYxj(x)).replace(/，([^，]*?)(上吉|次吉)$/, '（《玉匣记》单看：$1$2）')) /* 第六轮 F-46：核对单婚嫁也去掉「三年内升官」 */.filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); }) : [];
              return (
              <tr key={it.itemId}>
                <td data-k="用事">{it.label}</td>
                <td data-k="公历"><span className="ps-nw">{dateLabel(it.date)}</span>{dateText(it.date).slice(dateLabel(it.date).length)}</td>
                <td data-k="农历">
                  {j ? `${j.lunarLabel}（${j.ganzhi}日）` : '—'}
                  {/* 四柱、冲煞（第三轮 u2、m2、n3）：时辰没定只写到日，叫「年月日」（第四轮 G-14） */}
                  <p>{pillars(it)}</p>
                  <p>{chongLine(it.date)}</p>
                  {kind === 'master' && jieText(it.date) && <p>{jieText(it.date)}</p>}
                  {/* 第四轮 G-20：客户单也印交节 */}
                  {kind === 'client' && jieClient(it.date, it.hour) && <p>{jieClient(it.date, it.hour)}</p>}
                  {kind === 'client' && ztClient(it) && <p>{ztClient(it)}</p>}
                </td>
                <td data-k="时辰">
                  {it.hour ? (kind === 'master' && it.hourSource === '推荐' ? `${hourOf(it)}（推荐）` : hourOf(it)) : kind === 'client' || home ? '时辰另定' : '师傅另定'}
                  {/* 第四轮 G-39：时辰的等级与原因（相害、相刑、交节前等）印在核对单上 */}
                  {kind === 'master' && it.hourNote && <p className="ps-small">{it.hourNote}</p>}
                </td>
                <td data-k={kind === 'client' ? '简要理由' : '依据与所忌'}>
                  {/* 「师傅自定」只印在核对单上（第四轮 G-06） */}
                  {kind === 'master' && it.dateSource === '师傅自定' && <p>{home ? '自定' : '师傅自定'}</p>}
                  {kind === 'client' ? (
                    reasonsOf(it).map((x) => <p key={x}>{x}</p>)
                  ) : (
                    j && (
                      <>
                        <p>{levelText(j)} · {j.jianchu}日</p>
                        {j.zonghe && <p>{plainVotes(j.zonghe)}</p>}
                        {(() => {
                          const who = chongWho({ ...c, couple: v.couple ?? c.couple }, it.itemId, j.ganzhi);
                          const zh = j.zonghe && plainZonghe(j.zonghe);
                          const notes = xz ? mergeNotes(xz.notes.filter((x) => !tsDup(x, j)).map((x) => proXz(x, pl)), it.itemId) : [];
                          const ck = xz && !xz.veto.length && !xz.minor.length ? checked(it, xz.cls, placeName, notes) : '';
                          const lines: [string, string][] = [
                            ...who.map((w): [string, string] => ['✕', `这天冲${w}`]),
                            // 第五轮 G-16：冲到家里其他人，只提醒
                            ...chongFamilyOf(c, j.ganzhi).map((w): [string, string] => ['·', `这天冲家里的${w}（只提醒，不改等级）`]),
                            ...(tsWarn(it) ? [['·', tsWarn(it)] as [string, string]] : []),
                            ...(zt(it) ? [['·', zt(it)] as [string, string]] : []),
                            ...yxj.map((x): [string, string] => ['✓', x]),
                            // 综合评级的其他依据与坐山、主命（第三轮 u2 #7、m2 #5：否决、降等、已查项都印）；第五轮 G-82：冲新人已在上面打 ✕ 的不再重复
                            ...(zh ? zh.lines.filter((l) => !who.some((w) => l.includes(`冲${w.split('（')[0]}的生肖`))).map((l): [string, string] => [zh.good.includes(l) ? '✓' : '·', l]) : []),
                            ...(xz ? xz.veto.map((x): [string, string] => ['✕', `${proXz(x, pl)}（不宜）`]) : []),
                            ...(xz ? xz.minor.map((x): [string, string] => ['·', `${proXz(x, pl)}（降一等）`]) : []),
                            ...(xz ? xz.good.map((x): [string, string] => ['✓', proXz(x, pl)]) : []),
                            ...notes.map((x): [string, string] => ['·', `提醒：${x}`]),
                            ...(ck ? [['', ck] as [string, string]] : []),
                            ...[...cau.main, ...cau.minnan].map((x): [string, string] => ['·', x]),
                            ...(j.cautions.some((x) => x.startsWith(DALI)) ? [['·', DALIYUE_NOTE.replace('本 App ', '本单')] as [string, string]] : []),
                            ...j.ji.map((x): [string, string] => ['✕', plainYxj(x)]),
                          ];
                          // 第五轮 G-77：不是吉日的，不利的（✕）放在前面
                          const order = isGood(j) ? lines : [...lines.filter(([m]) => m === '✕'), ...lines.filter(([m]) => m !== '✕')];
                          return order.map(([m, x]) => <p key={m + x}>{m ? `${m} ` : ''}{x}</p>);
                        })()}
                      </>
                    )
                  )}
                  {it.buyi && <p>{buyiText(home)}</p>}
                  {it.note && <p className="ps-note">{noteName(home)}：{it.note}</p>}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        {kind === 'master' && warns.length > 0 && (
          <div className="ps-small">
            <p>先后次序提醒（只提醒，不改日子）：</p>
            {warns.map((w) => <p key={w.text}>· {w.text}</p>)}
          </div>
        )}
        <footer>
          <div className="ps-sign">
            <div>
              {/* 家用版客户单不印择日师、盖章处；核对单写经办人（第四轮 G-05） */}
              {!v.home ? <p>择日师：{v.master}</p> : kind === 'master' && v.master && <p>经办人：{v.master}</p>}
              {kind === 'client' && shop && <p className="ps-small">{shop}</p>}
            </div>
            {kind === 'client' && !v.home && <span className="ps-seal">盖章</span>}
          </div>
          <p className="ps-small">{basis}</p>
          {note && <p className="ps-small">{note}</p>}
        </footer>

      </article>
      )}
    </div>
  );
}

/** 坐山资料：两部通书照录，并列显示，不判吉凶（ZHENGLI R35）。 */
/** 坐山资料里整理时留下的话（页码、复核、存疑、校正记录）不给师傅看（第三轮 u2、m2：印着「KX PDF 385–386」）。 */
const INNER = /PDF|书页|影印|复核|校正|整理|首遍|第二遍/;
const cleanShan = (t: string) =>
  t
    .split('\n#')[0]
    .replace(/^(注|存疑)[：:\s]*/, '')
    .replace(/（[^（）]*(PDF|复核)[^（）]*）/g, '')
    .split('；')
    .filter((p) => !INNER.test(p))
    .join('；')
    .replace(/，?存疑照录/g, '，照录');

function ShanPanel({ state, title = '坐山资料' }: { state: { data: AlmanacShanAnswer | null; error: unknown; key: string | null; retry?: () => void }; title?: string }) {
  const d = state.data;
  if (!state.key) return <section className="pro-card"><h3>{title}</h3><p className="alm-state">先选坐山（四维山并选兼向）。</p></section>;
  if (!d) return <section className="pro-card"><h3>{title}</h3><p className="alm-wait">{state.error ? <>{errText(state.error, '坐山资料')}{state.retry && <RetryBtn onClick={state.retry} />}</> : '正在调坐山资料…'}</p></section>;
  const y = d.yongji;
  const k = d.kezhe;
  const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  return (
    <section className="pro-card pro-shanpanel">
      <h3>{title} · {shanText(d)}</h3>
      <p className="pro-why">两部通书照录，只供对照，不改候选日吉凶。两书口径不同处并列，由师傅取舍。</p>
      <div className="pro-scroll">
        <table className="pro-shantable">
          <thead><tr><th>年</th><th>《永吉通书》卷八</th><th>《剋择讲义》六十年吉凶神</th></tr></thead>
          <tbody>
            {Object.keys(y.years).map((gz) => (
              <tr key={gz}>
                <td>{gz}年</td>
                <td>{y.years[gz].grade ?? '（未标）'}{y.years[gz].sha.length ? `：${y.years[gz].sha.join(' ')}` : ''}</td>
                <td>{k.years[gz]?.join(' ') ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* 第三轮 J-20：卷八 24 山表通篇印「戊巳」，按《铅弹子》戊己都天推法逐年核过 714/720 格相合，是戊己煞，不是错字 */}
        {Object.values(y.years).some((v) => v.sha.some((s) => s.startsWith('戊巳'))) && <p className="pro-why">表中「戊巳」原书如此，指戊己煞（又称戊己都天），照录未改。</p>}
        <table className="pro-shantable">
          <thead><tr><th>节气月</th><th>竖造吉日（《永吉》）</th><th>安葬吉日（《永吉》）</th></tr></thead>
          <tbody>
            {Object.keys(y.shuzao).map((m) => (
              <tr key={m}><td>{MON[Number(m)]}月</td><td>{y.shuzao[m]}</td><td>{y.anzang[m] ?? '（原书缺）'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>点击看《永吉通书》{y.title}：山论与避忌</summary>
        {y.text.map((t) => <p key={t}>{t}</p>)}
        {y.notes.map(cleanShan).filter(Boolean).map((t) => <p key={t} className="c">注：{t}</p>)}
      </details>
      <details>
        <summary>点击看《永吉通书》造命名课</summary>
        {y.ke.map((t) => <p key={t}>{t}</p>)}
      </details>
      <details>
        <summary>点击看《剋择讲义》{d.shan}山总局</summary>
        <p>{k.basic.join('；')}</p>
        <p>山运：{k.shanyun.join('；')}</p>
        <p>龙运：{k.longyun.join('；')}</p>
        <p>{k.zhengti.join('；')}；{k.liuqi.join('；')}</p>
        <p>{k.tiandi.join('；')}</p>
        <ul>{Object.entries(k.sha).map(([n, v]) => <li key={n}><b>{n}</b> {cleanShan(v)}</li>)}</ul>
      </details>
      <details>
        <summary>点击看《剋择讲义》{d.shan}山：时宪度、透地、三元、开禧、七政、剋择</summary>
        <ul>{Object.entries(k.more).map(([n, v]) => <li key={n}><b>{n}</b> {v.join('；')}</li>)}</ul>
      </details>
    </section>
  );
}

/** 推荐时辰（1.20.0，D-0018）：取这一天对这件事的十二时辰诸书合看（含新人、主事人生年与坐山），点一下带进时辰栏。
/** 推荐时辰（1.20.0，D-0018）：取这一天对这件事的十二时辰诸书合看（含新人、主事人生年与坐山），点一下带进时辰栏。
 *  第三轮（C-01、C-12）：每个时辰附一句理由（等级不改）。第四轮 C-01、C-06：排在最前的就是选日子、分享里的那几个；夜间（亥子丑寅）同一口径标出、排最后。
 *  第四轮 C-05：这天提醒「时辰勿取」的不推荐，放进避开；C-18、G-38、G-39：所定时辰（点的、手打的都算，认繁体）是凶时、勿取时提醒，并把等级与原因记进委托、核对单印出。 */
function HourPick({ date, event, couple, zhu, who, home = false, typed, note, onNote, onPick }: { date: string; event: EventId; couple?: Couple; zhu?: Zhu; who: string; home?: boolean; typed: string; note?: string; onNote: (n: string | undefined) => void; onPick: (h: string) => void }) {
  const { data, error } = useRemote<AlmanacBasisAnswer>(`pro-hours:${date}:${event}:${coupleKey(couple ?? null)}:${zhuKey(zhu)}`, () => fetchBasis(date, event, couple, zhu));
  const ban = bannedHours(data?.judged?.cautions);
  // 推荐时段按事定（D-0021 第 16、19 点，与选日子、分享同一张表）；交节前的不推荐，放进避开（第 6 点）
  const win = hourWindow(event);
  const all = sortHours(data?.hours?.filter((h) => ['大吉', '吉', '次吉'].includes(h.verdict) && !ban.has(h.zhi) && !jieTag(h)) ?? [], win);
  // 第五轮 C-05：犯这件事专门忌讳的（嫁娶孤辰寡宿、出行截路、入宅旬空等）不进推荐，另说；C-07：时段外的清早、夜间折起来，和选日子同一口径
  const flawed = all.filter(evFlawed);
  const hours = all.filter((h) => !evFlawed(h) && win.includes(h.zhi));
  const outer = all.filter((h) => !evFlawed(h) && !win.includes(h.zhi));
  const avoid = data?.hours?.filter((h) => h.verdict === '凶' || h.verdict === '大凶' || ban.has(h.zhi) || jieTag(h)) ?? [];
  // 师傅工具不说「你家」（第三轮 u2）
  const say = (h: ZiliaoHour) => hourWhy(h).replace(/你家房子朝向/g, '坐山').replace(/你家人|你家/g, who);
  const tag = (z: string) => (hourTag(z) ? `，${hourTag(z)}` : '');
  const tz = hourZhi(typed);
  const th = tz ? data?.hours?.find((h) => h.zhi === tz) : undefined;
  // 第五轮 C-08：交节前的时辰不印「大吉」，说清仍属上个月、不能用（和选日子、坐向工具同一结论）
  const now = th ? (jieTag(th) ? `${th.zhi}时在交节前，仍属上个月，不能用（${jieTag(th)}；按这个月算是「${th.verdict}」）` : `${th.zhi}时这天「${th.verdict}」${ban.has(th.zhi) ? '（这天提醒时辰勿取）' : ''}：${say(th).replace(/。$/, '')}`) : undefined;
  useEffect(() => {
    if (data && now !== note) onNote(now);
  }, [data, now]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return <p className="pro-why">{error ? errText(error, '时辰') : '正在排这一天的时辰…'}</p>;
  // 第五轮 G-44：这件事的时段（白天）里的才列在前面；时段外的（夜里、清早）折起来，不排第一
  const inWin = hours; // 已去掉时段外与犯本事专门忌的（第五轮 C-05）
  const outWin = outer;
  // 第五轮 C-35：白天（7–17 点）没有吉时也说一句
  const noDaytime = inWin.length > 0 && !inWin.some((h) => '辰巳午未申'.includes(h.zhi));
  const typedBad = tz ? avoid.find((h) => h.zhi === tz) : undefined;
  const self = home ? '请自己定' : '请师傅自定';
  const item = (h: ZiliaoHour) => {
    const { span, night } = hourSpan(h.zhi, h.range, date);
    return (
      <li key={h.zhi} className={night ? 'is-night' : undefined}>
        <button type="button" onClick={() => onPick(follow(`${h.zhi}时（${span}${tag(h.zhi)}）`))}>{h.zhi}时 {span}{hourTag(h.zhi) ? `（${hourTag(h.zhi)}）` : ''}{h.zhi === '午' ? `（${NOON_NOTE}）` : ''}<em>{h.verdict}</em></button>
        <small>{say(h)}</small>
      </li>
    );
  };
  return (
    <div className="pro-hours">
      <span>推荐时辰（点一下带入；和选日子、分享里的「好时辰」同一挑法）：</span>
      {/* 第五轮 C-27：定的是今天、推荐的时辰都已经过了，直说 */}
      {date === ymd(new Date()) && inWin.length > 0 && inWin.every((h) => 2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(h.zhi) + 1 <= new Date().getHours()) && <span>这是今天：推荐的时辰都已经过了，今天还要办的，{self}。</span>}
      {noDaytime && <span>这天白天（7–17 点）没有吉时；白天搬东西、做准备不算，{event === 'banjia' ? '入宅（进门、开火）' : '正式办的那一下'}放在下面的时辰即可。</span>}
      {inWin.length ? <ul>{inWin.map(item)}</ul> : <span>{outWin.length ? `这天白天没有好时辰，${self}（时段外的见下面）。` : `这一天没有特别好的时辰，${self}。`}</span>}
      {outWin.length > 0 && (
        <details className="pro-minnan">
          <summary>时段外还有 {outWin.length} 个（夜里、清早，点开看）</summary>
          <ul>{outWin.map(item)}</ul>
        </details>
      )}
      {flawed.length > 0 && <p className="pro-why">不推荐（这件事专门忌这个时辰，等级不改）：{flawed.map((h) => `${h.zhi}时（${hourSpan(h.zhi, h.range, date).span}，${h.verdict}）：${say(h).replace(/。$/, '')}`).join('；')}</p>}
      {/* 凶时也说出来，免得把开席、迎亲排进去（第三轮 C-04：婚宴的酉时大凶没有提示） */}
      {avoid.length > 0 && <p className="pro-why">避开：{avoid.map((h) => `${h.zhi}时（${hourSpan(h.zhi, h.range, date).span}，${['凶', '大凶'].includes(h.verdict) ? h.verdict : ban.has(h.zhi) ? '这天提醒时辰勿取' : `${jieTag(h)}，不能用`}）`).join('、')}</p>}
      {typedBad && <p className="pro-warn" role="note">时辰栏填的{tz}时这天{['凶', '大凶'].includes(typedBad.verdict) ? `是「${typedBad.verdict}」：${say(typedBad)}` : ban.has(typedBad.zhi) ? '提醒时辰勿取' : `${jieTag(typedBad)}，`}{home ? '请留意' : '请师傅留意'}；照填会照印在单子上。</p>}
    </div>
  );
}
