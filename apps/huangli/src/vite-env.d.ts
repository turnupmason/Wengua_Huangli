/// <reference types="vite/client" />
declare module 'lunar-javascript';
/** 逐行 JSON 资料（server/data/*.jsonl）按文本导入：vite.config.ts 的 jsonlText，Worker 由 wrangler.jsonc 的 Text 规则。 */
declare module '*.jsonl' {
  const text: string;
  export default text;
}
