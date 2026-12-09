// 每天更新 Skill 頁的星數、最近更新、安裝次數（2026-12-09 使用者裁決，排程 YrrahSkillRefresh 每天 17:30 跑）
// 只改本機 data/packs.json、data/installs.json，不 commit、不推送；18:30 發文前 site-publish.mjs 會重建網站並一起推上去
// GitHub 通行碼每次執行時向 gh CLI 拿（用這台電腦已登入的帳號），只放在子程式的環境變數，不寫進任何檔案
// 任何一個專案抓失敗、或專案數比原本少，就整批放棄，換回原本的檔案（原本的抓取程式抓失敗會直接少一筆）
// 紀錄寫在 %LOCALAPPDATA%\yrrah-cc\refresh.log（不能放在專案裡：site-publish 會 git add -A）
// 用法：node tools/daily-refresh.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logDir = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'yrrah-cc');
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, 'refresh.log');
const log = (s) => fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${s}\n`, 'utf8');

// 數一個資料檔裡有幾筆（packs.json 的 packs、installs.json 的 installs）
const countOf = (file, key) => {
  try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); const v = d[key]; return Array.isArray(v) ? v.length : Object.keys(v || {}).length; }
  catch { return -1; }
};

// 跑一支抓取程式；失敗就把原本的檔案換回去。回傳 true＝採用新資料
function step(script, file, key, env) {
  const target = path.join(here, 'data', file);
  const old = fs.readFileSync(target);
  const oldN = countOf(target, key);
  const r = spawnSync(process.execPath, [path.join(here, 'tools', script)], { cwd: here, env, encoding: 'utf8', timeout: 20 * 60 * 1000 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  const failed = out.split('\n').filter((l) => l.startsWith('失敗'));
  const newN = countOf(target, key);
  let why = '';
  if (r.error) why = `執行錯誤 ${r.error.message}`;
  else if (r.status !== 0) why = `結束代碼 ${r.status}`;
  else if (failed.length) why = `${failed.length} 個專案抓失敗：${failed.slice(0, 3).join('；')}`;
  else if (newN < oldN) why = `筆數變少 ${oldN} → ${newN}`;
  if (why) {
    fs.writeFileSync(target, old);
    log(`${script} 放棄，保留原本資料（${why}）`);
    return false;
  }
  log(`${script} 完成：${oldN} → ${newN} 筆`);
  return true;
}

let token = '';
try { token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
catch (e) { log(`拿不到 gh 通行碼：${String(e.stderr || e.message).slice(0, 200)}`); }
if (!token) { log('沒有通行碼，不抓（沒登入的上限每小時 60 次，不夠 63 個專案）'); process.exit(3); }

const env = { ...process.env, GITHUB_TOKEN: token };
const a = step('fetch-packs.mjs', 'packs.json', 'packs', env);
const b = step('fetch-installs.mjs', 'installs.json', 'installs', { ...process.env });
process.exit(a && b ? 0 : 2);
