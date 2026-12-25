/** 立春换年，和太岁怎样，一处说：本命页「这几天放进日历」、每月一条、那个月的页都从这里取。只要属相，不要生日。 */
import { ZODIAC } from '../domain/almanacShared';
import { mdOf } from '../domain/familyDays';
import { lichunDay, lichunTime } from '../domain/lichun';
import { fanTaisui, taisuiLight, yearGz } from './jia';

/** 今天起头一个立春在哪一年。 */
export const springYear = (today: string) => { const y = Number(today.slice(0, 4)); return today <= lichunDay(y) ? y : y + 1; };
/** say 接在「立春，从今天起」「从这天起」后面，不犯的给空；title、note 是日历那条。 */
export function springOf(z: string, y: number, who = '你'): { date: string; say: string; title: string; note: string } {
  const date = lichunDay(y), year = yearGz(`${y}-06-01`)![1], j = { sx: { z, who } };
  const kind = fanTaisui(j, year, date)[0]?.kind, light = taisuiLight(j, year, date)[0]?.kind, an = (v: string) => ZODIAC.find((x) => x.zhi === v)!.animal;
  const say = kind === '冲' ? `${who}冲太岁，做事稳当些` : kind === '值' ? `是${who}的本命年，做事稳当些` : light ? `${who}和太岁轻微不合，不用怕` : '';
  const why = kind === '值' ? `属${an(z)}逢${an(year)}年，也叫值太岁` : kind ? `属${an(z)}和${an(year)}年相冲，也叫冲太岁` : light ? `属${an(z)}和${an(year)}年，民间算「相${light}」，比冲太岁轻` : '';
  return { date, say, title: say ? `今天立春，从今天起${say}` : `今天立春，按老黄历从今天起算新的一年，${who}今年不犯太岁`,
    note: `立春在北京时间 ${lichunTime(y)}。${why ? `${why}，到${y + 1}年${mdOf(lichunDay(y + 1))}立春为止。` : ''}` };
}
