# AI 學習助手 Web 系統（MVP）

以個人 PDF 教材為基礎，透過瀏覽器端文字擷取、唯讀學習地圖、固定 10 題章節測驗與本機 IndexedDB 進度保存的響應式 PWA 應用。

> 本專案目前預設以 `VITE_DATA_MODE=demo`（示範資料模式）執行與部署至 GitHub Pages，同時完整實作並預留與後端 AI 代理服務對接的契約與架構層。

## 技術棧與關鍵設計

- **前端框架**：React 18 + TypeScript + Vite + Tailwind CSS
- **路由**：`HashRouter`（確保 GitHub Pages 子路徑不發生 404）
- **本機資料庫**：`idb`（IndexedDB `ai-learning-assistant-db` v1，含 `learningMaps`、`questionSets`、`chapterProgress`、`quizAttempts` 四個 Object Store）
- **PDF 本機擷取**：`pdfjs-dist`（Worker 打包於本機靜態資源，不依賴外部 CDN；原始 PDF 絕不上傳亦不存入 IndexedDB）
- **資料驗證**：`zod`（嚴格驗證 AI 回傳格式與 `BackupFile` v1.0 結構）
- **PWA 離線快取**：`vite-plugin-pwa`（支援已載入介面、地圖、進度與快取題庫離線操作）

## 環境變數說明

請參考 `.env.example`：

| 變數名稱 | 預設值 | 說明 |
| :--- | :--- | :--- |
| `VITE_DATA_MODE` | `demo` | `'demo'` 為公開示範模式；`'api'` 為串接後端無狀態 AI 代理服務 |
| `VITE_API_BASE_URL` | `http://localhost:8787` | 僅在 `VITE_DATA_MODE=api` 時使用的後端代理基底 URL |
| `VITE_BASE_PATH` | `/ai-learning-assistant-mvp/`（build 時） | GitHub Pages 部署子路徑（本機開發預設 `/`） |

> **安全注意**：切勿在前端 `.env`、程式碼或 Git 歷史中放入任何 OpenAI API 金鑰。

## 本機開發與測試指令

```bash
# 1. 安裝相依套件
npm install

# 2. 啟動開發伺服器
npm run dev

# 3. 型別檢查
npm run typecheck

# 4. 執行 Vitest 單元測試
npm test

# 5. 建置正式版（包含 PWA Service Worker 與本機 PDF Worker）
npm run build

# 6. 本機預覽正式建置結果
npm run preview
```

## 手動測試文字型 PDF 步驟

1. 啟動開發或預覽伺服器後，於首頁點擊 **「選擇 PDF 教材匯入」**。
2. 選取一份**未加密且含可選取文字**的 `.pdf` 教材（系統會在瀏覽器端透過 `pdfjs-dist` 擷取純文字與頁碼，不存原檔）。
   - 若選取加密 PDF（`PDF_ENCRYPTED`）、純掃描影像 PDF（`PDF_NO_TEXT`）或非 PDF／損毀檔案（`INVALID_PDF`），畫面會清楚提示原因並引導重選。
3. 確認跳出之**隱私告知彈窗**（告知原始 PDF 不上傳、僅傳送可擷取文字與頁碼）。
   - 點選「取消匯入」會立即中止且不寫入任何資料。
   - 點選「我已瞭解並同意產生學習地圖」後，系統會產生一張唯讀學習地圖（`demo` 模式下以本機示範解析呈現；`api` 模式下呼叫後端代理）。
4. 進入地圖後點擊章節進行 10 題測驗，驗證提交後才揭露解析、7/10 通過門檻與永不降級規則。

## 後續串接後端 AI 代理服務

1. 依 [docs/api-contract.md](./docs/api-contract.md) 實作無狀態後端代理端點：
   - `POST /api/study-maps/generate`
   - `POST /api/quizzes/generate`
2. 將 OpenAI API Key 僅保存於後端代理伺服器環境。
3. 在前端部署環境設定：
   ```env
   VITE_DATA_MODE=api
   VITE_API_BASE_URL=https://your-ai-proxy.example.com
   ```
4. 重新執行 `npm run build` 即會切換為 `AIProxyClient` 呼叫遠端代理（仍保留 `AI_SCHEMA_INVALID` 最多自動重試 1 次與失敗時切換示範模式機制）。
