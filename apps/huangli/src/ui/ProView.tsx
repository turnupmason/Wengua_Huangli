/**
 * 出日课（职业择日师）：承接委托 → 各用事分别筛日 → 比较两个候选 → 定日定时 → 定稿 → 打印 A4 日课表。
 * 家庭用户不必经过这里：「选日子」里直接选婚嫁即可。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MAX_DAY, SHAN_RING, TIME_BASIS, ZODIAC, menXiang, ymd, isGood, tierOf, tuiYiBu, coupleKey, zhuKey, type AlmanacBasisAnswer, type Zhu, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacShanAnswer, type Couple, type EventId, type ZiliaoHour } from '../domain/almanacShared';
import { BUYI, KE_TYPES, MANY_COMMISSIONS, isZhai, placeXz, SHAN_24, SHAN_JIAN, birthGz, gzOfBirth, chongLine, chongNewlywed, chongWho, clientReasons, cnDate, cnNums, jieClient, minguo, peopleOf, wangGzOf, exportText, importText, fenOf, hourSpan, jieText, menSeasonShown, noCandWhy, orderWarnings, proXz, sameFinal, siZhu, sortHours, splitReasons, zhuWho, coupleText, shanText, deleteCommission, finalize, finalizeProblems, loadCommissions, neededInputs, newCommission, reprintNote, saveCommission, type Commission, type FinalVersion, type ItemChoice, type KeItemDef, type KeTypeId, type Shan } from '../domain/pro';
import { shiftMonth } from '../domain/selection';
import { dateLabel } from '../domain/share';
import { errText as netText, fetchBasis, fetchEvent, fetchShan } from '../services/api';
import { bjOf, jiaNames, loadStore, useJia, wifeLead, type Jia } from '../services/jia';
import { BirthPlace, ZhDate } from './JiaCard';
import type { EntitlementState } from '../services/entitlement';
import { AlmanacLock, RankCard, levelText, useRemote } from './common';
import { compareWith, rankMonth } from '../domain/rank';
import { bannedHours, hourTag, hourWhy, hourWindow, jieTag } from '../domain/hourSay';
import { follow } from '../domain/fanti';
import { shareSheetImage, type SheetRow } from '../domain/shareImage';
import { fxRegion } from '../domain/products';
import type { HolidayRegion } from '../domain/holidays';
import { DALIYUE_NOTE, isDaliyue, isInternal, plainCaution, plainVotes, plainYxj, plainZonghe } from '../domain/plain';
import './pro.css';
/** 留意：不出内部话（「尚未计入，请师傅复核」）；「春不作东门」一类只在门朝那一方时留下。 */
const shownFor = (shan?: string) => (c: string) => !isInternal(c) && menSeasonShown(c, shan);
const isYgj = (d: Pick<Judged, 'zonghe'>) => !!d.zonghe?.why.some((w) => w.startsWith('杨公忌日'));
/**
 * 坐山、主命那几条写明是谁（第四轮 G-03、G-10、G-11）：不再统一冠「宅主、朝向」「房子坐山、主事人」，
 * 每句自己说「女主人（属牛）」「新郎（属龙）」「店坐酉山（店门朝东）」。swap：入宅以女主人为主时服务器的事主是女主人。
 */
function ownersOf(c: Commission, itemId: string, swap = false): Record<string, string> {
  const ps = peopleOf(c, itemId).map(([w, g]) => [w, g.replace('?', '')] as [string, string]);
  const o: Record<string, string> = {};
  for (const [w, g] of ps) for (const ch of g) o[ch] = o[ch] && o[ch] !== w ? `${o[ch]}和${w}` : w;
  if (c.type !== 'marriage') Object.assign(o, swap ? { 事主: '女主人', 女主人: zhuWho(c.type, itemId) } : { 事主: zhuWho(c.type, itemId), 女主人: '女主人' }, itemId === 'anzang' ? { 祭主: '亡者或主祭' } : {});
  return o;
}
/** 出日课里的措辞（第四轮 G-24、G-47）：没有「上面的黄道黑道」；「本 App」对客户说不通。 */
const proSay = (s: string) =>
  s.replace(/本 App 不降级/g, '只提醒、不降级').replace(/；和上面的黄道黑道是两套说法/g, '（与常说的黄道黑道是两套说法）').replace(/（和上面的黄道黑道是两套说法）/g, '（与常说的黄道黑道是两套说法）');
