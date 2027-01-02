// 每日推薦 skill：從候選清單依日期挑一個（2027-01-01 使用者要求 Skill 頁多一個「每日推薦」區塊）
// 純函式，不連網、不寫檔；build.mjs 每次建置呼叫，網站每天 18:30 重建，所以一天換一個
// 挑法：候選先依「來源/名稱」的雜湊排序（避免同一作者連著出現），再用「日期的天數」取餘數；同一天重建結果一樣
import crypto from 'node:crypto';

// 台北時間的日期字串（YYYY-MM-DD）
export const taipeiDate = (now = Date.now()) => new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);

// list：每筆至少有 src、name；dateStr：YYYY-MM-DD。候選為空回傳 null
export function pickDaily(list, dateStr) {
  if (!Array.isArray(list) || !list.length) return null;
  const day = Math.floor(Date.parse(dateStr + 'T00:00:00Z') / 86400000);
  if (!Number.isFinite(day)) return null;
  const h = (s) => crypto.createHash('md5').update(s.src + '/' + s.name).digest('hex');
  const sorted = list.slice().sort((a, b) => (h(a) < h(b) ? -1 : h(a) > h(b) ? 1 : 0));
  return sorted[day % sorted.length];
}
