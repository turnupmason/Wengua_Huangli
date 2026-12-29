import type { Commission } from '../domain/pro';
/** 付费卡上那张小样：每种日课单配自己的（e2e/make-samples.cjs 出图）；没有图的（旧的开业日课）不放。 */
export const samplePics: Record<string, string | undefined> = Object.fromEntries(Object.entries(import.meta.glob<string>('./samples/*.webp', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [k.slice('./samples/'.length, -'.webp'.length), v]));
/** 建房安葬：单子里有起房上梁的给起房那张，只办安葬的给安葬那张。 */
export const sampleKey = (c: Pick<Commission, 'type' | 'items'>): string => (c.type === 'zaozang' && !c.items.includes('shuzao') ? 'anzang' : c.type);
