/** 填生日、填大门朝向用的几块，「我家」卡（JiaCard.tsx）和推算各项共用。单独一份：推算页不用为它带上整张卡。 */
import { useEffect, useId, useRef, useState } from 'react';
import { SHAN_RING, menXiang } from '../domain/almanacShared';
import { degOf, edgeOf, fangOf, shanFromFacing } from '../domain/compass';
import { CompassGo } from './CompassGo';
import { Heard } from './Say';
import { tidy } from './tidy';

/** 设计复审 2026-12-20：框里已盖成中文日期（DateBox），不再「即 ……」写一遍；只留后面接的「属马」这类。传了 extra 的照旧占一行，免得填上后下面的框跳。 */
export function ZhDate(p: { value?: string; id?: string; extra?: string }) {
  const say = /^\d{4}-\d{2}-\d{2}$/.test(p.value ?? '') && p.extra ? p.extra.replace(/^，/, '') : '';
  const note = useLabelNote(!!say);
  return !('extra' in p) ? null : <small ref={note.ref} id={p.id ?? note.id} className="alm-jia-small alm-zhdate" aria-hidden={say ? undefined : true}>{say ? tidy(say) : '\u00a0'}</small>;
}
/**
 * 写在 label 里的补充说明（提示、「即 9:30（巳时）」、属相）：读屏原来把它当这一栏的名字念，按名字也找不到这一栏。
 * 不算进名字（aria-hidden），改挂成这一栏的说明（aria-describedby 引用的照样读得到）；不在 label 里的不动。on：这会儿有没有字。
 */
export function useLabelNote(on = true) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctl = [...(el?.closest('label')?.querySelectorAll<HTMLElement>('input, select, textarea') ?? [])];
    if (!el || !on || !ctl.length) return;
    const put = (add: boolean) => ctl.forEach((c) => {
      const ids = (c.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== el.id);
      if (add) ids.push(el.id);
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
    });
    el.setAttribute('aria-hidden', 'true');
    put(true);
    return () => put(false);
  }, [on]);
  return { ref, id };
}

/** 按大门朝向从北起顺时针排的选项。 */
const OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
export const deg = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)}°`;

/** 八个大方向（大门朝向 → 坐山），先给这八个，24 个细分放在「更细」（AI 用户 u1）。 */
export const EIGHT: [string, string][] = [['北', '午'], ['东北', '坤'], ['东', '酉'], ['东南', '乾'], ['南', '子'], ['西南', '艮'], ['西', '卯'], ['西北', '巽']];

/** of：哪一处的大门。一页有两组时读屏才分得出（盲审三 t20m-L4）。 */
export function Direction({ value, onChange, allowNone, none, onNone, of = '' }: { of?: string; value?: string; onChange: (s: string) => void; allowNone?: boolean; none?: boolean; onNone?: (v: boolean) => void }) {
  const [input, setInput] = useState('');
  const [read, setRead] = useState<number>();
  const edge = read === undefined ? undefined : edgeOf(read), other = !none && edge?.find((s) => s !== value);
  const take = (d: number) => { setRead(d); onNone?.(false); onChange(shanFromFacing(d)); };
  // 全角数字、全角点也认（AI 用户 u5）
  const degIn = input.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const ok = /^\d{1,3}(\.\d+)?$/.test(degIn) && Number(degIn) <= 360; // 第八轮 D15（z14）：360° 就是 0°（正北），照收
  return (
    <>
      <div className="alm-jia-eight" data-at="大门口" role="group" aria-label={`${of}大门朝向`}>
        {EIGHT.map(([d, s]) => <button key={d} type="button" aria-pressed={!none && !!value && fangOf(degOf(value)) === fangOf(degOf(s)) /* 量出来偏一点的（东偏南），所在的那一方也亮着 */} onClick={() => { setRead(undefined); onNone?.(false); onChange(s); }}>{d}</button>)}
        {/* 第四轮 B-16、B-45：租房、住宿舍不知道朝向的也能选，不挡结果 */}
        {allowNone && <button type="button" aria-pressed={!!none} className="none" onClick={() => { onNone?.(true); onChange(''); }}>{tidy('不知道朝向、住宿舍或不看房子') /* 复审 g2-60：不用斜杠拼三个选项；租房、住宿舍照样点得到（第四轮 B-45） */}</button>}
      </div>
      <CompassGo title="量大门朝向" how={'站在门里一米左右，面朝门外。\n公寓量自家入户门，自家院子量堂屋的门，铺子量铺门。'} say={(d) => `大门朝${menXiang(shanFromFacing(d)).dir}`} onPick={take}>用手机量大门朝向</CompassGo>
      <details className="alm-jia-fine">
        <summary>{tidy("更细：24 个方向，或用指南针度数")}</summary>
        <div className="alm-jia-compass">
          <p>{tidy("站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门；商场、市场里的铺位，以铺门、卷闸门朝外的方向为准，拿不准可以问管理处或看图纸）：")}</p>
          <input inputMode="decimal" enterKeyHint="done" placeholder="如：175" value={input} onChange={(e) => {
            setInput(e.target.value);
            // 边填边记：失焦才记的话，点「保存」那一下先多出一行，按钮挪开、点空（同 r40-1）
            const n = e.target.value.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
            if (/^\d{1,3}(\.\d+)?$/.test(n) && Number(n) <= 360) take(Number(n));
          }} onKeyDown={(e) => { if (e.key === 'Enter' && ok) { e.preventDefault(); take(Number(degIn)); } }} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} aria-label="按填的度数定大门朝向" onClick={() => take(Number(degIn))}>确定</button>
          <Heard text={input} />
          {input.trim() !== '' && !ok && <p className="alm-jia-small alm-jia-err">{tidy("请填 0 到 360 之间的度数，例如 175。")}</p>}
          <p className="alm-jia-small">{tidy("手机拿平，离开铁器、电器一米以上，读数稳定了再记。")}</p>
        </div>
        <label>
          <span>24 个方向</span>
          <select aria-label="大门朝向（24 个方向）" value={value ?? ''} onChange={(e) => { setRead(undefined); onNone?.(false); onChange(e.target.value); }}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}，坐{s}山）</option>;
            })}
          </select>
        </label>
      </details>
      {value && !none && <p className="alm-jia-small">{tidy(["已选：大门朝", menXiang(value).dir])}</p>}
      {value && other && edge!.includes(value) && <p className="alm-jia-small" role="status">{tidy(`量的度数压在${edge!.map((s) => `「${menXiang(s).dir}」`).join('和')}的交界，手机常差几度，两边结果会不一样：再量一遍；还拿不准的，两个都看看。`)} <button type="button" className="dj-inline" onClick={() => onChange(other)}>{`换成${menXiang(other).dir}`}</button></p>}
    </>
  );
}
