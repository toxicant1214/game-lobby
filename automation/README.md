# 遊戲書房：自動做遊戲流程

排程每小時跑一次，照這份文件做。人（pi）只需要：在試算表把 F 欄改成「前製素材整理完成」，以及最後測試、合併 PR。

## 資料來源

- 需求試算表：遊戲書房共備整理表
  https://docs.google.com/spreadsheets/d/14Vc3jgRtbq2FrfT4DUrMYkJEfTPvm3aaBxgQ-FlWTwE/edit （工作表1）
  欄位：A 年級 / B 科目 / C 提案人 / D 版本／單元 / E 遊戲構想 / F 開發進度
- 素材庫（Google Drive）：遊戲書房素材庫，id `1q8nr8arzc51lccc9ptcndQRqnQoowwIC`
  每個需求一個子資料夾，名稱接近 D 欄（例如「南一L7-L12成語」）。裡面有課文／詞語清單（pdf、docx）和〈關卡建議〉。
- 用 Google Drive 連接器讀（帳號 pi1050911@gmail.com）。

## 每次執行的步驟

1. 讀試算表。找出 F 欄 = 「前製素材整理完成」的列。
2. 跟 `automation/handled.json` 比對（key = `A欄年級|D欄文字`，例如 `三|南一L7-L12成語`；不同年級可能有同名單元，所以一定要帶年級）。已經處理過的跳過。沒有新的就直接結束，不要通知。
3. 對每個新的需求，這一次全部都做（有幾個就做幾個，不要留到下一小時；pi 2026-12-15 指定）。一個一個依序做完，每個遊戲各自一個分支、一個 PR、一個預覽網址：
   1. 先在 `handled.json` 加上這筆（`{"key": "年級|D欄", "row": 列號, "started": 日期, "branch": 分支名}`），commit 到 main 並 push，避免下一次重複做。
   2. 到素材庫找對應子資料夾，讀所有檔案。找不到素材或內容不夠做遊戲 → 不要硬做，改成通知 pi 缺什麼。
   3. 用 `course-game-maker` skill 做遊戲，關卡依 E 欄構想和〈關卡建議〉。
   4. 用 `add-to-game-lobby` skill 的規則做成網站版本（skill 裡叫 Netlify 版），放進 `遊戲/G<年級><學期><科目>:<名稱>小遊戲/index.html`，並在 `遊戲/index.html` 的遊戲清單加一筆、`遊戲/admin.html` 的 #which 選單加一個選項。另外在 `遊戲/bz-play.js` 的 KEYS 加一行（資料夾名 → [遊戲代號, 地圖短名, 有封面就寫 1]），有 ChatGPT 插圖的話挑一張裁成 480×320 存成 `遊戲/lobby-img/cover/<遊戲代號>.webp`。沒加這行的遊戲不會出現在首頁的封面裡。另外要在 Supabase 設定這個遊戲是幾年級：`update game_levels set grade = <年級> where game = '<遊戲代號>';`（首頁佔領戰只算孩子自己年級的遊戲，見 automation/sql/lobby_conquest.sql）。
   4b. **插圖（每個遊戲都要，見下方 pi 的固定規則）**：先用內建瀏覽器（Claude_Browser 工具）連 chatgpt.com；不行再檢查 pi 的 Chrome 有沒有連上（載入 claude-in-chrome 工具，呼叫 tabs_context_mcp）。
      - 連得上：照 `gpt-image-slides` skill 的做法，開新分頁到 chatgpt.com，請 ChatGPT 用同一個畫風畫每張圖（國小生友善、無文字），下載後放進遊戲資料夾的 `images/`，遊戲用相對路徑 `./images/xxx.png` 引用。不要動 pi 原本開著的分頁。
      - 連不上（pi 電腦沒開、Chrome 沒開）：先用內嵌 SVG 插圖做完，PR 說明和給 pi 的訊息寫「目前是 SVG 暫代圖，開著電腦和 Chrome 時在這個對話串回覆『補圖』，就會改用 ChatGPT 畫圖」。
   4c. **遊玩次數和全破（每個遊戲都要有）**：照「除法估商王」做——
      - bz-session 腳本後面加 `<script src="../bz-stats.js"></script><script src="../bz-rest.js"></script>`（bz-rest = 連續玩 20 分鐘就休息 1 小時，所有遊戲都要有；推之前跑 `python3 automation/bump-assets.py` 會幫它加版本號）。
      - 每玩完一關（在 `if(REMOTE)pushScore(i` 前面）呼叫 `bzLog('<遊戲代號>',WKEY[i],score,st>=1)`；遊戲代號 = admin.html #which 選單用的那個。
      - 錯題紀錄（老師查看的「錯題」）：在 `function sfx(ok){...}` 的下一行加 `if(window.bzWrapSfx)sfx=bzWrapSfx(sfx,'<遊戲代號>');`。之後每次 `sfx(true/false)` 都會記一題：題目抓畫面上最後一個看得到的 `class="q"`（或 `.sent`），沒有的話用這一關的 `.sub-h`／`.tag` 標題＋孩子按的按鈕。所以題目文字要放在 `class="q"` 裡；過關結算這種「不是答題」的音效寫成 `sfx(st>0,1)`（第二個參數 1 = 不記）。不用 sfx 的遊戲，答題時自己呼叫 `bzAnswer('<遊戲代號>',null,題目,是否答對,選的答案)`。
      - 排行榜：讀完排行榜後 `await bzStats('<遊戲代號>')`，表格加「次數」欄，名字後面加 `bzTag('<遊戲代號>',r.n)`（全破 🏆），說明文字加「🏆 = 每一關都過關；次數 = 總共玩了幾關。」
   5. 寫排行榜 SQL 到 `automation/sql/<table>.sql`（照 `automation/sql/` 裡最新那份的格式：新資料表 + submit_xxx 函式，並把新表加進 reset_leaderboards() 的清單、admin_reset_game() 的 case）。
   5b. 在 `automation/sql/play_log.sql` 的 `game_levels` 清單加一行（遊戲代號、大廳名稱、關卡數），和新遊戲的 SQL 一起執行；reset_leaderboards() 的表清單絕對不可以放 `'play_log'`（旗子、寵物糖果、老師查看都靠它；2027-01-01 定期歸零誤清過一次）。老師查看頁（teacher.html）會自動列出新遊戲。
   6. 用 Supabase Management API 執行 SQL：
      `POST https://api.supabase.com/v1/projects/wbxpqyrkgdaqvtsmijoe/database/query`，
      body `{"query": "<SQL>"}`。金鑰設在雲端環境的「網路密鑰」，由 proxy 自動加上 Authorization header，不用自己帶（看不到金鑰是正常的）。
      如果回 401，代表網路密鑰沒設好：不要猜金鑰，把 SQL 留在 PR 裡，請 pi 手動貼到 Supabase SQL Editor，並告訴 pi 網路密鑰要檢查。
      執行前先查現有的 reset_leaderboards() 內容（`select pg_get_functiondef('public.reset_leaderboards'::regproc)`），確定沒漏掉任何舊表。
   7. 開分支 `game/<英文短名>`，commit，開 PR 到 main。PR 說明寫：哪個需求、關卡內容、預覽網址、排行榜 SQL 是否已執行成功。
   8. 等 Cloudflare Pages 的預覽出現（PR 留言裡 cloudflare-workers-and-pages bot 的「Branch Preview URL」，格式 `https://<分支名把 / 換成 ->.gamebook-beast.pages.dev`，例如 `game/force-city` → `https://game-force-city.gamebook-beast.pages.dev`），把預覽網址寫進 PR 留言。
