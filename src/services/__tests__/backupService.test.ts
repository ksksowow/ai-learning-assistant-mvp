import { describe, expect, it } from 'vitest';
import { DEMO_LEARNING_MAP, DEMO_QUESTION_SETS } from '../../data/demoData';
import { IndexedDbStore } from '../../infrastructure/indexedDbStore';
import { BackupService } from '../backupService';
import { DataDeletionService } from '../dataDeletionService';

function createIsolatedServices(suffix: string) {
  const repo = new IndexedDbStore(`test-ai-learning-db-${suffix}-${Date.now()}`);
  return {
    repo,
    backupService: new BackupService(repo),
    deletionService: new DataDeletionService(repo),
  };
}

describe('BackupService & DataDeletionService', () => {
  it('exports BackupFile v1.0 without raw PDF and detects mapId conflicts on import', async () => {
    const { repo, backupService, deletionService } = createIsolatedServices('conflict');

    await repo.saveLearningMap(DEMO_LEARNING_MAP);
    await repo.saveQuestionSet(DEMO_QUESTION_SETS.demo_ch_01);

    const exported = await backupService.exportBackup();
    expect(exported.formatVersion).toBe('1.0');
    expect(exported.appName).toBe('AI-Learning-Assistant-MVP');
    expect(exported.data.learningMaps).toHaveLength(1);
    expect(exported.data.questionSets).toHaveLength(1);
    expect(JSON.stringify(exported)).not.toContain('%PDF-');

    const conflictCheck = await backupService.detectConflicts(exported);
    expect(conflictCheck.conflictingMapIds).toEqual(['demo_map_sad_01']);

    // 修改本機資料標題以驗證 cancel 不會覆蓋、overwrite 會覆蓋
    await repo.saveLearningMap({
      ...DEMO_LEARNING_MAP,
      title: '本機修改版標題',
    });

    const cancelled = await backupService.importBackup(exported, 'cancel');
    expect(cancelled.imported).toBe(false);
    expect((await repo.getLearningMap('demo_map_sad_01'))?.title).toBe('本機修改版標題');

    const overwritten = await backupService.importBackup(exported, 'overwrite');
    expect(overwritten.imported).toBe(true);
    expect((await repo.getLearningMap('demo_map_sad_01'))?.title).toBe(
      DEMO_LEARNING_MAP.title,
    );

    // 驗證刪除單張地圖會級聯移除題庫
    const delResult = await deletionService.deleteMap('demo_map_sad_01');
    expect(delResult.deletedMaps).toBe(1);
    expect(delResult.deletedQuestionSets).toBe(1);
    expect(await repo.getAllLearningMaps()).toHaveLength(0);
    expect(await repo.getQuestionSet('demo_ch_01')).toBeUndefined();
  });

  it('restores full state after clearAllData()', async () => {
    const { repo, backupService, deletionService } = createIsolatedServices('restore');

    await repo.saveLearningMap(DEMO_LEARNING_MAP);
    await repo.saveQuestionSet(DEMO_QUESTION_SETS.demo_ch_01);
    const exported = await backupService.exportBackup();

    await deletionService.deleteAll();
    expect(await repo.getAllLearningMaps()).toHaveLength(0);

    const conflictsAfterClear = await backupService.detectConflicts(exported);
    expect(conflictsAfterClear.conflictingMapIds).toHaveLength(0);

    await backupService.importBackup(exported, 'overwrite');
    expect(await repo.getAllLearningMaps()).toHaveLength(1);
    expect(await repo.getQuestionSet('demo_ch_01')).toBeDefined();
  });
});
