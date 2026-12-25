import { DEMO_LEARNING_MAP } from '../data/demoData';
import type { ILocalRepository } from '../infrastructure/interfaces';
import type { LearningMap } from '../types/domain';

export class DemoDataProvider {
  getDemoMap(): LearningMap {
    return structuredClone(DEMO_LEARNING_MAP);
  }

  async ensureDemoMapSaved(repo: ILocalRepository): Promise<LearningMap> {
    const demoMap = this.getDemoMap();
    await repo.saveLearningMap(demoMap);
    return demoMap;
  }
}
