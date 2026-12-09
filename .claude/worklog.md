# worklog（新的在上面）

## 2026-12-09 全年節日外觀（跟 Threads 圖卡一起換）

起因：使用者要網站跟圖卡依節日換風格，一整年先排好、時間到自動換，不要到時候再問。跨年 v1 被否決「太幼稚」，全部改走成熟質感。

- 新增 `tools/seasons.mjs`：產生 10 個節日各一支 `src/seasons/<id>.css`（配色、背景粒子、右上角場景含 SVG 動畫、導覽列下飾條、頁尾場景）與日期表 `src/seasons/seasons.json`；改外觀就改這支再跑 `node tools/seasons.mjs src/seasons src/seasons/seasons.json`
- 日期（看的人的本地日期）：聖誕 12/09–12/26、元旦 12/27–1/3、春節 1/30–2/12、情人節 2/13–2/15、元宵 2/18–2/21、兒童節 3/31–4/4、母親節 5/6–5/9、端午 6/5–6/10、七夕 8/5–8/9、中秋 9/10–9/16、萬聖節 10/27–11/1，排到 2028-01-02。228、清明不套。七夕 8/8 未查證
- `build.mjs` head 小程式改成查日期表（取代原本寫死的 12/9～12/26），非聖誕的節日再補載 `seasons/<id>.css`，所以平常日子不多載任何東西；聖誕 CSS 仍在 style.css
- `?season=<id>` 可強制預覽某個節日，`?season=off` 關掉
- 驗證：假日期開 dist 首頁、內頁、Skill 頁 11 組（聖誕兩端、元旦、元旦隔天、春節、元宵前空檔、中秋、萬聖節、2027 跨年、off、強制端午）全部套對、CSS 有載到、無錯誤、無橫向捲軸；10 個節日亮色、暗色、手機都截圖看過
- 日期表到 2028-01-02 為止，之後要補下一年的日期（農曆節日每年不同）

## 2026-12-09 Skill 頁星數、安裝次數每天自動更新

起因：Skill 頁寫「星數與更新日抓取於 2026-11-02」，使用者要每天更新、設排程；同意用本機 gh 已登入帳號的通行碼。

- 新增 `tools/daily-refresh.mjs`：跑 fetch-packs（帶 gh auth token 當 GITHUB_TOKEN，只放子程式環境變數）與 fetch-installs；任何專案抓失敗、筆數變少、結束代碼非 0 就把原檔換回去（原本的抓取程式抓失敗會直接少一筆）
- 只改本機 data/packs.json、data/installs.json，不 commit 不推送；18:30 tips 發文前 site-publish.mjs 會 build 並 git add -A 推上去，所以不新增對外動作
- 紀錄寫 %LOCALAPPDATA%yrrah-ccefresh.log，不放專案裡（site-publish 的 git add -A 會把它推上公開站的 repo）
- Windows 排程 YrrahSkillRefresh：每天 17:30，conhost --headless 跑 node（不跳視窗），錯過時間開機後補跑，上限 45 分鐘。S4U（不登入也跑）註冊被拒（要系統管理員），改用 Interactive：要使用者登入中（鎖定畫面也可以）才會跑
- 沒有發文的日子（排程略過）資料只更新在本機，等下一次發文才上線

## 2026-12-09 聖誕季外觀（跟 Threads 圖卡同款）

起因：使用者要網站跟 xmas-night 圖卡同一個聖誕氛圍，12-09 說「趕快處理上線了」。

- 只改外觀：`build.mjs` 的 head 加一段小程式，照看的人的本機日期在 12/9～12/25 幫 <html> 加 `data-season="xmas"`；12/26 起自動回原樣，不用重新部署。網址加 `?season=xmas` 可強制開、`?season=off` 可強制關，給預覽用
- 2026-12-09 同日追加：結束日改成 12/26（跟卡片聖誕版面同一天收，使用者回「照建議」），12/27 起回原樣
- `src/style.css` 尾端一段 `html[data-season=xmas]` 樣式：點綴色換聖誕紅（亮 #b3261e、暗 #ff8a7a），暗色底換夜空藍；導覽列下掛彩色燈串（會微閃）、背景飄雪（固定種子產的雪花圖塊，放在內容後面不擋字）、頁尾雪中小鎮
- 裝飾全部 pointer-events:none；prefers-reduced-motion 時雪不動、燈不閃
- 對比度（node 算）：亮色 accent/底 5.80、accent/卡 6.16、白字/紅鈕 6.54；暗色 字/卡 13.18、淡字/卡 7.70、accent/卡 6.66、深字/accent 鈕 7.65，全部 ≥ 4.5
- 驗證：本機建置到暫存資料夾，Playwright 截圖首頁（亮/暗、桌機/手機）、貼文頁、Skill 頁，五種畫面都沒有橫向捲軸；`?season=off` 時跟原本一樣。手機版搜尋框左邊縮排是原本就有的，不是這次造成
- 無測試（專案沒有自動測試）

## 2026-11-03 設計整理一整輪：字體、精簡、加寬、打磨、critique 修正

起因：用 impeccable 把站上的視覺與互動整理一遍。每一步都先在預覽分支（`<分支>.yrrah-5i5.pages.dev`）給使用者看，說「上」才合併到 `main` 並推到 `archive`。

