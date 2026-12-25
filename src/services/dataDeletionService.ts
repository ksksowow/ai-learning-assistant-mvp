import type { DeleteMapResult, ILocalRepository } from '../infrastructure/interfaces';

export interface MapDeletionScope {
  mapId: string;
  mapTitle: string;
  fileName: string;
  chapterCount: number;
  questionSetCount: number;
  progressCount: number;
  attemptCount: number;
}

export interface AllDataSummary {
  mapCount: number;
  questionSetCount: number;
  progressCount: number;
  attemptCount: number;
}

export class DataDeletionService {
  constructor(private readonly repo: ILocalRepository) {}

  async getMapDeletionScope(mapId: string): Promise<MapDeletionScope | null> {
    const map = await this.repo.getLearningMap(mapId);
    if (!map) return null;

    const [questionSets, progress, allAttempts] = await Promise.all([
      this.repo.getQuestionSetsByMap(mapId),
      this.repo.getProgressByMap(mapId),
      this.repo.getAllQuizAttempts(),
    ]);

    const attemptCount = allAttempts.filter((a) => a.mapId === mapId).length;
    return {
      mapId: map.mapId,
      mapTitle: map.title,
      fileName: map.fileName,
      chapterCount: map.chapters.length,
      questionSetCount: questionSets.length,
      progressCount: progress.length,
      attemptCount,
    };
  }

  async getAllDataSummary(): Promise<AllDataSummary> {
    const payload = await this.repo.exportAllData();
    return {
      mapCount: payload.learningMaps.length,
      questionSetCount: payload.questionSets.length,
      progressCount: payload.chapterProgress.length,
      attemptCount: payload.quizAttempts.length,
    };
  }

  async deleteMap(mapId: string): Promise<DeleteMapResult> {
    return this.repo.deleteMapCascade(mapId);
  }

  async deleteAll(): Promise<void> {
    await this.repo.clearAllData();
  }
}
