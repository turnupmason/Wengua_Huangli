/**
 * 「存一份资料」（#/cunfen，D-0040 第三节、D-0041）：存成一个文件、从文件找回来；登录的人可以自己打开「存到账号」；iPhone 的 Safari 说清怎么留住。
 * <KeepPanel /> 可以整个放进「我的」页；<LeaveAsk /> 是登出时问的那一句（ui/AccountSheet.tsx）。
 */
import { useEffect, useReducer, useState } from 'react';
import { ymd } from '../domain/almanacShared';
import { dateLabel } from '../domain/calendarShare';
import { CALENDAR_ONLY } from '../domain/flags';
import type { Part } from '../domain/keepList';
import { useAccount, type CloudUser } from '../services/accounts';
import { carry } from '../services/carry';
import { clashKept, clashPairs, clashSay, clearMine, describe, exportAll, hasMine, heldBack, markSaved, mineLines, oddLines, readKeepFile, readLocalItems, sinceSaved, takeBack, type KeepFile } from '../services/keep';
import { hasClientSets, leave, leftByOther, peek, sync, turnOff, turnOn, unsaved, useKeepState, type Cloud, type KeepState, type Trouble } from '../services/keepSync';
import { hasNativeBridge, inChat } from '../services/platform';
import { SettingsLink } from './NoNotify';
import { NO_NOTIFY, readRemind, turnOn as remindOn } from '../services/remind';
import { readLocal } from '../services/pickArgs';
import { keptParts } from '../services/stays';
import { saveFile } from './JiaCard';
import { familyAll, followRows } from '../services/homePlan';
import { readFamily } from '../services/family';
import { homeIcon, iosSafari } from './KeepLine';
import { scrollBehavior } from './motion';
import { tidy, tidyUser, toldAs } from './tidy';
import './remind.css';
import './keep.css';

export function KeepView() {
  return <div className="remind-page"><h1>存一份资料</h1><KeepPanel /></div>;
}
export function KeepPanel() {
  const user = useAccount();
  const [, tick] = useReducer((n: number) => n + 1, 0);
  // 存着的东西变了（刚找回来、别处合进来），上面列的跟着变
  useEffect(() => { const on = () => tick(); const es = ['huangli:jia', 'huangli:picked', 'huangli:family', 'huangli:remind', 'storage']; es.forEach((e) => window.addEventListener(e, on)); return () => es.forEach((e) => window.removeEventListener(e, on)); }, []);
  return (
    <>
      {iosSafari() && <SafariCard user={!!user} />}
      <FileCard onDone={tick} />
      {user && <AccountCard key={user.id} user={user} />}
    </>
  );
}

/** drop：别处没有地方去掉的那几样，这里给「去掉」；带着名字，点了底下能撤回（Feel.tsx）。 */
const Lines = ({ xs, drop = [] }: { xs: string[]; drop?: [string, string][] }) => <ul className="remind-lines">{xs.map((x) => { const k = drop.find(([, say]) => say === x)?.[0]; return <li key={x}>{tidy(x)}{k && <> <button type="button" className="dj-inline" aria-label={`去掉：${x}`} onClick={() => { try { localStorage.removeItem(k); } catch { return; } window.dispatchEvent(new Event('storage')); }}>去掉</button></>}</li>; })}</ul>;

// ---------------------------------------------------------------- 文件