### 已上線
- **typeset**：字級改成固定九階 token（`--fs-xs` 12 到 `--fs-4xl` 32），字重只留 400 與 700（微軟正黑只有這兩個）；代碼不連字、標題 `text-wrap: balance`、深色底長文加 `.012em` 字距。
- **distill（砍多餘）**：同一個說法全站只講一次（免責聲明、標籤、連結入口）；詳細頁 `go` 區塊在沒有 `s.url` 時整段不產生；「所屬包星數」改名「專案星數」並保留，「最近更新」改「專案更新」（使用者裁決，詞義較清楚）。
- **加寬**：內容寬改用 `--wrap: 1320px`，所有頁面左右留白縮小。
- **polish**：淺色版灰字與橘紅字加深（`--mute #6b6558`、`--accent #b04a28`，對比度 5.1 與 4.8）；深色版表單配色、焦點環、文字選取色；導覽與頁尾連結的可點範圍放大；貼文頁電腦版右欄空隙；減少動態偏好。
- **critique 修正**（打分前 22/40，P0 無、P1 三項）：
  - Skill 目錄：可見標題、欄頭「安裝次數」、單位統一「萬」、篩選狀態列與可個別取消的標籤、「全部」、空結果的「清除篩選」、手機版功能分類改下拉選單（≤760px 隱藏側欄「功能」區）、翻頁鈕手機 44px、免責聲明移到列表尾端、刪過時句子「功能分類目前只有部分 skill 有」、側欄 sticky 位置避開導覽列（`top:72px`）、補 `<main>` 與搜尋框 `aria-label`。
  - 詳細頁：安裝指令下加警語；「複製」文字改墨色（橘紅在程式碼紙底只有 4.33:1）。
  - 貼文頁：CTA 以「安裝方法」開頭時，指令放進可複製的框（`ctaHtml()`）；「相關 Skill／套件」放在安裝指令正下方（`relByDay`）。
  - 相關判斷改嚴格：貼文提到的專案（GitHub 連結、`marketplace add`、`skills add` 後面的 owner/repo）要等於 skill 所屬專案，同名 skill 才算相關。原本只比名稱，Day 109 的 `/hud` 連到 oh-my-claudecode（錯的）。
  - 其他：長英文標題 `overflow-wrap:anywhere`、搜尋框外框對比 ≥3:1（`color-mix(mute 75%)`）、排名數字改灰墨（前三名橘紅）。
- **文件與設定**：新增 `DESIGN.md` 與 `.impeccable/design.json`（設計規範，改版型前先讀）；淺色版 logo 的橘色換成 `#b04a28`（深色版不動）；Cloudflare Web Analytics 量測碼只在正式站網址載入（預覽與本機不計數）；鐵律 6 改寫（原條文只寫 tips 資料夾，與 Skill 頁矛盾，2026-11-03 使用者裁決）。

- **critique 第二輪**（重跑 27/40，評審是新的一組，與第一次不是嚴格比較）：詳細頁沒有 skill 自己的網址時，「到 GitHub 看專案」連到所屬專案（資料裡 252 筆只有 43 筆有 skill 網址）；手機版列表的安裝次數數字後加「安裝」（桌機有欄頭）；側欄「功能」選中改淺底加粗體，只留「類別」一塊橘底；類別計數不再受功能篩選影響；Plugin 模式標題換成「Plugin 目錄」；所有頁面補 `<main id="main">` 與「跳到內容」連結；貼文頁加 og:title／description／image（image＝第一張圖卡的公開網址）。

### 決策與原因
- 沒做深淺色切換鈕：站上跟系統設定走（`prefers-color-scheme`），多一個鈕要多一段腳本與存檔邏輯，使用者決定先不加。
- 淺色版 `--accent` 全站加深而不是只改文字：一次解掉所有橘紅字的對比，代價是淺色版橘紅比深色版更沉。
- 手機的功能分類用原生 `<select>`：無障礙與操作成本最低，不另寫彈窗。
- `--skill 名稱` 的寫法也算提到該 skill（Day 96 的 `/prototype` 靠它對上）；名稱用原名，`mattpocock-retro`、`emil-prototype` 這類為避免撞名改過的名稱經 `ALIAS` 對回。

### 已知、刻意不處理
- 5 個 skill 不在來源包內被略過（`vercel/ai-elements`、`skills.sh/jackyshen-gen-short-video-script`、`claude-video-vision/video-perception`、`claude-video/watch`、`fabriqaai/ffmpeg-analyse-video`）：來源專案不到 1 萬星，符合「只收熱門專案」的規則，不是漏掉。
- 瀏覽器視窗縮不到手機寬度，手機版靠 390px iframe 量測與截圖驗證，沒有實機測。
- `DESIGN.md` 中標「待你確認」的條目（North Star 名稱、顏色名稱、部分 Do/Don't）是從樣式檔反推的，尚未經使用者逐條確認。

- **解釋卡與 CTA 安裝指令重複**：Day 81、82、86、87、88、89、92、95、96、102、104、109 共 12 頁，上方「安裝方法」框與下方解釋卡都列了同樣的指令。修改 `explain/D<N>.md` 屬改文案，草稿等使用者過目，尚未改。
- 舊貼文（Day 7 等）沒有 CTA 框，安裝只出現在解釋卡，寫法（`npx -y skills add ... --agent claude-code`）跟 Skill 詳細頁不同，兩種都能用，沒動。

### 驗證方式
- 預覽用 iframe 在 1280 與 390 寬量測：橫向溢出、點擊高度、`lang`／`h1`／標題層級／`alt`／控制項名稱／重複 id、全頁文字對比度（含空狀態與篩選的實際操作）。
- 上線後用 `style.css` 內的標記字串輪詢確認部署完成；量測碼在正式站實測有載入並回傳。
