/** 婚凶年只这么说，各页同一句（D-0039）；calendarShare 转出给分享、合婚、日课用。 */
export const yearSlow = (y: number | string) => `${y}年有老讲究说新人宜缓，讲究的先问长辈`;
/** 合婚、日课单：挑到的日子落在合婚书说不宜的年份（第十一轮 r15-3、r11-7）；书上原话只在展开里。 */
export const hunDownSay = (hit: { y: number }[]) => (hit.length ? `${yearSlow(hit.map((x) => x.y).join('、'))}；日子本身的好坏不受影响，想结婚照常办` : '');
/** 婚嫁、订婚那天的干支和新人哪一位的出生年一样（本命日）：挑日子时就说一句，不等婚礼当天才在今日页看到（盲审三 t03m-1）。只提醒，不改等级先后；只选了生肖的认不出，给空。 */
export const ownDaySay = (gz: string, c: { brideGz?: string; groomGz?: string } | null | undefined, names: Record<string, string>, songli = false): string => {
  const who = [c?.brideGz === gz && (names[gz[1]] || (songli ? '女方' : '新娘')), c?.groomGz === gz && c?.groomGz !== c?.brideGz && (names[gz[1]] || (songli ? '男方' : '新郎'))].filter(Boolean)[0];
  return who ? `是${who}的本命日，有的通书说大事避开，不讲究的照用` : '';
};