4. 結束時的摘要要寫清楚（做了幾個就列幾個）：做了哪些遊戲、PR 連結、預覽網址、需要 pi 做什麼（測試後按 Merge）。

## pi 的固定規則（每個遊戲都要遵守）

- **玩法要有趣、要動手，不要「制式」（pi 2026-12-16）**：pi 覺得選擇題、點一點、單純卡片分類「很制式」。每一關都要是一個**會跟著操作改變的場景**，學生用手做真的動作，做對了畫面會有動畫、會變化。參考 pi 認可的：
  - 臺灣經濟奇蹟大亨／民主法治守護者 v2（PR 52/53）：一張插圖地圖（村莊、小鎮），把米袋、地契、貨物等實物拖到地圖上的地點，放對了地圖會長出水庫、橋、工廠；有一個嚮導角色帶路講故事。
  - 溶解實驗室 v2（PR 35）：真的用手指畫圈攪拌、粉末慢慢溶掉；用湯匙舀、刮平；眼睛平視量筒刻度。
  - 做法：先想「這個知識在真實世界長什麼樣子、可以動手做什麼」（拉、轉、倒、搖、攪、蓋、沖、放到地圖上），再把老師要的題型包進去。卡片不要用會洩漏答案的圖示。
  - 共用工具在經濟大亨 index.html 最上面的「map kit」（mapEl、dropOn、mapSort、stampGame、withPic）和 60 秒倒數／萬分制計分框架，可以直接複製。
