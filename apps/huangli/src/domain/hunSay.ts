/** 婚凶年只这么说，各页同一句（D-0039）；calendarShare 转出给分享、合婚、日课用。 */
export const yearSlow = (y: number | string) => `${y}年有老讲究说新人别急着结婚，在意的先问问长辈`;
/** 合婚、日课单：挑到的日子落在合婚书说不宜的年份（第十一轮 r15-3、r11-7）；书上原话只在展开里。 */
export const hunDownSay = (hit: { y: number }[]) => (hit.length ? `${yearSlow(hit.map((x) => x.y).join('、'))}；日子本身的好坏不受影响，想结婚照常办` : '');
