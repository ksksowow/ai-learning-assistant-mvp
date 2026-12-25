import { DEMO_QUESTION_SETS } from '../data/demoData';
import {
  AppException,
  type LearningMap,
  type QuestionSet,
  type QuizGenerateRequest,
  type QuizQuestion,
  type StudyMapGenerateRequest,
} from '../types/domain';
import { validateLearningMap, validateQuestionSet } from '../validation/schemas';
import type { IAIProxy } from './interfaces';

function buildPreviewExcerpt(text: string): string {
  const cleaned = text.replace(/\[第 \d+ 頁\]\s*/g, '').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, 120) + (cleaned.length > 120 ? '…' : '');
}

export class DemoAIProxy implements IAIProxy {
  private readonly isOnline: () => boolean;

  constructor(isOnline?: () => boolean) {
    this.isOnline =
      isOnline ??
      (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  }

  async generateStudyMap(request: StudyMapGenerateRequest): Promise<LearningMap> {
    if (!this.isOnline()) {
      throw new AppException(
        'NETWORK_OFFLINE',
        '目前處於離線狀態，無法建立新的學習地圖。已保留既有資料。',
        false,
      );
    }

    const now = new Date().toISOString();
    const mapId = `demo_import_${Date.now()}`;
    const baseTitle = request.fileName.replace(/\.pdf$/i, '');
    const firstPage = request.pageMarkers[0]?.page ?? null;
    const excerpt = buildPreviewExcerpt(request.extractedText);

    const candidate: LearningMap = {
      mapId,
      title: `${baseTitle}（示範模式解析）`,
      fileName: request.fileName,
      origin: 'DEMO',
      isReadOnly: true,
      createdAt: now,
      chapters: [
        {
          chapterId: `${mapId}_ch_01`,
          order: 1,
          title: '核心概念與教材導讀',
          summary: `於示範模式下依據「${request.fileName}」前段可擷取文字產生之範例章節，展示唯讀學習地圖與來源引用格式。`,
          keyPoints: [
            `本檔案共偵測到 ${request.pageMarkers.length} 個含文字頁面`,
            '目前為示範模式（VITE_DATA_MODE=demo），未呼叫外部 OpenAI API',
            '接上後端代理服務（VITE_DATA_MODE=api）即可由 AI 依全文歸納完整章節',
          ],
          sources: [
            firstPage !== null && excerpt.length > 0
              ? {
                  pageNumber: firstPage,
                  excerpt,
                  status: 'AVAILABLE',
                }
              : {
                  pageNumber: null,
                  excerpt: null,
                  status: 'UNAVAILABLE',
                },
          ],
        },
        {
          chapterId: `${mapId}_ch_02`,
          order: 2,
          title: '重點整理與無來源示範對照',
          summary:
            '示範第二章結構與「來源無法取得」之誠實標示規則，並支援懶載入 10 題單選測驗。',
          keyPoints: [
            '學習地圖全程唯讀，不提供編輯或調整章節順序',
            '原始 PDF 僅於瀏覽器端擷取文字，不存入 IndexedDB 亦不上傳',
            '來源無法取得時一律顯示 UNAVAILABLE 提示，不捏造頁碼',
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

    return validateLearningMap(candidate);
  }

  async generateQuestionSet(request: QuizGenerateRequest): Promise<QuestionSet> {
    if (!this.isOnline()) {
      throw new AppException(
        'NETWORK_OFFLINE',
        '目前處於離線狀態，且本機尚未快取此章節題庫，暫時無法出題。已保留既有資料。',
        false,
      );
    }

    const preset = DEMO_QUESTION_SETS[request.chapterId];
    if (preset) {
      return validateQuestionSet(preset);
    }

    const firstSource = request.sources[0] ?? {
      pageNumber: null,
      excerpt: null,
      status: 'UNAVAILABLE' as const,
    };

    const questions: QuizQuestion[] = Array.from({ length: 10 }, (_, idx) => {
      const order = idx + 1;
      return {
        questionId: `${request.chapterId}_demo_q_${String(order).padStart(2, '0')}`,
        order,
        type: 'single_choice',
        stem: `【示範第 ${order} 題】針對章節「${request.chapterTitle}」，下列何者符合本系統的學習設計與驗證規範？`,
        options: [
          '學習地圖維持唯讀，且每章固定 10 題並於提交後揭露解析',
          '應把原始 PDF 二進位檔案一起放進備份 JSON 檔中',
          '每次重新測驗都要放棄原有題目並重新呼叫 AI 產生新題',
          '通過門檻之後若再次考低分應把已通過狀態降級為未通過',
        ],
        correctAnswer: 'A',
        explanation: `此題為示範模式下針對「${request.chapterTitle}」產生的練習題：MVP 規範唯讀地圖、固定 10 題於提交後揭露解析、7/10 通過永不降級，且備份不含原始 PDF。`,
        source: firstSource,
      };
    });

    return validateQuestionSet({
      chapterId: request.chapterId,
      mapId: request.mapId,
      origin: 'DEMO',
      questions,
      createdAt: new Date().toISOString(),
    });
  }
}
