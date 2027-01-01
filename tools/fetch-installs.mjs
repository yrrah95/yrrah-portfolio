// 抓 skills.sh 每個來源包頁面上「每個 skill 的安裝次數」，輸出 data/installs.json（只讀公開頁面，robots.txt 允許）
// 安裝次數來自 `npx skills add` 的匿名統計，只代表被安裝過，不代表有人在用，也可能被灌高；網站只拿來排序參考。
// 2027-01-01：每個請求 30 秒逾時、失敗重試一次；某個來源抓失敗只保留那個來源的舊數字，其他來源照用新的；
//            每頁耗時與失敗頁都印出來（daily-refresh 會把輸出寫進紀錄）；整體時間預算用完，剩下的來源保留舊數字。
// 用法：node tools/fetch-installs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packs = JSON.parse(fs.readFileSync(path.join(here, 'data', 'packs.json'), 'utf8')).packs;
const num = (s) => { const m = String(s).match(/^([\d.]+)\s*([KMB]?)$/i); if (!m) return 0; return Math.round(parseFloat(m[1]) * ({ '': 1, K: 1e3, M: 1e6, B: 1e9 }[m[2].toUpperCase()])); };

const REQUEST_TIMEOUT_MS = 30 * 1000; // 單一請求上限
const RETRIES = 1; // 失敗後再試一次
const BUDGET_MS = Number(process.env.INSTALLS_BUDGET_MS) || 12 * 60 * 1000; // 整體時間預算，用完後剩下的來源直接沿用舊數字
const started = Date.now();
const sec = (ms) => (ms / 1000).toFixed(1) + 's';

// 舊資料：抓失敗的來源沿用這裡的數字
let oldInstalls = {};
try { oldInstalls = JSON.parse(fs.readFileSync(path.join(here, 'data', 'installs.json'), 'utf8')).installs || {}; } catch { /* 第一次跑沒有舊檔 */ }

// 抓一個來源頁；逾時或錯誤會重試，最後仍失敗就丟出錯誤。頁面不存在（404）不重試
async function getPage(repo) {
  let lastErr;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const r = await fetch('https://www.skills.sh/' + repo, { headers: { 'user-agent': 'Mozilla/5.0 yrrah-cc-installs' }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (r.status === 404) { const e = new Error('404 沒有頁面'); e.noRetry = true; throw e; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text(); // 讀內文也受同一個逾時限制
    } catch (e) {
      lastErr = e.name === 'TimeoutError' ? new Error('逾時 ' + REQUEST_TIMEOUT_MS / 1000 + ' 秒') : e;
      if (e.noRetry) break;
    }
  }
  throw lastErr;
}

const out = {};
const failed = []; // { repo, why, kept }
let next = 0;
const worker = async () => {
  while (next < packs.length) {
    const p = packs[next++];
    const t0 = Date.now();
    // 失敗時沿用舊數字（有就留，沒有就這個來源先空著）
    const keepOld = (why) => {
      const kept = Object.prototype.hasOwnProperty.call(oldInstalls, p.repo);
      if (kept) out[p.repo] = oldInstalls[p.repo];
      failed.push({ repo: p.repo, why, kept });
      console.log('失敗', p.repo, why, kept ? '（保留舊數字）' : '（沒有舊數字）', '耗時 ' + sec(Date.now() - t0));
    };
    if (Date.now() - started > BUDGET_MS) { keepOld('超過整體時間預算，沒抓'); continue; }
    try {
      const html = await getPage(p.repo);
      const map = {};
      const re = new RegExp('href="/' + p.repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/([^"/]+)"[^>]*>([\\s\\S]*?)</a>', 'gi');
      let m;
      while ((m = re.exec(html))) {
        const v = m[2].match(/text-foreground">([\d.]+[KMB]?)<\/span>/);
        if (v) map[decodeURIComponent(m[1]).toLowerCase()] = num(v[1]);
      }
      out[p.repo] = map;
      console.log(p.repo, Object.keys(map).length + ' 個有數字', '耗時 ' + sec(Date.now() - t0));
    } catch (e) { keepOld(e.message); }
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
fs.writeFileSync(path.join(here, 'data', 'installs.json'), JSON.stringify({ fetched: new Date().toISOString().slice(0, 10), source: 'skills.sh', installs: out }, null, 1) + '\n');
console.log('寫入 data/installs.json：' + Object.keys(out).length + ' 個專案有資料，總耗時 ' + sec(Date.now() - started));
// 摘要給 daily-refresh 寫進紀錄：失敗頁與有沒有舊數字可以留
console.log('摘要 失敗 ' + failed.length + ' 頁' + (failed.length ? '：' + failed.map((f) => f.repo + (f.kept ? '(留舊)' : '(無舊)')).join('、') : ''));
