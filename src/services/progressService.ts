import type { ILocalRepository } from '../infrastructure/interfaces';
import type { ChapterProgress, QuizAttempt } from '../types/domain';

export class ProgressService {
  constructor(private readonly repo: ILocalRepository) {}

  async listAllProgress(): Promise<ChapterProgress[]> {
    return this.repo.getAllChapterProgress();
  }

  async getProgressByMap(mapId: string): Promise<ChapterProgress[]> {
    return this.repo.getProgressByMap(mapId);
  }

  async getChapterProgress(chapterId: string): Promise<ChapterProgress | undefined> {
    return this.repo.getChapterProgress(chapterId);
  }

  async getAttemptsByChapter(chapterId: string): Promise<QuizAttempt[]> {
    return this.repo.getAttemptsByChapter(chapterId);
  }

  async listAllAttempts(): Promise<QuizAttempt[]> {
    return this.repo.getAllQuizAttempts();
  }
}