/** App 里名字不变：再存一回，「文件」里问要不要替换，一点就盖掉旧的（N37）。取消了的不算存过。 */
export const saveAll = async (raw = false) => { const ok = await saveFile(exportAll(raw), hasNativeBridge() ? '黄历资料.json' : `黄历资料-${ymd(new Date())}.json`); if (ok) markSaved(); return ok; };
/** 换手机的：存完那份以后又在旧手机上记的，不能说成「没有新添的」（N37f-1：外婆的忌日没带过来，到日子不响）。 */
const OLD_PHONE = '那天以后在旧的那台上记的不在里面；旧的那台还在，就在那边再存一份，拿新的那份来放。';
/** 选完文件，「里面有……放进来」滚到屏里：原来在屏幕下面，以为已经找回来了（08i-3）。 */
const showAsk = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'center', behavior: scrollBehavior() });
/** 推算记着上回填的（STORE_KEYS 的 near），不进文件。 */
const TOOL_KEYS = ['huangli.toolTrial.last', 'huangli.guansha.last', 'huangli.suyao.last'];
const hasPro = () => !!readLocal<unknown[]>('huangli.pro.v1')?.length;
function FileCard({ onDone }: { onDone: () => void }) {
  const [msg, setMsg] = useState('');
  const [found, setFound] = useState<KeepFile | null>(null);
  const mine = mineLines(), saved = sinceSaved(), held = heldBack(), clash = found ? clashSay(found) : [], kept = found ? clashKept(found) : [], pairs = found ? clashPairs(found) : { names: [], more: false, both: [], rest: false };
  const put = async (use?: 'file' | 'mine' | 'both') => { const x = found!, fresh = !hasMine(); const r = takeBack(x, use); if (fresh && r.ok) markSaved(x.at || undefined, true); setFound(null); const say = `${r.ok ? '好了' : '有些没放进来'}：${r.notes.join('；').replace(/(\d) (?=[个件笔套条样])/g, '$1\u00a0')}。${hasPro() ? '' : '日课单不在这份文件里，旧的那台有单子的，在「日课单」页底下另外导出。'}`; setMsg(say); onDone(); /* 换了手机：提醒跟着找回来，这台还没问过允许，不问就一条不响 */ if (hasNativeBridge() && Object.values(readRemind()).some(Boolean) && !await remindOn({})) setMsg(`${say}${NO_NOTIFY}`); };
  const [raw, setRaw] = useState(false);
  // 「我的」里「看全部 19 个」比这里多：那边把照资料算出来的也数上了，写明，不叫人以为少存了（App-26）
  const today = ymd(new Date()), more = [familyAll(today).length > readFamily().length && '「我家」填的生日算出来的日子', followRows(today).some((x) => !x.reno) && '跟着来的日子（回门、续保这些）'].filter(Boolean);
  return (
    <section className="remind-card" id="wenjian">
      <h2>{mine.length ? '存成一个文件' : '从文件找回'}</h2>
      {mine.length ? <><p className="remind-note">这台设备上有：</p><Lines xs={mine} drop={oddLines()} />{more.length > 0 && <p className="remind-note">{tidy(`${more.join('、')}，找回来时会自动补上。`)}</p>}{saved && <p className="remind-note">{tidy(saved.got ? `这里放的是${dateLabel(saved.at)}存的那份${saved.n ? `，之后在这台上又添改了 ${saved.n}\u00a0样，再存一份才带得走` : ''}。${OLD_PHONE}` : `上次存：${dateLabel(saved.at)}${saved.n ? `，之后添改了 ${saved.n}\u00a0样，再存一份才带得走` : '，之后没有新添的'}。`)}</p>}</> : <p className="remind-note">{tidy(`这台设备上还没有记下东西。以前存过文件的，在这里找回来。${hasNativeBridge() || iosSafari() /* 下面那张卡里说 */ ? '' : '放进过手机日历的日子、发给过 TA 的单子，点那一条进来也行。'}${homeIcon() ? 'Safari 里存过的：回 Safari 打开「存一份资料」，从那一页再加一次主屏幕，就带过来了。' : ''}`)}</p>}
      {held > 0 && <><div className="remind-feeds"><label><input type="checkbox" checked={raw} onChange={() => setRaw(!raw)} />连原话一起存</label></div>
        <p className="remind-note">{tidy(raw ? '文件里会有原话，谁拿到这个文件都看得到，自己收好。' : `有 ${held} 句比较私人的话，默认不放进文件，只留在这台设备上。要带走，就勾上。`)}</p></>}
      <div className="remind-acts keep-acts">
        {mine.length > 0 && <button type="button" className="is-main" onClick={() => { setMsg(inChat() ? '' : hasNativeBridge() ? '在弹出的单子里选「存储到“文件”」。文件叫「黄历资料」，换了手机，到这里点「从文件找回」选它就行。' : `${homeIcon() ? '选「存储到“文件”」' /* 主屏幕图标打开的走系统分享面板，照面板上的叫法 */ : '存在下载文件夹里' /* 电脑、手机浏览器都是直接下载，没有哪一项可选（34j-5） */}。文件叫「黄历资料」，换${homeIcon() || iosSafari() ? '手机' : '电脑、换手机'}、换浏览器，到这里点「从文件找回」选它就行。`) /* r08-32-2 */; void saveAll(raw).then(onDone); }}>存一份</button>}
        <label className="keep-file">从文件找回
          <input type="file" aria-label="从文件找回：选存过的文件" accept=".json,application/json" onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = '';
            if (!f) return;
            const raw0 = f.size > 5e6 ? '' : await f.text().catch(() => ''), x = readKeepFile(raw0);
            setFound(x);
            setMsg(x ? '' : /"finals"/.test(raw0) ? '这是日课单的文件，到「日课单」页底下导入。' : '这个文件认不出来。请选「存一份」存下的，或「我家」导出的文件。');
          }} />
        </label>
      </div>
      {found && (
        <div className="keep-ask" role="group" aria-label="文件里有什么" ref={showAsk}>
          <p>{tidy(found.at ? `${dateLabel(found.at)}${found.tm ? `${found.tm} ` : ''}存的，里面有：` /* 同一天存两回分得出（盲审五 w22m-10） */ : '文件里有：')}</p>
          <Lines xs={found.lines} />
          {clash.length > 0 && <><p>{tidyUser('这几样两边记的不一样：')}</p><ul className="remind-lines">{clash.slice(0, 8).map((x) => <li key={x}>{tidyUser(x)}</li>)}{clash.length > 8 && <li>{tidy(`还有 ${clash.length - 8} 样`)}</li>}</ul></>}
          <p className="remind-note">{tidy(`${clash.length ? `这台没有的都会添上。${kept.length ? `用文件里的，这台原来那套「我家」也留着，叫${kept.map((x) => `「${x}」`).join('、')}。` : ''}${pairs.more ? `留这台的，文件里那套${pairs.names.map((x) => `「${x}」`).join('、')}不放进来，里面有几样这台没有。` : ''}${pairs.both.length ? `${pairs.more ? '拿不准就两套都留' : '两套都留'}，文件里那套叫${pairs.both.map((x) => `「${x}」`).join('、')}${pairs.rest ? '，别的留这台的' : ''}。` : ''}` : '这台设备上已经有的不动，只添没有的。'}${found.at && found.at < ymd(new Date()) ? OLD_PHONE : ''}`)}</p>
          <div className="remind-acts keep-acts">
            {clash.length > 0
              ? <><button type="button" className="is-main" onClick={() => void put('file')}>不一样的用文件里的</button><button type="button" onClick={() => void put('mine')}>不一样的留这台的</button>{pairs.both.length > 0 && <button type="button" onClick={() => void put('both')}>「我家」两套都留</button>}</>
              : <button type="button" className="is-main" onClick={() => void put()}>放进来</button>}
            <button type="button" onClick={() => setFound(null)}>先不放</button>
          </div>
        </div>
      )}
      {msg && <p ref={showAsk} /* 超大字压在底栏下面，没人看见（App-b） */ role={msg.endsWith(NO_NOTIFY) ? 'status' : toldAs(msg)}>{tidy(msg.replace(NO_NOTIFY, ''))}</p>}
      {msg.endsWith(NO_NOTIFY) && <p role="alert">{tidy(NO_NOTIFY)}<SettingsLink /></p> /* 放好了的那句不跟着标红（盲审六 x22m-7） */}
      <p className="remind-note">{tidy(`文件里有家里人的生日和称呼，自己收好。${TOOL_KEYS.some((k) => (localStorage.getItem(k)?.length ?? 0) > 2) ? '推算里临时填的生日不在里面，要留的记进「我家」。' : ''}`)}{hasPro() /* 没有单子的，那里也没有导出（a031-1） */ && tidy('日课单另外导出，在「日课单」页底下。')}</p>
    </section>
  );
}

