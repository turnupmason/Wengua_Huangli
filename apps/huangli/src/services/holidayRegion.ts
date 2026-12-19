import { fxRegion } from '../domain/products';
import type { HolidayRegion } from '../domain/holidays';

/** 标哪里的假日（第三轮 F-05）：记过就用记的；没记过按浏览器地区，大陆标大陆、港澳标香港、台湾标台湾（第四轮 O-02）、新加坡、马来西亚标本地（第五轮 O-04），其余不标（美国联邦假日 D-0022 要自己选）。 */
export function holidayDefault(): HolidayRegion | '' {
  let saved: unknown;
  try { saved = JSON.parse(localStorage.getItem('huangli.holiday') || 'null'); } catch { /* 按浏览器地区 */ }
  if (saved === '' || ['cn', 'hk', 'tw', 'sg', 'my', 'us', 'ca'].includes(typeof saved === 'string' ? saved : '')) return saved as HolidayRegion | '';
  const r = typeof navigator === 'undefined' ? null : fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language]);
  return r === 'CN' ? 'cn' : r === 'HK' || r === 'MO' ? 'hk' : r === 'TW' ? 'tw' : r === 'SG' ? 'sg' : r === 'MY' ? 'my' : '';
}
