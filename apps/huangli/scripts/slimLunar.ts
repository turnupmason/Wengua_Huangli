/**
 * 给浏览器用的 lunar-javascript 去掉用不到的大段资料（每日宜忌、神煞、宿歌、放假表、佛历道历节日、英文），压缩后少四十多 KB。
 * 只动打进页面的那一份；服务器和测试用原样的。页面要用到下面这几样（getDayYi、getDayJiShen、HolidayUtil、Foto、Tao……）时，先从这里拿掉那一条。
 * tests/round40-8-slim.test.ts 拿两份逐日对着算。升级 lunar-javascript 后哪一段找不到了，构建会停下来说。
 */
export function slimLunar(code: string): string {
  let s = code.replace(/\r\n/g, '\n');
  const cut = (what: string, re: RegExp, to: string) => { const n = s.replace(re, to); if (n === s) throw new Error(`slimLunar：lunar-javascript 里找不到「${what}」，对着新版改 scripts/slimLunar.ts`); s = n; };
  for (const k of ['DAY_YI_JI', 'TIME_YI_JI']) cut(k, new RegExp(`(\\n {6}${k}:)'[^'\\n]*'`), "$1''");
  cut('DAY_SHEN_SHA', /(\n {6}DAY_SHEN_SHA:) \[\n[\s\S]*?\n {6}\]/, '$1[]');
  cut('XIU_SONG', /(\n {6}XIU_SONG:)\{\n[\s\S]*?\n {6}\}/, '$1{}');
  cut('放假表', /(_NAMES_IN_USE=_NAMES,_DATA=)'[^'\n]*'/, "$1''");
  cut('英文', /(\n {6}'en':) \{\n[\s\S]*?\n {6}\}/, '$1{}');
  const at = s.indexOf('var FotoUtil'), head = s.slice(0, at);
  s = s.slice(at);
  for (const k of ['佛历节日', '道历节日']) cut(k, /(\n {6}FESTIVAL\s*:)\s*\{\n[\s\S]*?\n {6}\}/, '$1{}');
  return head + s;
}
