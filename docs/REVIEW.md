# FlowCost Lab — Product / UX / Code Review（2026-11-27）

**結論：產品定位對、計價引擎有測試、QA gate 也完整；真正的風險在「可信度」。** 這個網站賣的是「誠實的數字」，但有三處資料不一致或重複維護，懂行的開發者一眼就會看到。這次 PR 修掉其中兩處，第三處需要 owner 決定（見「待決定」）。視覺部分改成一套一致的 design system，讓工具本身成為主角。

---

## 1. 這個 PR 已修正的問題

### 1.1 計價邏輯維護了兩份（高風險）
- **問題**：`calculator.astro` 和 `docker-generator.astro` 各自在 `<script is:inline>` 裡複製了一份計價／產生邏輯，跟 `src/lib/pricingEngine.ts`、`src/lib/dockerGenerator.ts` 平行存在。測試只覆蓋 `src/lib/`，所以使用者實際看到的數字**沒有被測試保護**。`pricing_monitor.py` 偵測到價格變動後，只要漏改其中一份，頁面數字就會跟 changelog 對不上。
- **修正**：兩個頁面改成 Astro module `<script>`，直接 `import` 引擎。頁面數字 = 測試過的數字，只剩一份需要維護。

### 1.2 「每 GB 價格」口徑不一致（中風險）
- **問題**：`offers.json` 中 Hostinger 的 `cost_per_gb_usd` 是 1.75（用首期價 $6.99 算），但 `best-vps-for-n8n-2026.md` 寫 $3.50（用續約價 $13.99 算）。同一個數字兩頁不同。
- **修正**：
  - `offers.json` 改為續約口徑 3.5。
  - 新增 `src/lib/hosting.ts`（`renewalCostPerGbUsd`、`twoYearCostUsd`），VPS 表改用計算值而不是手填。
  - 新增測試：`offers.json` 的 `cost_per_gb_usd` 必須等於「續約價 ÷ RAM」，以後資料再漂移，CI 會直接擋下來。

### 1.3 其他
- **追蹤程式碼**：`OfferCard` 原本用字串拼接產生 inline `onclick`（把 `offer.id` 插進 JS 字串裡）。改成 `data-track-*` 屬性加上 `BaseLayout` 裡的一個全域 listener，事件名稱和欄位不變（`outbound_offer_click`、`offer_id`、`is_affiliate`、`surface`）。
- **手機版跑版**：VPS 表的 visually-hidden 標籤在 375px 寬度下把頁面撐到 777px 寬，已修正（`.table-wrap { position: relative }`）。
- **Docker 產生器靜默切換模式**：同時執行數 ≥ 25 時，引擎會自動切到 queue mode，但原本畫面完全沒有說明。現在會顯示一行提示。
- **Tab 無障礙**：檔案分頁補上 `role=tabpanel`、`aria-controls`，以及方向鍵切換分頁。

## 2. UI/UX 改版（這個 PR）

設計方向是「工程帳單」：紙白底、墨黑字，只用一個藍色當行動色，綠色只用來標「最便宜／零佣金」。字體是 IBM Plex Sans 搭配 Plex Mono，所有數字一律等寬。

