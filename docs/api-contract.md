# 後端 AI 代理服務 API 契約（`AIProxyClient`）

本文件定義前端呈現層／應用服務層透過 `IAIProxy`（`src/infrastructure/aiProxyClient.ts`）與後端無狀態代理服務（Layer 4）溝通的 HTTP + JSON 契約。

## 安全與架構規範

1. **API 金鑰嚴格隔離**：OpenAI API Key 僅能保存於後端代理伺服器的安全環境變數或 `ISecretStore`，**嚴禁出現於前端程式碼、`.env`、建置產物或 Git 歷史**。
2. **原始 PDF 不上傳**：後端不接收 `multipart/form-data` 或原始 PDF 二進位檔；僅接收瀏覽器本機由 `pdfjs-dist` 擷取出的純文字與頁碼標記。
3. **重試邊界**：
   - 若後端代理或前端 Zod 驗證失敗（回傳 `AI_SCHEMA_INVALID`），最多自動重試 **1 次**。
   - 若為 `NETWORK_OFFLINE` 或 `AI_TIMEOUT`，不自動重試，直接回傳錯誤並保留前端既有 IndexedDB 資料。

---

## 1. 生成唯讀學習地圖：`POST /api/study-maps/generate`

### Request Headers
```http
Content-Type: application/json
```

### Request Body
```json
{
  "fileName": "系統分析與設計_第三章.pdf",
  "extractedText": "[第 1 頁]\n...",
  "pageMarkers": [
    { "page": 1, "startIndex": 0 }
  ]
}
```

### Response `200 OK`
回傳符合 `LearningMap`（定義於 `src/types/domain.ts` 與 `src/validation/schemas.ts`）之 JSON 物件：

```json
{
  "mapId": "map_001",
  "title": "系統分析與設計：需求塑模",
  "fileName": "系統分析與設計_第三章.pdf",
  "origin": "AI",
  "isReadOnly": true,
  "createdAt": "2026-12-25T15:30:00.000Z",
  "chapters": [
    {
      "chapterId": "ch_001",
      "order": 1,
      "title": "使用案例與系統邊界",
      "summary": "說明如何透過 Actor 與 Use Case 界定系統功能範圍。",
      "keyPoints": [
        "Actor 代表與系統互動的外部角色或系統",
        "系統邊界框內只包含本系統負責的案例"
      ],
      "sources": [
        {
          "pageNumber": 2,
          "excerpt": "Use Case 描述使用者與系統間達成特定目標的互動流程。",
          "status": "AVAILABLE"
        }
      ]
    }
  ]
}
```

> 若某章節無法對應來源頁碼或片段，`sources` 項目須明確設為 `{ "pageNumber": null, "excerpt": null, "status": "UNAVAILABLE" }`，不得捏造。

---

## 2. 生成單章節固定 10 題測驗：`POST /api/quizzes/generate`

> 採「選章懶載入」：僅在使用者點選章節進入測驗且本機 IndexedDB 尚無該章 `QuestionSet` 時呼叫一次。

### Request Body
```json
{
  "mapId": "map_001",
  "chapterId": "ch_001",
  "chapterTitle": "使用案例與系統邊界",
  "chapterSummary": "說明如何透過 Actor 與 Use Case 界定系統功能範圍。",
  "sources": [
    {
      "pageNumber": 2,
      "excerpt": "Use Case 描述使用者與系統間達成特定目標的互動流程。",
      "status": "AVAILABLE"
    }
  ],
  "questionCount": 10
}
```

### Response `200 OK`
回傳符合 `QuestionSet` 之 JSON 物件（`questions` 長度必須嚴格等於 `10`，每題 `type` 為 `"single_choice"`、`options` 為 4 個字串、`correctAnswer` 為 `"A" | "B" | "C" | "D"`）：

```json
{
  "chapterId": "ch_001",
  "mapId": "map_001",
  "origin": "AI",
  "createdAt": "2026-12-25T15:32:00.000Z",
  "questions": [
    {
      "questionId": "q_001_01",
      "order": 1,
      "type": "single_choice",
      "stem": "下列何者最適合用來表示使用案例圖中的 Actor？",
      "options": [
        "系統內部資料庫",
        "與系統互動的外部角色或外部系統",
        "程式碼中的函式名稱",
        "CSS 樣式表"
      ],
      "correctAnswer": "B",
      "explanation": "Actor 位於系統邊界外，代表與系統互動達成目標的外部角色或系統。",
      "source": {
        "pageNumber": 2,
        "excerpt": "Use Case 描述使用者與系統間達成特定目標的互動流程。",
        "status": "AVAILABLE"
      }
    }
  ]
}
```

---

## 3. 統一錯誤格式（`AppError`）

非 `2xx` 回應或驗證錯誤皆採以下格式：

```json
{
  "error": {
    "code": "AI_SCHEMA_INVALID",
    "message": "AI 回傳格式未通過欄位驗證，已保留既有資料。",
    "retryable": true
  }
}
```

### 支援的 `code` 值
- `INVALID_PDF`：無效或損毀的 PDF 檔案（前端檢查）
- `PDF_ENCRYPTED`：受密碼保護或加密的 PDF（前端檢查）
- `PDF_NO_TEXT`：純掃描影像無可選取文字之 PDF（前端檢查）
- `AI_SCHEMA_INVALID`：AI 回傳 JSON 未通過 Zod 結構或題數驗證（觸發自動重試最多 1 次）
- `NETWORK_OFFLINE`：離線或無法連線至代理服務（不自動重試）
- `AI_TIMEOUT`：代理服務或 OpenAI API 回應逾時（不自動重試）
- `BACKUP_INVALID`：備份檔 JSON 毀損、版本不符或缺欄位（前端檢查）
