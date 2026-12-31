/** 人情账（#/renqing，D-0045）：红包、随礼、谁还没回。按需加载。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { dayOf, dropLabel, yearOf } from '../domain/familyDays';
import { giftOf } from '../domain/after';
import { addGift, byWho, dropGift, SOMEONE, giftSum, useGifts, yuan } from '../services/gifts';
import { giftDue } from '../services/homeLine';
import { NO_SAVE } from '../services/platform';
import { KeepNote } from './KeepLine';
import { DateBox } from './DateBox';
import { Bad, drafts, useBad, useDraft } from './dianji/toolKit';
import { Heard, Say } from './Say';
import { useIme } from './ime';
import { tidy, tidyUser } from './tidy';
import { cutAfter } from '../domain/cutAfter';
import './next.css';

const hashParam = (k: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k);
const WHAT = ['过年红包', '结婚', '满月、周岁', '订婚', '生日', '请客', '搬家', '开业', '白事'];
/** 填到一半切走，回来接着填（同合婚、起名）；记下、不改了才清。scope：带着哪一回来的（办完酒席），换了一回就不接上一回的。 */
const DRAFT = 'renqing';
export function GiftsView() {
  const today = nowClock().day, rows = byWho(useGifts());
  const [due] = useState(() => (hashParam('w') ? undefined : giftDue(today, 30))); // 刚办完酒席、一笔还没记的，从哪里进来都先选好那一回（N19g-1）
  const [scope] = useState(() => (hashParam('w') || hashParam('d') ? `${hashParam('w')}|${hashParam('d')}` : drafts.get(DRAFT)?.scope ?? ''));
  const [f, setF] = useDraft(DRAFT, { who: '', got: true, n: '', what: WHAT.find((w) => w === (due ? giftOf(due.name) : hashParam('w'))) ?? WHAT[0], day: ((d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : undefined))(due?.date ?? hashParam('d') ?? '') as string | undefined, editing: '' /* 正在改的那一笔 */, back: undefined as { got: boolean; what: string; day?: string } | undefined /* 改旧账以前选着的 */ }, scope);
  const { who, got, n, what, day, editing } = f, { fail, ok, at } = useBad(), date = day ?? today; // 没改过的一直是今天（隔天回来也是）
  const [msg, setMsg] = useState(''), [open, setOpen] = useState('');
  // 记过几位的，进来多半是翻一翻：名单在前，表收着；带着哪一回来的（办完酒席）照旧先记
  const [form, setForm] = useState(() => drafts.has(DRAFT) || rows.length < 3 || !!due || !!hashParam('w') || !!hashParam('d')), [find, setFind] = useState(''), ime = useIme(find), owes = rows.filter((x) => x.owe).length;
  const shown = [...rows].sort((a, b) => Number(!!b.owe) - Number(!!a.owe)).filter((x) => x.who.includes(ime.q.trim()));
  const name = who.trim(), num = n.trim() ? Number(n.normalize('NFKC').replace(/[,\s元块]/g, '')) /* 全角数字、「1,000」「500元」也认 */ : undefined;
  const put = (p: Partial<typeof f>) => { setF({ ...f, ...p }); ok(); setMsg(''); };
  const done = /^(记下|改好)/.test(msg);
  const clear = () => { setF({ ...f, ...f.back /* 改完旧账，什么事、哪天回到改以前的：留着「白事、2020年」，下一笔就记错了（盲审六 x38m-1） */, back: undefined, who: '', n: '', editing: '' }); drafts.delete(DRAFT); ok(); };
  const edit = (id: string, g: (typeof rows)[number]['list'][number][1]) => { setForm(true); put({ back: f.editing ? f.back : { got, what, day }, editing: id, who: g.who, n: g.n ? String(g.n) : '', got: !!g.in, what: g.what, day: g.date }); requestAnimationFrame(() => document.getElementById('gift-form')?.scrollIntoView({ block: 'center' })); };
  const save = () => {
    if (!name && !n.trim() && /^(记下|改好)/.test(msg)) return; // 连点两下：头一下已经记上了
    setMsg('');
    if (!name) return fail('who', '写一下是谁。');
    if (num !== undefined && !(num > 0 && num < 1e8)) return fail('n', num >= 1e8 ? '这个数太大了，看看是不是多打了几位。' : '多少钱只写数字；送的是东西，可以空着。');
    if (num !== undefined && Math.round(num * 100) / 100 !== num) return fail('n', '最多写到分，小数点后两位。'); // 500.555 记下时和名单里成了两个数（盲审七 y29f-5）
    if (!date) return fail('date', '选一下是哪天。');
    if (date < '1950-01-01' || date > `${Number(today.slice(0, 4)) + (got ? 0 : 1)}${today.slice(4)}`) return fail('date', got && date > today ? '这天还没到，看看日期是不是选错了。' : '这个日期不对，看看年份是不是选错了。');
    if (!addGift({ who: name, ...(got ? { in: true as const } : {}), ...(num ? { n: num } : {}), what, date }, editing || undefined)) return setMsg(NO_SAVE);
    if (editing) { setForm(false); setOpen(name); } // 改完回到那个人（盲审七 y38f-5）
    requestAnimationFrame(() => document.getElementById('gift-said')?.scrollIntoView?.({ block: 'center' }));
    clear(); setMsg(`${editing ? '改好了' : '记下了'}：${name}，${got ? '收' : '送'}${num ? ` ${yuan(num)}` : '了礼'}。`);
  };
  const say = (x: (typeof rows)[number]) => [giftSum(x), x.owe && ((d) => `${yearOf(d, today)}${Number(d.slice(5, 7))}月收的还没回`)(x.list.find(([, g]) => g.in)![1].date)].filter(Boolean).join('，');
  const was = rows.find((x) => x.who === name)?.list.find(([id]) => id !== editing)?.[1]; // 名字打出来就看得到上回多少；正在改的那笔不算上回
  return (
    <div className="home-days guonian">
      <h1>人情账</h1>
      <p>{tidy('谁送了多少、我回了多少，下次随礼、包红包前翻一翻。')}</p>
      {done && <p id="gift-said" role="status"><b>{tidyUser(msg)}</b></p> /* 摆在表上头：原来在最底下，被底栏挡住，像没记上（盲审七 y38f-5） */}
      {!form && <div className="home-acts"><button type="button" className="is-main" onClick={() => setForm(true)}>＋ 记一笔</button></div>}
      {form && <section className="home-days is-card" id="gift-form">
        <div className="home-form">
          <div className="home-acts" role="group" aria-label="收的还是送的"><button type="button" aria-pressed={got} onClick={() => put({ got: true })}>收到的</button><button type="button" aria-pressed={!got} onClick={() => put({ got: false })}>送出的</button></div>
          <Bad at={at('who')}><Say who max={12} plain={SOMEONE} value={who} onValue={(v) => put({ who: v })}>{(box, help) => <><label><span>谁</span><input {...box} placeholder="如：二姨、阿强" /></label>{help}</>}</Say></Bad>
          {was && <p>{tidyUser(`上回：${dayOf(was.date, today)}，${was.what}，${was.in ? '收' : '送'}${was.n ? ` ${yuan(was.n)}` : '了礼'}。`)}</p>}
          <Bad at={at('n')}><label><span>{tidy('多少元（送\u2060东\u2060西\u2060的\u2060不\u2060用\u2060填）') /* 320 宽超大字：括号里那句整个折下去（不剩「填）」两个字单独一行），括号过 tidy 才顶得到左边线 */}</span><input value={n} placeholder="如：500" inputMode="numeric" maxLength={30} onChange={(e) => put({ n: e.target.value })} /></label><Heard text={n} /></Bad>
          <label><span>什么事</span><select value={what} onChange={(e) => put({ what: e.target.value })}>{WHAT.map((w) => <option key={w}>{w}</option>)}</select></label>
          <Bad at={at('date')}><label><span>哪天</span><DateBox type="date" max={today} value={date} onChange={(e) => put({ day: e.target.value })} /></label></Bad>
          <div className="home-acts"><button type="button" className="is-main" onClick={save}>{editing ? '保存' : '记下'}</button>{editing ? <button type="button" onClick={() => clear()}>不改了</button> : rows.length > 0 && <button type="button" onClick={() => { clear(); setMsg(''); setForm(false); }}>{name || n.trim() ? '取消' : '收起'}</button>}</div>
          {msg && !done && <p role="alert">{tidyUser(msg)}</p>}
        </div>
      </section>}
      {rows.length > 0 && <section className="home-days is-card">
        <h2>{tidy(`一共 ${rows.length} 位${owes ? `，${owes} 位还没回` : ''}`)}</h2>
        {rows.length > 1 && <p>{tidy(`合计${[rows.some((x) => x.got) && `收 ${yuan(rows.reduce((s, x) => s + x.got, 0))}`, rows.some((x) => x.gave) && `送 ${yuan(rows.reduce((s, x) => s + x.gave, 0))}`].filter(Boolean).join('，') || '都是送东西，没记钱数'}。`)}</p>}
        {rows.length > 8 && <Say who max={12} value={find} onValue={setFind}>{(box, help) => <div className="home-form is-bare"><label><span>找一个人</span><input {...box} {...ime.on} placeholder="打名字，如：二姨" /></label>{help}</div>}</Say>}
        {!shown.length && <p role="status">{tidyUser(`没有记过「${ime.q.trim()}」。`)}</p>}
        <ul className="home-rows">{shown.map((x) => (
          <li key={x.who}><span><b>{tidyUser(x.who)}</b><small>{tidy(say(x))}</small></span>
            <button type="button" aria-expanded={open === x.who} aria-label={`${open === x.who ? '收起' : '细看'}，${x.who}的`} onClick={() => setOpen(open === x.who ? '' : x.who)}>{open === x.who ? '收起' : '细看'}</button>
            {open === x.who && <div className="gift-list">{x.list.map(([id, g]) => <small key={id}><span>{cutAfter(`${dayOf(g.date, today)}，${g.what}，${g.in ? '收' : '送'}${g.n ? ` ${yuan(g.n)}` : '了礼'}`, '，').map((x, i) => <span key={i} className="nobr">{x}</span>) /* 一样一样折行，不拆成「过年红｜包」 */}</span><button type="button" aria-label={`改${dayOf(g.date, today)}${g.what}`} onClick={() => edit(id, g)}>改</button><button type="button" className="is-drop" aria-label={dropLabel(`${x.who}${g.what}`, g.date, today)} onClick={() => { dropGift(id); setMsg(''); if (id === editing) clear(); }}>去掉</button></small>)}</div>}</li>
        ))}</ul>
        <KeepNote />
      </section>}
      <p><small>{tidy('只存在这台设备上，不发给服务器。')}</small></p>
    </div>
  );
}
