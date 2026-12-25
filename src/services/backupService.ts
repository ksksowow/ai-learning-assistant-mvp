import type { ILocalRepository } from '../infrastructure/interfaces';
import { AppException, type BackupFile, type LearningMap } from '../types/domain';
import { validateBackupFile } from '../validation/schemas';

export interface BackupConflictCheck {
  conflictingMapIds: string[];
  conflictingMaps: LearningMap[];
}

export class BackupService {
  constructor(private readonly repo: ILocalRepository) {}

  async exportBackup(): Promise<BackupFile> {
    const data = await this.repo.exportAllData();
    if (data.learningMaps.length === 0) {
      throw new AppException(
        'BACKUP_INVALID',
        '本機目前尚無學習地圖或進度資料可匯出。',
        false,
      );
    }

    return {
      formatVersion: '1.0',
      exportedAt: new Date().toISOString(),
      appName: 'AI-Learning-Assistant-MVP',
      data,
    };
  }

  parseAndValidateBackup(rawText: string): BackupFile {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      throw new AppException(
        'BACKUP_INVALID',
        '備份檔案不是有效的 JSON 格式，已中止匯入並保留既有資料。',
        false,
      );
    }
    return validateBackupFile(parsedJson);
  }

  async detectConflicts(backup: BackupFile): Promise<BackupConflictCheck> {
    const existingMaps = await this.repo.getAllLearningMaps();
    const existingIds = new Set(existingMaps.map((m) => m.mapId));
    const conflictingMaps = backup.data.learningMaps.filter((m) =>
      existingIds.has(m.mapId),
    );
    return {
      conflictingMapIds: conflictingMaps.map((m) => m.mapId),
      conflictingMaps,
    };
  }

  async importBackup(
    backup: BackupFile,
    conflictResolution: 'overwrite' | 'cancel' = 'overwrite',
  ): Promise<{ imported: boolean; mapCount: number }> {
    const conflicts = await this.detectConflicts(backup);
    if (conflicts.conflictingMapIds.length > 0 && conflictResolution === 'cancel') {
      return { imported: false, mapCount: 0 };
    }

    await this.repo.importBackupData(backup.data, conflicts.conflictingMapIds);
    return {
      imported: true,
      mapCount: backup.data.learningMaps.length,
    };
  }
}
