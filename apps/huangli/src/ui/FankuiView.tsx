/** 有话告诉我们（#/fankui，2026-12-23，创始人：反馈也是留人的要紧事）。不经服务器：写好了从用户自己的邮箱寄，或复制。按需加载。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, showLabel } from '../domain/almanacShared';
import { mdOf } from '../domain/familyDays';
import { qOf } from '../domain/held';
import { hasNativeBridge } from '../services/platform';
import { HelpLine } from './CrisisHelp';
import { SayHelp, useTone } from './Say';
import { copyWords } from './dianji/toolShare';
import { tidy, Zw, toldAs } from './tidy';
import './next.css';

const MAIL = 'support@wengualabs.com', DRAFT = 'huangli.fankui';
/** 哪一类，和这一类最用得上的几样 */
const KINDS = [
  ['结论和别处不一样', '哪一天、办什么事？别处怎么说？'],
  ['看不懂', '哪一句看不懂？'],
  ['用着不顺手', '想做什么，卡在哪一步？'],
  ['出错了', '点了什么以后出的错？'],
  ['想要一样东西', '想要什么？什么时候会用到？'],
] as const;
const PAGES: Record<string, string> = { today: '今日', pick: '选日子', tuisuan: '推算', pro: '日课单', dianji: '典籍', wode: '我的', tixing: '提醒', guonian: '过年安排', zhou: '这一周', shun: '过得顺不顺', renqing: '人情账', cunfen: '存一份资料' };
/** 刚才在哪一页，看的哪件事、哪一天。地址里别的（生肖、称呼、家里的日子）一概不带。 */
export function whereSay(hash: string): string {
  const [path, q = ''] = hash.replace(/^#/, '').split('?'), p = new URLSearchParams(q), d = p.get('d') ?? '';
  const ev = EVENT_LIST.find((e) => e.id === p.get('e'));
  return [PAGES[path.split('/')[1]], ev && showLabel(ev.label), /^\d{4}-\d{2}-\d{2}$/.test(d) && `${d.slice(0, 4)}年${mdOf(d)}`].filter(Boolean).join('，');
}
const device = () => {
  const ua = navigator.userAgent, kind = /iPhone|iPad|Android|Macintosh|Windows/.exec(ua)?.[0] ?? '别的设备';
  const at = hasNativeBridge() ? 'App' : /MicroMessenger\/\d+/.exec(ua)?.[0].replace('MicroMessenger/', '微信 ') ?? /(?:Version|Chrome|Firefox)\/\d+/.exec(ua)?.[0].replace('Version', 'Safari').replace('/', ' ');
  return [kind.replace('Macintosh', 'Mac'), at, `${['标准', '大', '特大', '超大'][Number(document.documentElement.dataset.fs) || 0]}字号`, `版本 ${/-([\w-]{8})\.js/.exec(import.meta.url)?.[1] ?? '开发'}`].filter((x): x is string => !!x);
};
const kept = () => { try { return sessionStorage.getItem(DRAFT) ?? ''; } catch { return ''; } };

export function FankuiView({ from }: { from: string }) {
  const [kind, setKind] = useState(() => Number(new URLSearchParams(location.hash.split('?')[1]).get('t') ?? -1));
  const [text, setText] = useState(() => kept() || ((q) => q && `典籍里问「${q}」，没找到。`)(qOf(new URLSearchParams(location.hash.split('?')[1])))) /* 典籍里没找到的那句带过来，网址里只有第几句（held.ts） */, [msg, setMsg] = useState(''), [bare, setBare] = useState(false);
  const put = (v: string) => { setText(v); setMsg(''); setBare(false); try { sessionStorage.setItem(DRAFT, v); } catch { /* 存不下就只留在这一页 */ } };
  const heard = useTone(text), sos = heard === 'ask' ? null : heard;
  useEffect(() => { if (sos) try { sessionStorage.removeItem(DRAFT); } catch { /* 本来就没存 */ } }, [sos, text]); // 像求助的话不留草稿
  const what = KINDS[kind]?.[0], where = whereSay(from), say = text.trim();
  const body = `${say}\n\n——\n${[what, where && `刚才在：${where}`, device().join('，')].filter(Boolean).join('\n')}`;
  /** 空着就按：话写在那一格底下，光标放进去 */
  const empty = () => { if (!say) { setMsg(''); setBare(true); document.getElementById('fankui-say')?.focus(); } return !say; };
  const send = () => { if (empty()) return; location.href = `mailto:${MAIL}?subject=${encodeURIComponent(`问卦•黄历：${what ?? '说说'}`)}&body=${encodeURIComponent(body)}`; setMsg('信写好了，到邮箱里点「发送」。邮箱没跳出来的，点「复制这段话」，寄到下面的地址。'); };
  const copy = async () => { if (empty()) return; const s = await copyWords(body); setMsg(/^已复制/.test(s) ? '复制好了，贴进邮件，寄到下面的地址。' : s); };
  return (
    <div className="home-days guonian">
      <h1>哪里不好，告诉我们</h1>
      <p>{tidy('哪天的结论不对、哪句看不懂、想要什么，写一句就行。')}</p>
      <section className="home-days is-card">
        <div className="home-form">
          <div className="home-acts" role="group" aria-label="哪一类">{KINDS.map(([k], i) => <button key={k} type="button" aria-pressed={kind === i} onClick={() => setKind(kind === i ? -1 : i)}>{k}</button>)}</div>
          <label><span>{tidy('想说的')}</span><textarea id="fankui-say" aria-invalid={bare || undefined} aria-describedby={bare ? 'fankui-err' : undefined} rows={5} maxLength={600} value={text} placeholder={KINDS[kind]?.[1] ?? '写在这里'} onChange={(e) => put(e.target.value)} /></label>
          {bare && <p id="fankui-err" role="alert">先写一句。</p>}
          {sos ? <SayHelp k={sos} note="这里寄的信不是马上有人看。急的先打上面的电话。" /> : text.trim().length > 3 && <HelpLine loud={heard === 'ask'} />}
          <small>{tidy('信里另写上：')}{[...(where ? [`刚才看的是「${where}」这一页`] : []), ...device().slice(0, -1).filter((x) => x !== 'App'), `${hasNativeBridge() ? 'App ' : ''}版本` /* 那一串只写进信里，屏上不露 */].map((x, i, a) => <span key={x}><Zw /><span className={x.length > 12 ? undefined : 'alm-nw'}>{tidy(x)}{i < a.length - 1 ? '，' : '。'}</span></span>)}{tidy('你存的资料、生日、记下的日子都不带。')}</small>
          <div className="home-acts"><button type="button" className="is-main" onClick={send}>用邮箱寄出</button><button type="button" onClick={() => void copy()}>复制这段话</button></div>
          {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
        </div>
      </section>
      <p><small>寄到 <a href={`mailto:${MAIL}`}>{MAIL}</a>。<br />{tidy('这些字不经过我们的服务器，只从你自己的邮箱寄出。')}<br /><span className="alm-nw">问卦•黄历</span>{tidy('由 Wengua Labs LLC 制作。')}</small></p>
    </div>
  );
}
