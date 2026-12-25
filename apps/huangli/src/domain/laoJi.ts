/** 宜忌里的月忌、杨公忌（老说法里诸事不宜的日子）。 */
export const laoJi = (ji: string[]) => (ji.includes('月忌日') ? '月忌' : ji.includes('杨公忌日') ? '杨公忌' : '');
/** 大事都不宜的日子：诸事不宜、月忌、杨公忌、破日。忌栏、好时辰同一种写法（第十轮复测 p27-3：同是破日，1/3 摊开「展开全部 116 项」）。 */
export const bigBad = (ji: string[]) => ji.includes('诸事不宜') || !!laoJi(ji) || ji.some((x) => x.startsWith('月破'));
