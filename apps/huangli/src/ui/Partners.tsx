import { useState } from 'react';
import { gzOfYear, partnerLabel, type Jia } from '../services/jia';
import { animalOf } from './common';
import { Say } from './Say';
import { tidy } from './tidy';

const MAX = 3;
/** 开业、签约、动工的合伙人（D-0039，r20-1）：填出生年就行，只存这台设备；冲到谁只提醒，同等级里没冲到的排前，等级不变。 */
export function Partners({ jia, save, home }: { jia: Jia; save: (j: Jia) => void; home?: boolean }) {
  const list = jia.partners ?? [];
  const [name, setName] = useState('');
  const [year, setYear] = useState('');
  const y = Number(year);
  const ok = y >= 1901 && y <= new Date().getFullYear();
  const put = (partners: typeof list) => save({ ...jia, partners: partners.length ? partners : undefined });
  return (
    <details className="alm-infoline">
      <summary><span>{tidy(list.length ? `合伙人：${list.map((p) => `${partnerLabel(p.name).replace(/^合伙人(?=.)/, '')}（属${animalOf(gzOfYear(p.year))}）`).join('、')}` : home ? '还有谁一起办？填出生年，看哪天冲到他' : '有合伙人？填出生年，看哪天冲到他')}</span></summary>
      {list.map((p, i) => (
        <p key={i} className="alm-src">{tidy(`${partnerLabel(p.name)}，${p.year}年生，属${animalOf(gzOfYear(p.year))}`)} <button type="button" className="dj-inline" aria-label={`去掉${partnerLabel(p.name)}`} onClick={() => put(list.filter((_, k) => k !== i))}>去掉</button></p>
      ))}
      {list.length < MAX && (
        <form className="alm-jia-place" onSubmit={(e) => { e.preventDefault(); if (!ok) return; put([...list, { name: name.trim() || '合伙人', year: y }]); setName(''); setYear(''); }}>
          <Say who key={list.length} max={8} value={name} onValue={setName}>{(box, help) => <><input {...box} aria-label="合伙人的称呼（选填）" placeholder="称呼（选填），如：老王" />{help}</>}</Say>
          <input aria-label="合伙人的出生年（四位数字）" inputMode="numeric" placeholder="出生年，如 1985" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))} />
          {year.length > 1 && year.length < 4 && <p className="alm-src">{tidy('出生年写四位，如 1980')}</p> /* 填「80」点了没反应（盲审六 x07m-14） */}
          {year.length === 4 && <p className="alm-src">{tidy(ok ? `属${animalOf(gzOfYear(y))}（立春前出生的算上一年的生肖）` : '出生年要在 1901 到今年之间')}</p>}
          <button type="submit" className="pick-join" disabled={!ok}>加上</button>
        </form>
      )}
      <p className="alm-src">{tidy(`最多填 ${MAX} 位，只存在这台设备上。冲到谁只提醒，等级不变；同等级的日子，没冲到的排前面。`)}</p>
    </details>
  );
}
