/** 「把对方也存下」：要用到提醒那一整套，结论出来才下（toolKit.tsx 里 lazyRetry）。 */
import { useState } from 'react';
import { askSide, meBirth,  useJia } from '../../services/jia';
import { exName, putTa, useTa } from '../../services/ta';
import { NO_NOTIFY, hasNativeBridge } from '../../services/platform';
import { stays } from '../../services/stays';
import { SettingsLink } from '../NoNotify';
import { readRemind, taOn, turnOn } from '../../services/remindStore';
import { Say } from '../Say';
import { tidy, tidyUser } from '../tidy';
import { NO_SAVE, gapName, known, minor, putBirth, type Someone } from './toolKit';

/**
 * 把对方也存下（N17-4）：恋爱中合婚、宿曜看两人的，结论下问一次；一点就存进「今天和 TA」，自己的生日没存过的一起存。
 * me、ta：自己和对方；合婚说不出哪位是自己的给 pair，点「我是男方」「我是女方」就知道另一位是 TA。已经存过 TA、替别人算的不问。
 */
export function SaveTa({ me, ta, pair, call }: { me?: Someone; ta?: Someone; pair?: [Someone, Someone]; call: string }) {
  const [jia, save] = useJia();
  const had = useTa();
  const [name, setName] = useState('');
  const [state, setState] = useState<'ask' | 'saved' | 'no'>('ask');
  const [ok, setOk] = useState<boolean>();
  const ring = hasNativeBridge() && !!readRemind().birth && taOn(); // 真开着才写「会提醒」（N17g-5）
  const mine = meBirth(jia);
  const no = () => { try { return localStorage.getItem(NO_SAVE); } catch { return null; } };
  const i = pair && mine ? pair.findIndex((p) => p.birth === mine) : -1;
  const [self, other] = i >= 0 ? [pair![i], pair![1 - i]] : [me, ta];
  const put = (a: Someone, b: Someone, quiet = exName(name)) => {
    if (!putTa({ name: name.trim() || call, birth: b.birth, ...(quiet ? { quiet: true as const } : call === '对象' && !exName(name) ? { mate: true as const } : {}) })) return setState('no');
    // 两人生日都存过、只是没说自己是哪一位的：对得上就记下是哪一位，已存的生日不覆盖
    if (askSide(jia)) { const self = a.birth === jia.birth ? '男' : a.birth === jia.nvBirth ? '女' : undefined; if (self) save({ ...jia, self }); } else if (!mine) save(putBirth(jia, a));
    setState('saved');
  };
  if (state === 'saved' && had) return <p className="dj-save no-print" role="status">{tidyUser(gapName(had.quiet ? `好，只记着「${had.name}」，不提醒。想看哪天，今日页「今天和${had.name}」里点一下。` : `存好了。每天打开今日页，最上面那块就有「今天和${had.name}」：合不合适见，往后哪天约。`))}<a className="dj-inline" href="#/today">去看看</a>{hasNativeBridge() && !had.quiet && (ok === undefined ? !ring && <button type="button" className="dj-inline" onClick={() => void turnOn({ ta: true, birth: true }).then(setOk)}>{tidyUser(gapName(`${had.name}的生日、合适见的日子，到时说一声`))}</button> : <><br />{tidy(ok ? '好，到时说一声。' : NO_NOTIFY)}{!ok && <SettingsLink />}</>)}</p>;
  if (had || state === 'no' || [self, other, ...(pair ?? [])].some((p) => p?.birth && minor(p.birth)) /* 有一方没成年，不催见面 */ || (!mine && self && known(jia, self.birth)) /* 替孩子、长辈看的，不当成自己的存 */ || no() === 'ta' || (no() && !mine) || (other ? !other.birth || (!!mine && self?.birth !== mine) || self?.birth === other.birth : !pair || !!mine)) return null;
  return (
    <section className="dj-save no-print" aria-label="把对方存下">
      <p>{tidyUser(gapName(`存下${name.trim() || call}，每天告诉你们哪天适合见面。`))}</p>
      {/* f30-1：这一格原来是没样式的小框（高 30、圆 5），套上表单的类，和别的输入框一个样 */}
      <Say who max={8} value={name} onValue={setName}>{(box, help) => <><div className="pro-form"><label>怎么称呼（选填）<input {...box} placeholder="如：小林" /></label></div>{help}</>}</Say>
      <div className="dj-share">
        {other ? <><button type="button" onClick={() => put(self!, other)}>保存</button><button type="button" onClick={() => put(self!, other, true)}>只记着，不提醒</button></> : (['男', '女'] as const).map((s, k) => <button key={s} type="button" onClick={() => put({ ...pair![k], sex: s }, pair![1 - k])}>保存，我是{s}方</button>)}
        <button type="button" onClick={() => { try { localStorage.setItem(NO_SAVE, 'ta'); } catch { /* 存不了：只是这次不问 */ } setState('no'); }}>不用</button>
      </div>
      <p><small>{tidy(gapName(`存下以后，${name.trim() || 'TA'}的生日也记进「家里的日子」${ring ? '，到日子、合适见面的前一晚会提醒' : ''}。${stays('home', '生日和称呼')}。`))}</small></p>
    </section>
  );
}