// ---------------------------------------------------------------- iPhone 的 Safari

/** 分享、添加到主屏幕：照 iPhone 上的样子画，字也照着写。 */
const ShareIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M8.5 10.5H6v10h12v-10h-2.5" /></svg>;
const AddIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.5v7M8.5 12h7" /></svg>;
function SafariCard({ user }: { user: boolean }) {
  const mine = hasMine();
  const [left, setLeft] = useState<'' | 'some' | 'all'>('');
  // 从这一页加，图标记住的就是这一页的网址，资料跟着走。存的变了跟着改；走开以后网址自然换掉
  useEffect(() => {
    void carry().then(({ z, left }) => {
      setLeft(left);
      const to = z ? `#/cunfen?z=${z}` : '#/cunfen';
      if (location.hash.startsWith('#/cunfen') && location.hash !== to) history.replaceState(history.state, '', to);
    }, () => setLeft('all'));
  });
  const file = mine && left === 'all';
  const also = [!CALENDAR_ONLY && left === 'some' && mine && '问过的事和我的梦太多，带不过去，要的话先存成文件', mine && !file && heldBack() > 0 && '比较私人的那几句话不带过去，要的话在下面存成文件，勾上「连原话一起存」', !!localStorage.getItem('huangli.pro.v1') && '日课单要在「日课单」页另外导出', user && '到那边要再登录一次', mine && !file && '这一页的网址里带着你存的东西，别转发给人'].filter((x) => !!x);
  return (
    <section className="remind-card" id="safari">
      <h2>{tidy(mine ? '加到主屏幕，存的就不会丢' : '以前存过，现在没了？')}</h2>
      <p className="remind-note">{tidy(mine
        ? `一周没来，Safari 会清掉网页存的东西，这是苹果的规定，每个网站都一样。主屏幕上的不会清，${file ? '以后从图标打开就行' : '存的一起带过去'}：`
        : '一周没来，Safari 会清掉网页存的东西，这是苹果的规定，每个网站都一样。存过文件的，在下面找回来；手机日历里放过的，点开那条里的网址就能再定一次；发给过 TA 的单子，点聊天里那条也行；都没有的再填一次，加到主屏幕就不会丢：')}</p>
      <ol className="keep-steps">
        {file && <li><span>{tidy('存的东西太多，这次要自己带：先存一份，加好以后从图标打开，再找回来。')}</span><button type="button" onClick={() => void saveAll()}>存一份</button></li>}
        <li><ShareIcon /><span>{tidy('就在这一页，点 Safari 的分享按钮；没看到，先点「⋯」。')}</span></li>
        <li><AddIcon /><span>{tidy('往下翻，点「添加到主屏幕」，再点右上角「添加」。')}</span></li>
      </ol>
      <p className="remind-note">{tidy(`以后点主屏幕上的「问卦•黄历」打开。${also.length ? `${also.join('；')}。` : ''}`)}</p>
    </section>
  );
}

