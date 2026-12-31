/** 日课单的第一页：我的单子、新建、导入导出。点进一张单子才下排日子和打印那一大套（ProView.tsx）。 */
import { Say } from './Say';
import { useIme } from './ime';
import { squeeze, tidy, tidyUser,  tidyWords, Zw, withGo } from './tidy';
import { Component, Fragment,   useEffect, useLayoutEffect,  useRef, useState,  type ReactNode } from 'react';
import { MAX_DAY,    ymd } from '../domain/almanacShared';
import { sameShop } from '../domain/countdown';
import { cleanName } from '../services/family';
import { bySoon, kindSay, soonSay, stageSay, lastOffice, clientOf, orderTitle, orderWho, KE_TYPES, NEW_TYPES, OPTIONAL, plusDays, MANY_COMMISSIONS, isShop, isBlank, exportText, deleteCommission, loadCommissions, newCommission, saveCommission, type Commission, type KeItemDef, type KeTypeId } from '../domain/proBase';
import { tzOf } from '../services/api';
import { saveFile } from '../services/saveFile';
import type { EntitlementState } from '../services/entitlement';
import { lazyRetry, useRemote } from './shell';
import { afterFirstView } from '../services/startup';
import { comingDates, dianOf, keepDates,  type Coming } from '../services/picked';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { safariWeb } from '../services/stays';
import { CLEARED } from '../services/stays';
import { workDays } from '../services/workDays';
import { answerOf } from '../services/answers';
import './pro.css';
import { readCouple } from '../services/pickArgs';
import type { previewImport as PreviewImport } from '../domain/pro';
export const LI = /过大礼|下聘|聘礼|彩礼|纳采/; // 订婚、过大礼同一个事项、两件事，各带各的（r11-B10）
/** 选日子里定的这一条，和日课单这一项是不是同一件事 */
export const sameThing = (it: Pick<KeItemDef, 'id' | 'ruleEvent'>, x: Coming) => !!x.event && x.event === it.ruleEvent && x.name !== '领证' && (it.id === 'nacai' ? LI.test(x.name) : it.id !== 'dinghun' || !LI.test(x.name));
/** shop：单子抬头写的店名，别家店的不带（34i-2）。 */
/** 选日子里定过、办过的，自家单子直接带上，不叫人再挑一遍（N24-4）：往后定了的先用，没有就用近两个月办过的；同一件事只带给头一项。 */
export function pickedChoices(type: KeTypeId, today: string, shop = ''): Record<string, string> {
  const mine = comingDates('').filter((x) => x.event && x.name !== '领证' && (!isShop(type) || sameShop(x.name, `${shop}开业`)) && x.date >= plusDays(today, -60) && (x.date >= today || answerOf(x) !== 'moved'));
  const used = new Set<string>();
  return Object.fromEntries(KE_TYPES[type].items.flatMap((it) => {
    const xs = mine.filter((x) => sameThing(it, x) && !(isShop(type) && it.id === 'banjia' && !/入伙|店|铺/.test(x.name) && !dianOf(x.name)) /* 家里搬家不当成店里拜神入伙（盲审三 t16m-8） */), key = it.id === 'nacai' ? 'nacai' : it.ruleEvent!, at = xs.find((x) => x.date >= today) ?? xs[xs.length - 1];
    return at && !used.has(key) ? (used.add(key), [[it.id, at.date]]) : [];
  }));
}
/** 定过的那几件都勾上，照单子原来的次序。 */
const withPicked = (c: Pick<Commission, 'type' | 'items'>, got: Record<string, unknown>) => KE_TYPES[c.type].items.map((i) => i.id).filter((id) => c.items.includes(id) || id in got);
/** 当地比北京差几分钟（services/api tzOf：东八区、选了按北京时间给 null）。 */
export const proShift = (d: string) => { const t = tzOf(d); return t === null ? 0 : t - 480; };

