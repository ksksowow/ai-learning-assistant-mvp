import type { IAIProxy, ILocalRepository } from '../infrastructure/interfaces';
import {
  QUESTION_COUNT,
  type Chapter,
  type ChapterProgress,
  type QuestionSet,
  type QuizAttempt,
} from '../types/domain';
import { validateQuestionSet } from '../validation/schemas';
import type { ScoringService } from './scoringService';

export class QuizService {
  constructor(
    private readonly repo: ILocalRepository,
    private readonly aiProxy: IAIProxy,
    private readonly scoringService: ScoringService,
  ) {}

  async getCachedQuestionSet(chapterId: string): Promise<QuestionSet | undefined> {
    return this.repo.getQuestionSet(chapterId);
  }

  async ensureQuestionSet(
    mapId: string,
    chapter: Chapter,
  ): Promise<{ questionSet: QuestionSet; fromCache: boolean }> {
    const cached = await this.repo.getQuestionSet(chapter.chapterId);
    if (cached) {
      return { questionSet: cached, fromCache: true };
    }

    const rawSet = await this.aiProxy.generateQuestionSet({
      mapId,
      chapterId: chapter.chapterId,
      chapterTitle: chapter.title,
      chapterSummary: chapter.summary,
      sources: chapter.sources,
      questionCount: QUESTION_COUNT,
    });

    const validated = validateQuestionSet(rawSet);
    await this.repo.saveQuestionSet(validated);
    return { questionSet: validated, fromCache: false };
  }

  async submitQuiz(
    chapterId: string,
    answers: Record<string, string>,
  ): Promise<{ attempt: QuizAttempt; progress: ChapterProgress }> {
    const questionSet = await this.repo.getQuestionSet(chapterId);
    if (!questionSet) {
      throw new Error('找不到本機章節題庫，請重新載入章節測驗。');
    }

    const previousProgress = await this.repo.getChapterProgress(chapterId);
    const attempt = this.scoringService.score(questionSet, answers);
    const nextProgress = this.scoringService.applyAttemptToProgress(
      previousProgress,
      attempt,
    );

    await this.repo.recordQuizAttemptAtomic(attempt, nextProgress);
    return { attempt, progress: nextProgress };
  }
}
