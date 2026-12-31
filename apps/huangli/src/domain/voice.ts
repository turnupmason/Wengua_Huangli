/** 几句到处要用的说法。放在这里，不用为一句话带上整份 plain.ts（每一页头一回打开都要下）。别处照旧从 ./plain 取。 */
/** 现代家里多半没有的几样（胎神歌诀里的旧物）。 */
const OLD_HOME = /石碓|石磨|鸡窝|仓库|仓房/;
/**
 * 胎神说成「今天家里能不能动」（第十轮 p14-5）：原来写「在石碓石磨一带、屋外正南方」，不知道到底能不能打孔。
 * now 是今日资料那一句「这天在A、B一带、屋外正南方；农历这个月在C。……」。day：这天；month：这个月；old：提到旧物时补一句。
 */
/** top：今日页首屏一行放得下的短句（第十一轮）。 */
export function taishenSay(now: string, day: string): { day: string; month: string; old: string; top: string } | null {
  const m = /^这天在(.+?)一带、(.+?)；农历这个月在(.+?)。/.exec(now.replace(/（舂米的石臼）/g, ''));
  if (!m) return null;
  const at = m[1].split('、');
  const olds = at.filter((x) => OLD_HOME.test(x));
  const home = at.filter((x) => !OLD_HOME.test(x));
  const out = m[2].startsWith('屋外');
  const spot = [...home, ...(out ? [] : [m[2]])].join('、');
  return {
    day: spot ? `${day}胎神在${spot}：这里先别打孔、钉钉子、搬重物，别处照常` : `${day}胎神在屋外，家里照常收拾、打扫`,
    top: spot ? `胎神在${spot}：那儿别打孔、搬重物，别处照常` : '胎神在屋外，家里照常收拾',
    month: `这个月${m[3]}也别拆改、挪动`,
    old: olds.length ? `书上还写了${olds.join('、')}，现代家里没有就不用管。` : '',
  };
}
/**
 * 一段话里同一个开头只说一次（2026-12-17 创始人：「怎么一直重复老通书说，这太脚本机械化」）：
 * 第二次起「老通书说这天逢」「这天逢」改成「又逢」。
 */
export const oneVoice = (s: string) => {
  let seen = false;
  return s.replace(/(^|[；，。])(?:老通书说)?这天逢/g, (all, sep: string) => (seen ? `${sep}又逢` : ((seen = true), all)));
};
/** 河上翁杀两部书说法不同，各处都用这一句，放不下的只用前半句：《剋择讲义》即「回头贡杀」，杀的是本命；《造命宗镜集》卷十一「犯者男家退财、女家穷」。 */
export const HE_SHANG = '老书说对本人不利，也有说两家破财';
