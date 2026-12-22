import { fxRegion } from '../domain/products';
import { chosenZone } from '../domain/almanacShared';
import type { HolidayRegion } from '../domain/holidays';

const US_TZ = /^(US\/|Pacific\/Honolulu|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Indiana\/|Kentucky\/|North_Dakota\/))/;
/** 标哪里的假日（第三轮 F-05）：记过就用记的；没记过按浏览器地区，大陆标大陆、港澳标香港、台湾标台湾（第四轮 O-02）、新加坡、马来西亚标本地（第五轮 O-04），美国、加拿大标联邦假日，其余不标。
 * 第十轮 p03-4、p09-7、p12-9、p18-4、p32-13、p37-4：先看手机时区，再看浏览器语言（人在美国用中文手机，原来默认标中国大陆）。D-0022 定的「美国假日要自己选」由这一条代替；选过的照旧。 */
export function holidayDefault(): HolidayRegion | '' {
  let saved: unknown;
  try { saved = JSON.parse(localStorage.getItem('huangli.holiday') || 'null'); } catch { /* 按浏览器地区 */ }
  if (saved === '' || ['cn', 'hk', 'tw', 'sg', 'my', 'us', 'ca'].includes(typeof saved === 'string' ? saved : '')) return saved as HolidayRegion | '';
  let tz = chosenZone() ?? ''; // 设置里选了办事地的，跟着办事地（第十一轮 r12-4：在美国替广东的婚礼挑日子）
  if (!tz) try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* 只看语言 */ }
  if (US_TZ.test(tz)) return 'us';
  const r = typeof navigator === 'undefined' ? null : fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language], tz);
  return r === 'CN' ? 'cn' : r === 'HK' || r === 'MO' ? 'hk' : r === 'TW' ? 'tw' : r === 'SG' ? 'sg' : r === 'MY' ? 'my' : r === 'CA' ? 'ca' : r === 'US' ? 'us' : '';
}