/** 造葬：凶星后果不细说（第四轮 G-32：家里刚出事，「一年内有丧事、血光」太吓人）。 */
const soften = (s: string) => s.replace(/(碰上它)，[^；。）]*/g, '$1不利');
const isMinnan = (c: string) => /闽台|黄鞋/.test(c);
const DALI = '女命行嫁大利月出《玉匣记》';
/** 留意的整理（第四轮 G-02）：大利月两说只在用事开头说一次；「时辰不要选 X 时」合成一句；闽台通书、只提醒不降级的另收起来。 */
function sortCautions(cs: string[]): { main: string[]; minnan: string[] } {
  const ps = cs.filter((c) => !c.startsWith(DALI)).map((c) => proSay(plainCaution(c)));
  const ban = ps.map((c) => /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/.exec(c)).filter((x): x is RegExpExecArray => !!x);
  const rest = ps.filter((c) => !/时辰不要选\S时，否则/.test(c));
  return {
    main: [...(ban.length ? [`这天时辰不要选${ban.map((x) => `${x[1]}时（${x[2]}）`).join('、')}（按《剋择讲义》看新人的出生年）`] : []), ...rest.filter((c) => !isMinnan(c))],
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
    if (s === '' || s === 'cn' || s === 'hk' || s === 'tw') return s;
  } catch {
    /* 读不到按地区 */
  }
  const r = typeof navigator === 'undefined' ? null : fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language]);
  return r === 'CN' ? 'cn' : r === 'HK' || r === 'MO' ? 'hk' : r === 'TW' ? 'tw' : '';
}
/** 玉匣记专项：判「忌」时只列不宜的原因，不列名单理由（免得「说不宜」又「在名单里」）。 */
const yxjLines = (d: Pick<Judged, 'level' | 'reasons' | 'ji'>) => (d.level === '忌' ? d.ji : d.reasons);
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
  const [state, setState] = useState<{ key: string | null; days: Judged[] | null; error: unknown }>({ key: null, days: null, error: null });
  const { tries, retry } = useRetry(key, state.key === key && !!state.error);
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(months.map((m) => fetchEvent(m, event!, couple ?? undefined, zhu))).then(
      (all: AlmanacEventAnswer[]) => live && setState({ key, days: all.flatMap((a) => a.days), error: null }),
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
  const [dup, setDup] = useState<string | null>(null);
  const doImport = async (text: string | undefined, overwrite = false) => {
    if (text === undefined) return;
    const r = importText(text, overwrite);
    setDup(r?.ok && r.skipped && !overwrite ? text : null);
    setIoMsg(!r ? '这个文件不是出日课导出的委托文件，没有导入。' : !r.ok ? '这台设备的存储空间满了，没能导入。' : `导入 ${r.added} 份委托${r.skipped ? `；本机已有同号的 ${r.skipped} 份，没有覆盖` : ''}${r.bad ? `；${r.bad} 份认不出，没有导入` : ''}。`);
    setList(loadCommissions());
  };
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
        <button type="button" onClick={() => start('marriage')}>新建婚嫁日课<small>纳采 · 安床 · 嫁娶</small></button>
        <button type="button" onClick={() => start('ruzhai')}>新建入宅日课<small>入宅 · 安床</small></button>
        <button type="button" onClick={() => start('zaozang')}>新建造葬日课<small>竖造 · 安葬 · 坐山资料</small></button>
        <button type="button" onClick={() => start('kaiye')}>新建开业日课<small>开业 · 签约 · 安门</small></button>
        <button type="button" onClick={() => start('zhuangxiu')}>新建装修入伙日课<small>动土 · 安门 · 安灶 · 入宅 · 安床</small></button>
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
        {dup && <button type="button" onClick={() => doImport(dup, true)}>用导入的覆盖本机同号的委托</button>}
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
  const setChoice = (id: string, patch: Partial<Commission['choices'][string]>) => set({ choices: { ...c.choices, [id]: { ...c.choices[id], ...patch } } });
  // 每项用事的范围判语（hooks 次序固定：按类型的全部项目各调一次）。
  const couple: Couple | null = c.couple?.bride && c.couple?.groom ? c.couple : null;
  const fen = fenOf(c);
  const zhuGz = gzOfBirth(c, 'zhu');
  const nvGz = isZhai(c.type) ? gzOfBirth(c, 'nv') : undefined;
  // 坐山与主命（1.20.0，D-0018）：与选日子「我家」同一套规则；安葬用坟的坐山（fen），其余用房子、店门的坐山；入宅另带女主人生年（zhu.nv）
  // 造葬：竖造看宅主、安葬看亡者或主祭（第四轮 G-36）；入宅以女主人为主时入宅一项换位（第四轮 G-27，同「我家」以妻子为主）
  const swapOf = (it: KeItemDef) => isZhai(c.type) && !!c.nvLead && it.id === 'banjia' && !!zhuGz && !!nvGz;
  const zhuOfItem = (it: KeItemDef): Zhu | undefined => {
    if (it.ruleEvent === 'jiaqu') return undefined;
    const gz = it.ruleEvent === 'anzang' ? wangGzOf(c) : c.type === 'zaozang' && !c.items.includes('shuzao') ? undefined : zhuGz;
    const z: Zhu = { gz: swapOf(it) ? nvGz : gz, ...(nvGz ? { nv: swapOf(it) ? zhuGz : nvGz } : {}), ...(it.ruleEvent === 'anzang' ? { fen: fen?.shan || undefined } : { shan: c.shan?.shan || undefined }) };
    return z.gz || z.nv || z.shan || z.fen ? z : undefined;
  };
  // 某一项点了「往后看」：只这一项改看那 3 个月（第三轮 m2：不改整份委托的起始月）
  const monthsOf = (it: KeItemDef) => {
    const f = c.choices[it.id]?.from;
    return f ? [0, 1, 2].map((i) => shiftMonth(clampMonth(f), i)).filter((m) => m <= LAST_MONTH) : months;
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
  const warns = orderWarnings(c.type, (id) => (c.items.includes(id) ? c.choices[id]?.date : undefined));
  // 定的日子冲到新人、主事人（第四轮 G-08、G-18）：定稿前和先后次序一起再确认一次（G-13 n1）
  const chongs = type.items.flatMap((it) => {
    const d = c.items.includes(it.id) ? c.choices[it.id]?.date : undefined;
    const j = d ? judgedOf(it.id, d) : null;
    return j ? chongWho(c, it.id, j.ganzhi).map((w) => `${it.label}定在${md(d!)}（${j.ganzhi}日），这天冲${w}`) : [];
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
  const placesOf = (j: Jia) => [...(j.shan && !j.noHouse ? [{ name: '房子', shan: j.shan }] : []), ...(j.places ?? [])];
  const animalOf = (gz?: string) => ZODIAC.find((z) => z.zhi === gz?.[1])?.animal;
  const jiaOpts = sets.flatMap((j, si) => {
    const name = j.name || '我家';
    const [zb] = bjOf(j, wifeLead(j));
    if (c.type === 'marriage') {
      const [g, b] = [birthGz(...bjOf(j)), birthGz(...bjOf(j, true))];
      const [na, nv] = jiaNames(j);
      return !j.single && g && b ? [{ v: `${si}:m`, t: `${name}：${na}属${animalOf(g)}、${nv}属${animalOf(b)}，带生年` }] : [];
    }
    return [
      ...(c.type !== 'zaozang' ? placesOf(j).map((p, pi) => ({ v: `${si}:${pi}`, t: `${name}：${p.name}（坐${p.shan}山）${zb ? '，带生日' : ''}` })) : []),
      ...(zb ? [{ v: `${si}:-1`, t: `${name}：只带生日` }] : []),
    ];
  });
  const fromJia = (v: string) => {
    const [si, pi] = v.split(':');
    const j = sets[Number(si)];
    if (!j) return;
    if (pi === 'm') {
      const [g, b] = [birthGz(...bjOf(j)), birthGz(...bjOf(j, true))];
      if (g && b) set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), bride: b[1], groom: g[1], brideGz: b, groomGz: g } });
      return;
    }
    const p = Number(pi) >= 0 ? placesOf(j)[Number(pi)] : null;
    const two = isZhai(c.type) && !j.single;
    // 第四轮 O-11：生日、时刻照「我家」原样带入，出生地一起带，算生年时才换成北京时间（亡者没有出生地一栏，仍先换好）
    const raw = (nv: boolean) => (nv ? { birth: j.nvBirth, time: j.nvTime, tz: j.nvTz } : { birth: j.birth, time: j.time, tz: j.tz });
    const z = raw(two ? false : wifeLead(j));
    const n = raw(true);
    const [wb, wt] = bjOf(j, two ? false : wifeLead(j));
    const who = c.type === 'zaozang' && !c.items.includes('shuzao') ? { wangBirth: wb, wangTime: wt } : { zhuBirth: z.birth, zhuTime: z.time, zhuTz: z.tz };
    set({ ...(p ? { shan: { shan: p.shan, jian: '' } } : {}), ...who, ...(two ? { nvBirth: n.birth, nvTime: n.time, nvTz: n.tz, nvLead: wifeLead(j) || undefined } : {}) });
  };
  const shanSelect = (label: string, value: Shan | null | undefined, onPick: (s: Shan) => void) => (
    <>
      <label>
        <span>{label}</span>
        <select value={value?.shan ?? ''} onChange={(e) => onPick({ shan: e.target.value, jian: '' })}>
          <option value="">请选择</option>
          {SHAN_24.map((x) => <option key={x} value={x}>{x}山</option>)}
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
      {/* 出生地（第四轮 O-11）：亡者不填，只给主事人、女主人 */}
      {k !== 'wang' && <BirthPlace who={k === 'nv' ? '女主人' : '主事人'} date={c[`${k}Birth`]} time={c[`${k}Time`]} tz={c[`${k}Tz`]} onTz={(v) => set({ [`${k}Tz`]: v })} />}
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
          {c.type === 'zaozang' && c.items.includes('shuzao') && shanSelect('房子坐山（竖造）', c.shan, (s) => set({ shan: s }))}
          {c.type === 'zaozang' && c.items.includes('anzang') && shanSelect('坟的坐山（安葬）', fen, (s) => set({ fen: s }))}
          {needs.has('shan') && <p className="pro-why">候选日按坐山筛（与选日子「我家」同一套规则）；竖造看房子、安葬看坟，两处不是同一座山时分开选。另照录两部通书的坐山表（《永吉通书》卷八、《剋择讲义》二十四山总局）供师傅对照。</p>}
          {/* 第四轮 A-10：没带生日时，和选日子（按「我家」加判过）的等级可能不同，要说清 */}
          {c.type !== 'marriage' && !zhuGz && <p className="pro-why">没填主事人生日：这里不按出生年加判（相冲、相合、贵人、禄日等），选日子里按「我家」加判过，所以同一天两边的等级可能不同（可能高也可能低）。填了生日或从「我家」带入后就一致。</p>}
          {(isZhai(c.type) || c.type === 'kaiye') && (
            <label>
              <span>{c.type === 'kaiye' ? '店门' : '大门'}朝向（选填）</span>
              <select value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: e.target.value ? { shan: e.target.value, jian: '' } : null })}>
                <option value="">不看朝向</option>
                {SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]).map((x) => <option key={x} value={x}>{c.type === 'kaiye' ? '店门' : '大门'}朝{menXiang(x).dir}（坐{x}山）</option>)}
              </select>
            </label>
          )}
          {(isZhai(c.type) || c.type === 'kaiye' || (c.type === 'zaozang' && c.items.includes('shuzao'))) && birthInputs(c.type === 'zaozang' ? '宅主生日（竖造；选填）' : c.type === 'kaiye' ? '店主生日（选填）' : '宅主生日（选填）', 'zhu')}
          {c.type === 'zaozang' && c.items.includes('anzang') && birthInputs('亡者或主祭的人生日（安葬；选填）', 'wang')}
          {isZhai(c.type) && birthInputs('女主人生日（选填；安床以女主人为主，入宅兼看）', 'nv')}
          {isZhai(c.type) && c.zhuBirth && c.nvBirth && (
            <label className="pro-check"><input type="checkbox" checked={!!c.nvLead} onChange={(e) => set({ nvLead: e.target.checked || undefined })} />入宅以女主人为主（宅主只避冲）</label>
          )}
          <label>
            <span>从哪个月起</span>
            <input type="month" min={FIRST_MONTH} max={LAST_MONTH} value={c.from} onChange={(e) => e.target.value && set({ from: clampMonth(e.target.value) })} />
          </label>
          <label>
            <span>看几个月</span>
            <select value={c.months} onChange={(e) => set({ months: Number(e.target.value) })}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n} 个月</option>)}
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
        return <ItemPanel key={it.id} n={i + 2} it={it} c={c} owners={ownersOf(c, it.id, swapOf(it))} picked={picked} months={x.months} placeShan={(grave ? fen : c.shan)?.shan} warns={warns.filter((w) => w.ids.includes(it.id))} onLater={(m) => setChoice(it.id, { from: m })} days={x.r.days} error={x.r.error} onRetry={x.r.retry} member={member} zhu={x.zhu} couple={couple} choice={c.choices[it.id] ?? {}} onChoice={(p) => setChoice(it.id, p)} others={ranges.filter((y) => y.it.id !== it.id && c.items.includes(y.it.id) && y.it.ruleEvent).map((y) => ({ it: y.it, days: y.r.days }))} shanDays={it.needs.includes('shan') ? (grave ? fenState.data : houseState.data) : null} />;
      })}

      <section className="pro-card">
        <h3>定稿与打印</h3>
        {problems.length > 0 ? (
          <>
            <ul className="pro-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
            {/* 第四轮 G-41：定稿键灰着时说清怎么办 */}
            {problems.some((p) => p.endsWith('还没有定日')) && <p className="pro-why">在上面各项里点「定为此日」或填「师傅自定日期」；这次不办的事，到「一、委托资料」最下面「这次要择的用事」里取消勾选。</p>}
          </>
        ) : askSure && !unchanged ? (
          <div className="pro-warn" role="alert">
            <p>定稿前请再核对 {warns.length + chongs.length} 处：</p>
            {warns.map((w) => <p key={w.text}>· 先后次序：{w.text}</p>)}
            {chongs.map((t) => <p key={t}>· {t}（客户单上的「属某某者回避」会和委托人对上；自定日的客户单理由默认留空）</p>)}
            <label className="pro-check"><input type="checkbox" checked={sure === askSure} onChange={(e) => setSure(e.target.checked ? askSure : '')} />已核对，仍按现在的日子定稿（这几处会印在核对单上）</label>
          </div>
        ) : unchanged ? (
          <p className="pro-why">第 {last!.version} 版定稿之后内容没有改动，不必再定稿；要改日期、时辰或意见，改完再定稿。</p>
        ) : (
          <p className="pro-why">资料齐全。定稿会记下各用事的日期、时辰、时间基准与师傅意见；以后规则更新，旧单仍按定稿重印。</p>
        )}
        {/* 第四轮 G-22：没选时辰的，客户单印「时辰另定」 */}
        {!problems.length && noHour.length > 0 && <p className="pro-why">{noHour.join('、')}还没选时辰：客户单上印「时辰另定」。可在各项下面点推荐的时辰带入。</p>}
        <button type="button" className="pro-final" disabled={!next || unchanged || (!!askSure && sure !== askSure)} onClick={doFinal}>
          {!c.finals.length ? '定稿' : unchanged ? `已定稿（第 ${last!.version} 版）` : `改动后定稿第 ${c.finals.length + 1} 版`}
        </button>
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

