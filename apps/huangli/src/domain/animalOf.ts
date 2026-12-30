/** 生肖。年柱（「丁酉」）、单个地支（「酉」）都认，看最后一个字：选日子存的新人只有地支，按第二个字取会印出 undefined（盲审五 w44m-M0）。 */
export const animalOf = (gz: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gz.slice(-1) || '无')] ?? '';
