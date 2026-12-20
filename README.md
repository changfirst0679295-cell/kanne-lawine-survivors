# 康涅 × 拉比涅：魔導試煉（Kanne × Lawine: Arcane Trials）

以《葬送的芙莉蓮》魔法學校同學 **康涅（Kanne）** 與 **拉比涅（Lawine）** 為原型的復古像素風魔導倖存者遊戲。支援 **繁體中文 / English 即時雙語切換**，以及 **單人免伺服器離線版＋雙人認證連線合作** 並行運作。

## 核心架構
- **`shared/`**：純 TypeScript 無 DOM 確定性模擬核心（固定 30Hz Tick、`SeededRng`、`32×32` FlowField、`players: Map`、水×冰元素反應與雙人共享經驗／靠近救援）。
- **`client/`**：`480×270` 整數倍點陣縮放 Canvas 2D 渲染器＋中英雙語即時介面。
  - **單人模式**：使用 `LocalTransport` 直接在瀏覽器本機執行，完全免伺服器、可靜態部署於 GitHub Pages。
  - **雙人模式**：使用 `WsTransport` 經認證連線至權威 WebSocket 伺服器（強制 1 康涅＋1 拉比涅，大廳可互換角色、複製 6 碼房號或邀請連結）。
- **`server/`**：標準 Node.js + `ws` 權威雙人伺服器（`Dockerfile` 已備妥）：
  - `POST /api/auth` 邀請通行碼驗證 → 核發 2 小時 HMAC-SHA256 臨時簽章 Token（**前端零寫死密碼**）。
  - WebSocket 握手前強制驗簽（未驗證直接回 `401`，不碰遊戲迴圈）＋ IP 錯誤次數封鎖（5 次鎖 15 分鐘）＋ `ALLOWED_ORIGINS` 白名單 ＋ `MAX_ROOMS` / `MAX_CONNECTIONS` 硬上限 ＋ 無房間時自動停止模擬迴圈。

## 本機開發與測試

```bash
npm run dev         # 啟動前端開發伺服器 (http://127.0.0.1:5179)
npm run server:dev  # 啟動雙人 WebSocket 後端 (http://0.0.0.0:5189，開發預設通行碼: FRIEREN-2P-DEV)
npm run typecheck   # 嚴格檢查 shared (無 DOM) / client / server 型別
npm test            # 執行模擬核心、雙語覆蓋率與雙人伺服器端到端測試
npm run build       # 型別檢查並打包靜態前端 (dist/)
```

本機雙人實測：同時啟動 `npm run dev` 與 `npm run server:dev`，開兩個瀏覽器分頁到 `http://127.0.0.1:5179/`，點「雙人連線合作」→ 輸入開發通行碼 `FRIEREN-2P-DEV` 建立／加入房間即可雙視窗同玩。

## 部署：GitHub Pages（靜態前端・免費）

專案採三分支策略（`main` 穩定基準、`dev` 日常開發、`release` 正式上線），並內建 [deploy-pages.yml](.github/workflows/deploy-pages.yml) 與相對路徑設定（`vite.config.ts` `base: './'`）：
1. 建立 GitHub Repository，設定本專案獨立 SSH Deploy Key，並將 `release` 分支推送上線。
2. 到 GitHub Repo 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
3. 推送 `release` 後會自動執行 `npm test`、`npm run build`、`node scripts/verify-ci.mjs` 並發布到 `https://<你的帳號>.github.io/<repo名>/`。
4. **安全建議**：不需把後端網址寫死在公開頁面（留空 `VITE_COOP_WS_URL` 即可）；揪朋友雙人時，於雙人房間按「複製邀請連結」（帶 `?coop=<你的後端網址>&room=<房號>`）私下傳給朋友即可自動帶入。

## 部署：GCP Cloud Run（雙人後端・安全省錢）

將專案推送或於本機透過 `gcloud` 一鍵部署（鎖定 `max-instances=1` 封頂帳單上限，無人時自動縮至 0）：

```bash
gcloud run deploy kanne-lawine-coop \
  --source . \
  --region asia-east1 \
  --allow-unauthenticated \
  --max-instances 1 \
  --min-instances 0 \
  --cpu 1 \
  --memory 256Mi \
  --timeout 3600 \
  --set-env-vars "COOP_PASSCODES=換成你的私密通行碼1,換成朋友通行碼2,ALLOWED_ORIGINS=https://<你的帳號>.github.io,MAX_ROOMS=4,MAX_CONNECTIONS=10"
```

> 建議同時在 GCP Billing → **預算與快訊（Budgets & alerts）** 設定每月提醒；長期不約戰時，也可在 Cloud Run 暫切為 *Require authentication* 直接在邊緣封鎖所有外部請求。

## 著作權與同人免責聲明（License & Disclaimer）

- **原創程式碼著作權**：`Copyright (c) 2026 changfirst0679295-cell. All Rights Reserved.` 本專案原創程式碼（模擬核心、前端渲染、雙語介面與雙人後端）保留所有權利，僅供個人非營利瀏覽與遊玩；未經作者書面同意不得重製、改作、再散布或作任何商業用途。詳見 [LICENSE](LICENSE)。
- **免責聲明**：本軟體依「現況（AS IS）」提供，不附帶任何明示或默示保證。
- **非營利同人二創聲明**：本作品為受《葬送的芙莉蓮》啟發之非營利個人練習與同人創作，與原作者、出版社及動畫製作委員會無關；原作角色名稱、設定與參考頭像之版權皆歸原著作權人所有，未包含於作者主張之著作權範圍內。