function ItemPanel({ n, it, c, owners, picked, months, placeShan, warns, onLater, days, error, onRetry, member, zhu, couple, choice, onChoice, others, shanDays }: { onRetry?: () => void; n: number; it: KeItemDef; c: Commission; owners: Record<string, string>; picked: { day: Judged | null; error: unknown } | null; months: string[]; placeShan?: string; warns: { text: string }[]; onLater: (from: string | undefined) => void; days: Judged[] | null; error: unknown; member: boolean; zhu?: Zhu; couple: Couple | null; choice: ItemChoice; onChoice: (p: Partial<ItemChoice>) => void; others: { it: KeItemDef; days: Judged[] | null }[]; shanDays?: AlmanacShanAnswer | null }) {
  const cn = ['', '', '二', '三', '四', '五'][n] ?? String(n);
  const [cmp, setCmp] = useState<string[]>([]);
  // 已经过去的日子不当候选（AI 用户 u2）
  const today = ymd(new Date());
  const grave = it.ruleEvent === 'anzang';
  // 1.23.0（F-34，D-0020）：婚嫁日课的纳采、安床也看新人——冲新郎或新娘生肖的日子不列（同嫁娶）
  // 第四轮 G-34、G-27：入宅日课也不列冲宅主、女主人生肖的日子（同婚嫁不列冲新人的；等级不改，师傅自定仍可定）
  const chongNew = (d: Judged) => (c.type === 'marriage' && chongNewlywed(it.id, d.ganzhi, couple)) || (isZhai(c.type) && chongWho(c, it.id, d.ganzhi).length > 0);
  const pool = (days ?? []).filter((d) => !chongNew(d));
  // 1.23.0（G-28）：安葬同一等级里，《永吉》该山本月列入的排前（不改等级）
  const yj = (d: Judged) => (grave && shanDays?.days[d.date]?.anzang ? 1 : 0);
  const prefer = grave && shanDays ? { of: yj, loss: '《永吉通书》本山本月没有列入' } : undefined;
  const good = pool.filter((d) => d.date >= today && isGood(d)).sort(compareWith(prefer));
  const needCouple = it.needs.includes('couple') && !(c.couple?.bride && c.couple?.groom);
  const toggleCmp = (d: string) => setCmp((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].slice(-2)));
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const rank = useMemo(() => rankMonth(pool.filter((d) => d.date >= today), c.type !== 'marriage', prefer), [days, today, c.type, couple?.bride, couple?.groom, shanDays]); // eslint-disable-line react-hooks/exhaustive-deps
  const bestDates = new Set(rank.best.map((d) => d.date));
  const skipped = pool.length < (days ?? []).length ? (days ?? []).filter((d) => d.date >= today && isGood(d) && chongNew(d)).length : 0;
  const place = { type: c.type, grave, shan: placeShan };
  const xzT = (x: string, date: string) => proXz(x, { ...place, date, owners });
  const shown = shownFor(c.shan?.shan);
  const tx = (s: string) => (c.type === 'zaozang' ? soften(proSay(s)) : proSay(s));
  const later = shiftMonth(months[months.length - 1] ?? c.from, 1) <= LAST_MONTH;
  // 整年都一样的提醒（五黄、太岁冲生肖）只在开头说一次（第四轮 G-23）
  const isYearNote = (x: string) => /今年|太岁\S冲本命/.test(x);
  const yearNotes = [...new Set(good.flatMap((d) => (d.zonghe?.xz?.notes ?? []).filter(isYearNote).map((x) => xzT(x, d.date))))];
  const daliyue = (days ?? []).some((d) => d.cautions.some((x) => x.startsWith(DALI)));
  const holMod = useRemote(holRegion() ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holOf = (d: string) => (holMod ? holMod.holidayOf(d, holRegion() as HolidayRegion) : null);
  const bestTier = good.length ? tierOf(good[0]) : null;
  // 候选卡；师傅自定的日子也用它（acts=false：不比较，已定）；不是候选的日子另列诸书合看的不利项（第三轮 G-01：含不宜的理由）
  const dayCard = (d: Judged, acts = true) => {
    const zh = d.zonghe && plainZonghe(d.zonghe);
    const xz = d.zonghe?.xz;
    const cau = sortCautions(d.cautions.filter(shown));
    const who = chongWho(c, it.id, d.ganzhi);
    const hol = holOf(d.date);
    // 大利月不当理由（G-12）；吉神在「另有」里已说的不重复（G-48）
    const bigDe = (zh?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
    const yxj = (d.level === '忌' ? [] : d.reasons.filter((r) => !isDaliyue(r))).map(plainYxj).filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); });
    return (
      <li key={d.date} id={acts ? `cand-${it.id}-${d.date}` : undefined} className={choice.date === d.date ? 'on' : ''}>
        <span className="pro-d">
          <b>{dateLabel(d.date)}</b>
          <small>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</small>
          {jieText(d.date) && <small>{jieText(d.date)}</small>}
          {/* 第四轮 G-43：标假日；清明是扫墓的日子 */}
          {(hol || jieText(d.date).includes('交清明')) && <small className="c">{hol ? `${hol.name}${hol.work ? '（调休上班）' : '（放假）'}` : '清明'}{/清明/.test(hol?.name ?? '清明') ? '：清明是扫墓的日子，办喜事请和客户商量' : ''}</small>}
          {/* 第四轮 G-18：冲到新人、主事人的，红字写明冲谁 */}
          {who.length > 0 && <small className="c is-ygj">这天冲{who.join('、')}</small>}
          {isYgj(d) && <small className="is-ygj">杨公忌日，已降一等</small>}
          {d.zonghe && <small>{plainVotes(d.zonghe)}</small>}
          {/* 第四轮 G-02 m2：否决、降等的放在前面 */}
          {xz && [...xz.veto, ...xz.minor].map((x) => <small key={x} className="c">{xz.veto.includes(x) ? '不宜' : '降一等'}：{xzT(x, d.date)}</small>)}
          {d.level === '忌' ? <small className="c">《玉匣记》说不宜的原因：{d.ji.map((x) => tx(plainYxj(x))).join('；')}</small> : yxj.length > 0 && <small>{yxj.map(tx).join('；')}</small>}
          {zh && zh.good.length > 0 && <small className="pro-good">另有：{zh.good.join('；')}</small>}
          {zh && !isGood(d) && zh.bad.length > 0 && <small className="c">不利：{zh.bad.map(tx).join('；')}</small>}
          {xz && xz.good.length > 0 && <small className="pro-good">{xz.good.map((x) => xzT(x, d.date)).join('；')}</small>}
          {cau.main.length > 0 && <small className="c">留意：{cau.main.map(tx).join('；')}</small>}
          {cau.minnan.length > 0 && (
            <details className="pro-minnan">
              <summary>另有 {cau.minnan.length} 条闽台通书的说法，只提醒、不降级（点开看）</summary>
              {cau.minnan.map((x) => <small key={x}>{x}</small>)}
            </details>
          )}
          {xz && xz.notes.filter((x) => !yearNotes.includes(xzT(x, d.date))).map((x) => <small key={x}>提醒：{xzT(x, d.date)}</small>)}
          {shanDays?.days[d.date] && (
            <small className={shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? 'pro-shan is-on' : 'pro-shan'}>
              《永吉通书》卷八{shanText(shanDays)}本月{it.id === 'anzang' ? '安葬' : '竖造'}吉日：{shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? `列入${grave ? '（同一等级排在前面）' : ''}` : '未列'}
            </small>
          )}
        </span>
        <span className="seals">
          {acts && bestDates.has(d.date) && <em className="seal is-best">最吉</em>}
          <em className={`seal ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</em>
        </span>
        {acts ? (
          <span className="pro-acts">
            <button type="button" aria-pressed={cmp.includes(d.date)} onClick={() => toggleCmp(d.date)}>{cmp.includes(d.date) ? '取消比较' : '比较'}</button>
            <button type="button" aria-pressed={choice.date === d.date} onClick={() => onChoice({ date: d.date, custom: undefined, reasons: undefined })}>{choice.date === d.date ? '已定此日' : '定为此日'}</button>
          </span>
        ) : (
          <span className="pro-acts"><em className="pro-pending">师傅自定</em></span>
        )}
      </li>
    );
  };
  const rs = choice.reasons ?? (picked?.day ? clientReasons(picked.day) : []);
  return (
    <section className="pro-card">
      <h3>{cn}、{it.label}</h3>
      <p className="pro-why">{it.note}</p>
      {/* 装修入伙日课（第四轮裁决 28）：装修要几个月，各项各自从哪个月起看 */}
      {c.type === 'zhuangxiu' && member && (
        <div className="pro-form">
          <label>
            <span>这一项从哪个月起（看三个月；装修要几个月的，入宅、安床往后挑）</span>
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
            {skipped > 0 && `；冲${c.type === 'marriage' ? '新郎或新娘' : '宅主或女主人'}生肖的 ${skipped} 天不列`}
            {good.length > 0 && '。'}
            {good.length === 0 && `。${noCandWhy(days, today, place)}`}
            {/* 第四轮 G-51：候选很少或都只到「平」，直说 */}
            {bestTier === '平' && `这几个月没有「次吉」以上的日子，${good.length === 1 ? '这一天' : `这 ${good.length} 天`}都只是「平」（古书说法不一），最好再往后看。`}
            {good.length > 0 && good.length <= 2 && bestTier !== '平' && '候选很少，也可以再往后看看。'}
          </p>
          {good.length <= 2 && later && <button type="button" className="pro-later" onClick={() => onLater(shiftMonth(months[months.length - 1], 1))}>这一项往后看三个月</button>}
          {/* 第四轮 G-12、G-02：大利月两说只说一次（选日子同） */}
          {it.ruleEvent === 'jiaqu' && daliyue && (
            <details className="pro-minnan">
              <summary>大利月、闽台通书的大忌怎么看（点开看）</summary>
              <small>{DALIYUE_NOTE.replace('本 App ', '这里')}</small>
              <small>三杀、披麻、天狗、冲天嗣等，是闽台一派的《剋择讲义》列的嫁娶大忌；官修《协纪辨方书》不忌，只在每天的「留意」里收起来提醒，不降级。</small>
            </details>
          )}
          {yearNotes.length > 0 && <p className="pro-why">整年的提醒（每个候选都一样，不降等）：{yearNotes.join('；')}</p>}
          {choice.from && <button type="button" className="pro-later" onClick={() => onLater(undefined)}>回到委托的月份</button>}
          <RankCard rank={rank} label={it.label} scope={`${months.length} 个月内`} owners={owners} say={(s, d) => proSay(placeXz(s, { ...place, date: d })).replace(/你家人|你家/g, c.type === 'marriage' ? '新人' : zhuWho(c.type, it.id))} onPick={(d) => document.getElementById(`cand-${it.id}-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />
          {good.length > 0 && (
            <ul className="pro-cands">
              {good.map((d) => dayCard(d))}
            </ul>
          )}
          {/* 1.25.0（D-0021 第 4、5 点）：一天都没有时，退一步的几天（等级不变；要用由师傅自定并写意见） */}
          {good.length === 0 && (() => {
            const tui = tuiYiBu(pool.filter((d) => d.date >= today), grave);
            return tui.length > 0 && (
              <p className="pro-why">
                {grave ? '丧事不能等——退一步：不算坟的坐山整年那几条时不凶、最好的几天' : '退一步：只犯整年一条、其余都吉的几天'}（实际仍不宜，等级没有放宽）：{tui.map((d) => `${dateLabel(d.date)}（不算时${d.zonghe!.unYear!.tier}）`).join('、')}。
                {grave ? '民间常见先暂厝，或请师傅调整兼向；' : ''}要用其中一天，请在下面「师傅自定日期」定，并写明意见。
              </p>
            );
          })()}
          {cmp.length === 2 && <Compare a={byDate.get(cmp[0])!} b={byDate.get(cmp[1])!} others={others} shown={shown} />}
          {/* 师傅自定日期（第三轮 G-01）：任意一天都看判语；定稿须写意见、标「师傅自定」 */}
          <div className="pro-form">
            <label>
              <span>不在候选里？师傅自定日期</span>
              <input
                type="date"
                min="1901-01-01"
                max={MAX_DAY}
                value={choice.custom ? choice.date ?? '' : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  onChoice(v ? { date: v, custom: !good.some((d) => d.date === v), reasons: undefined } : { date: undefined, custom: undefined, reasons: undefined });
                }}
              />
              {choice.custom && <ZhDate value={choice.date} />}
            </label>
            {/* 第四轮 G-50：填的日子正好是候选，就定那张候选卡，说一声 */}
            {choice.date && !choice.custom && <p className="pro-why">已定 {dateLabel(choice.date)}：这一天在候选里，见上面标「已定此日」的那张。</p>}
          </div>
          {choice.custom && choice.date && (picked?.day ? <ul className="pro-cands pro-custom">{dayCard(picked.day, false)}</ul> : <p className="alm-wait">{picked?.error ? errText(picked.error, '判语') : '正在取这一天的判语…'}</p>)}
          {/* 第四轮 G-08 u3：自定了不宜的日子，可让客户单说一句 */}
          {choice.custom && choice.date && <label className="pro-check"><input type="checkbox" checked={!!choice.buyi} onChange={(e) => onChoice({ buyi: e.target.checked || undefined })} />客户单印一句「{BUYI}」</label>}
        </>
      )}
      {warns.map((w) => <p key={w.text} className="pro-warn" role="note">先后次序：{w.text}</p>)}
      <div className="pro-form">
        <label>
          <span>时辰（可留空）</span>
          <input value={choice.hour ?? ''} onChange={(e) => onChoice({ hour: e.target.value, hourFrom: 'hand' })} placeholder="例：巳时（9–11 点）" />
        </label>
        {choice.date && it.ruleEvent && member && <HourPick date={choice.date} event={it.ruleEvent} couple={couple ?? undefined} zhu={zhu} who={it.ruleEvent === 'jiaqu' ? '新人' : zhuWho(c.type, it.id)} typed={choice.hour ?? ''} note={choice.hourNote} onNote={(hourNote) => onChoice({ hourNote })} onPick={(h) => onChoice({ hour: h, hourFrom: 'pick' })} />}
        <p className="pro-why">时辰可点上面推荐的，也可自己填；空着的，给客户的单子上印「时辰另定」。</p>
        {/* 客户单理由（第三轮 G-09）：客户单不印等级，最多两条，师傅可删改，定稿存进快照 */}
        {it.ruleEvent && choice.date && picked?.day && (
          <>
            {[0, 1].map((k) => (
              <label key={k} className="pro-wide">
                <span>客户单理由 {k + 1}（可改可删；客户单不印等级）</span>
                <input value={rs[k] ?? ''} onChange={(e) => onChoice({ reasons: [0, 1].map((i) => (i === k ? e.target.value : rs[i] ?? '')) })} />
              </label>
            ))}
            {choice.reasons && <button type="button" className="pro-later" onClick={() => onChoice({ reasons: undefined })}>用回建议的理由</button>}
          </>
        )}
        {it.ruleEvent && (
          <label className="pro-wide"><span>{choice.custom ? '师傅意见（自定的日子必填，印在日课表上）' : '师傅补充意见（可留空）'}</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} placeholder={choice.custom ? '写明为何定这一天、所据何书何法' : undefined} /></label>
        )}
      </div>
    </section>
  );
}

