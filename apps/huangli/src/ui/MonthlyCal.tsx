/** 「每月一条」那颗钮（services/yue.ts）：本命页、提醒页、那个月的页共用。 */
import { CalendarButton } from './AddToCalendar';

export const MonthlyCal = ({ z, who = '你', label = '每月一条，放 12 个月', says }: { z: string; who?: string; label?: string; says?: string }) =>
  <CalendarButton says={says} label={label} wait="正在排 12 个月…" name={`${who === '你' ? '' : who}每月一条`} days={() => import('../services/yue').then((m) => m.yueIcs(z, who))} />;