// ---------------------------------------------------------------- 存到账号

const NAMES: Record<Part, string> = { home: '我家的资料、定好的日子、家里的日子、提醒、起名收藏', own: CALENDAR_ONLY ? '其他记下的' : '问过的事和我的梦' };
const EVERY: Part[] = ['home', 'own'];
/** 给人勾的。App 首版没有小六壬、解梦，不摆第二份；账号里已有的照样列个数、删的时候一起删。 */
const ALL: Part[] = CALENDAR_ONLY ? ['home'] : EVERY;
const TROUBLE: Record<Trouble, string> = {
  gone: '账号里的那份，在别的设备上删掉了，这台也就停了。这台设备上的资料都还在。',
  full: CALENDAR_ONLY ? '账号里放满了，新改的还没存上去。删掉些不要的再试。' : '账号里放满了，新改的还没存上去。删掉些不要的梦、问过的事再试。',
  local: '账号里的新资料没能写进这台设备：不是存满了，就是原来的读不出来。先停在这里，两边都没动。',
  old: '这个版本旧了，更新以后接着存。',
  net: '现在没连上，连上了会接着存。',
  'sign-in': '登录过期了，重新登录后接着存。',
};
const pad = (n: number) => String(n).padStart(2, '0');
const when = (t: number) => { const d = new Date(t), n = new Date(); return `${d.toDateString() === n.toDateString() ? '今天' : `${d.getFullYear() === n.getFullYear() ? '' : `${d.getFullYear()}年`}${d.getMonth() + 1}月${d.getDate()}日`} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const cloudLines = (c: Cloud, parts: Part[]) => describe(parts.flatMap((p) => Object.entries(c.parts[p]?.items ?? {}).map(([id, x]) => [id, x.v] as [string, unknown])));

function AccountCard({ user }: { user: CloudUser }) {
  const st0 = useKeepState();
  const st = st0?.uid === user.id ? st0 : null;
  const on = ALL.filter((p) => st?.parts[p]);
  /** undefined 还没问到（没连上也算）；null 总开关没开，整块不出。 */
  const [cloud, setCloud] = useState<Cloud | null | undefined>();
  const [ask, setAsk] = useState<{ kind: 'on' | 'off'; parts: Part[] } | null>(null);
  const [want, setWant] = useState<Record<Part, boolean>>({ home: true, own: false });
  const [clear, setClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const look = () => peek(user.id).then((c) => (setCloud(c), c), () => undefined);
  useEffect(() => { void look(); }, [user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // 没开放、没连上，又没存过的：什么都不说
  if (!on.length && !cloud && !st?.trouble) return null;
  const act = async (f: () => Promise<string>) => { if (busy) return; setBusy(true); setMsg(''); try { setMsg(await f()); } finally { setBusy(false); } };
  const start = (parts: Part[]) => { setMsg(''); setClear(false); setWant({ home: parts.includes('home'), own: parts.includes('own') && parts.length === 1 }); setAsk({ kind: 'on', parts }); };
  const goOn = () => act(async () => {
    const parts = ask!.parts.filter((p) => want[p]);
    const r = cloud ? await turnOn(user.id, parts, cloud) : 'net';
    if (r === 'look') { await look(); return '账号里刚有了一份，看一眼再合。'; }
    if (r !== 'ok') return TROUBLE[r];
    setAsk(null);
    void look();
    return '存好了。以后改了会自己存上去。';
  });
  const goOff = (wipe: boolean) => act(async () => {
    if (!(await turnOff(user.id, wipe, ask!.parts))) return '没删成，账号里的那份还在。请连上网再试。';
    setAsk(null);
    void look();
    return wipe ? '删掉了，账号里已经没有这份。这台设备上的还在。' : '关掉了，账号里的那份还留着。';
  });
  const theirs = cloud ? cloudLines(cloud, ask?.kind === 'on' ? ask.parts.filter((p) => want[p]) : EVERY) : [];
  const other = leftByOther(user.id);
  const mine = ask?.kind === 'on' ? describe(ask.parts.filter((p) => want[p]).flatMap((p) => [...readLocalItems(p)])) : [];
  return (
    <section className="remind-card" id="zhanghao">
      <label className="remind-switch">存到账号<input type="checkbox" role="switch" disabled={busy} checked={on.length > 0} onChange={() => (on.length ? setAsk({ kind: 'off', parts: on }) : start(ALL))} /></label>
      {on.length === 0 && !ask && <p className="remind-note">{tidy(hasNativeBridge() ? '打开以后，换了手机，登录就能接着用。不收费。' : `打开以后，换手机、换浏览器${iosSafari() ? '、网页存的被清掉了' : ''}，登录就能接着用。不收费。`)}</p>}
      {on.length > 0 && st && <Status st={st} on={on} busy={busy} retry={() => void act(async () => { await sync(); return ''; })} />}
      {on.length > 0 && !ask && ALL.length > 1 && (
        <div className="remind-feeds" role="group" aria-label="存哪些">
          {ALL.map((p) => <label key={p}><input type="checkbox" disabled={busy || (!cloud && !on.includes(p))} checked={on.includes(p)} onChange={() => (on.includes(p) ? setAsk({ kind: 'off', parts: [p] }) : start([p]))} />{tidy(NAMES[p])}</label>)}
        </div>
      )}
      {ask?.kind === 'on' && (
        <div className="keep-ask" role="group" aria-label="打开存到账号">
          {ask.parts.length > 1 && <div className="remind-feeds">
            {ask.parts.map((p) => <label key={p}><input type="checkbox" checked={want[p]} onChange={() => setWant({ ...want, [p]: !want[p] })} />{tidy(NAMES[p])}</label>)}
          </div>}
          {theirs.length > 0 && <><p>{tidy('账号里已经有一份：')}</p><Lines xs={theirs} /></>}
          <p>{tidy(mine.length ? (theirs.length ? '这台设备上有：' : '会存上去的：') : '这台设备上还没有这些，以后记下的会存上去。')}</p>
          {mine.length > 0 && <Lines xs={mine} />}
          {theirs.length > 0 && mine.length > 0 && <p className="remind-note">{tidy('两边合在一起，都不丢。「我家」填得不一样的，两套都留着，你再删。')}</p>}
          {other && (mine.length > 0 || hasMine()) && (
            <div className="remind-warn">
              <p>{tidy('这台设备上的资料，是另一个账号的人留下的。不是你的，请先清掉。')}</p>
              {clear
                ? <div className="remind-acts keep-acts"><button type="button" onClick={() => { clearMine(); location.reload(); }}>确定清掉，找不回来</button><button type="button" onClick={() => setClear(false)}>先不清</button></div>
                : <div className="remind-acts keep-acts"><button type="button" onClick={() => setClear(true)}>从这台设备清掉</button></div>}
            </div>
          )}
          <div className="remind-acts keep-acts">
            <button type="button" className="is-main" disabled={busy || !ask.parts.some((p) => want[p])} onClick={goOn}>{busy ? '正在存…' : other && mine.length > 0 ? '是我的，存到我的账号' : theirs.length && mine.length ? '合在一起' : theirs.length ? '拿到这台设备' : '存到账号'}</button>
            <button type="button" disabled={busy} onClick={() => setAsk(null)}>先不存</button>
          </div>
        </div>
      )}
      {ask?.kind === 'off' && (
        <div className="keep-ask" role="group" aria-label="关掉存到账号">
          <p>{tidy(['账号里的那份也删掉吗？', ask.parts.length < on.length || !on.length ? `（${NAMES[ask.parts[0]]}）` : '', '删了，你别的设备也拿不到了；这台设备上的还在。'])}</p>
          <div className="remind-acts keep-acts">
            <button type="button" disabled={busy} onClick={() => goOff(true)}>{busy ? '正在删…' : '删掉'}</button>
            {on.length > 0 && <button type="button" disabled={busy} onClick={() => goOff(false)}>留在账号里</button>}
            <button type="button" disabled={busy} onClick={() => setAsk(null)}>取消</button>
          </div>
        </div>
      )}
      {on.length === 0 && !ask && st?.trouble === 'gone' && <p role="status">{tidy(TROUBLE.gone)}</p>}
      {on.length === 0 && !ask && theirs.length > 0 && <><p>{tidy(`账号里存着一份（${when(Math.max(...EVERY.map((p) => cloud?.parts[p]?.at ?? 0)))}）：`)}</p><Lines xs={theirs} /></>}
      {!ask && (on.length > 0 || theirs.length > 0) && <button type="button" className="keep-link" disabled={busy} onClick={() => setAsk({ kind: 'off', parts: on.length === 1 && theirs.length === 0 ? on : EVERY })}>删掉账号里的那份</button>}
      {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
      <details className="keep-more">
        <summary>怎么存的、谁能看</summary>
        <p>{tidy('存在问卦•黄历自己的服务器上，传送和存放都加密，只用来还给你，不拿去分析，也不给别人。为了能还给你，服务器读得出来，所以不是「连我们也看不到」的那种加密。')}</p>
        <p>{tidy('定好的日子，连同准备的事打的勾、办完怎么答的，一起存。')}</p>
        <p>{tidy(`日课单和客户资料永远不存${hasClientSets() ? '，「我家」里名字带「客户」的那套也不存' : ''}。过世的人的生日、坟的朝向、家里有没有孕妇、拜哪几位神，还有字号这些设置，只留在这台设备上。比较私人的那几句话，原话也只留在这台设备上。`)}</p>
        <p>{tidy('删掉以后马上就取不到了；机房防故障的备份最多再留 30 天，到期自动没。注销账号会一起删，一年没有设备来存取过也会自动删。')}</p>
      </details>
    </section>
  );
}
function Status({ st, on, busy, retry }: { st: KeepState; on: Part[]; busy: boolean; retry: () => void }) {
  const at = Math.max(...on.map((p) => st.parts[p]!.at));
  const held = on.reduce((n, p) => n + (st.parts[p]!.held ?? 0), 0);
  const refused = Object.values(st.base).filter((b) => b[2] === 2).length;
  return (
    <>
      <p>{tidy(`上次存：${when(at)}`)}</p>
      <Lines xs={describe(on.flatMap((p) => [...readLocalItems(p)]))} />
      {held > 0 && <p className="remind-note">{tidy(`账号里还有 ${held} 样，这台放不下：「我家」最多五套${CALENDAR_ONLY ? '' : '，问过的事和梦各最多 50 件'}。都还在账号里。`)}</p>}
      {refused > 0 && <p className="remind-note">{tidy(`有 ${refused} 样没存进账号，只在这台设备上。`)}</p>}
      {st.trouble && <div className="remind-warn"><p role="status">{tidy(TROUBLE[st.trouble])}</p>{st.trouble !== 'gone' && <div className="remind-acts keep-acts"><button type="button" disabled={busy} onClick={retry}>{busy ? '正在存…' : '再试一次'}</button></div>}</div>}
    </>
  );
}

/** 登出时问的一句（打开过「存到账号」的才问）：资料留在这台，还是清掉。 */
export function LeaveAsk({ signOut, cancel }: { signOut: () => Promise<void>; cancel: () => void }) {
  const [left, setLeft] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  // 先把没存上去的存上去，再数清掉会丢什么
  useEffect(() => {
    let live = true;
    void Promise.race([sync(), new Promise((r) => setTimeout(r, 6000))]).catch(() => {}).then(() => {
      if (!live) return;
      const parts = keptParts(), n = unsaved();
      setLeft([...(n ? [`还没存上去的 ${n} 样`] : []), ...mineLines(EVERY.filter((p) => !parts.includes(p)))]);
    });
    return () => { live = false; };
  }, []);
  const go = async (wipe: boolean) => {
    setBusy(true);
    leave();
    await signOut();
    if (wipe) { clearMine(); location.hash = '#/today'; location.reload(); }
  };
  return (
    <div className="keep-ask" role="alertdialog" aria-label="退出登录">
      <p>{tidy('退出以后，这台设备上的资料留着吗？账号里的那份都在，下次登录还能找回来。')}</p>
      {left === null ? <p className="remind-note" role="status">正在存最后一次…</p> : left.length > 0 && <><p>{tidy('这些没存到账号，清掉就找不回来：')}</p><Lines xs={left} /></>}
      <div className="remind-acts keep-acts">
        <button type="button" disabled={busy || left === null} onClick={() => void go(false)}>留着，下次接着用</button>
        <button type="button" disabled={busy || left === null} onClick={() => void go(true)}>清掉，别人也用这台</button>
        <button type="button" disabled={busy} onClick={cancel}>先不退出</button>
      </div>
    </div>
  );
}
