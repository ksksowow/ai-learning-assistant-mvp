import type { LearningMap, QuestionSet } from '../types/domain';

export const DEMO_MAP_ID = 'demo_map_sad_01';

export const DEMO_LEARNING_MAP: LearningMap = {
  mapId: DEMO_MAP_ID,
  title: '系統分析與設計：需求塑模精華（示範資料）',
  fileName: 'DEMO_系統分析與設計.pdf',
  origin: 'DEMO',
  isReadOnly: true,
  createdAt: '2026-12-25T00:00:00.000Z',
  chapters: [
    {
      chapterId: 'demo_ch_01',
      order: 1,
      title: '使用案例與系統邊界',
      summary:
        '說明如何透過 Actor 與 Use Case 界定系統功能範圍，並區分 include 與 extend 關係。',
      keyPoints: [
        'Actor 代表與系統互動的外部角色或系統',
        '系統邊界框內只包含本系統負責的案例',
        'include 為必執行關係，extend 為條件延伸關係',
      ],
      sources: [
        {
          pageNumber: 2,
          excerpt: 'Use Case 描述使用者與系統間達成特定目標的互動流程。',
          status: 'AVAILABLE',
        },
      ],
    },
    {
      chapterId: 'demo_ch_02',
      order: 2,
      title: '活動圖與循序圖',
      summary:
        '說明如何用泳道活動圖呈現跨角色流程，以及用循序圖表達時間先後與呼叫回覆。',
      keyPoints: [
        '活動圖適合表達判斷分支與例外重試流程',
        '循序圖以實線箭頭表示呼叫、虛線箭頭表示回覆',
        '一次同步呼叫原則上對應一次回覆',
      ],
      sources: [
        {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      ],
    },
  ],
};

export const DEMO_QUESTION_SETS: Record<string, QuestionSet> = {
  demo_ch_01: {
    chapterId: 'demo_ch_01',
    mapId: DEMO_MAP_ID,
    origin: 'DEMO',
    createdAt: '2026-12-25T00:00:00.000Z',
    questions: [
      {
        questionId: 'demo_q_01_01',
        order: 1,
        type: 'single_choice',
        stem: '在 UML 使用案例圖中，「Actor（參與者）」最適合用來表示下列何者？',
        options: [
          '系統內部的資料庫資料表',
          '與系統互動並達成目標的外部角色或外部系統',
          '系統開發團隊的程式設計師職稱',
          '物件導向程式中的抽象類別',
        ],
        correctAnswer: 'B',
        explanation:
          'Actor 位於系統邊界之外，代表與本系統互動的外部使用者角色或第三方系統，例如學習者或外部 OpenAI API。',
        source: {
          pageNumber: 2,
          excerpt: 'Use Case 描述使用者與系統間達成特定目標的互動流程。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_02',
        order: 2,
        type: 'single_choice',
        stem: '在繪製使用案例圖的系統邊界框（System Boundary）時，邊界框內應包含什麼內容？',
        options: [
          '僅包含本系統負責提供的使用案例（Use Case）',
          '所有外部參與者與第三方雲端服務',
          '資料庫實體的詳細欄位型別定義',
          '瀏覽器本機 IndexedDB 的檔案大小設定',
        ],
        correctAnswer: 'A',
        explanation:
          '系統邊界框用以區分責任範圍，框內只放本系統提供並負責的 Use Case，Actor 一律放在邊界框外部。',
        source: {
          pageNumber: 2,
          excerpt: '系統邊界框內只包含本系統負責的案例，Actor 置於邊界之外。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_03',
        order: 3,
        type: 'single_choice',
        stem: '使用案例之間的 «include» 關係代表下列哪一種語意？',
        options: [
          '基礎案例在特定例外條件發生時才可能觸發延伸案例',
          '兩個使用案例彼此完全獨立、沒有先後相依',
          '基礎案例執行時必然會包含執行被包含的子案例',
          '子案例繼承基礎案例的所有屬性與介面',
        ],
        correctAnswer: 'C',
        explanation:
          '«include» 表示強制性的包含關係，只要執行基礎 Use Case 就必定會執行被包含的子 Use Case。',
        source: {
          pageNumber: 3,
          excerpt: 'include 為必執行關係，每次執行基礎案例皆會調用該子流程。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_04',
        order: 4,
        type: 'single_choice',
        stem: '若某章節測驗「僅在未達 7 題通過門檻時，學習者才可選擇重新測驗」，應使用哪一種使用案例關係？',
        options: [
          '«include»（包含）',
          '«extend»（延伸）',
          'Generalization（泛化）',
          'Composition（組合）',
        ],
        correctAnswer: 'B',
        explanation:
          '«extend» 用於條件式或選擇性的延伸行為，只有滿足特定擴充點條件（例如未達 7 題）時才會觸發。',
        source: {
          pageNumber: 3,
          excerpt: 'extend 為條件延伸關係，僅於滿足特定觸發條件時介入主流程。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_05',
        order: 5,
        type: 'single_choice',
        stem: '在「匯入 PDF 教材」的系統邊界設計中，下列哪個角色屬於外部系統 Actor？',
        options: [
          'IndexedDB 本機儲存空間',
          'PDF 文字擷取函式模組',
          '第三方 OpenAI API 推論服務',
          'React 前端畫面元件',
        ],
        correctAnswer: 'C',
        explanation:
          'OpenAI API 屬於系統開發與維護邊界之外的第三方服務，因此以 Secondary Actor（«external system»）表示；IndexedDB 與瀏覽器模組則屬系統內部機制。',
        source: {
          pageNumber: 4,
          excerpt: '第三方雲端推論服務不屬於自建系統邊界，應建模為外部系統參與者。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_06',
        order: 6,
        type: 'single_choice',
        stem: '繪製 UML «include» 關係的虛線箭頭時，箭頭方向應該指向何處？',
        options: [
          '從被包含的子案例指向基礎案例',
          '從基礎案例指向被包含的子案例',
          '雙向箭頭同時指向雙方',
          '從系統邊界框指向外部 Actor',
        ],
        correctAnswer: 'B',
        explanation:
          '在 UML 2.5.1 中，«include» 是 Dependency 關係，箭頭由基礎使用案例（Base）指向被包含使用案例（Included）。',
        source: {
          pageNumber: 3,
          excerpt: 'Include 依賴箭頭由基礎案例出發，指向被包含的共用子案例。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_07',
        order: 7,
        type: 'single_choice',
        stem: '為什麼在需求分析階段不建議將「瀏覽器本機 IndexedDB」列為獨立的 Actor？',
        options: [
          '因為 IndexedDB 無法保存 JSON 格式資料',
          '因為它屬於系統自身實作的內部儲存機制，而非獨立與系統互動的外部角色',
          '因為 UML 規定 Actor 只能代表人類使用者',
          '因為只有後端關聯式資料庫才能當作 Actor',
        ],
        correctAnswer: 'B',
        explanation:
          'Actor 必須位於系統邊界之外；瀏覽器內部的 IndexedDB 是本系統用來持久化資料的內部技術組件，不應視為外部 Actor。',
        source: {
          pageNumber: 4,
          excerpt: '系統內部儲存與離線快取屬於平台實作細節，不列為系統外之參與者。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_08',
        order: 8,
        type: 'single_choice',
        stem: '當兩個使用者名稱不同（例如「大學生」與「自學者」），但操作本系統的功能與權限完全相同時，Use Case 模型應如何處理？',
        options: [
          '合併為單一 Primary Actor（例如「學習者」）',
          '強制拆成兩個互不相容的子系統',
          '為每個職業分別繪製重複的使用案例圖',
          '將其中一個改為外部資料庫',
        ],
        correctAnswer: 'A',
        explanation:
          'Actor 代表的是互動「角色」而非職稱或人員數量；行為與權限完全一致的群體應合併為單一 Actor 以維持模型簡潔。',
        source: {
          pageNumber: 2,
          excerpt: '使用相同系統功能與權限的不同族群，於建模時應合併為同一角色。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_09',
        order: 9,
        type: 'single_choice',
        stem: '下列哪一項描述最符合「需求塑模中對使用案例粒度的控制原則」？',
        options: [
          '每個 UI 按鈕點擊都必須建立一個獨立的 Use Case',
          '每個 Use Case 應對應使用者可達成的完整目標價值，而非細碎的系統內部步驟',
          '應把所有 SQL 或程式函式名稱直接寫成 Use Case 名稱',
          'Use Case 不需要與功能需求規格編號追蹤對應',
        ],
        correctAnswer: 'B',
        explanation:
          '良好的 Use Case 應聚焦於使用者與系統互動達成的業務目標，過於細碎的按鈕操作只會讓需求圖表失去可讀性。',
        source: {
          pageNumber: 2,
          excerpt: 'Use Case 描述使用者與系統間達成特定目標的互動流程。',
          status: 'AVAILABLE',
        },
      },
      {
        questionId: 'demo_q_01_10',
        order: 10,
        type: 'single_choice',
        stem: '若系統明確規定「不提供帳號登入、雲端同步與掃描檔 OCR」，在 Use Case 範圍定義文件中應如何呈現？',
        options: [
          '先畫進系統邊界內再註記待開發',
          '於系統邊界與排除範圍中明確界定不納入本版，確保模型與規格書一致',
          '偷偷加入使用案例中以備未來擴充',
          '用實心箭頭連至外部使用者',
        ],
        correctAnswer: 'B',
        explanation:
          '明確界定系統邊界與排除項目可避免需求蔓延（Scope Creep），並確保需求追蹤矩陣與規格書保持單一信任來源一致。',
        source: {
          pageNumber: 5,
          excerpt: '需求追蹤須明確區分當期納入範圍與後續排除項目，維持邊界清晰。',
          status: 'AVAILABLE',
        },
      },
    ],
  },
  demo_ch_02: {
    chapterId: 'demo_ch_02',
    mapId: DEMO_MAP_ID,
    origin: 'DEMO',
    createdAt: '2026-12-25T00:00:00.000Z',
    questions: [
      {
        questionId: 'demo_q_02_01',
        order: 1,
        type: 'single_choice',
        stem: '在「活動圖（Activity Diagram）」中使用泳道（Swimlane / Partition）的主要目的為何？',
        options: [
          '區分不同角色、元件或執行環境所負責的動作職責',
          '用來計算系統開發的人力工時成本',
          '取代資料庫的關聯式外鍵設計',
          '表示程式執行時的記憶體位址配置',
        ],
        correctAnswer: 'A',
        explanation:
          '泳道能清楚劃分學習者、瀏覽器端、後端代理層或 IndexedDB 等不同參與者在流程中的責任歸屬。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_02',
        order: 2,
        type: 'single_choice',
        stem: '在活動圖中遇到「AI 輸出格式驗證失敗，最多自動重試 1 次」的流程時，應如何設計控制節點？',
        options: [
          '直接用箭頭連回起點形成無限迴圈',
          '在合併菱形後進行驗證，失敗時以決策節點判斷「是否尚未重試過」，僅允許繞回重試 1 次',
          '完全省略驗證失敗的分支',
          '同時啟動十個平行分支呼叫 API',
        ],
        correctAnswer: 'B',
        explanation:
          '加入「是否尚未重試過」的決策菱形能精準限制自動重試上限為 1 次，避免活動圖變成無止盡的無窮迴圈。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_03',
        order: 3,
        type: 'single_choice',
        stem: '下列關於 UML 循序圖（Sequence Diagram）箭頭符號的敘述，何者正確？',
        options: [
          '實線箭頭表示回覆，虛線箭頭表示同步呼叫',
          '實線箭頭表示主動呼叫或操作請求，虛線箭頭表示回覆訊息',
          '折回自身的箭頭表示呼叫失敗並中斷程式',
          '生命線由下往上閱讀表示時間前進順序',
        ],
        correctAnswer: 'B',
        explanation:
          '在標準循序圖中，時間軸由上而下推進；實線箭頭表示發起呼叫或請求，虛線箭頭表示返回結果或回覆。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_04',
        order: 4,
        type: 'single_choice',
        stem: '在循序圖中，當一個物件發送「折回自身（Self-Message）」的箭頭時，代表什麼意義？',
        options: [
          '該參與者在內部自行完成運算或狀態檢查（例如計分或欄位驗證）',
          '網路連線發生斷線錯誤',
          '將物件從記憶體中刪除',
          '把資料傳送給外部第三方 API',
        ],
        correctAnswer: 'A',
        explanation:
          '折回自身的箭頭用來表達參與者內部的處理步驟，例如瀏覽器端自行核對作答計分，或代理服務內部驗證 JSON 結構。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_05',
        order: 5,
        type: 'single_choice',
        stem: '循序圖中的「alt」複合片段（Combined Fragment）最適合用來表達哪一種情境？',
        options: [
          '互斥的條件分支（例如「已通過 7 題」與「未達 7 題」）',
          '固定無條件執行的背景排程',
          '所有類別的靜態繼承結構',
          '資料表的主鍵與外鍵對應',
        ],
        correctAnswer: 'A',
        explanation:
          'alt（Alternatives）以分隔虛線與方括號條件區分多條互斥路徑，執行時僅會依條件選擇其中一條執行。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_06',
        order: 6,
        type: 'single_choice',
        stem: '若一個流程僅在「條件成立時執行一次（例如：首次格式驗證失敗才重試一次）」，在循序圖中應使用哪種複合片段？',
        options: [
          'opt（Optional）',
          'par（Parallel）',
          'critical（Critical Region）',
          'break（Break）',
        ],
        correctAnswer: 'A',
        explanation:
          'opt 用於表達單一可選區塊，只有當守衛條件（Guard Condition）成立時才會執行該區塊中的互動一次。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_07',
        order: 7,
        type: 'single_choice',
        stem: '在「選章懶載入題庫」的循序設計中，若學習者點選某章節時本機 IndexedDB 已存有 10 題，接下來應如何互動？',
        options: [
          '直接從本機 IndexedDB 讀取既有題組，不呼叫遠端 AI 代理服務',
          '先清空本機資料庫再向 OpenAI 重新出題',
          '要求使用者重新上傳一次原始 PDF',
          '強制顯示「未通過」並跳回首頁',
        ],
        correctAnswer: 'A',
        explanation:
          '已保存於 IndexedDB 的 10 題題庫在後續作答與重測時一律直接沿用，既節省 API 成本也支援離線作答。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_08',
        order: 8,
        type: 'single_choice',
        stem: '活動圖與循序圖兩者共同搭配分析時，各自最強項的視角分別為何？',
        options: [
          '活動圖擅長呈現工作流分支與匯合邏輯；循序圖擅長呈現跨物件在時間軸上的訊息傳遞順序',
          '兩者只能用來畫資料庫 ERD',
          '活動圖只能畫後端程式碼，循序圖只能畫前端 CSS',
          '循序圖無法表達非同步或條件分支',
        ],
        correctAnswer: 'A',
        explanation:
          '活動圖強調動作流程、分支判斷與匯合控制；循序圖則聚焦參與者生命線之間由上而下的時間先後與呼叫回覆契約。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_09',
        order: 9,
        type: 'single_choice',
        stem: '在「匯入 PDF 並驗證檔案」的活動圖中，為何建議將重新選檔的迴圈（loop）範圍縮小到「檔案檢查」階段？',
        options: [
          '讓加密或純掃描 PDF 在送出前即被攔截並換檔，避免浪費後續 AI 分析請求',
          '為了讓使用者重複按多次隱私確認彈窗',
          '因為瀏覽器無法顯示檔名',
          '因為掃描 PDF 也能直接取得純文字',
        ],
        correctAnswer: 'A',
        explanation:
          '前置檢查未加密與可選取文字能將錯誤攔截在最前端，避免無效檔案進入傳送告知與 API 呼叫流程。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
      {
        questionId: 'demo_q_02_10',
        order: 10,
        type: 'single_choice',
        stem: '在刪除本機資料的互動循序流程中，瀏覽器端為何必須等到 IndexedDB 回傳清除完成後才更新介面？',
        options: [
          '確保交易原子寫入／刪除真正落實後才反映狀態，避免交易失敗時畫面卻誤顯示已刪除',
          '為了故意拖慢使用者操作速度',
          '因為 IndexedDB 只能透過雲端伺服器同步刪除',
          '因為刪除單張地圖時必須保留題組不刪',
        ],
        correctAnswer: 'A',
        explanation:
          '先完成 IndexedDB 的交易確認再更新 UI 狀態，能確保畫面呈現與本機持久化資料庫的真實狀態完全一致。',
        source: {
          pageNumber: null,
          excerpt: null,
          status: 'UNAVAILABLE',
        },
      },
    ],
  },
};