export type PrintKind = 'client' | 'master';
/** 出日课的地址：#/pro（委托列表）→ #/pro?c=委托号 → #/pro?c=委托号&print=client&v=版次。 */
export function proHash(c?: string, print?: { kind: PrintKind; v: number }): string {
  if (!c) return '#/pro';
  const q = new URLSearchParams({ c });
  if (print) q.set('print', print.kind), q.set('v', String(print.v));
  return `#/pro?${q}`;
}
export function parseProQuery(query: string): { sample?: string; c: string | null; print: { kind: PrintKind; v: number } | null } {
  const q = new URLSearchParams(query);
  const kind = q.get('print');
  const v = Number(q.get('v'));
  return { ...(q.get('sample') ? { sample: q.get('sample')! } : {}), c: q.get('c'), print: (kind === 'client' || kind === 'master') && v > 0 ? { kind, v } : null };
}
export const okDate = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && x >= '1901-01-01' && x <= MAX_DAY;
/** 往下一层：新增一条历史，并在这条记录上记下上一层，浏览器「返回」即回上一层。 */
export function down(hash: string) {
  const up = location.hash || '#/pro';
  location.hash = hash;
  history.replaceState({ proUp: up }, '', hash);
  window.scrollTo(0, 0);
}
/** 页面里的「返回」：是从上一层进来的就退一步（与浏览器返回一致），否则（直接打开的链接）换成上一层。 */
export function up(hash: string) {
  if ((history.state as { proUp?: string } | null)?.proUp === hash) history.back();
  else { history.replaceState(null, '', location.href); location.replace(hash); } // 苹果的浏览器换地址时留着旧的滚动位置，上一层会停在页底（盲审三 t22m-9）
}

// 第八轮 F26（D-0035 A）：首页先问「自己家用／替客户出单」，没选时两个都不勾（home 为 null）
export function Edition({ home, onChange }: { home: boolean | null; onChange: (home: boolean) => void }) {
  return (
    <div className="pro-edition" role="radiogroup" aria-label="这张单子给谁用">
      <label className="pro-check">
        <input type="radio" name="edition" checked={home === true} onChange={() => onChange(true)} />
        <span><b>自己家用</b><small>{tidyWords('不用填馆号、署名')}</small></span>
      </label>
      <label className="pro-check">
        <input type="radio" name="edition" checked={home === false} onChange={() => onChange(false)} />
        <span><b>替客户出单</b><small>{tidyWords('印上馆号、署名')}</small></span>
      </label>
    </div>
  );
}

