import { z } from 'zod';
import { AppException } from '../types/domain';

export const DataOriginSchema = z.enum(['AI', 'DEMO']);

export const SourceReferenceSchema = z
  .object({
    pageNumber: z.number().int().positive().nullable(),
    excerpt: z.string().min(1).nullable(),
    status: z.enum(['AVAILABLE', 'UNAVAILABLE']),
  })
  .superRefine((val, ctx) => {
    if (val.status === 'UNAVAILABLE' && (val.pageNumber !== null || val.excerpt !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '當來源狀態為 UNAVAILABLE 時，pageNumber 與 excerpt 必須為 null',
      });
    }
  });

export const ChapterSchema = z.object({
  chapterId: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).min(1),
  sources: z.array(SourceReferenceSchema).min(1),
});

export const LearningMapSchema = z.object({
  mapId: z.string().min(1),
  title: z.string().min(1),
  fileName: z.string().min(1),
  origin: DataOriginSchema,
  isReadOnly: z.literal(true),
  createdAt: z.string().min(1),
  chapters: z.array(ChapterSchema).min(1),
});

export const QuizQuestionSchema = z.object({
  questionId: z.string().min(1),
  order: z.number().int().min(1).max(10),
  type: z.literal('single_choice'),
  stem: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().min(1),
  source: SourceReferenceSchema,
});

export const QuestionSetSchema = z.object({
  chapterId: z.string().min(1),
  mapId: z.string().min(1),
  origin: DataOriginSchema,
  questions: z.array(QuizQuestionSchema).length(10),
  createdAt: z.string().min(1),
});

export const ChapterProgressSchema = z.object({
  chapterId: z.string().min(1),
  mapId: z.string().min(1),
  isPassed: z.boolean(),
  bestScore: z.number().int().min(0).max(10),
  attemptCount: z.number().int().min(0),
  lastAttemptAt: z.string().nullable(),
});

export const QuizAttemptSchema = z.object({
  attemptId: z.string().min(1),
  chapterId: z.string().min(1),
  mapId: z.string().min(1),
  answers: z.record(z.string().min(1), z.string().min(1)),
  score: z.number().int().min(0).max(10),
  passThreshold: z.literal(7),
  isPassed: z.boolean(),
  submittedAt: z.string().min(1),
});

export const BackupFileSchema = z.object({
  formatVersion: z.literal('1.0'),
  exportedAt: z.string().min(1),
  appName: z.literal('AI-Learning-Assistant-MVP'),
  data: z.object({
    learningMaps: z.array(LearningMapSchema),
    questionSets: z.array(QuestionSetSchema),
    chapterProgress: z.array(ChapterProgressSchema),
    quizAttempts: z.array(QuizAttemptSchema),
  }),
});

export const AppErrorSchema = z.object({
  error: z.object({
    code: z.enum([
      'INVALID_PDF',
      'PDF_ENCRYPTED',
      'PDF_NO_TEXT',
      'AI_SCHEMA_INVALID',
      'NETWORK_OFFLINE',
      'AI_TIMEOUT',
      'BACKUP_INVALID',
    ]),
    message: z.string().min(1),
    retryable: z.boolean(),
  }),
});

export function validateLearningMap(raw: unknown) {
  const parsed = LearningMapSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppException(
      'AI_SCHEMA_INVALID',
      'AI 回傳的學習地圖格式未通過欄位驗證，已保留既有資料。',
      true,
    );
  }
  return parsed.data;
}

export function validateQuestionSet(raw: unknown) {
  const parsed = QuestionSetSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppException(
      'AI_SCHEMA_INVALID',
      'AI 回傳的章節題庫格式未通過欄位驗證（須固定為 10 題單選題），已保留既有資料。',
      true,
    );
  }
  return parsed.data;
}

export function validateBackupFile(raw: unknown) {
  const parsed = BackupFileSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppException(
      'BACKUP_INVALID',
      '備份檔格式無效、版本不相容或缺少必要欄位，已中止匯入並保留既有資料。',
      false,
    );
  }
  return parsed.data;
}