- **插圖一開始就用 ChatGPT 畫，不要用 SVG 暫代圖（pi 說 SVG 圖「好醜」）**：用 pi Mac 上 Claude 桌面版的內建瀏覽器（`mcp__remote-devices__Claude_Browser__*`）開 chatgpt.com（已登入 Plus）。每個遊戲開一個對話保持同一畫風，一次要 3×2 六格拼圖（白底、粗白色間隔、完全不要文字、溫暖可愛的台灣兒童繪本風 Q 版），裁切後去白底存成 webp 放在遊戲的 `img/`。場景大圖（地圖、背景）單獨畫一張橫式。
  - 內建瀏覽器連不上時（電腦沒開）：先做完玩法，PR 和訊息寫清楚「插圖還沒畫，要在 Mac 前面開著 Claude 桌面版，第一次連線必須在 Mac 上按核准（手機按不了）」，請 pi 回覆「補圖」。
- 成績卡不要有「驗證碼」，也不要有「把這張卡截圖傳給老師」那行。卡片在總分／星星那行就結束（跟除法估商王一樣）。
- 要標學期：大廳寫「115上 南一第 7～12 課」，遊戲首頁寫「115 學年上學期 … 」。學年從日期推：8 月～1 月是上學期，2～7 月是下學期；民國年 = 西元年 − 1911（上學期用當年的學年）。
- **玩法要多樣**：每一關（世界）用不同的互動方式，不要整個遊戲都是選擇題。可用的例如：配對連線、拖曳分類、拼字／填空、找錯改錯、看圖選答、限時搶答、連續對話情境等。老師在 E 欄和〈關卡建議〉指定的玩法一定要做到，其餘關卡再補上不同玩法。
- pi 喜歡「連續對話」的情境關卡：多輪 LINE 式對話，自動往下播，讓學生選出對的回覆，不要只是單題。
- 網站版（舊稱 Netlify 版）：`<body>` 後面要有 bz-back 連結、bz-guard、bz-session 腳本，`REMOTE=true`，home() 要有 bz_name 自動帶入（照「除法估商王」複製）。
- 學年換了要做新資料夾，不要覆蓋舊遊戲。

## 不要做的事

- 不要直接 push 遊戲到 main（main 一推就上線）。一律走 PR，讓 pi 測試後自己合併。
- 不要刪除或清空任何現有的 Supabase 資料表。
- 不要改試算表內容（F 欄由 pi 自己改）。

## 網站主機（2026-12-16 起）

- 正式網站：https://gamebook-beast.com （pi 2026-12-17 在 Cloudflare 買的網域，接到 Cloudflare Pages 專案 gamebook-beast；備用網址 gamebook-beast.pages.dev）。main 的 `遊戲` 資料夾，push 到 main 就上線。免費、流量不限、每月可部署 500 次。
- 備用網址 gamebook-beast.pages.dev 由 `functions/_middleware.js` 301 轉到 gamebook-beast.com（PR 預覽的子網域不轉）；`遊戲/_routes.json` 讓圖片、js 不經過這段程式，省 Workers 免費額度。
- 舊網址 gamebook-beast.netlify.app 只負責轉址到新網址（`netlify-redirect/`），`netlify.toml` 設定成平常不部署，因為 Netlify 每次正式部署扣 15 點、2026-12 額度用完網站被關過。不要把 netlify.toml 改回發布 `遊戲`。
- Netlify 的 deploy-preview 網址已經沒有用了，一律用 Cloudflare 的預覽網址。


## 遊戲書房首頁改了 js／css／封面圖之後（2026-12-30）
Cloudflare 讓瀏覽器把 js、css、圖片快取 4 小時，沒換網址的話孩子（和 pi）會看到「新首頁＋舊程式」。
每次改了 遊戲/bz-*.js、bz-*.css 或 遊戲/lobby-img/ 裡的圖，commit 前一定要跑：

    python3 automation/bump-assets.py

它會把 index.html 引用的檔案加上內容雜湊 `?v=xxxxxxxx`，封面圖用 bz-play.js 的 `COVER_V`。
新遊戲的封面放 遊戲/lobby-img/cover/<key>.webp、KEYS 那行第三格寫 1；沒有封面時卡片會用原本的 SVG 插圖（ART），不要用表情圖示。

佔領戰 SQL 的順序：lobby_conquest.sql → lobby_period.sql（週期、加倍時間、冠軍榮譽榜、主任室 admin_war_period）→ lobby_war.sql（寵物 lobby_me）。
