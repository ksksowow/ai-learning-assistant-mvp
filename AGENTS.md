# AGENTS.md — AI 學習助手 Web 系統（MVP）開發與架構規範

本文件為「AI 學習助手 Web 系統（MVP）」之專案開發準則，所有修改與擴充皆須遵守下列 SSOT（Single Source of Truth）依據與業務不變量。

## 一、SSOT 文件清單（優先序由高至低）

1. `AI學習助手MVP_前端開發前置補充包.md`（最高準則）
2. `AI學習助手MVP系統規格書 (1).md`（需求書 v3.2）
3. 核心圖表：`02_領域模型類別圖`（`1798004380583.png`）、`03_系統設計類別圖`（`1798004381118.png`）、`融合版四層架構圖`（`1798004384858.png`）
4. `AI學習助手MVP_UseCase.md`、`AI學習助手MVP_五個核心活動圖發想過程 (1).md`、`AI學習助手_流程修正版_雙圖版發想過程.md`、`AI學習助手MVP_架構圖與類別圖發想過程.md`
5. `C0_AI學習助手MVP_ER圖_v1`、`C1_ER圖發想過程與兩個特色功能提案.md`、`C2_兩個特色創新功能提案.md`

> 明確忽略舊版：`B1`、`B2`、`class_diagram_design.md`、`A1` 與早期簡報／圖片。

## 二、IndexedDB 規格（`ai-learning-assistant-db`, v1）

固定採用 **4 個頂層 Object Stores**：

| Store 名稱 | `keyPath` | Indexes | 用途 |
| :--- | :--- | :--- | :--- |
| `learningMaps` | `mapId` | `origin`, `createdAt` | 唯讀學習地圖與章節清單 |
| `questionSets` | `chapterId` | `mapId`, `createdAt` | 每章 0..1 組題庫（固定 10 題單選） |
| `chapterProgress` | `chapterId` | `mapId`, `isPassed` | 章節最佳分數、作答次數與通過狀態 |
| `quizAttempts` | `attemptId` | `chapterId`, `mapId`, `submittedAt` | 歷次作答明細與成績快照 |

## 三、核心業務與架構不變量（Invariants）

1. **嚴格四層無跳層**：UI（Presentation）禁止直接存取 `idb` 或 `fetch`，必須透過 `src/services/` 呼叫 `src/infrastructure/` 介面（`ILocalRepository`、`IAIProxy`、`IPdfTextExtractor`）。
2. **無原始 PDF 儲存／上傳**：`pdfjs-dist`（使用本機靜態 worker）僅於瀏覽器端擷取可選取文字與頁碼，IndexedDB 與 `BackupFile` 僅保留 `fileName` metadata，嚴禁儲存或上傳原始 PDF。
3. **無前端 API 金鑰**：`VITE_API_BASE_URL` 僅指向後端無狀態代理；嚴禁在前端程式碼、`.env`、建置產物或 Git 歷史放入 OpenAI API 金鑰。
4. **傳送前隱私確認**：呼叫 `POST /api/study-maps/generate` 前必經確認彈窗，取消則立即中止。
5. **唯讀地圖**：學習地圖不提供編輯、改名、增刪或拖曳調序；來源 `UNAVAILABLE` 時顯示「來源無法取得」，不得捏造。
6. **選章懶載入與 10 題固定**：點選章節測驗且本機無 `QuestionSet` 時才呼叫生成 10 題單選；重測沿用本機既有題庫。
7. **AI 重試上限 1 次**：僅 `AI_SCHEMA_INVALID` 自動重試 1 次；`NETWORK_OFFLINE`、`AI_TIMEOUT` 不自動重試並保留既有資料。
8. **提交後揭露與 7/10 永不降級**：提交整份作答後才顯示正誤、解析與來源；`bestScore = Math.max(prevBest, score)`，`isPassed = prevIsPassed || score >= 7`。
9. **路由與子路徑**：固定使用 `HashRouter` 以相容 GitHub Pages 子路徑。
10. **排除功能邊界**：不實作帳號登入、雲端同步、OCR、課表排程、遊戲化或自建模型；`C2` 提案僅於 `src/config/featureFlags.ts` 預留預設 `false` 旗標。

## 四、常用指令

- 開發伺服器：`npm run dev`
- 型別檢查：`npm run typecheck`（`tsc --noEmit`）
- 單元測試：`npm test`（`vitest run`）
- 正式建置：`npm run build`
- 預覽建置：`npm run preview`