| 頁面 | 改了什麼 | 為什麼 |
| --- | --- | --- |
| 全站 | 頂部加「價格驗證日期 · n8n 版本 · changelog」驗證條；導覽改成工具在前；手機版導覽改成單行橫向捲動 | 可信度訊號要每頁都看得到，而不是藏在 footer |
| 首頁 | Hero 右側用長條圖展示一份真實試算；三顆並列按鈕改成一個主行動加一個次要連結；新增「How we keep the numbers honest」 | 用證據代替口號；首頁只剩一個主要行動 |
| 計算機 | 輸入在左、結果在右（桌機時輸入欄 sticky）；結果依價格排序並畫長條圖；最上方直接給結論；每列附計算算式；底部說明自架用的是首期價 | 改輸入時不用捲動；算式讓開發者能自己驗算 |
| VPS 表 | 原本「表格 + 重複卡片」合併成一張表；依 24 個月總成本排序，可改成依每 GB 價或續約價排序；每列寫出「我們抽多少」；改用 chip 篩選 | 同一份資訊不再出現兩次；「我們抽多少」直接攤開是最強的信任訊號 |
| Docker 產生器 | 改成三步驟表單；規格結果用 stat 格呈現；程式碼改成深色檢視器，附 tabs、Copy、Download | 跟計算機同一套版型，學一次就會用 |
| 文章 | 左側 TOC（從 headings 自動產生）；開頭加「Short answer」；依分類嵌入對應工具的 CTA；來源附檢查日期 | 讀者和 AI 摘要都先看到結論；文章把流量導回工具 |
| 文案 | 拿掉「High-Intent Engineering Guides」「Bill-Shock」等行話 | 這些是寫給 Google 的字，使用者看了會降低信任 |

設計稿：<https://claude.ai/artifact/CbiTpLYoDhPrLBvavCgtjp>

## 3. 待 owner 決定（這個 PR 沒有改）

1. **自架 n8n 用的是 Hostinger 首期價。** `pricingEngine.ts` 的自架價格是 $6.99、$11.99、$22.99，看起來是 Hostinger KVM 1/2/4 需要綁多年合約的首期價；4 GB 方案續約是 $13.99。計算機拿這個數字當「最便宜」的依據，對一個以誠實為賣點的網站，這是最大的可信度破口。可選方案：
   - **A（建議）**：改用 Hetzner 的固定月價（CX22 $4.50 已驗證；**CX32、CX42 的價格我沒有查證，要先到官網確認**），再把 Hostinger 列為「1-click 選項」。
   - **B**：維持 Hostinger，但改用續約價計算。
   - **C**：維持現狀，只在畫面上標註（這個 PR 已經加了說明文字）。
2. **所有 affiliate offer 的狀態都還是 `pending_signup`。** `/go/*` 頁面目前會導到沒有帶分潤參數的官網連結，所以有點擊、但不會有佣金。上線前要先把各家聯盟計畫的申請跑完。
3. **首頁拿掉了「Top 3 offers」區塊。** 我的判斷是：首頁的工作是把人送進計算機，真正的轉換發生在計算機和 VPS 表。但 PRD 的 north star 是 outbound clicks，建議上線後比較首頁改版前後的 `outbound_offer_click` 數字。
4. **字體從 Google Fonts 載入**，多一次第三方請求。如果在意效能或隱私，可以改成 self-host（`@fontsource/ibm-plex-sans`）。

## 4. 後續建議（不在這個 PR）
- 手機版計算機：結果在輸入下方，要捲動才看得到。可以加一條固定在底部的「最便宜：X · $Y/mo」摘要。
- methodology、changelog、disclosure 頁只靠共用 class 換了樣式，沒有重新設計版面。
- Guide 標題目前是 Title Case，建議統一改成 sentence case，跟 UI 文案一致。
- `astro check` 沒有列在 devDependencies，CI 也沒有做型別檢查。建議加入 `@astrojs/check` 和 `typescript`。

## 5. 驗證
- `npm test`：8/8 通過（新增 3 個測試：hosting 計算，以及 offers 資料一致性）。
- 以 CI 相同的 `SITE_URL`、`BASE_PATH` 執行 `npm run build`：20 頁全部產出。
- `python3 -m unittest discover -s automation/tests`：通過。
- `python3 automation/qa_gate.py --strict`：`qa_passed=True error_count=0`。
- 用 headless Chrome 截圖檢查 1280×800 和 375×812 兩種尺寸：5 個主要頁面都沒有水平溢出，也沒有 console error。
- 互動測試：preset 切換、URL 參數還原、polling 警示、結果重新排序、queue mode 自動切換提示、檔案分頁切換。
