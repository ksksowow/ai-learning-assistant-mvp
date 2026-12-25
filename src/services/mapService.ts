import type { DataMode } from '../config/env';
import type { ILocalRepository } from '../infrastructure/interfaces';
import type { Chapter, LearningMap } from '../types/domain';
import type { DemoDataProvider } from './demoDataProvider';

const DEMO_INIT_FLAG_KEY = 'ai_learning_demo_initialized_v1';

export class MapService {
  constructor(
    private readonly repo: ILocalRepository,
    private readonly demoProvider: DemoDataProvider,
  ) {}

  async listMaps(): Promise<LearningMap[]> {
    return this.repo.getAllLearningMaps();
  }

  async getMap(mapId: string): Promise<LearningMap | undefined> {
    return this.repo.getLearningMap(mapId);
  }

  async getChapter(
    mapId: string,
    chapterId: string,
  ): Promise<{ map: LearningMap; chapter: Chapter } | undefined> {
    const map = await this.repo.getLearningMap(mapId);
    if (!map) return undefined;
    const chapter = map.chapters.find((ch) => ch.chapterId === chapterId);
    if (!chapter) return undefined;
    return { map, chapter };
  }

  async loadDemoMap(): Promise<LearningMap> {
    const saved = await this.demoProvider.ensureDemoMapSaved(this.repo);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DEMO_INIT_FLAG_KEY, 'true');
    }
    return saved;
  }

  async initializeForMode(mode: DataMode): Promise<LearningMap[]> {
    const existing = await this.listMaps();
    if (existing.length > 0) {
      return existing;
    }

    const alreadyInitialized =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(DEMO_INIT_FLAG_KEY) === 'true';

    if (mode === 'demo' && !alreadyInitialized) {
      await this.loadDemoMap();
      return this.listMaps();
    }

    return existing;
  }
}
