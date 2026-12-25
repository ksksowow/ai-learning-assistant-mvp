import type {
  BackupDataPayload,
  ChapterProgress,
  LearningMap,
  PdfExtractionResult,
  QuestionSet,
  QuizAttempt,
  QuizGenerateRequest,
  StudyMapGenerateRequest,
} from '../types/domain';

export type StoreName =
  | 'learningMaps'
  | 'questionSets'
  | 'chapterProgress'
  | 'quizAttempts';

export interface DeleteMapResult {
  deletedMaps: number;
  deletedQuestionSets: number;
  deletedProgress: number;
  deletedAttempts: number;
}

export interface ILocalRepository {
  getAllLearningMaps(): Promise<LearningMap[]>;
  getLearningMap(mapId: string): Promise<LearningMap | undefined>;
  saveLearningMap(map: LearningMap): Promise<void>;

  getQuestionSet(chapterId: string): Promise<QuestionSet | undefined>;
  getQuestionSetsByMap(mapId: string): Promise<QuestionSet[]>;
  saveQuestionSet(questionSet: QuestionSet): Promise<void>;

  getChapterProgress(chapterId: string): Promise<ChapterProgress | undefined>;
  getAllChapterProgress(): Promise<ChapterProgress[]>;
  getProgressByMap(mapId: string): Promise<ChapterProgress[]>;

  getAttemptsByChapter(chapterId: string): Promise<QuizAttempt[]>;
  getAllQuizAttempts(): Promise<QuizAttempt[]>;

  recordQuizAttemptAtomic(
    attempt: QuizAttempt,
    nextProgress: ChapterProgress,
  ): Promise<void>;

  deleteMapCascade(mapId: string): Promise<DeleteMapResult>;
  clearAllData(): Promise<void>;

  exportAllData(): Promise<BackupDataPayload>;
  importBackupData(
    payload: BackupDataPayload,
    overwriteMapIds: string[],
  ): Promise<void>;

  runInTransaction<T>(
    storeNames: StoreName[],
    mode: 'readonly' | 'readwrite',
    work: (tx: unknown) => Promise<T>,
  ): Promise<T>;
}

export interface IAIProxy {
  generateStudyMap(request: StudyMapGenerateRequest): Promise<LearningMap>;
  generateQuestionSet(request: QuizGenerateRequest): Promise<QuestionSet>;
}

export interface IPdfTextExtractor {
  extract(file: File): Promise<PdfExtractionResult>;
}