export function ImportPanel({ list, onDone, word }: { word: string; list: Commission[]; onDone: (list: Commission[]) => void }) {
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<ReturnType<typeof PreviewImport>>(null);
  const [replace, setReplace] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [pro, setPro] = useState<typeof import('../domain/pro') | null>(null); // 核对、写入那一套选了文件才下
  const readFile = async (file?: File) => {
    if (!file) return;
    setReading(true);
    setPreview(null);
    setReplace([]);
    setMessage('');
    try {
      const m = await import('../domain/pro'), text = await file.text(), plan = m.previewImport(text, list);
      setPro(m);
      if (!plan?.rows.length) setMessage(/"kind":\s*"(keep|jia)"/.test(text) ? '这是「存一份资料」的文件，到「我的」里「存一份资料」那一页放。' : '文件里没有可供导入的单子。请选择日课单导出的文件。');
      else setPreview(plan);
    } catch {
      setMessage('文件读取失败，没有导入。请重新选择文件。');
    } finally {
      setReading(false);
    }
  };
  const count = (status: string) => preview?.rows.filter((r) => r.status === status).length ?? 0;
  const total = count('新增') + replace.length;
  const confirm = () => {
    if (!preview || !pro) return;
    const result = pro.importText(preview, new Set(replace))!;
    const fixed = preview.rows.filter((r) => r.fixed && r.file && (r.status === '新增' || replace.includes(r.file.id))).length;
    setMessage(result.ok ? `导入 ${result.added} 份${[replace.length && `其中盖掉本机的 ${replace.length} 份`, result.skipped + result.bad && `没导入 ${result.skipped + result.bad} 份`].filter(Boolean).map((x) => `，${x}`).join('')}。${result.added && fixed ? `其中 ${fixed} 份有看不懂的资料，已略去，打开后请补填。` : ''}` :
      'changed' in result ? '本机的单子有变化，没有导入。请重新选文件核对。' : '无法读写本机的单子，没有导入。请检查存储空间和权限。');
    setPreview(null);
    onDone(loadCommissions());
  };
  return (
    <section className="pro-io" id="pro-io">
      <h3 aria-level={2}>{tidyWords(list.length ? `换手机：导出、导入${word}` : '以前排过单子？从文件找回来')}</h3>
      {/* 设计复审 g3-13：说明删成一句，不再讲别处（委托页底下）的操作 */}
      <p className="pro-why">{tidy(list.length ? '导出的文件含称呼、生日等资料，请妥善保管；导入前先核对，已有的同一份不会被覆盖。' : '选以前导出的那个文件，先给你核对一遍，再存进来。')}</p>
      {list.length > 0 && <button type="button" onClick={() => {
        void saveFile(exportText(list), `黄历日课单-${ymd(new Date())}.json`).then((ok) => ok && setMessage(hasNativeBridge() ? `共 ${list.length} 份。在弹出的单子里选「存储到“文件”」才算存好。` /* App 里没有「下载」，走系统分享 */ : `已发起下载，共 ${list.length} 份。请确认文件已保存。`));
      }}>导出全部{word}</button>}
      <label>
        导入{word}文件
        <input type="file" aria-label={`导入${word}文件`} disabled={reading} accept=".json,application/json" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {message && <p role="status">{tidy(message)}</p>}
      {preview && preview.rows.every((r) => r.status === '重复') ? <div className="pro-import">
        <p role="status">{tidy(`${preview.rows.length > 1 ? `这 ${preview.rows.length} 份` : '这一份'}这台设备上已经有了，不用再放。`)}</p>
        <button type="button" onClick={() => setPreview(null)}>知道了</button>
      </div> : preview && <div className="pro-import">
        <h4>导入预览</h4>
        <p role="status">{tidy(`${([['新增', '新的'], ['重复', '本机已经有的'], ['冲突', '和本机不一样的'], ['跳过', '格式有误的']] as const).filter(([k]) => count(k)).map(([k, w]) => `${w} ${count(k)} 份`).join('，')}。${total ? `会导入 ${total} 份。` : ''}`)}</p>
        <ol>
          {preview.rows.map(({ status, file, local, reason, fixed }, i) => <li key={i}>
            <b>{tidy(status === '冲突' ? '和本机不一样' : status)}</b> {file && `${orderTitle(file)}（编号 ${file.id}）`} {reason}
            {fixed && <small className="pro-warn">{tidy(["看不懂、导入时略去：", fixed.join('、')])}</small>}
            {status === '冲突' && local && file && <>
              <div>本机：{clientOf(local) || '未填称呼'}，定稿 {local.finals.length} 版</div>
              <div>文件：{clientOf(file) || '未填称呼'}，定稿 {file.finals.length} 版</div>
              <div>{tidy(['不同的地方：', pro!.importDiff(local, file).join('；')])}</div>
              {local.finals.length > file.finals.length && <p className="pro-warn">{tidy("本机的定稿版本更多，盖掉就没有这些定稿了。")}</p>}
              <label className="pro-check"><input type="checkbox" checked={replace.includes(file.id)} onChange={(e) => setReplace(e.target.checked ? [...replace, file.id] : replace.filter((id) => id !== file.id))} />用文件里的盖掉本机的</label>
            </>}
          </li>)}
        </ol>
        {replace.length > 0 && <p className="pro-warn" role="alert">{tidy("将替换勾选的整份单子，包括草稿和全部定稿。建议先导出本机备份。")}</p>}
        <button type="button" disabled={!total} onClick={confirm}>确认导入{total ? ` ${total} 份` : ''}{replace.length ? `（含盖掉本机的 ${replace.length} 份）` : ''}</button>
        <button type="button" onClick={() => { setPreview(null); setMessage('已取消，未导入。'); }}>取消</button>
      </div>}
    </section>
  );
}

