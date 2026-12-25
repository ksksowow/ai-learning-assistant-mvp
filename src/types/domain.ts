export type DataOrigin = 'AI' | 'DEMO';

export type SourceStatus = 'AVAILABLE' | 'UNAVAILABLE';

export interface SourceReference {
  pageNumber: number | null;
  excerpt: string | null;
  status: SourceStatus;
}

export interface Chapter {
  chapterId: string;
  order: number;
  title: string;
  summary: string;
  keyPoints: string[];
  sources: SourceReference[];
}

export interface LearningMap {
  mapId: string;
  title: string;
  fileName: string;
  origin: DataOrigin;
  isReadOnly: true;
  createdAt: string;
  chapters: Chapter[];
}

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'fill_blank'
  | 'short_answer';

export interface QuizQuestion {
  questionId: string;
  order: number;
  type: QuestionType;
  stem: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  source: SourceReference;
}

export interface QuestionSet {
  chapterId: string;
  mapId: string;
  origin: DataOrigin;
  questions: QuizQuestion[];
  createdAt: string;
}

export type ProgressStatus = 'NOT_ATTEMPTED' | 'NOT_PASSED' | 'PASSED';

export interface ChapterProgress {
  chapterId: string;
  mapId: string;
  isPassed: boolean;
  bestScore: number;
  attemptCount: number;
  lastAttemptAt: string | null;
}

export interface QuizAttempt {
  attemptId: string;
  chapterId: string;
  mapId: string;
  answers: Record<string, string>;
  score: number;
  passThreshold: 7;
  isPassed: boolean;
  submittedAt: string;
}

export interface BackupDataPayload {
  learningMaps: LearningMap[];
  questionSets: QuestionSet[];
  chapterProgress: ChapterProgress[];
  quizAttempts: QuizAttempt[];
}

export interface BackupFile {
  formatVersion: '1.0';
  exportedAt: string;
  appName: 'AI-Learning-Assistant-MVP';
  data: BackupDataPayload;
}

export type ErrorCode =
  | 'INVALID_PDF'
  | 'PDF_ENCRYPTED'
  | 'PDF_NO_TEXT'
  | 'AI_SCHEMA_INVALID'
  | 'NETWORK_OFFLINE'
  | 'AI_TIMEOUT'
  | 'BACKUP_INVALID';

export interface AppError {
  error: {
    code: ErrorCode;
    message: string;
    retryable: boolean;
  };
}

export class AppException extends Error {
  public readonly appError: AppError;

  constructor(code: ErrorCode, message: string, retryable: boolean) {
    super(message);
    this.name = 'AppException';
    this.appError = {
      error: {
        code,
        message,
        retryable,
      },
    };
  }
}

export interface PageMarker {
  page: number;
  startIndex: number;
}

export interface PdfExtractionResult {
  fileName: string;
  pageCount: number;
  extractedText: string;
  pageMarkers: PageMarker[];
}

export interface StudyMapGenerateRequest {
  fileName: string;
  extractedText: string;
  pageMarkers: PageMarker[];
}

export interface QuizGenerateRequest {
  mapId: string;
  chapterId: string;
  chapterTitle: string;
  chapterSummary: string;
  sources: SourceReference[];
  questionCount: 10;
}

export type ImportProcessingState =
  | 'IDLE'
  | 'EXTRACTING'
  | 'AWAITING_CONSENT'
  | 'ANALYZING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';

/**
 * C2 提案一預留型別：本機錯題回溯與來源片段驗證卡（MVP 預設未啟用）
 * 未來重練錯題不寫入正式 QuizAttempt，亦不覆寫 ChapterProgress。
 */
export interface BookmarkNote {
  bookmarkId: string;
  questionId: string;
  chapterId: string;
  mapId: string;
  personalNote: string;
  lastReviewedAt: string;
}

/**
 * C2 提案二預留型別：章節間隔複習與遺忘風險提醒（MVP 預設未啟用）
 * 未來不降級既有 PASSED 狀態。
 */
export interface ReviewSchedule {
  scheduleId: string;
  chapterId: string;
  mapId: string;
  intervalDays: number;
  easeFactor: number;
  reviewStreak: number;
  lastReviewedAt: string | null;
  nextReviewAt: string;
}

export const PASS_THRESHOLD = 7 as const;
export const QUESTION_COUNT = 10 as const;
export const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;