/** 两个候选并排：本事的判语，以及同一天对其他用事的结论（同一日对两个用事可能不同）。 */
function Compare({ a, b, others, shown }: { a: Judged; b: Judged; others: { it: KeItemDef; days: Judged[] | null }[]; shown: (c: string) => boolean }) {
  // 理由去掉各自的日干支再比（第三轮 y2：两天都在同一张吉日名单里，「共同理由」却写「无」）
  const yx = splitReasons(yxjLines(a), yxjLines(b));
  const ca = splitReasons(a.cautions.filter(shown), b.cautions.filter(shown));
  const col = (d: Judged, mine: string[], cautions: string[]) => (
    <td>
      <b>{dateLabel(d.date)}</b>
      <p>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</p>
      <p className={`seal-inline ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</p>
      {d.zonghe && <p className="c">{plainVotes(d.zonghe)}</p>}
      {mine.map((r) => <p key={r} className={d.level === '忌' ? 'c' : undefined}>{d.level === '忌' ? '－' : '＋'} {plainYxj(r)}</p>)}
      {cautions.map((r) => <p key={r} className="c">· {proSay(plainCaution(r))}</p>)}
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
      <caption>两日比较（「＋」有利、「－」不利、「·」留意；只列出各自独有的理由；共同理由：{[...yx.common, ...ca.common].map((r) => plainYxj(r).replace(/^这天（\S\S日）/, '两天都')).join('；') || '无'}）</caption>
      <tbody>
        <tr>
          {col(a, yx.onlyA, ca.onlyA)}
          {col(b, yx.onlyB, ca.onlyB)}
        </tr>
      </tbody>
    </table>
  );
}


/** A4 日课表：客户版（白话）与师傅核对单（详细依据）。预览即打印内容。 */
function PrintSheet({ c, v, kind, onClose, onStyle }: { c: Commission; v: FinalVersion; kind: PrintKind; onClose: () => void; onStyle: (red: boolean) => void }) {
  const note = reprintNote(v);
  // 造葬是丧事：不出红单，客户单不用红线、红字（第四轮 G-31）
  const mourn = c.type === 'zaozang';
  const red = kind === 'client' && c.sheet === 'red' && !mourn;
  // 客户单理由（第三轮 G-09）：快照里存了用存的；旧定稿没有，按快照里的判语取建议（不重新推算）
  const reasonsOf = (it: FinalVersion['items'][number]) => it.clientReasons ?? (it.judged ? clientReasons({ ...it.judged, date: it.date }) : []);
  // 分金留空栏给师傅手填（第三轮 G-06）：有坐山才印；写明是谁的分金，客户单加一句说明（第四轮 G-07）
  const fenjin = (c.type === 'zaozang' ? ('fen' in v ? [v.shan && '房子', v.fen && '坟'] : [v.shan && '']) : [v.shan && (c.type === 'kaiye' ? '店门' : '大门')]).filter((x): x is string => typeof x === 'string');
  const fenjinLine = fenjin.length > 0 && (
    <p className="ps-meta ps-fenjin">
      {fenjin.map((p) => <span key={p}>{p}分金：<i className="ps-blank" /></span>)}
      {kind === 'client' && <span className="ps-small">（分金是坐山再细分的度数，由师傅现场定好后填写）</span>}
    </p>
  );
  const shop = [v.addr && `馆址：${v.addr}`, v.phone && `电话：${v.phone}`].filter(Boolean).join('　');
  const mid = Number(v.ruleset.split('.')[1] ?? 0);
  const basis = `依据：${mid >= 14 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》七部古书综合' : mid >= 13 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》五部古书综合' : '许真君《玉匣记》'}。冲煞后的岁数是虚岁，按办事那年（立春换年）算。${kind === 'client' ? '时辰按办事当地的钟点。择日为传统民俗参考。' : v.timeBasis.replace(TIME_BASIS.civilDate, '')}`;
  const day = atText(v.at).split(' ')[0];
  const running = `委托 ${c.id} · 第 ${v.version} 版定稿 · ${day}`;
  // 按日期先后排（同日保持用事次序）
  const items = [...v.items].sort((a, b) => a.date.localeCompare(b.date));
  const warns = orderWarnings(c.type, (id) => v.items.find((x) => x.itemId === id)?.date);
  // 朝向／坐山与主事人生年（第三轮 u2 G：快照里有才印；旧版本只有造葬的坐山）
  const door = c.type === 'kaiye' ? '店门' : '大门';
  const places = c.type === 'zaozang' ? ('fen' in v ? [v.shan && `房子${shanText(v.shan)}`, v.fen && `坟${shanText(v.fen)}`] : [v.shan && shanText(v.shan)]) : [v.shan && `${door}朝${menXiang(v.shan.shan).dir}（${shanText(v.shan)}）`];
  const zhuName = c.type === 'zaozang' ? (v.items.some((x) => x.itemId === 'shuzao') ? '宅主' : '主事人') : zhuWho(c.type);
  const meta = [v.print.client && v.client && `致 ${v.client}`, v.print.couple && v.couple && coupleText(v.couple), ...places, v.zhuGz && `${zhuName}${v.zhuGz}年生`, v.nvGz && `女主人${v.nvGz}年生`, v.wangGz && `亡者或主祭${v.wangGz}年生`].filter(Boolean).join(' · ');
  const shown = shownFor(v.shan?.shan);
  // 时辰：认繁体「時」；手填的子时写清是前一晚（第四轮 G-28）；没定的印「时辰另定」（G-22）
  const hourOf = (it: FinalVersion['items'][number]) => {
    const h = normHour(it.hour);
    return hourZhi(h) === '子' && !/日23点/.test(h) ? `${h}（${hourSpan('子', '', it.date).span}）` : h;
  };
  const pillars = (it: FinalVersion['items'][number]) => `${hourZhi(it.hour) ? '四柱' : '年月日'}：${siZhu(it.date, normHour(it.hour))}`;
  // 核对单「已查」逐项写（第四轮 G-10、G-52）：查了谁、坐山查了哪几样
  const checked = (it: FinalVersion['items'][number], cls: string, place: string) => {
    const who = c.type === 'marriage' ? '新人' : [it.itemId === 'anzang' ? v.wangGz && '亡者或主祭' : v.zhuGz && zhuName, isZhai(c.type) && v.nvGz && '女主人'].filter(Boolean).join('、');
    const parts = [
      who && (c.type === 'marriage' ? '新人的生肖、生年：没有冲、刑等降等的项目' : cls === '葬事' ? `${who}的生年：没有天克地冲` : `${who}的生年：没有冲、羊刃、四煞、空亡`),
      place && (cls === '山重' || cls === '葬事') && `${place}：岁破、三煞${['shuzao', 'anzang'].includes(it.itemId) ? '、月三煞' : ''}、年克山家、阴府太岁、月建冲山、当日冲山都没有犯`,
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
  useLayoutEffect(() => {
    const b = body.current;
    if (!b) return;
    let k = 1;
    b.style.setProperty('--red-k', '1');
    while (b.scrollWidth > b.clientWidth + 1 && k > 0.6) b.style.setProperty('--red-k', String((k = Math.round((k - 0.05) * 100) / 100)));
    setTight(b.scrollWidth > b.clientWidth + 1);
  }, [red, v]);
  // 存成图片发微信（第四轮 G-30）：客户单的内容一行一段画成长图
  const saveImage = () => {
    const rows: SheetRow[] = [
      ...(v.office ? [{ text: v.office, kind: 'head' as const }] : []),
      { text: KE_TYPES[c.type].label, kind: 'title' },
      ...(meta ? [{ text: meta, kind: 'small' as const }] : []),
      ...items.flatMap((it): SheetRow[] => [
        { text: `${it.label}　${dateLabel(it.date)}`, kind: 'head' },
        { text: `${it.judged ? `农历${it.judged.lunarLabel}　` : ''}${pillars(it)}`, kind: 'body' },
        { text: `时辰：${it.hour ? hourOf(it) : '时辰另定'}`, kind: 'body' },
        ...(jieClient(it.date, it.hour) ? [{ text: jieClient(it.date, it.hour), kind: 'body' as const }] : []),
        { text: chongLine(it.date), kind: 'body' },
        ...reasonsOf(it).map((r) => ({ text: r, kind: 'body' as const })),
        ...(it.buyi ? [{ text: BUYI, kind: 'body' as const }] : []),
        ...(it.note ? [{ text: `师傅意见：${it.note}`, kind: 'body' as const }] : []),
      ]),
      // 家用版不印择日师（第四轮 G-05）
      ...(v.home ? (shop ? [{ text: shop, kind: 'body' as const }] : []) : [{ text: `择日师：${v.master}${shop ? `　${shop}` : ''}`, kind: 'body' as const }]),
      { text: `${running}。${basis}`, kind: 'small' },
    ];
    shareSheetImage(rows, `${KE_TYPES[c.type].label}-${c.id}.png`, mourn);
  };
  // 竖排里的数字改汉字（第四轮 G-15）
  const r = red ? cnNums : (s: string) => s;
  return (
    <div className="print-wrap pro-print" ref={wrap}>
      <div className="print-tools no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        <button type="button" onClick={() => window.print()}>打印 / 存为 PDF</button>
        {kind === 'client' && <button type="button" onClick={saveImage}>存成图片（发微信）</button>}
        {kind === 'client' && !mourn && (
          <label className="ps-style">
            <input type="checkbox" checked={red} onChange={(e) => onStyle(e.target.checked)} />
            竖排红单
          </label>
        )}
        <span>{red ? '竖排红单排一页 A4，红底铺满整页。要印出红底，请在打印设置里勾选「背景图形」、边距选「无」；直接印在红纸上的不必勾。' : '预览即打印内容（A4；手机上按屏宽排开便于看，打印仍是 A4）'}</span>
        {red && tight && <span className="pro-warn" role="alert">内容太多，竖排一页放不下：请删短师傅意见、客户单理由，或改用横排。</span>}
      </div>
      {red ? (
        // 竖排红单（第三轮 G-32）：从右往左读；公历日期写汉字；馆址、电话、盖章处在最左
        <article className="print-sheet ps-red" aria-label="客户日课表">
          <div className="ps-red-body" ref={body}>
            <h1>{KE_TYPES[c.type].label}</h1>
            {meta && <p className="ps-red-meta">{r(meta)}</p>}
            {fenjinLine}
            {items.map((it) => (
              <section key={it.itemId} className="ps-red-item">
                <h2>{it.label}</h2>
                {/* 第四轮 G-40：台湾习惯印民国年；年干支在年月日里。几样短的并成一栏，竖排一栏能写六十来字，少占宽度（G-01） */}
                <p>{cnDate(it.date)}{/^zh-TW\b/i.test(navigator.language ?? '') ? `（${minguo(it.date)}）` : ''}{it.judged ? `　农历${it.judged.lunarLabel}` : ''}　{pillars(it)}</p>
                <p>{it.hour ? r(hourOf(it)) : '时辰另定'}　{r(chongLine(it.date))}{jieClient(it.date, it.hour) ? `　${r(jieClient(it.date, it.hour))}` : ''}</p>
                {(reasonsOf(it).length > 0 || it.buyi) && <p>{r([...reasonsOf(it), ...(it.buyi ? [BUYI] : [])].join('；'))}</p>}
                {it.note && <p>师傅意见：{r(it.note)}</p>}
              </section>
            ))}
            <footer>
              <p className="ps-office">{v.office}</p>
              {v.addr && <p>馆址：{r(v.addr)}</p>}
              {/* 竖排数字难认（第四轮 G-15）：电话逐位写汉字；委托号有字母，单独一栏逐字直立（不横躺） */}
              {/* 家用版不印择日师、盖章处（第四轮 G-05） */}
              {(!v.home || v.phone) && <p>{v.home ? '' : `择日师：${v.master}`}{v.phone ? `${v.home ? '' : '　'}电话：${v.phone.replace(/\d/g, (d) => '〇一二三四五六七八九'[Number(d)])}` : ''}</p>}
              {!v.home && <span className="ps-seal">盖章</span>}
              <p className="ps-small">第{cnNums(String(v.version))}版定稿　{cnDate(ymd(new Date(v.at)))}　委托编号</p>
              <p className="ps-small">{c.id}</p>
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
              const yxj = j && j.level !== '忌' ? j.reasons.filter((x) => !isDaliyue(x)).map((x) => plainYxj(x).replace(/，([^，]*?)(上吉|次吉)$/, '（《玉匣记》单看：$1$2）')).filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); }) : [];
              return (
              <tr key={it.itemId}>
                <td data-k="用事">{it.label}</td>
                <td data-k="公历">{dateLabel(it.date)}</td>
                <td data-k="农历">
                  {j ? `${j.lunarLabel}（${j.ganzhi}日）` : '—'}
                  {/* 四柱、冲煞（第三轮 u2、m2、n3）：时辰没定只写到日，叫「年月日」（第四轮 G-14） */}
                  <p>{pillars(it)}</p>
                  <p>{chongLine(it.date)}</p>
                  {kind === 'master' && jieText(it.date) && <p>{jieText(it.date)}</p>}
                  {/* 第四轮 G-20：客户单也印交节 */}
                  {kind === 'client' && jieClient(it.date, it.hour) && <p>{jieClient(it.date, it.hour)}</p>}
                </td>
                <td data-k="时辰">
                  {it.hour ? (kind === 'master' && it.hourSource === '推荐' ? `${hourOf(it)}（推荐）` : hourOf(it)) : kind === 'client' ? '时辰另定' : '师傅另定'}
                  {/* 第四轮 G-39：时辰的等级与原因（相害、相刑、交节前等）印在核对单上 */}
                  {kind === 'master' && it.hourNote && <p className="ps-small">{it.hourNote}</p>}
                </td>
                <td data-k={kind === 'client' ? '简要理由' : '依据与所忌'}>
                  {/* 「师傅自定」只印在核对单上（第四轮 G-06） */}
                  {kind === 'master' && it.dateSource === '师傅自定' && <p>师傅自定</p>}
                  {kind === 'client' ? (
                    reasonsOf(it).map((x) => <p key={x}>{x}</p>)
                  ) : (
                    j && (
                      <>
                        <p>{levelText(j)} · {j.jianchu}日</p>
                        {j.zonghe && <p>{plainVotes(j.zonghe)}</p>}
                        {chongWho({ ...c, couple: v.couple ?? c.couple }, it.itemId, j.ganzhi).map((w) => <p key={w}>✕ 这天冲{w}</p>)}
                        {yxj.map((x) => <p key={x}>✓ {x}</p>)}
                        {/* 综合评级的其他依据与坐山、主命（第三轮 u2 #7、m2 #5：否决、降等、已查项都印） */}
                        {j.zonghe && plainZonghe(j.zonghe).lines.map((l) => <p key={l}>{plainZonghe(j.zonghe!).good.includes(l) ? '✓' : '·'} {l}</p>)}
                        {xz && xz.veto.map((x) => <p key={x}>✕ {proXz(x, pl)}（不宜）</p>)}
                        {xz && xz.minor.map((x) => <p key={x}>· {proXz(x, pl)}（降一等）</p>)}
                        {xz && xz.good.map((x) => <p key={x}>✓ {proXz(x, pl)}</p>)}
                        {xz && xz.notes.map((x) => <p key={x}>· 提醒：{proXz(x, pl)}</p>)}
                        {xz && !xz.veto.length && !xz.minor.length && checked(it, xz.cls, placeName) && <p>{checked(it, xz.cls, placeName)}</p>}
                        {[...cau.main, ...cau.minnan].map((x) => <p key={x}>· {x}</p>)}
                        {j.cautions.some((x) => x.startsWith(DALI)) && <p>· {DALIYUE_NOTE.replace('本 App ', '本单')}</p>}
                        {j.ji.map((x) => <p key={x}>✕ {plainYxj(x)}</p>)}
                      </>
                    )
                  )}
                  {it.buyi && <p>{BUYI}</p>}
                  {it.note && <p className="ps-note">师傅意见：{it.note}</p>}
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
function HourPick({ date, event, couple, zhu, who, typed, note, onNote, onPick }: { date: string; event: EventId; couple?: Couple; zhu?: Zhu; who: string; typed: string; note?: string; onNote: (n: string | undefined) => void; onPick: (h: string) => void }) {
  const { data, error } = useRemote<AlmanacBasisAnswer>(`pro-hours:${date}:${event}:${coupleKey(couple ?? null)}:${zhuKey(zhu)}`, () => fetchBasis(date, event, couple, zhu));
  const ban = bannedHours(data?.judged?.cautions);
  // 推荐时段按事定（D-0021 第 16、19 点，与选日子、分享同一张表）；交节前的不推荐，放进避开（第 6 点）
  const win = hourWindow(event);
  const hours = sortHours(data?.hours?.filter((h) => ['大吉', '吉', '次吉'].includes(h.verdict) && !ban.has(h.zhi) && !jieTag(h)) ?? [], win);
  const avoid = data?.hours?.filter((h) => h.verdict === '凶' || h.verdict === '大凶' || ban.has(h.zhi) || jieTag(h)) ?? [];
  // 师傅工具不说「你家」（第三轮 u2）
  const say = (h: ZiliaoHour) => hourWhy(h).replace(/你家房子朝向/g, '坐山').replace(/你家人|你家/g, who);
  const tag = (z: string) => (hourTag(z) ? `，${hourTag(z)}` : '');
  const tz = hourZhi(typed);
  const th = tz ? data?.hours?.find((h) => h.zhi === tz) : undefined;
  const now = th ? `${th.zhi}时这天「${th.verdict}」${ban.has(th.zhi) ? '（这天提醒时辰勿取）' : ''}${jieTag(th) ? `（${jieTag(th)}）` : ''}：${say(th).replace(/。$/, '')}` : undefined;
  useEffect(() => {
    if (data && now !== note) onNote(now);
  }, [data, now]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return <p className="pro-why">{error ? errText(error, '时辰') : '正在排这一天的时辰…'}</p>;
  const noDay = hours.length > 0 && !hours.some((h) => win.includes(h.zhi));
  const typedBad = tz ? avoid.find((h) => h.zhi === tz) : undefined;
  return (
    <div className="pro-hours">
      <span>推荐时辰（点一下带入；最前面的和选日子、分享里的「好时辰」同一挑法；夜间的排在后面）：</span>
      {/* 第四轮 G-56：白天没有吉时直说 */}
      {noDay && <span>这天白天没有吉时，只有下面这些：</span>}
      {hours.length ? (
        <ul>
          {hours.map((h) => {
            const { span, night } = hourSpan(h.zhi, h.range, date);
            return (
              <li key={h.zhi} className={night ? 'is-night' : undefined}>
                <button type="button" onClick={() => onPick(follow(`${h.zhi}时（${span}${tag(h.zhi)}）`))}>{h.zhi}时 {span}{hourTag(h.zhi) ? `（${hourTag(h.zhi)}）` : ''}<em>{h.verdict}</em></button>
                <small>{say(h)}</small>
              </li>
            );
          })}
        </ul>
      ) : <span>这一天没有特别好的时辰，请师傅自定。</span>}
      {/* 凶时也说出来，免得把开席、迎亲排进去（第三轮 C-04：婚宴的酉时大凶没有提示） */}
      {avoid.length > 0 && <p className="pro-why">避开：{avoid.map((h) => `${h.zhi}时（${hourSpan(h.zhi, h.range, date).span}，${['凶', '大凶'].includes(h.verdict) ? h.verdict : ban.has(h.zhi) ? '这天提醒时辰勿取' : jieTag(h)}）`).join('、')}</p>}
      {typedBad && <p className="pro-warn" role="note">时辰栏填的{tz}时这天{['凶', '大凶'].includes(typedBad.verdict) ? `是「${typedBad.verdict}」：${say(typedBad)}` : ban.has(typedBad.zhi) ? '提醒时辰勿取' : `${jieTag(typedBad)}，`}请师傅留意；照填会照印在单子上。</p>}
    </div>
  );
}