/** 委托资料坏了（旧版导入的文件等），这一份画不出来：不让整个 App 白屏，给「返回列表」「删掉这份委托」（2026-12-14 交互自查）。 */
export class OrderGuard extends Component<{ c: Commission; route: string; onBack: () => void; onDelete: (c: Commission) => void; children: ReactNode }, { failed: boolean; ask: boolean }> {
  state = { failed: false, ask: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  // 换了地址（预览坏了按浏览器返回）再试一次；表单不重建，返回时焦点照样回到原来的按钮
  componentDidUpdate(prev: { route: string }) {
    if (this.state.failed && prev.route !== this.props.route) this.setState({ failed: false, ask: false });
  }
  render() {
    const { c, onBack, onDelete, children } = this.props;
    if (!this.state.failed) return children;
    const n = Array.isArray(c.finals) ? c.finals.length : 0, what = c.home ? '这张单子' : '这份委托';
    return (
      <div className="pro-page">
        <header className="alm-pagehead">
          <div>
            <h1>{what}打不开</h1>
          </div>
        </header>
        <p className="pro-warn" role="alert">{tidy('里面有看不懂的资料，页面显示不了。资料还在，先导出这一份存好，再决定要不要删。')}</p>
        {this.state.ask ? (
          <div className="pro-delask" role="alert">
            <p>{tidy([`要删掉${what}吗？`, n ? `已定稿的 ${n} 版也会一起删掉。` : '', "删掉后回到列表，可以撤回一次。"])}</p>
            <button type="button" className="is-danger" onClick={() => onDelete(c)}>确定删掉</button>
            <button type="button" onClick={() => this.setState({ ask: false })}>不删</button>
          </div>
        ) : (
          <div className="pro-acts">
            <button type="button" className="is-primary" onClick={() => saveFile(exportText([c]), `黄历日课单-${c.id}.json`)}>导出这一份</button>
            <button type="button" onClick={onBack}>返回列表</button>
            <button type="button" className="pro-delete" onClick={() => this.setState({ ask: true })}>删掉{what}</button>
          </div>
        )}
      </div>
    );
  }
}

const sheet = () => import('./ProView');
const CommissionView = lazyRetry(() => sheet().then((m) => m.CommissionView), '单子');
const PrintSheet = lazyRetry(() => sheet().then((m) => m.PrintSheet), '单子');
/** 单子那一包：测试里一画就要有；表单画好以后后台先下。 */
export const readySheet = () => Promise.all([CommissionView.preload(), PrintSheet.preload()]);

export function ProView({ query, entitlement, onRetryEntitlement }: { query: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  useEffect(() => afterFirstView(() => void readySheet()), []);
  // 第八轮 F26：没先选家用、专业就点了新建：就地问一句
  const [askType, setAskType] = useState<KeTypeId | null>(null);
  const askPanel = useRef<HTMLDivElement>(null);
  const askOpener = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!askType || !askPanel.current) return;
    askPanel.current.focus({ preventScroll: true });
    askPanel.current.scrollIntoView?.({ block: 'center' });
  }, [askType]);
  const cancelAsk = () => {
    setAskType(null);
    askOpener.current?.focus();
  };
  const startedHomeId = useRef<string | null>(null);
  const [list, setList] = useState<Commission[]>(() => loadCommissions());
  // 出过单子的照上一张先选好（还能改），不用每张再答一遍
  const [startHome, setStartHome] = useState<boolean | null>(() => (new URLSearchParams(query).get('mode') === 'family' ? true : list[0] ? !!list[0].home : null));
  // 刚删掉的一份（可撤回）；存不下时提示（第三轮 u5、m2）
  const [trash, setTrash] = useState<Commission | null>(null);
  const [saveErr, setSaveErr] = useState(false);
  const [find, setFind] = useState(''), ime = useIme(find), seek = ime.q.trim();
  const [allRows, setAllRows] = useState(false);
  const route = parseProQuery(query);
  const open = list.find((c) => c.id === route.c) ?? null;
  // 另一个标签页改了单子就跟着换，不然这页再改一笔会拿旧的整份盖回去；那边删了的，正开着的这份先留着
  useEffect(() => {
    const on = () => setList((was) => { const now = loadCommissions(), mine = was.find((c) => c.id === route.c); return mine && !now.some((c) => c.id === mine.id) ? [mine, ...now] : now; });
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, [route.c]);
  const samples = useRemote(route.sample ? 'pro-sample' : null, () => import('../domain/sampleSheet')).data;
  const sample = samples && route.sample ? samples.SAMPLES[route.sample] ?? samples.SAMPLE : undefined; // ?sample=1 是早先的链接，给婚嫁那张
  const [sampleRed, setSampleRed] = useState(false);
  const update = (c: Commission) => {
    const ok = saveCommission(c);
    setSaveErr(!ok);
    if (ok) setList(loadCommissions());
    return ok;
  };
  const remove = (c: Commission) => {
    const ok = deleteCommission(c.id);
    setSaveErr(!ok);
    if (!ok) return;
    keepDates(`pro:${c.id}`, []);
    setTrash(c);
    setList(loadCommissions());
    up(proHash());
  };
  // 存不下时输入框会弹回原样：提示固定在屏幕下方，翻到哪里都看得见（2026-12-14 交互自查）
  const saveErrNote = saveErr && <p className="pro-warn pro-toast no-print" role="alert">{tidy(NO_SAVE)}<button type="button" onClick={() => setSaveErr(false)}>知道了</button></p>;
  // 第五轮 G-65：新建了什么都没填就退出的，不留一份空委托
  useEffect(() => {
    if (route.c) return;
    // 从首页选家用版后直接退出，也算未填写。保留以前已保存的家用委托。
    const blank = loadCommissions().filter((c) => isBlank(c.id === startedHomeId.current ? { ...c, home: undefined } : c));
    startedHomeId.current = null;
    if (blank.length) {
      if (!blank.every((b) => deleteCommission(b.id))) setSaveErr(true);
      setList(loadCommissions());
    }
  }, [route.c]);
  const start = (type: KeTypeId, home = startHome) => {
    if (home === null) return setAskType(type);
    setAskType(null);
    const now = new Date();
    const c = newCommission(type, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, now);
    startedHomeId.current = home ? c.id : null;
    const got = home ? pickedChoices(type, ymd(now)) : {};
    if (update(home ? { ...c, home: true, ...(type === 'zhuangxiu' ? { gongqi: workDays() } : {}) /* 和「搬家」页同一个数（N24f-1） */, ...(Object.keys(got).length ? { fromPick: got, items: withPicked(c, got) /* 默认不勾的（订婚），定过了就勾上（盲审五 w04f-6） */, choices: Object.fromEntries(Object.entries(got).map(([id, date]) => [id, { date }])) } : {}) } : { ...c, ...lastOffice() })) down(proHash(c.id));
  };
  // 第十轮 p19-7：别处「把后面几天也排好」直接进单子：#/pro?new=sangshi&chubin=2026-12-26（自家用；事项 id＝已定的日子）。过世的日子在做七那边填过的带来，过世的人生日、坟向由新单子自己带
  const fresh = new URLSearchParams(query).get('new');
  const freshed = useRef('');
  useEffect(() => {
    if (!fresh || freshed.current === query || !(NEW_TYPES as string[]).includes(fresh)) return;
    freshed.current = query;
    const now = new Date();
    const q = new URLSearchParams(query);
    // 开业定好以后点来的：同一家店的自家单子有了就接着用（还没定稿的换成这天），不多出一张（34i-2）
    const shop = cleanName(q.get('dian') ?? ''), kai = q.get('kaiye');
    const had = fresh === 'kaidian' && okDate(kai) && loadCommissions().find((c) => c.home && isShop(c.type) && c.office.trim() === shop && (c.choices.kaiye?.date === kai || (!!shop && !c.finals.length)));
    if (had && (had.choices.kaiye?.date === kai || update({ ...had, items: [...new Set([...had.items, 'kaiye'])], choices: { ...had.choices, kaiye: { date: kai! } } }))) return location.replace(proHash(had.id));
    const base = newCommission(fresh as KeTypeId, ymd(now).slice(0, 7), now);
    const got = fresh === 'kaidian' || fresh === 'sangshi' || fresh === 'marriage' ? pickedChoices(fresh, ymd(now), shop) : {}, two = fresh === 'marriage' ? readCouple() : undefined;
    const choices = Object.fromEntries(KE_TYPES[base.type].items.flatMap((i) => ((d) => (okDate(d) ? [[i.id, { date: d }]] : []))(q.get(i.id) ?? got[i.id])));
    let death: unknown;
    try { death = fresh === 'sangshi' ? JSON.parse(localStorage.getItem('huangli.zuoqi') ?? 'null') : null; } catch { /* 读不到就自己填 */ }
    const c: Commission = { ...base, ...(fresh === 'zhuangxiu' ? { gongqi: workDays() } : {}), ...(q.get('ding') ? { items: ['dinghun', ...base.items] } : {}), ...(two?.groom || two?.bride ? { couple: { groom: two.groom, bride: two.bride } } : {}), home: true, ...(shop ? { office: shop } : {}), ...(Object.keys(got).length ? { fromPick: got } : {}), ...(Object.keys(choices).length ? { choices, items: withPicked(q.get('ding') ? { ...base, items: ['dinghun', ...base.items] } : base, choices) } : {}), ...(okDate(death) ? { death } : {}) };
    if (update(c)) location.replace(proHash(c.id));
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => {
    setList(loadCommissions());
    up(proHash());
  };
  if (open)
    return (
      <OrderGuard key={open.id} route={query} c={open} onBack={back} onDelete={remove}>
      <CommissionView
        key={open.id}
        c={open}
        onChange={update}
        onBack={back}
        printing={route.print}
        onPrint={(p) => (p ? down(proHash(open.id, p)) : up(proHash(open.id)))}
        onDelete={remove}
        saveErrNote={saveErrNote}
        entitlement={entitlement}
        onRetryEntitlement={onRetryEntitlement}
      />
      </OrderGuard>
    );
  if (route.sample && sample) {
    // 从哪里点进来的回哪里：自己那张单子，或日课单首页
    const from = (history.state as { proUp?: string } | null)?.proUp ?? '', mine = from.startsWith(`${proHash()}?c=`);
    const close = () => (mine ? up(from) : back());
    return <PrintSheet sample={{ label: mine ? '接着排我的' : '我也排一张', go: () => { close(); if (!mine) setTimeout(() => document.querySelector('.pro-start, .pro-edition')?.scrollIntoView({ block: 'start' }), 300); } }} c={{ ...sample, sheet: sampleRed ? 'red' : undefined }} v={sample.finals[0]} kind="client" onClose={close} onStyle={setSampleRed} />;
  }
  // 第十轮 p17-11、p11-14、p30-9：自己家用的叫「单子」，有替客户出的才叫「委托」
  const word = list.some((c) => !c.home) || (!list.length && startHome === false) ? '委托' : '单子';
  // N39-9：多于 6 张给一格搜索，认客人、电话、编号、哪一类、哪天办；第三十三批 4-01：先列最近要办的 6 张，不把「新建」挤到两屏以后
  /** 两行一模一样的（同一天建的、都没写名字）：带上几点建的（盲审五 w53m-5）。 */
  const rowSay = (c: Commission) => `${orderTitle(c)}${stageSay(c)}`;
  const stageOf = (c: Commission) => (/建的$/.test(stageSay(c)) && list.filter((x) => rowSay(x) === rowSay(c)).length > 1 ? stageSay(c).replace(/建的$/, ((d) => ` ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} 建的`)(new Date(c.createdAt))) : stageSay(c));
  const found = bySoon(list.filter((c) => !seek || seek.split(/\s+/).every((w) => [orderTitle(c), c.client, c.phone, c.id, c.zhuName, KE_TYPES[c.type].label].join(' ').includes(w))));
  const shown = allRows || seek ? found : found.slice(0, 6);
  const has = list.length > 0;
  const sampleLink = <button type="button" className="keep-line" onClick={() => down('#/pro?sample=marriage')}><span>{withGo('先看一张婚嫁样单')}</span></button>;
  return (
    <div className="pro-page">
      <header className="alm-pagehead">
        <div>
          {/* 2026-12-18：标题上那行小字和下面一段说的是一回事，删去 */}
          {/* 页面要有 h1（第四轮 L-39） */}
          <h1>日课单</h1>
        </div>
      </header>
      {saveErrNote}
      {trash && (
        <p className="pro-undo" role="status">
          <span>{tidyUser(`已删掉${trash.home ? '单子' : '委托'}「${orderWho(trash) || KE_TYPES[trash.type].label}」。`)}</span>
          <button type="button" autoFocus /* 删完焦点落在这句话上，不掉回页首（盲审五 w20m-7） */ onClick={() => { if (update(trash)) { const was = trash; void sheet().then((m) => m.keepSheet(was)); setTrash(null); } }}>撤回</button>
        </p>
      )}
      {/* 小白通读第三轮：先说日课单是什么、分几步做；已经有单子的不再讲一遍 */}
      {!has && <p className="pro-intro">{tidyWords('结婚、搬家、开店，都要分好几步办。一步挑一天，写成一张单子，打印或发给家人。丧事日课在最下面。')}</p>}
      {!has && sampleLink}
      {/* 第十轮 p17-N4：第二次来多半是看旧单子，有就排在新建上面 */}
      {has && (
        <section className="pro-list">
          <h3 aria-level={2}>我的{word}（{list.length}）</h3>
          {list.length > 6 && <Say who value={find} onValue={setFind} note="这句不拿去找。">{(box, help) => <><label className="pro-find"><span className="sr">找单子</span><input {...box} {...ime.on} type="search" placeholder={word === '委托' ? '找客人、电话、编号、日子' : '找单子、日子'} /></label>{help}</>}</Say>}
          {!found.length && <p className="pro-why" role="status">{tidy('没有对得上的。换个称呼，或只打一个字试试。')}</p>}
          {list.length > MANY_COMMISSIONS && <p className="pro-warn">{tidy(["本机已存 ", list.length, ` 份${word}，存满后新的改动会存不下；用不着的旧${word}可以打印存档后删掉。`])}</p>}
          {shown.length > 0 && <ul>
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => down(proHash(c.id))}>
                  {/* N39-9：大字写客人和哪天办，编号放小字；自己家用的不写版名、编号（只有两种都有时标一句） */}
                  <b>{((t, k) => <>{tidyUser(t.slice(0, k))}<Zw /><span className="nobr">{t.slice(k)}</span></>)(orderTitle(c), orderTitle(c).lastIndexOf('，') + 1) /* 「2026年12月24日入宅」整块换行 */}</b>
                  <small>{[soonSay(c), kindSay(c), c.home && word === '委托' ? '自己家用' : '', stageOf(c)].filter(Boolean).map((x, k) => <Fragment key={x}>{k > 0 && '，'}<span className="alm-nw">{tidyUser(x)}</span></Fragment>) /* 2026-12-21：不用「 · 」拼；一样一块，折行不拆「已定／稿」（盲审七 y35f-28） */}{!c.home && <>，<span className="alm-nw">编号 {c.id}</span></>}</small>
                </button>
              </li>
            ))}
          </ul>}
          {found.length > shown.length && <button type="button" className="keep-line" onClick={() => setAllRows(true)}><span>{withGo(`全部 ${found.length} 张`)}</span></button>}
          {safariWeb() && <button type="button" className="keep-line" onClick={() => saveFile(exportText(list), `黄历日课单-${ymd(new Date())}.json`)}><span>{withGo(`${CLEARED}，导出一份存好`)}</span></button>}
        </section>
      )}
      <div className="pro-new">
        <h3 aria-level={2}>新建一张</h3>
        {/* 设计复审 g3：先问自己家用还是替客户（D-0035 A）。第十轮 p17-2、p30-4：先讲清哪步要会员，不等填完资料才说（收费边界不变） */}
        <p className="pro-why">{tidy(`${askType ? '先答下面这一句，接着就往下填。' /* 选项挪到下面问了（盲审五 w46m-L6） */ : '先选这张单子给谁用，再点要办的事。'}${entitlement === 'free' ? '填资料免费；挑日子、定日、定稿要会员。' : ''}`)}</p>
        {!askType && <Edition home={startHome} onChange={(home) => { setAskType(null); setStartHome(home); }} />}{/* 正在问这张单子给谁用的，上面不再摆同样两项（盲审 d1、u04） */}
      </div>
      {askType && (
        <div ref={askPanel} id="pro-ask-mode" className="pro-delask" role="alert" tabIndex={-1}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cancelAsk(); } }}>
          <p>{tidy(['新建「', KE_TYPES[askType].label, `」：这张单子是${isShop(askType) ? '自己用' : '自己家用'}，还是替客户出单？`])}</p>
          <button type="button" onClick={() => { setStartHome(true); start(askType, true); }}>{isShop(askType) ? '自己用' : '自己家用'}</button>
          <button type="button" onClick={() => { setStartHome(false); start(askType, false); }}>替客户出单</button>
          <button type="button" onClick={cancelAsk}>取消</button>
        </div>
      )}
      <div className="pro-start">
        {/* 第五轮 G-60：小字和里面的用事同一叫法；走查 2026-12-20：间隔号改顿号，跟前一项连排，行尾不挂「·」 */}
        {/* D-0023 第 20 点（G-02）：开业、开店合成「开业开店日课」，进去勾要哪几项；建房安葬也是进去勾 */}
        {NEW_TYPES.map((t, k0) => {
          const xs = isShop(t) ? KE_TYPES[t].items.map((i) => i.label.replace(/（.*?）/g, '')) : [...KE_TYPES[t].items.filter((i) => !OPTIONAL.has(i.id)).map((i) => (t === 'sangshi' || t === 'zhuangxiu' /* 一行放得下，不剩「安床」（盲审七 y23m-12） */ ? i.label.replace(/（.*?）/g, '') : i.label)), ...(t === 'zaozang' ? ['坐山资料'] : t === 'sangshi' ? ['做七自动排好'] : t === 'marriage' ? ['可加订婚'] : t === 'ruzhai' ? ['可加买房签约、交房'] : [])];
          return (
            <Fragment key={t}>
            {/* 第十轮 p17-11、p19-7：丧事单列在最后，不夹在喜事中间 */}
            {t === 'sangshi' && k0 > 0 && <p className="pro-start-sep">{tidy('家里办丧事')}</p>}
            <button type="button" aria-expanded={startHome === null ? askType === t : undefined}
              aria-controls={askType === t ? 'pro-ask-mode' : undefined}
              onClick={(e) => { askOpener.current = e.currentTarget; if (askType === t) cancelAsk(); else start(t); }}><span><span className="sr">新建：</span>{tidy(KE_TYPES[t].label)}</span>{/* 第九轮回归 ios17p-4：不读成「新建建房安葬日课」；第三十三批：上面有「新建一张」，屏上不再每行写一遍 */}<small>{tidy([isShop(t) && '按需勾选：', xs.map((x, k, a) => <Fragment key={x}><span className="nobr">{squeeze(`${x}${k < a.length - 1 ? '、' : ''}`)}</span>{k === a.length - 2 && a[k + 1].length <= 3 ? '\u2060' : <Zw /> /* 第十轮：Safari 两段不拆的字之间要给断点，不然横屏超大字撑出屏幕； 最后一项两三个字的跟前一项连排，不单独掉一行 */}</Fragment>)])}</small></button>
            </Fragment>
          );
        })}
      </div>
      <p className="pro-intro">只办一件事，<span className="nobr">用「<a href="#/pick">选日子</a>」更快。</span></p>
      {has && sampleLink}
      <ImportPanel list={list} onDone={setList} word={word} />
      {/* 设计复审 g3-14：末行「资料只存在这台手机（电脑）上」和上面「换手机」一节说的是一回事，删去 */}
    </div>
  );
}
