// 每天更新 Skill 頁的星數、最近更新、安裝次數、Skill 清單（2026-12-09 使用者裁決，排程 YrrahSkillRefresh 每天 17:30 跑）
// 2027-01-01 使用者裁決：整體上限 30 分鐘；安裝數逐來源保留舊資料；加入「掃描工作站 skill → 抓目錄 → 產生公開版」三步
// 只改本機 data/ 底下的資料檔（packs、installs、catalog、skills）與工作站專案 yrrah95/data/skills.json，不 commit、不推送；
// 18:30 發文前 site-publish.mjs 會重建網站並一起推上去
// GitHub 通行碼每次執行時向 gh CLI 拿（用這台電腦已登入的帳號），只放在子程式的環境變數，不寫進任何檔案
// 任何一步失敗（結束代碼不是 0、逾時、筆數明顯變少），就把那一步動過的檔案換回原本的（抓取程式抓失敗原本會直接少一筆）
// 例外：安裝數是逐來源處理，某個來源抓失敗只留那個來源的舊數字，其他來源照用新的（fetch-installs.mjs 自己處理）
// 紀錄寫在 %LOCALAPPDATA%\yrrah-cc\refresh.log（不能放在專案裡：site-publish 會 git add -A）
// 用法：node tools/daily-refresh.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const station = path.resolve(here, '..', 'yrrah95'); // 工作站 skill 清單所在的專案（scan-skills.mjs 寫進它的 data/skills.json）
const logDir = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'yrrah-cc');
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, 'refresh.log');
const log = (s) => fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${s}\n`, 'utf8');

const TOTAL_LIMIT_MS = 30 * 60 * 1000; // 整個每日流程上限（排程本身上限 45 分鐘）
const startedAt = Date.now();
const sec = (ms) => (ms / 1000).toFixed(1) + ' 秒';

// 數一個資料檔裡有幾筆（packs.json 的 packs、installs.json 的 installs、skills.json 的 skills…）
const countOf = (file, key) => {
  try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); const v = d[key]; return Array.isArray(v) ? v.length : Object.keys(v || {}).length; }
  catch { return -1; }
};

// 取輸出最後幾行，給失敗與逾時時寫進紀錄（已有的輸出就是卡在哪的線索）
const tail = (out, n = 15) => out.split('\n').map((l) => l.trimEnd()).filter(Boolean).slice(-n).join(' ｜ ').slice(0, 1500);

// 跑一支程式；失敗就把它會動到的檔案換回原本的。回傳 true＝採用新資料
// opt: { label, script, cwd, env, file, key, minRatio（新筆數不得低於舊筆數的幾成）, capMs（這一步自己的上限）, partialOk（輸出裡有「失敗」行也採用） }
function step(opt) {
  const { label, script, cwd, env, file, key, minRatio = 1, capMs = 10 * 60 * 1000, partialOk = false } = opt;
  const remaining = TOTAL_LIMIT_MS - (Date.now() - startedAt);
  if (remaining <= 0) { log(`${label} 略過：整體 30 分鐘上限已用完`); return false; }
  const old = fs.existsSync(file) ? fs.readFileSync(file) : null;
  const oldN = countOf(file, key);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [script], { cwd, env, encoding: 'utf8', timeout: Math.min(capMs, remaining), maxBuffer: 32 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  const failed = out.split('\n').filter((l) => l.startsWith('失敗'));
  const newN = countOf(file, key);
  const took = sec(Date.now() - t0);
  let why = '';
  if (r.error) why = `${r.error.code === 'ETIMEDOUT' ? '逾時' : '執行錯誤'} ${r.error.message}，已有的輸出：${tail(out)}`;
  else if (r.status !== 0) why = `結束代碼 ${r.status}，輸出：${tail(out)}`;
  else if (failed.length && !partialOk) why = `${failed.length} 個專案抓失敗：${failed.slice(0, 3).join('；')}`;
  else if (newN < 0) why = '輸出檔讀不回來';
  else if (oldN >= 0 && newN < oldN * minRatio) why = `筆數變少 ${oldN} → ${newN}`;
  if (why) {
    if (old) fs.writeFileSync(file, old);
    log(`${label} 放棄，保留原本資料（${why}；耗時 ${took}）`);
    return false;
  }
  // 部分失敗但採用的（安裝數）：把失敗頁與摘要寫進紀錄，之後看得出卡在哪一頁
  const note = failed.length ? `；部分來源沿用舊數字：${failed.slice(0, 8).map((l) => l.slice(0, 120)).join('；')}` : '';
  log(`${label} 完成：${oldN} → ${newN} 筆，耗時 ${took}${note}`);
  const summary = out.split('\n').find((l) => l.startsWith('摘要'));
  if (summary) log(`${label} ${summary}`);
  return true;
}

let token = '';
try { token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
catch (e) { log(`拿不到 gh 通行碼：${String(e.stderr || e.message).slice(0, 200)}`); }
if (!token) { log('沒有通行碼，不抓（沒登入的上限每小時 60 次，不夠 63 個專案）'); process.exit(3); }

const envTok = { ...process.env, GITHUB_TOKEN: token };
const envPlain = { ...process.env };
const data = (f) => path.join(here, 'data', f);
const tools = (s) => path.join(here, 'tools', s);

const results = [
  step({ label: 'fetch-packs.mjs', script: tools('fetch-packs.mjs'), cwd: here, env: envTok, file: data('packs.json'), key: 'packs', capMs: 8 * 60 * 1000 }),
  // 安裝數：子程式自己逐來源保留舊數字（單請求 30 秒逾時、重試一次、12 分鐘預算），所以有「失敗」行也採用
  step({ label: 'fetch-installs.mjs', script: tools('fetch-installs.mjs'), cwd: here, env: envPlain, file: data('installs.json'), key: 'installs', capMs: 18 * 60 * 1000, partialOk: true }),
  // 掃描工作站 skill：寫進 yrrah95/data/skills.json；已有的中文保留，新裝的沒有中文說明，不會上網站
  step({ label: 'scan-skills.mjs', script: path.join(station, 'tools', 'scan-skills.mjs'), cwd: station, env: envPlain, file: path.join(station, 'data', 'skills.json'), key: 'skills', minRatio: 0.5, capMs: 3 * 60 * 1000 }),
  // 抓目錄（帶 gh 通行碼，避免 GitHub API 限流）
  step({ label: 'fetch-catalog.mjs', script: tools('fetch-catalog.mjs'), cwd: here, env: envTok, file: data('catalog.json'), key: 'skills', minRatio: 0.8, capMs: 6 * 60 * 1000 }),
  // 產生公開版：不放自製與沒有中文說明的；上一兩步失敗時用原本的檔案重產，結果與原本一致
  step({ label: 'sync-skills.mjs', script: tools('sync-skills.mjs'), cwd: here, env: envPlain, file: data('skills.json'), key: 'skills', minRatio: 0.8, capMs: 2 * 60 * 1000 }),
];
const okCount = results.filter(Boolean).length;
log(`每日更新結束：${okCount}/${results.length} 步完成，總耗時 ${sec(Date.now() - startedAt)}`);
process.exit(results.every(Boolean) ? 0 : 2);
