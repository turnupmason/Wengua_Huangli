import { deviceTimeZone } from './deviceZone';
import { US_TZ, fxRegion } from '../domain/products';
import { chosenZone } from '../domain/almanacShared';
import { REGIONS, type HolidayRegion } from '../domain/holidayTables';

/** 标哪里的假日（第三轮 F-05）：记过就用记的；没记过按浏览器地区，大陆标大陆、香港标香港、澳门标澳门、台湾标台湾（第四轮 O-02）、新加坡、马来西亚标本地（第五轮 O-04），美国、加拿大标联邦假日，其余不标。
 * 第十轮 p03-4、p09-7、p12-9、p18-4、p32-13、p37-4：先看手机时区，再看浏览器语言（人在美国用中文手机，原来默认标中国大陆）。D-0022 定的「美国假日要自己选」由这一条代替；选过的照旧。 */
export function holidayDefault(): HolidayRegion | '' {
  let saved: unknown;
  try { saved = JSON.parse(localStorage.getItem('huangli.holiday') || 'null'); } catch { /* 按浏览器地区 */ }
  if (saved === '' || (REGIONS as readonly unknown[]).includes(saved)) return saved as HolidayRegion | '';
  const tz = chosenZone() ?? deviceTimeZone(true) ?? ''; // 设置里选了办事地的，跟着办事地（第十一轮 r12-4：在美国替广东的婚礼挑日子）
  if (US_TZ.test(tz)) return 'us';
  if (tz === 'America/Toronto') return 'ca-on'; // 各省放假不同（D-0042 L06-9）
  if (tz === 'America/Vancouver') return 'ca-bc';
  if (tz === 'Asia/Tokyo') return 'jp';
  if (tz === 'Europe/London') return 'uk';
  // 手机时区认得出、又不在上面几处的，不按语言猜：在巴黎用中文手机，不标大陆的调休（N36-1）
  if (/^(Europe|America|Africa|Australia|Pacific|Indian|Atlantic|Arctic|Antarctica)\/|^Asia\/(?!Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar|Hong_Kong|Macau|Macao|Taipei|Singapore|Kuala_Lumpur|Kuching)/.test(tz) && !/^America\/(Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal)$/.test(tz)) return '';
  const r = typeof navigator === 'undefined' ? null : fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language], tz);
  return r === 'CN' ? 'cn' : r === 'HK' ? 'hk' : r === 'MO' ? 'mo' : r === 'TW' ? 'tw' : r === 'SG' ? 'sg' : r === 'MY' ? 'my' : r === 'CA' ? 'ca' : r === 'US' ? 'us' : '';
}
